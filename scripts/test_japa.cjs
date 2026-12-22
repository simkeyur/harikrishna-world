const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const saved = new Map([['puja',{step:7,counts:{7:30}}]])
let gu = false, dialog
function element() {
    const children = []
    return {
        hidden:false, focus(){}, children, clientWidth:390, clientHeight:250, offsetWidth:1,
        style:{setProperty(){}}, classList:{add(){},remove(){}}, setPointerCapture(){}, contains:el=>el==='mala',
        append(child){children.push(child); child.remove = () => children.splice(children.indexOf(child),1)},
        get childElementCount(){return children.length},
        get firstChild(){return children[0]}
    }
}
let now = new Date(2026,11,21,23,59,59), midnight
class LocalDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now.getTime()])) }
}
const badge = {}
const frames = []
const settle = () => {while (frames.length) frames.shift()(0)}
const events = {}
const document = {
    addEventListener(name,fn){events[name]=fn},
    elementFromPoint:()=>'mala',
    querySelectorAll(){return [{querySelector:()=>badge,setAttribute(){}}]},
    body:{append(el){dialog=el}},
    createElement(tag) {
        if (tag !== 'dialog') return element()
        const elements = new Map([['.japa-confirm',{...element(),hidden:true}]])
        const beads = Array.from({length:15},() => ({style:{}}))
        return {
            setAttribute(){}, showModal(){this.open=true}, close(){this.open=false;this.onclose()}, remove(){},
            querySelector(s){if (!elements.has(s)) elements.set(s,element());return elements.get(s)},
            querySelectorAll(){return beads}
        }
    }
}
const pulses = [], device = {}
const japa = vm.runInNewContext(fs.readFileSync('games/nitya-puja/japa.js','utf8')+'\nJapa',{
    window:document,Date:LocalDate,clearTimeout(){},setTimeout(fn,ms){midnight={fn,ms}},
    ResizeObserver:class{observe(){} disconnect(){}},matchMedia:()=>({matches:true}),navigator:device,
    requestAnimationFrame(fn){frames.push(fn);return frames.length},cancelAnimationFrame(){frames.length=0},
    document,svg:String,t:(en,g)=>gu?g:en,n:String,
    get:(k,d)=>saved.get(k)??d,save:(k,v)=>saved.set(k,v)
})
const tap = japa => dialog.onclick({detail:0,stopPropagation(){},target:{closest:()=>({dataset:{japa}})}})
// Drag a finger through the given points, then lift it.
function swipe(...points) {
    const screen = dialog.querySelector('.japa-screen')
    const event = ([clientX,clientY],type) => ({type,pointerId:1,button:0,clientX,clientY,target:{closest:()=>null}})
    screen.onpointerdown(event(points[0]))
    for (const point of points.slice(1)) screen.onpointermove(event(point))
    screen.onpointerup(event(points.at(-1),'pointerup'))
}
function check(total) {
    const filled = total && (total%108||108)
    assert.equal(dialog.querySelector('.japa-value b').textContent,String(filled))
    assert.equal(dialog.querySelector('[data-malas]').textContent,String(Math.floor(total/108)))
    assert.equal(dialog.querySelector('[data-total]').textContent,String(total))
    assert.equal(badge.textContent,String(Math.floor(total/108)))
    settle()
    const big = dialog.querySelectorAll().filter(bead=>bead.style.transform.includes('scale(1.320)'))
    assert.equal(big.length,1,'one bead rests at the bottom')
    assert.equal(big[0].className,total?'japa-bead done':'japa-bead meru')
}
for (gu of [false,true]) {
    if (gu) device.vibrate = pattern => pulses.push(pattern)
    assert.match(japa.shortcut(),gu?/જપ ગણતરી/:/Japa counter/)
    japa.open()
    assert.equal(dialog.open,true)
    assert.equal((dialog.innerHTML.match(/japa-bead/g)||[]).length,15)
    check(0)
    for(let i=1;i<=217;i++) {tap('add');check(i)}
    if (gu) {
        assert.equal(pulses.length,217)
        assert.deepEqual([...pulses[107]],[40,60,40,60,120])
        pulses.length = 0
    }
    const echoes=dialog.querySelector('.japa-echoes')
    assert.equal(echoes.childElementCount,6)
    assert.equal(echoes.firstChild.textContent,'स्वामिनारायण')
    echoes.firstChild.onanimationend()
    assert.equal(echoes.childElementCount,5)
    tap('undo');check(216)
    swipe([300,600],[250,600]);check(217)
    swipe([300,600],[200,600],[100,600],[10,600]);check(218)
    swipe([200,300],[200,380]);check(219)
    swipe([100,600],[180,600]);check(218)
    swipe([300,600],[280,600]);check(218)
    swipe([200,380],[200,300]);check(219)
    swipe([200,600]);check(220)
    if (gu) assert.deepEqual(pulses,[16,25,25,25,16,25,25])
    tap('undo');tap('undo');tap('undo');tap('undo');check(216)
    tap('close');assert.equal(dialog.open,false)
    japa.open();check(216)
    tap('undo');check(215)
    tap('reset');tap('cancel');check(215)
    tap('reset');tap('clear');check(0)
    japa.close()
    assert.deepEqual(saved.get('puja'),{step:7,counts:{7:30}})
}
console.log('Japa passed in both languages, including mala boundaries, undo, resume, reset and independent storage')

saved.set('japa-count', 215)
japa.open()
check(215)
tap('add');check(216)
assert.equal(midnight.ms,1020)
now=new Date(2026,11,22,0,0,0)
midnight.fn()
check(0)
tap('add');check(1)
japa.close()
now=new Date(2026,11,23,8,0)
events.visibilitychange()
japa.open();check(0)
for(let i=0;i<108;i++) tap('add')
check(108)
now=new Date(2026,11,24,0,0)
tap('add');check(1)
japa.close()
console.log('Daily badge, migration, midnight rollover and wake-up passed')
