const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const saved = new Map()
let timeout, gu = false
let subnav = null
const ctx = vm.createContext({
    setSubnav: o => subnav = o,
    t: (a,b) => gu ? b : a, n: String, prevIcon: '‹', nextIcon: '›', esc: String,
    shuffle: list => list.slice().reverse(),
    get: (k,d) => saved.get(k) ?? d,
    save: (k,v) => saved.set(k, structuredClone(v)),
    setTimeout: fn => timeout = fn, clearTimeout: () => timeout = null
})
for (const name of ['menu','memory']) vm.runInContext(fs.readFileSync('games/'+name+'.js','utf8'),ctx)
const memory = vm.runInContext('MemoryMatch',ctx)
function button(dataset){
    const classes = new Set()
    return {dataset, classes, setAttribute(k,v){this[k]=v}, classList:{
        toggle(k,on){if(on)classes.add(k);else classes.delete(k)},add:k=>classes.add(k)
    }}
}
const controls = [4,6,8].map(size=>button({size}))
const reset = {}, status = {}, stats = {}
let cards
const root = {
    set innerHTML(html){
        assert.equal(subnav.back,'#play')
        cards = Array.from(html.matchAll(/data-card="(\d+)"/g), m=>button({card:m[1]}))
    },
    querySelectorAll(k){return k==='[data-size]'?controls:cards},
    querySelector(k){return ({'.memory-reset':reset,'.memory-status':status,'.memory-stats':stats})[k] || cards[Number(k.match(/\d+/)[0])]}
}
memory.mount(root)
for (const control of controls) {
    control.onclick()
    const size = control.dataset.size, key = 'memory-'+size
    assert.equal(cards.length, 2*size)
    cards[0].onclick();cards[0].onclick()
    assert.equal(saved.get(key).turns,0)
    cards[1].onclick();cards[2].onclick()
    assert.equal(saved.get(key).turns,1)
    assert(!cards[2].classes.has('open'))
    timeout()
    assert(cards.every(c=>!c.classes.has('open')))
    cards[0].onclick();cards[size].onclick()
    memory.unmount();gu=true;memory.mount(root)
    assert(cards[0].classes.has('found'))
    assert.match(status.textContent,/જોડી/)
    for(let i=1;i<size;i++){cards[i].onclick();cards[i+size].onclick()}
    assert.equal(saved.get('memory-best-'+size),size+1)
    assert(cards.every(c=>c.classes.has('found')))
    reset.onclick()
    assert.equal(saved.get(key).turns,0)
    cards[0].onclick();cards[1].onclick();memory.unmount()
    assert.equal(timeout,null)
    gu=false;memory.mount(root)
}
for (const name of ['gems','quiz','memory']) { vm.runInContext('gameMenu("'+name+'")',ctx); assert.equal(subnav.back,'#play') }
vm.runInContext('gameMenu("quiz","Test")',ctx); assert.equal(subnav.back,'#quiz'); assert.equal(subnav.title,'Test')
console.log('Passed all memory sizes, matching, mismatch lock, restart, resume, language switching, bests and menus')
