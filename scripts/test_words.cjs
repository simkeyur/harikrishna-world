const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const saved = new Map()
let gu = false, board, list, controls, status, hint, next, restart, focused
const ctx = vm.createContext({
    t:(en,g) => gu ? g : en, n:String, esc:String, prevIcon:'‹', nextIcon:'›', svg:String, art:String,
    get:(key,d) => structuredClone(saved.get(key) ?? d),
    save:(key,v) => saved.set(key,structuredClone(v)),
    document:{elementFromPoint:i => board.children[i]},
    shuffle:items => {
        const a = items.slice()
        for (let i = a.length-1; i > 0; i--) {
            const j = Math.floor(Math.random()*(i+1))
            ;[a[i],a[j]] = [a[j],a[i]]
        }
        return a
    }
})
for (const file of ['menu','words']) vm.runInContext(fs.readFileSync('games/'+file+'.js','utf8'),ctx)
const game = vm.runInContext('WordHunt',ctx)
function button(i) {
    const classes = new Set()
    return {classes,parentElement:board,dataset:{cell:i},focus(){focused=i},setAttribute(k,v){this[k]=v},
        classList:{add:k=>classes.add(k),toggle:(k,on)=>on ? classes.add(k) : classes.delete(k)}}
}
const root = {
    set innerHTML(html) {
        controls = [{},{},{}]
        board = {setPointerCapture(){}}
        board.children = Array.from(html.matchAll(/data-cell="(\d+)"/g),match=>button(+match[1]))
        list = {children:Array.from({length:5},(_,i)=>button(i))}
        status = {}
        hint = {}
        next = {hidden:true}
        restart = {}
    },
    querySelectorAll:()=>controls,
    querySelector:s=>({'.hunt-board':board,'.hunt-list':list,'.hunt-head b':{},'.hunt p':status,
        '.hunt-hint':hint,'.hunt-next':next,'.hunt-restart':restart})[s]
}
const keyboard = i => board.onclick({target:board.children[i],detail:0})
function drag(a,b) {
    board.onpointerdown({target:board.children[a],button:0,isPrimary:true,pointerId:1})
    board.onpointermove({clientX:b,pointerId:1})
    board.onpointerup({clientX:b,pointerId:1})
    board.onlostpointercapture()
}
const targets = [
    ['PUJA','MALA','AARTI','MURTI','DIYA'],['PAGH','MUKUT','HAAR','DHOTI','KUNDAL'],['SEVA','BHAJAN','KIRTAN','DARSHAN','SATSANG'],
    ['પૂજા','માળા','આરતી','મૂર્તિ','દીવો'],['પાઘ','મુગટ','હાર','ધોતી','કુંડળ'],['સેવા','ભજન','કીર્તન','દર્શન','સત્સંગ']
]
const links = html => [...html.matchAll(/href="#([\w/]+)"/g)].map(m=>m[1])
for (gu of [false,true]) {
    for (const carousel of [false,true]) {
        const html = vm.runInContext('gameCards('+carousel+')',ctx)
        assert.deepEqual(links(html),['loks','gems','words','memory','puzzle'])
        assert.match(html,gu ? /શબ્દ શોધીએ/ : /Word Hunt/)
    }
    const kram = vm.runInContext("gameCards(false,'nitya-kram')",ctx)
    assert.deepEqual(links(kram),['shangar/abhishek','puja','kirtans'])
    assert.match(kram,gu ? /નિત્ય સેવા/ : /Nitya Seva/)
    assert.match(kram,gu ? /નિત્ય પૂજા/ : /Nitya Puja/)
    assert.match(kram,gu ? /કીર્તન/ : /Kirtans/)
    game.mount(root)
    for (let level=0;level<3;level++) {
        controls[level].onclick()
        const key = 'words-'+(gu?'gu-':'en-')+level
        const words = targets[level+(gu?3:0)]
        for (let trial=0;trial<100;trial++) {
            restart.onclick()
            const {paths,cells} = saved.get(key)
            assert.equal(board.children.length,49)
            assert.equal(paths.length,5)
            paths.forEach((path,id)=>{
                assert.equal(path.map(i=>cells[i]).join(''),words[id])
                const dx = path[1]%7-path[0]%7, dy = Math.floor(path[1]/7)-Math.floor(path[0]/7)
                assert([[1,0],[0,1],[1,1],[-1,1]].slice(0,2+level).some(([x,y])=>x===dx && y===dy))
                path.forEach((i,j)=>{
                    assert.equal(i%7,path[0]%7+j*dx)
                    assert.equal(Math.floor(i/7),Math.floor(path[0]/7)+j*dy)
                })
            })
        }
        const round = saved.get(key)
        drag(0,9)
        assert.equal(saved.get(key).found.length,0)
        board.onkeydown({key:'ArrowRight',preventDefault(){}})
        assert.equal(focused,1)
        keyboard(1)
        board.onkeydown({key:'Escape'})
        assert(!board.children.some(b=>b.classes.has('selected')))
        hint.onclick()
        assert.equal(board.children.filter(b=>b.classes.has('clue')).length,1)
        hint.onclick()
        assert(round.paths[0].every(i=>board.children[i].classes.has('clue')))
        round.paths.forEach((path,id)=>{
            const a = path[0], b = path.at(-1)
            if (id%2) {keyboard(b); keyboard(a)}
            else drag(a,b)
            assert.equal(saved.get(key).found.length,id+1)
            if (!id) {
                drag(a,b)
                game.mount(root)
                assert.deepEqual(saved.get(key).cells,round.cells)
                assert.equal(saved.get(key).found.length,1)
                assert(list.children[0].classes.has('found'))
            }
        })
        assert(!next.hidden && hint.hidden)
        assert.match(status.textContent,gu ? /શાબાશ/ : /Wonderful/)
        next.onclick()
        assert.equal(saved.get('words-theme'),(level+1)%3)
    }
}
saved.get('words-gu-0').paths[0]=[0,48]
game.mount(root)
assert.equal(saved.get('words-gu-0').found.length,0)
assert.equal(saved.get('words-en-0').found.length,5)
console.log('Passed 600 Word Hunt boards, both game lists, input, hints, completion, resume and invalid save recovery')
