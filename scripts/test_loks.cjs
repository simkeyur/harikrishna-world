// Plays Lok Yatra from Earth to Akshardham and home on a simulated page, with a stand-in for the 3D world.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')

const saved = new Map()
const seen = new Set()
let broken = false, disposed = 0, sparkles = 0, madeWith = []
let frames = [], clock = 0, listeners = {}, page

// Stands in for games/lok-yatra/world.js, which needs a real graphics card.
async function createWorld(canvas, murti) {
    if (broken) throw Error('No WebGL')
    madeWith.push(murti)
    return {
        resize(w, h) { assert(w > 0 && h > 0) },
        sparkle() { sparkles++ },
        dispose() { disposed++ },
        draw(s) {
            for (const k of ['T', 'W', 'H', 'alt', 'lx', 'day', 'seasons', 'blinkK', 'zk', 'pz', 'sevaT', 'riderL', 'lean', 'cx', 'cy', 'move']) assert(Number.isFinite(s[k]), k + ' is ' + s[k])
            assert(['garud', 'rath', 'viman'].includes(s.ride))
            seen.add(s.ride)
            if (s.choosing) seen.add('choosing')
            seen.add(s.zk < 0.5 ? s.mode : s.inside)
            if (s.seva) seen.add(s.seva)
            if (s.window) seen.add('window')
        }
    }
}
function element(cls = '') {
    let html = '', kids = new Map()
    const list = new Set(cls.split(' '))
    const el = {
        style: {}, hidden: false, textContent: '', disabled: false, clientWidth: 390, clientHeight: 740, attrs: {},
        classList: { add: c => list.add(c), remove: c => list.delete(c), toggle: (c, on) => on ? list.add(c) : list.delete(c), contains: c => list.has(c) },
        setAttribute(k, v) { this.attrs[k] = v }, addEventListener() {}, focus() {}, setPointerCapture() {}, contains: () => false,
        get innerHTML() { return html },
        set innerHTML(v) {
            html = v
            kids = new Map()
            el.buttons = [...v.matchAll(/<button[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)].map(m => Object.assign(element(m[1]), { textContent: m[2] }))
        },
        buttons: [],
        querySelectorAll(s) { return s === 'button' ? el.buttons : s.startsWith('.lok-yug') ? [1, 2, 3, 4].map(() => element()) : el.buttons.filter(b => b.classList.contains(s.slice(1))) },
        querySelector(s) {
            const button = el.querySelectorAll(s).find?.(b => el.buttons.includes(b))
            if (button) return button
            if (!kids.has(s)) kids.set(s, element(s.replace('.', '')))
            return kids.get(s)
        }
    }
    return el
}
const ctx = vm.createContext({
    lang: 0, console, structuredClone, AbortController, svg: String, art: String, nextIcon: '',
    t: (en, gu) => ctx.lang ? gu : en,
    get: (k, d) => structuredClone(saved.get(k) ?? d),
    save: (k, v) => saved.set(k, structuredClone(v)),
    matchMedia: () => ({ matches: false }), devicePixelRatio: 1,
    document: { documentElement: {}, activeElement: null },
    loadWorld: async () => ({ createWorld }),
    addEventListener(type, fn, { signal }) {
        listeners[type] = fn
        signal.addEventListener('abort', () => { delete listeners[type] })
    },
    requestAnimationFrame: fn => frames.push(fn), cancelAnimationFrame: () => { frames = [] }
})
const code = fs.readFileSync('games/lok-yatra/lok.js', 'utf8'), load = "import('./world.js?v=161')"
assert(code.includes(load))
vm.runInContext(fs.readFileSync('games/menu.js', 'utf8'), ctx)
vm.runInContext(code.replace(load, 'loadWorld()'), ctx)
const game = vm.runInContext('LokYatra', ctx)

const card = () => page.querySelector('.lok-card')
const text = () => card().innerHTML
const press = (s, i = 0) => card().querySelectorAll(s)[i].onclick()
const key = (type, k) => listeners[type]({ key: k, target: {}, preventDefault() {} })
function run(done, seconds, what) {
    for (let i = 0; i < seconds * 20; i++) {
        if (done()) return
        const now = frames
        frames = []
        now.forEach(fn => fn(clock += 50))
    }
    assert(done(), 'Stuck: ' + what + '\n' + text())
}
async function open() {
    const main = element()
    page = element()
    Object.defineProperty(main, 'firstElementChild', { value: page })
    game.mount(main)
    await new Promise(setImmediate)
    run(() => clock > 0, 1, 'first frame')
}
function hold(done, what) {
    const button = card().querySelector('.lok-hold')
    button.onkeydown({ key: ' ', preventDefault() {} })
    run(done, 40, what)
}
function climb(words) {
    assert(card().hidden)
    key('keydown', ' ')
    run(() => !card().hidden, 40, 'climb')
    key('keyup', ' ')
    assert(text().includes(words), text())
}
const from = (en, gu) => assert(page.querySelector('.lok-ref').innerHTML.includes(say(en, gu)), page.querySelector('.lok-ref').innerHTML)
const say = (en, gu) => ctx.lang ? gu : en

async function play() {
    for (const lang of [0, 1]) {
        ctx.lang = lang
        saved.clear()
        seen.clear()
        await open()
        assert.equal(card().querySelectorAll('.lok-alt').length, 0)
        press('.lok-cta')
        from('Gadhada Pratham 1', 'ગઢડા પ્રથમ ૧')
        assert(text().includes(say('Vachanamrut Gadhada Pratham 1', 'વચનામૃત ગઢડા પ્રથમ ૧')))
        assert.equal(card().querySelectorAll('.lok-cta').length, 0)
        for (const [i, ride] of ['garud', 'viman', 'rath'].entries()) {
            press('.lok-alt', [0, 2, 1][i])
            run(() => seen.has(ride), 1, ride)
            assert.equal((text().match(/✓/g) || []).length, 1)
        }
        press('.lok-cta')
        hold(() => text().includes(say('1 day', '૧ દિવસ')) && !text().includes('lok-hold'), 'one Earth day')
        press('.lok-cta')
        from('Khagol-Bhugol', 'ભૂગોળ-ખગોળ')
        climb(say('Swarglok', 'સ્વર્ગલોક'))
        assert.deepEqual([saved.get('loks').at, saved.get('loks').ride], [2, 'rath'])
        hold(() => text().includes(say('1 year for us', 'આપણું ૧ વર્ષ')), 'one Swarg day')
        press('.lok-cta')
        climb(say('Satyalok', 'સત્યલોક'))
        press('.lok-cta')
        run(() => text().includes(say('40,000 years', '૪૦,૦૦૦ વર્ષ')), 5, 'blink')
        press('.lok-cta')
        press('.lok-alt')
        run(() => text().includes(say('4,320,000', '૪૩,૨૦,૦૦૦')), 10, 'four yugs')
        press('.lok-cta')
        for (let i = 0; i < 3; i++) press('.lok-cta')
        from('Vasudev Mahatmya', 'વાસુદેવ માહાત્મ્ય')
        climb(say('Golok', 'ગોલોક'))
        from('Bhaktachintamani 159', 'ભક્તચિંતામણિ ૧૫૯')
        assert.equal(saved.get('loks').at, 8)
        press('.lok-cta')
        // Changing language during the zoom must not stop the journey.
        page.querySelector('.lok-lang').onclick()
        page.querySelector('.lok-lang').onclick()
        run(() => text().includes('lok-hold'), 5, 'way in')
        assert(!seen.has('dham'))
        hold(() => text().includes(say('Countless muktas', 'અનંત કોટિ મુક્ત')), 'sixteen gates')
        from('Loya 14', 'લોયા ૧૪')
        run(() => seen.has('dham'), 2, 'throne')
        assert.equal(saved.get('loks').at, 9)
        press('.lok-cta')
        assert(text().includes(say('Harikrishna Maharaj sits', 'હરિકૃષ્ણ મહારાજ બિરાજે')))
        from('Bhaktachintamani 159', 'ભક્તચિંતામણિ ૧૫૯')
        const diyas = saved.get('loks').got
        // Leave and come back: the child carries on from Akshardham.
        game.unmount()
        assert.deepEqual([frames.length, Object.keys(listeners).length], [0, 0])
        await open()
        press('.lok-alt')
        press('.lok-cta')
        assert(text().includes(say('Harikrishna Maharaj sits', 'હરિકૃષ્ણ મહારાજ બિરાજે')))
        assert.equal(saved.get('loks').got, diyas)
        press('.lok-cta')
        for (let i = 0; i < 3; i++) {
            press('.lok-alt', i)
            assert.equal((text().match(/✓/g) || []).length, i + 1)
            run(() => seen.has(['phool', 'thal', 'aarti'][i]), 1, 'seva')
        }
        press('.lok-cta')
        from('Gadhada Pratham 12', 'ગઢડા પ્રથમ ૧૨')
        assert(text().includes(say('no clock here', 'ઘડિયાળ જ નથી')))
        press('.lok-cta')
        press('.lok-alt', 2)
        press('.lok-cta')
        run(() => text().includes(say('Home is the best', 'આપણું ઘર')), 15, 'flight home')
        press('.lok-cta')
        assert(text().includes('games/nitya-puja/japa-murti.webp'))
        press('.lok-cta')
        press('.lok-alt', 1)
        assert.equal(saved.get('loks').at, undefined)
        game.unmount()
        game.unmount()
    }
    // An older saved journey without a ride asks for one before going on.
    ctx.lang = 0
    saved.set('loks', { at: 6, got: 5 })
    await open()
    press('.lok-alt')
    assert(text().includes('Choose your ride'))
    press('.lok-alt', 0)
    press('.lok-cta')
    assert(text().includes('Satyalok') && saved.get('loks').ride === 'garud')
    game.unmount()
    ctx.lang = 1
    // A damaged saved place starts from the beginning.
    saved.set('loks', { at: 'x', got: -3 })
    await open()
    assert.equal(card().querySelectorAll('.lok-alt').length, 0)
    game.unmount()
    for (const what of ['stop', 'climb', 'path', 'dham', 'fall', 'window', 'choosing']) assert(seen.has(what), what)
    assert(sparkles > 10 && madeWith.length === disposed && madeWith.every(m => m === 'games/nitya-puja/japa-murti.webp'))
    // Without 3D graphics the child sees a friendly note, not an empty sky.
    broken = true
    const log = console.error
    console.error = () => {}
    page = element()
    game.mount(Object.defineProperty(element(), 'firstElementChild', { value: page }))
    await new Promise(setImmediate)
    console.error = log
    assert(text().includes('યાત્રા શરૂ થઈ શકી નહિ'))
    game.unmount()

    const offline = fs.readFileSync('sw.js', 'utf8'), shell = fs.readFileSync('index.html', 'utf8')
    for (const f of ['lok.js', 'lok.css', 'world.js', 'kit.js', 'space.js', 'dham.js', 'earth.webp', 'cover.webp']) assert(offline.includes(`'games/lok-yatra/${f}'`) && fs.existsSync('games/lok-yatra/' + f))
    assert(offline.includes("'lib/three.module.min.js'") && fs.existsSync('lib/three.module.min.js'))
    assert(offline.includes("'games/nitya-puja/japa-murti.webp'") && shell.includes('games/lok-yatra/lok.js') && shell.includes('games/lok-yatra/lok.css'))
    console.log('Passed Lok Yatra journey in both languages, murti, seva, saved place, leaving, no 3D and offline files')
}
play().catch(error => {
    console.error(error)
    process.exitCode = 1
})
