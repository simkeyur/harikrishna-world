// Plays Akshar Udaan from Earth to Akshardham and home on a simulated page, with a stand-in for the 3D world.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')

const saved = new Map()
const seen = new Set()
let snapshot
let broken = false, disposed = 0, sparkles = 0, madeWith = []
let line = null
let frames = [], clock = 0, listeners = {}, page

// Stands in for games/lok-yatra/world.js, which needs a real graphics card.
async function createWorld(canvas, murti, climb) {
    if (broken) throw Error('No WebGL')
    // Height shows greatness: Virat-Purush, eight coverings, Pradhan-Purush, the line where maya ends, Mahapurush,
    // then Badrikashram, Kshirsagar, Vaikunth, Shwetdwip, Bhuma Purush, Viraja and Golok.
    const stops = [climb.high(0), climb.high(1), climb.high(6), climb.virat, ...[0, 1, 2, 3, 4, 5, 6, 7].map(climb.covering), climb.pradhan, climb.line, climb.maha, climb.badri, climb.kshir, climb.vaikunth, climb.shwet, climb.bhuma, climb.high(7), climb.high(8)]
    stops.forEach((v, i) => assert(!i || v > stops[i - 1] + 0.1, 'order ' + i))
    assert.deepEqual([0, 2, 6].map(climb.high), [0, 2, 6])
    madeWith.push(murti)
    return {
        resize(w, h) { assert(w > 0 && h > 0) },
        sparkle() { sparkles++ },
        dispose() { disposed++ },
        draw(s) {
            snapshot = s
            snapshot.line = line
            assert(Math.abs(s.look) <= 1)
            for (const k of ['T', 'W', 'H', 'alt', 'lx', 'day', 'seasons', 'blinkK', 'arrival', 'zk', 'pz', 'sevaT', 'riderL', 'lean', 'cx', 'cy', 'move']) assert(Number.isFinite(s[k]), k + ' is ' + s[k])
            assert(['garud', 'rath', 'viman'].includes(s.ride))
            if (s.arrival < 1) {
                assert.equal(s.inside, 'dham')
                assert(card().hidden)
                assert(s.welcoming)
                seen.add('revealing')
            }
            seen.add(s.ride)
            if (s.choosing) seen.add('choosing')
            seen.add(s.zk < 0.5 ? s.mode : s.inside)
            if (s.seva) seen.add(s.seva)
            if (s.shower && s.showerT < 1) seen.add('phool')
            if (s.window) seen.add('window')
            return line
        }
    }
}
function element(cls = '') {
    let html = '', kids = new Map()
    const list = new Set(cls.split(' '))
    const el = {
        showModal() { this.open = true },
        close() { this.open = false; this.onclose?.() },
        async play() { this.playing = true },
        pause() { this.playing = false },
        style: {}, hidden: false, textContent: '', disabled: false, clientWidth: 390, clientHeight: 740, attrs: {},
        classList: { add: c => list.add(c), remove: c => list.delete(c), toggle: (c, on) => on ? list.add(c) : list.delete(c), contains: c => list.has(c) },
        setAttribute(k, v) { this.attrs[k] = v }, addEventListener(type, fn) { if (type === 'webglcontextlost') this.lost = fn }, focus() {}, setPointerCapture() {}, contains: () => false,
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
    performance: { now: () => clock }, lang: 0, console, structuredClone, AbortController, svg: String, art: String, nextIcon: '',
    t: (en, gu) => ctx.lang ? gu : en,
    get: (k, d) => structuredClone(saved.get(k) ?? d),
    save: (k, v) => saved.set(k, structuredClone(v)),
    matchMedia: () => ({ matches: false }), devicePixelRatio: 1,
    window: { addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) },
    document: { addEventListener() {}, removeEventListener() {}, documentElement: {}, activeElement: null },
    loadWorld: async () => ({ createWorld }),
    addEventListener(type, fn, { signal }) {
        listeners[type] = fn
        signal.addEventListener('abort', () => { delete listeners[type] })
    },
    requestAnimationFrame: fn => frames.push(fn), cancelAnimationFrame: () => { frames = [] }
})
const code = fs.readFileSync('games/lok-yatra/lok.js', 'utf8'), load = "import('./world.js?v=189')"
assert(code.includes(load))
vm.runInContext(fs.readFileSync('games/menu.js', 'utf8'), ctx)
vm.runInContext(fs.readFileSync('games/nitya-seva/aarti.js', 'utf8'), ctx)
vm.runInContext(code.replace(load, 'loadWorld()'), ctx)
const game = vm.runInContext('LokYatra', ctx)

const card = () => page.querySelector('.lok-card')
const text = () => card().innerHTML
const box = () => page.querySelector('.lok-box')
const boxed = () => page.querySelector('.lok-route').classList.contains('boxed')
const tap = (s, i = 0) => box().querySelectorAll(s)[i].onclick()
const press = (s, i = 0) => card().querySelectorAll(s)[i].onclick()
const key = (type, k) => listeners[type]({ key: k, target: {}, preventDefault() {} })
function run(done, seconds, what) {
    for (let i = 0; i < seconds * 20; i++) {
        if (done()) return
        const now = frames
        frames = []
        now.forEach(fn => fn(clock += 50))
    }
    assert(done(), 'Stuck: ' + what + '\n' + text() + box().innerHTML)
}
async function open() {
    const main = element()
    page = element()
    Object.defineProperty(main, 'firstElementChild', { value: page })
    game.mount(main)
    await new Promise(setImmediate)
    run(() => clock > 0, 1, 'first frame')
}
const info = () => page.querySelector('#lok-wp').textContent
const heading = () => page.querySelector('#lok-wn').textContent
const from = (en, gu) => assert(page.querySelector('.lok-ref').innerHTML.includes(say(en, gu)), page.querySelector('.lok-ref').innerHTML)
const say = (en, gu) => ctx.lang ? gu : en
const shade = name => assert(page.querySelector('.lok-ref').innerHTML.includes(`<div class="${name}">`), page.querySelector('.lok-ref').innerHTML)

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
            assert(card().innerHTML.includes('games/lok-yatra/art/' + ride + '.webp'))
            press('.lok-alt', [0, 2, 1][i])
            run(() => seen.has(ride), 1, ride)
            assert.equal((text().match(/✓/g) || []).length, 1)
        }
        press('.lok-cta')
        const wheel = card().querySelector('.lok-toggle')
        assert(!text().includes('lok-cta') && !text().includes('lok-hold'))
        // Earth: one tap turns the whole day, with nothing to hold.
        assert(boxed() && page.querySelector('.lok-route').classList.contains('loks'))
        assert(!/hold/i.test(box().innerHTML.replace(/class="[^"]*"/g, '')) && !box().innerHTML.includes('દબાવી રાખો'))
        const day = snapshot.day
        run(() => clock > 0, 1, 'wait')
        assert.equal(snapshot.day, day)
        tap('.lok-cta')
        run(() => snapshot.day > 0.35, 3, 'Earth turns after a tap')
        run(() => box().innerHTML.includes(say('1 day', '૧ દિવસ')), 5, 'one Earth day')
        // The first flight goes to Swarglok by itself, and a tap in the sky steers it.
        tap('.lok-cta')
        run(() => snapshot.mode === 'climb', 1, 'first flight')
        assert(!boxed())
        assert.equal(snapshot.items.filter(o => o.k === 'gift').length, 9)
        // Flowers and peacock feathers are mixed, and every picture is one the scene draws.
        assert.deepEqual([...new Set(snapshot.items.filter(o => o.k === 'gift').map(o => o.pic))].sort(), ['feather', 'hibiscus', 'lotus', 'yellow-flower'])
        const sky = page.querySelector('canvas')
        for (const [x, reached] of [[300, () => snapshot.lx > 0.6], [90, () => snapshot.lx < -0.6]]) {
            sky.onpointerdown({ pointerId: 5, clientX: x })
            sky.onpointerup({ pointerId: 5 })
            sky.onclick()
            run(reached, 1, 'tap to steer')
        }
        key('keydown', 'ArrowRight')
        run(() => snapshot.lx > 0.6, 2, 'steer with the keyboard')
        key('keyup', 'ArrowRight')
        listeners.blur()
        run(() => snapshot.T > 0, 1, 'pause')
        run(() => page.querySelector('#lok-wp').textContent.includes(say('Tap to fly on', 'આગળ ઊડવા અડો')), 1, 'paused note')
        sky.onclick()
        run(() => heading() === say('Bhuvarlok', 'ભુવર્લોક'), 8, 'pass Bhuvarlok')
        run(() => snapshot.alt === 2, 20, 'Swarglok')
        assert(boxed())
        assert.deepEqual([saved.get('loks').at, saved.get('loks').ride], [2, 'rath'])
        tap('.lok-cta')
        run(() => box().innerHTML.includes(say('1 year for us', 'આપણું ૧ વર્ષ')), 9, 'one Swarg day')
        tap('.lok-cta')
        run(() => heading() === say('Brahma’s lotus stem', 'બ્રહ્માના કમળની નાળ'), 30, 'lotus stem')
        from('Gadhada Pratham 63', 'ગઢડા પ્રથમ ૬૩')
        shade('vachanamrut')
        run(() => snapshot.alt === 6, 30, 'Satyalok')
        tap('.lok-cta')
        run(() => box().innerHTML.includes(say('40,000 years', '૪૦,૦૦૦ વર્ષ')), 9, 'blink')
        tap('.lok-cta')
        run(() => snapshot.seasons > 1, 2, 'yugs begin')
        tap('.lok-alt')
        run(() => box().innerHTML.includes(say('4,320,000', '૪૩,૨૦,૦૦૦')), 10, 'four yugs')
        for (let i = 0; i < 3; i++) {
            tap('.lok-cta')
            assert(box().innerHTML.includes('<h2>' + say('Brahma’s long walk', 'બ્રહ્માની લાંબી સફર')))
            from('Gadhada Pratham 63', 'ગઢડા પ્રથમ ૬૩')
            // Skip is offered until the last part, which already leads on.
            assert.equal(box().querySelectorAll('.lok-skip').length, i < 2 ? 1 : 0)
        }
        tap('.lok-cta')
        run(() => snapshot.alt > 6, 5, 'leave Satyalok')
        // Every darshan above Satyalok is a real stop: the ride waits there until the child flies on.
        const stopAt = (en, gu, ...ref) => {
            run(() => boxed() && snapshot.mode === 'stop' && snapshot.alt > 6, 20, en + ' stop')
            assert(boxed() && snapshot.low > 0)
            assert(box().innerHTML.includes('<h2>' + say(en, gu)) && box().innerHTML.includes(say('Fly up', 'ઉપર ઊડીએ')))
            from(...ref)
            assert.equal(saved.get('loks').at, snapshot.alt)
            const stay = clock + 9000, height = snapshot.alt
            run(() => clock > stay, 10, 'wait')
            assert.deepEqual([snapshot.alt, snapshot.mode], [height, 'stop'])
        }
        const side = (en, gu) => assert(box().innerHTML.includes(say(en, gu)), en)
        stopAt('Virat-Purush', 'વૈરાજપુરુષ', 'Gadhada Madhya 31', 'ગઢડા મધ્ય ૩૧')
        side('Within maya', 'માયાની અંદર')
        tap('.lok-cta')
        run(() => page.querySelector('.lok-ref').innerHTML.includes(say('Vasudev Mahatmya', 'વાસુદેવ માહાત્મ્ય')), 10, 'coverings')
        from('Vasudev Mahatmya', 'વાસુદેવ માહાત્મ્ય')
        shade('mahatmya')
        run(() => info() === say('Covering 1 of 8 around the universe', 'બ્રહ્માંડનું આવરણ ૧ / ૮'), 8, 'first covering')
        for (const [en, gu] of [['Water', 'જળ'], ['Fire', 'તેજ'], ['Air', 'વાયુ'], ['Space', 'આકાશ'], ['Ahankar', 'અહંકાર'], ['Mahat-tattva', 'મહત્તત્ત્વ'], ['Prakruti, or maya', 'પ્રકૃતિ, એટલે માયા']])
            run(() => heading() === say(en, gu), 4, en)
        stopAt('Pradhan-Purush', 'પ્રધાનપુરુષ', 'Gadhada Madhya 31', 'ગઢડા મધ્ય ૩૧')
        side('Within maya', 'માયાની અંદર')
        tap('.lok-cta')
        run(() => heading() === say('The darkness of maya', 'માયાનો અંધકાર'), 9, 'darkness')
        from('Kariyani 8', 'કારિયાણી ૮')
        from('Gadhada Pratham 66', 'ગઢડા પ્રથમ ૬૬')
        // Both sides of the line are named while it is on the screen.
        const border = page.querySelector('.lok-maya')
        assert(border.hidden)
        line = 0.5
        run(() => !border.hidden && border.style.top === '370px', 1, 'line where maya ends')
        run(() => heading() === say('We are beyond maya!', 'આપણે માયાથી પર છીએ!'), 10, 'cross the line')
        line = null
        run(() => border.hidden, 1, 'line passes')
        run(() => heading() === say('Mahapurush', 'મહાપુરુષ'), 8, 'Mahapurush')
        from('Satsangi Jivan 4.68', 'સત્સંગિજીવન ૪.૬૮')
        shade('jivan')
        stopAt('Mahapurush', 'મહાપુરુષ', 'Satsangi Jivan 4.68', 'સત્સંગિજીવન ૪.૬૮')
        tap('.lok-cta')
        // A paused flight says how to go on.
        listeners.blur()
        run(() => info().includes(say('Tap to fly on', 'આગળ ઊડવા અડો')), 1, 'paused note')
        page.querySelector('canvas').onclick()
        // Then Bhagwan's dhams, in the order of Satsangi Jivan 2.18 climbed in reverse. All are beyond maya.
        for (const [en, gu, ...ref] of [
            ['Badrikashram', 'બદરિકાશ્રમ', 'Sarangpur 16', 'સારંગપુર ૧૬'],
            ['Kshirsagar', 'ક્ષીરસાગર', 'Satsangi Jivan 2.18', 'સત્સંગિજીવન ૨.૧૮'],
            ['Vaikunth', 'વૈકુંઠ', 'Sarangpur 14', 'સારંગપુર ૧૪'],
            ['Shwetdwip', 'શ્વેતદ્વીપ', 'Vasudev Mahatmya 4', 'વાસુદેવ માહાત્મ્ય ૪'],
            ['Bhuma Purush', 'ભૂમાપુરુષ', 'Satsangi Jivan 2.18', 'સત્સંગિજીવન ૨.૧૮'],
        ]) {
            run(() => heading() === say(en, gu), 15, en)
            stopAt(en, gu, ...ref)
            side('Beyond maya', 'માયાથી પર')
            tap('.lok-cta')
        }
        run(() => heading() === say('Viraja river', 'વિરજા નદી'), 15, 'Viraja')
        run(() => snapshot.alt === 8, 10, 'Golok')
        from('Bhaktachintamani 159', 'ભક્તચિંતામણિ ૧૫૯')
        shade('chintamani')
        assert.equal(saved.get('loks').at, 8)
        assert(!boxed())
        assert.equal(card().querySelector('.lok-toggle'), wheel)
        run(() => snapshot.zk > 0, 8, 'automatic transition')
        // Changing language during the zoom must not stop the journey.
        page.querySelector('.lok-lang').onclick()
        page.querySelector('.lok-lang').onclick()
        run(() => snapshot.zk === 1, 5, 'way in')
        assert(!seen.has('dham'))
        assert(!text().includes('lok-hold'))
        page.querySelector('canvas').onclick()
        run(() => snapshot.pz > 3.2, 6, 'single tap travels into Vrindavan')
        assert(info().includes(say('Bhagwaan', 'ભગવાન')))
        press('.lok-toggle')
        const paused = snapshot.pz
        key('keydown', 'ArrowLeft')
        run(() => snapshot.look < -0.9, 1, 'look left while paused')
        assert.equal(snapshot.pz, paused)
        key('keyup', 'ArrowLeft')
        run(() => snapshot.look === 0, 1, 'recenter after key release')
        const right = card().querySelector('.lok-right')
        right.onpointerdown({ button: 0, pointerId: 8 })
        run(() => snapshot.look > 0.9, 1, 'look right')
        right.onpointerup({ pointerId: 8 })
        run(() => snapshot.look === 0, 1, 'recenter after lifting finger')
        press('.lok-down')
        run(() => snapshot.pz < 3 && Math.abs(snapshot.look) < 0.2, 2, 'reverse and recenter')
        assert(page.querySelector('#lok-wn').textContent.includes(say('Shatashrung', 'શતશૃંગ')))
        press('.lok-up')
        const moving = snapshot.pz
        right.onpointerdown({ button: 0, pointerId: 11 })
        run(() => snapshot.look > 0.9 && snapshot.pz > moving, 1, 'peek without stopping')
        right.onlostpointercapture({ pointerId: 11 })
        run(() => snapshot.look === 0, 1, 'center while travelling')
        run(() => snapshot.pz > 8, 9, 'city')
        assert(info().includes(say('Bhagwaan', 'ભગવાન')))
        page.querySelector('.lok-lang').onclick()
        page.querySelector('.lok-lang').onclick()
        run(() => snapshot.pz > 14, 10, 'travel through gates after language change')
        assert(info().includes(say('Gate', 'દરવાજો')))
        listeners.blur()
        const stopped = snapshot.pz
        const left = card().querySelector('.lok-left')
        left.onpointerdown({ button: 0, pointerId: 9 })
        run(() => snapshot.look < -0.9, 1, 'look at wall')
        assert.equal(snapshot.pz, stopped)
        left.onpointercancel({ pointerId: 9 })
        press('.lok-toggle')
        run(() => snapshot.look === 0 && snapshot.pz > stopped, 1, 'recenter while moving')
        run(() => text().includes(say('Countless muktas', 'અનંત કોટિ મુક્ત')), 25, 'automatic arrival')
        assert.equal(snapshot.look, 0)
        assert(seen.has('revealing'))
        from('Loya 14', 'લોયા ૧૪')
        run(() => seen.has('dham'), 2, 'throne')
        assert.equal(saved.get('loks').at, 9)
        assert(snapshot.welcoming)
        press('.lok-cta')
        run(() => !snapshot.welcoming, 1, 'seated darshan after tapping closer')
        assert(text().includes(say('Harikrishna Maharaj sits', 'હરિકૃષ્ણ મહારાજ બિરાજે')))
        from('Bhaktachintamani 159', 'ભક્તચિંતામણિ ૧૫૯')
        const gifts = saved.get('loks').got
        // Leave and come back: the child carries on from Akshardham.
        game.unmount()
        assert.deepEqual([frames.length, Object.keys(listeners).length], [0, 0])
        await open()
        press('.lok-alt')
        run(() => snapshot.welcoming, 1, 'welcome on resuming Akshardham')
        press('.lok-cta')
        run(() => !snapshot.welcoming, 1, 'seated darshan on resume')
        assert(text().includes(say('Harikrishna Maharaj sits', 'હરિકૃષ્ણ મહારાજ બિરાજે')))
        assert.equal(saved.get('loks').got, gifts)
        press('.lok-cta')
        const picked = saved.get('loks').bag, sum = b => Object.values(b).reduce((a, n) => a + n, 0)
        assert(gifts > 0 && sum(picked) === gifts)
        for (let i = 0; i < 3; i++) {
            press('.lok-alt', i)
            assert.equal((text().match(/✓/g) || []).length, i + 1)
            run(() => seen.has(['phool', 'thal', 'aarti'][i]), 1, 'seva')
        }
        // Every collected flower is showered in the same mix, once, and the bucket empties.
        const count = () => page.querySelector('.lok-gifts').textContent + page.querySelector('.lok-gifts span').textContent
        run(() => snapshot.showerT === 1, 7, 'shower lands')
        assert.equal(JSON.stringify(snapshot.shower), JSON.stringify(picked))
        assert.equal(count(), say('0', '૦'))
        assert.equal(JSON.stringify([saved.get('loks').got, saved.get('loks').bag, saved.get('loks').gave]), JSON.stringify([0, {}, picked]))
        press('.lok-alt', 0)
        assert.equal(snapshot.showerT, 1, 'a second shower is not possible')
        assert.match(text(), /disabled>✓/)
        const host = page.querySelector('.lok-aarti')
        const dialog = host.querySelector('.sh-aarti')
        const audio = dialog.querySelector('audio')
        assert(dialog.open && audio.playing && host.innerHTML.includes('games/lok-yatra/art/aarti.webp'))
        assert(!host.innerHTML.includes('<canvas'))
        const offer = dialog.querySelector('.aarti-hold')
        offer.onclick({ detail: 1 })
        assert.equal(offer.attrs['aria-pressed'], true)
        offer.onclick({ detail: 1 })
        assert.equal(offer.attrs['aria-pressed'], false)
        const rested = clock + 2000
        run(() => clock > rested, 3, 'thali comes to rest')
        dialog.querySelector('.aarti-close').onclick()
        assert(!audio.playing && !dialog.open)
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
    // Golok's wheel can carry the ride back down, one stop at a time.
    ctx.lang = 0
    saved.set('loks', { at: 8, got: 1, ride: 'garud' })
    await open()
    press('.lok-alt')
    press('.lok-down')
    for (const name of ['Bhuma Purush', 'Shwetdwip', 'Vaikunth', 'Kshirsagar', 'Badrikashram', 'Mahapurush', 'Pradhan-Purush', 'Virat-Purush']) {
        run(() => snapshot.mode === 'stop' && box().innerHTML.includes('<h2>' + name), 30, 'down to ' + name)
        tap('.lok-alt')
        run(() => snapshot.mode === 'climb', 1, 'leave ' + name)
    }
    run(() => snapshot.alt === 6 && snapshot.mode === 'stop', 60, 'Golok back to Satyalok')
    assert(boxed())
    game.unmount()
    // The child can come back to a darshan another day, also one saved at its height before the newer stops.
    saved.set('loks', { at: 6.62, got: 1, ride: 'garud' })
    await open()
    assert(text().includes('Go on from Mahapurush'))
    press('.lok-alt')
    assert(box().innerHTML.includes('<h2>Mahapurush'))
    game.unmount()
    // Each journey tells the next story, then they start again. Skip flies straight on.
    for (const lang of [0, 1]) {
        ctx.lang = lang
        saved.set('lokStory', 0)
        const told = []
        for (let i = 0; i < 6; i++) {
            saved.set('loks', { at: 6, got: 1, ride: 'garud' })
            await open()
            press('.lok-alt')
            tap('.lok-cta')
            run(() => box().innerHTML.includes(say('Now watch', 'હવે ચાર યુગ')), 9, 'blink')
            tap('.lok-cta')
            tap('.lok-alt')
            run(() => box().innerHTML.includes(say('Hear a story', 'વાર્તા સાંભળીએ')), 10, 'yugs')
            tap('.lok-cta')
            told.push(box().innerHTML.match(/<h2>(.*?)<\/h2>/)[1])
            from('Bhagavatam', 'ભાગવત')
            // Changing language keeps the same story.
            page.querySelector('.lok-lang').onclick()
            page.querySelector('.lok-lang').onclick()
            assert(box().innerHTML.includes(told[i]))
            tap('.lok-skip')
            run(() => snapshot.mode === 'climb' && snapshot.alt > 6, 3, 'skip')
            game.unmount()
        }
        assert.equal(new Set(told).size, 5)
        assert.equal(told[5], told[0])
    }
    // Jump from the intro, mid-flight and from inside Golok.
    ctx.lang = 0
    saved.set('loks', { at: 2, got: 7, ride: 'rath' })
    await open()
    const dots = page.querySelector('.lok-rail').querySelectorAll('button')
    assert.deepEqual(dots.map(b => b.attrs['aria-label']), ['Golok', 'Bhuma Purush', 'Shwetdwip', 'Vaikunth', 'Kshirsagar', 'Badrikashram', 'Mahapurush', 'Pradhan-Purush', 'Virat-Purush', 'Satyalok', 'Taplok', 'Janlok', 'Maharlok', 'Swarglok', 'Bhuvarlok', 'Mrutyulok'])
    function jump(name) {
        const dot = dots.find(b => b.attrs['aria-label'] === name)
        dot.onclick()
        assert.equal(dot.attrs['aria-current'], 'location')
        assert((name === 'Golok' ? heading() : box().innerHTML).includes(name))
    }
    jump('Bhuvarlok')
    assert.equal(saved.get('loks').got, 7)
    assert.equal(saved.get('loks').ride, 'rath')
    tap('.lok-cta')
    run(() => snapshot.mode === 'climb' && snapshot.alt > 1, 7, 'leave Bhuvarlok')
    jump('Maharlok')
    key('keyup', ' ')
    for (const name of ['Janlok', 'Taplok', 'Satyalok', 'Virat-Purush', 'Mahapurush', 'Badrikashram', 'Kshirsagar', 'Swarglok', 'Shwetdwip', 'Pradhan-Purush', 'Bhuma Purush', 'Vaikunth', 'Golok']) jump(name)
    run(() => snapshot.zk === 1, 10, 'enter Golok after a jump')
    jump('Mrutyulok')
    run(() => snapshot.alt === 0 && snapshot.zk === 0 && snapshot.mode === 'stop', 2, 'back to Earth')
    game.unmount()

    // An older saved journey without a ride asks for one before going on.
    ctx.lang = 0
    saved.set('loks', { at: 6, got: 5 })
    await open()
    press('.lok-alt')
    assert(text().includes('Choose your ride'))
    press('.lok-alt', 0)
    press('.lok-cta')
    assert(box().innerHTML.includes('Satyalok') && saved.get('loks').ride === 'garud')
    game.unmount()
    ctx.lang = 1
    // A damaged saved place starts from the beginning.
    saved.set('loks', { at: 'x', got: -3 })
    await open()
    assert.equal(card().querySelectorAll('.lok-alt').length, 0)
    game.unmount()
    for (const what of ['stop', 'climb', 'path', 'dham', 'fall', 'window', 'choosing']) assert(seen.has(what), what)
    assert(sparkles > 10 && madeWith.length === disposed && madeWith.every(m => m === 'games/nitya-puja/japa-murti.webp'))
    // If the phone takes the graphics away, the child carries on from the last stop of this journey.
    ctx.lang = 0
    const lose = async () => {
        const main = element(), old = page
        page = element()
        Object.defineProperty(main, 'firstElementChild', { value: page })
        old.parentElement = main
        old.querySelector('canvas').lost()
        await new Promise(setImmediate)
        run(() => frames.length, 1, 'frames after a restart')
    }
    const later = () => (clock += 20000)
    saved.set('loks', { at: 6.733, got: 4, ride: 'rath' })
    await open()
    await lose()
    assert(text().includes('Go on from Vaikunth'), 'the start screen stays the start screen')
    press('.lok-alt')
    later()
    await lose()
    assert(box().innerHTML.includes('<h2>Vaikunth'))
    assert.deepEqual([saved.get('loks').got, saved.get('loks').ride], [4, 'rath'])
    tap('.lok-cta')
    run(() => snapshot.mode === 'climb' && snapshot.alt > 6.75, 7, 'leave Vaikunth')
    later()
    await lose()
    assert(box().innerHTML.includes('<h2>Vaikunth'), 'a flight goes back to its last stop')
    await lose()
    assert(text().includes('Go on from Vaikunth'), 'a second loss straight away shows the start')
    game.unmount()
    // A new journey that has only reached Earth does not jump to an older saved place.
    saved.set('loks', { at: 6, got: 4, ride: 'rath' })
    await open()
    press('.lok-cta')
    press('.lok-alt', 0)
    press('.lok-cta')
    later()
    await lose()
    assert(box().innerHTML.includes('<h2>Mrutyulok'))
    game.unmount()
    saved.set('loks', { at: 9, got: 4, ride: 'rath' })
    await open()
    press('.lok-alt')
    later()
    await lose()
    assert(text().includes('Countless muktas'))
    game.unmount()
    ctx.lang = 1
    // Reopening the game does not fill the bucket again, and the flowers stay at Maharaj's feet.
    ctx.lang = 0
    saved.set('loks', { at: 9, got: 0, bag: {}, gave: { lotus: 2, feather: 3 }, ride: 'rath' })
    await open()
    press('.lok-alt')
    press('.lok-cta')
    press('.lok-cta')
    assert.match(text(), /disabled>✓ Flowers</)
    run(() => snapshot.shower, 1, 'flowers still there')
    assert.deepEqual([snapshot.shower.lotus, snapshot.shower.feather, snapshot.showerT], [2, 3, 1])
    game.unmount()
    // An older journey has only a total, and an empty bucket has nothing to shower.
    saved.set('loks', { at: 9, got: 7, ride: 'rath' })
    await open()
    press('.lok-alt')
    press('.lok-cta')
    press('.lok-cta')
    assert(text().includes('Flowers · 7'))
    press('.lok-alt', 0)
    assert.equal(JSON.stringify(saved.get('loks').gave), JSON.stringify({ lotus: 2, feather: 3, 'yellow-flower': 1, hibiscus: 1 }))
    game.unmount()
    // A new journey starts with an empty bucket and can shower again.
    await open()
    press('.lok-cta')
    press('.lok-alt', 0)
    press('.lok-cta')
    run(() => snapshot.shower === null, 1, 'new journey')
    game.unmount()
    saved.set('loks', { at: 9, got: 0, ride: 'rath' })
    await open()
    press('.lok-alt')
    press('.lok-cta')
    press('.lok-cta')
    assert.match(text(), /disabled>Flowers</)
    press('.lok-alt', 0)
    assert(!saved.get('loks').gave)
    game.unmount()
    ctx.lang = 1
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

    assert.match(fs.readFileSync('games/lok-yatra/lok.css', 'utf8'), /\.sh-aarti::backdrop \{[^}]*[^-]backdrop-filter: none/, 'darshan stays clear during aarti')
    const offline = fs.readFileSync('sw.js', 'utf8'), shell = fs.readFileSync('index.html', 'utf8')
    for (const f of ['lok.js', 'lok.css', 'art.js', 'world.js', 'kit.js', 'space.js', 'dham.js', 'beyond.js', 'darshan.js', 'earth.webp', 'cover.webp']) assert(offline.includes(`'games/lok-yatra/${f}'`) && fs.existsSync('games/lok-yatra/' + f))
    const artwork = fs.readdirSync('games/lok-yatra/art').filter(name => name.endsWith('.webp'))
    for (const name of ['welcome', 'aarti', 'thaal', 'rose-red', 'rose-pink', 'rose-blush', 'mukta-front', 'mukta-turn', 'mukta-side', 'mukta', 'prayer', 'child', 'back', 'golok', 'carriage', 'spokes', 'maha-vishnu', 'bhuma-resting', 'nar-narayan', 'kshirsagar', 'vaikunth', 'sudarshan', 'horse', 'harikrishna', 'gold-wall', 'jewel-floor', 'gajra', 'sunburst', 'gopi-matki', 'gopi-kalash', 'gopi-manjira', 'gopi-phool', 'jay', 'vijay', 'lakshmiji', 'radhikaji']) assert(artwork.includes(name + '.webp'))
    for (const name of artwork) {
        const path = 'games/lok-yatra/art/' + name
        assert(offline.includes("'" + path + "'"), path + ' missing from offline cache')
        const file = fs.readFileSync(path)
        assert.equal(file.toString('ascii', 8, 12), 'WEBP')
        if (name === 'gold-wall.webp' || name === 'jewel-floor.webp') continue
        assert.equal(file.toString('ascii', 12, 16), 'VP8X')
        assert(file[20] & 16, path + ' needs transparency')
    }
    assert(offline.includes("'lib/three.module.min.js'") && fs.existsSync('lib/three.module.min.js'))
    assert(offline.includes("'games/nitya-puja/japa-murti.webp'") && shell.includes('games/lok-yatra/lok.js') && shell.includes('games/lok-yatra/lok.css'))
    console.log('Passed Akshar Udaan journey in both languages, murti, seva, saved place, leaving, no 3D and offline files')
}
play().catch(error => {
    console.error(error)
    process.exitCode = 1
})
