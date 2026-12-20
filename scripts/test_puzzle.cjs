const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const store = new Map()
let gu = false, target, cells
const ctx = vm.createContext({
    setSubnav:o=>ctx.subnav=o,
    get:(k,d)=>store.has(k)?structuredClone(store.get(k)):d,
    save:(k,v)=>store.set(k,structuredClone(v)),
    t:(en,local)=>gu?local:en, n:String, prevIcon:'‹', nextIcon:'›',
    shuffle:arr=>arr.slice().sort(()=>Math.random()-.5),
    URL, document:{baseURI:"https://example.org/kids/",elementFromPoint:()=>target}
})
for(const f of ['menu','puzzle'])vm.runInContext(fs.readFileSync('games/'+f+'.js','utf8'),ctx)
const puzzle=vm.runInContext('PicturePuzzle',ctx)
const button=dataset=>({dataset,style:{},classList:{toggle(){},add(){},remove(){}},setAttribute(k,v){this[k]=v},setPointerCapture(){}})
const sizes=[6,12,20].map(size=>button({size}))
const scenes=Array.from({length:6},(_,scene)=>button({scene}))
const board={...button(),querySelectorAll:()=>cells}
const nodes={'.puzzle-board':board}
const root={
    set innerHTML(html){
        assert.equal(ctx.subnav.back,'#play')
        const src = html.match(/<img class="puzzle-full" src="([^"]+)"/)[1]
        assert(fs.existsSync(src))
        assert(html.includes("url('https://example.org/kids/"+src+"')"))
        nodes['.puzzle-full'] = {src}
        cells=Array.from(html.matchAll(/data-piece="(\d+)"/g),m=>({...button({piece:m[1]}),parentElement:board}))
    },
    querySelectorAll:k=>k==='[data-size]'?sizes:k==='[data-piece]'?cells:scenes,
    querySelector:k=>nodes[k]??={}
}
puzzle.mount(root)
const click=i=>cells[i].onclick({detail:1})
const drag=(i,j)=>{
    const e={pointerId:1,isPrimary:true,button:0,clientX:0,clientY:0}
    target=cells[j]
    cells[i].onpointerdown(e)
    e.clientX=100
    cells[i].onpointermove(e)
    cells[i].onpointerup(e)
    click(i)
}
for(const [s,scene] of scenes.entries()){
    scene.onclick()
    for(const size of sizes){
        size.onclick()
        nodes['.puzzle-restart'].onclick()
        const count=size.dataset.size
        const key='puzzle-'+[108,57,111,2,103,6][s]+'-'+count
        const state=()=>store.get(key)
        assert.equal(cells.length,count)
        assert(cells.every(c=>!c.disabled))
        const preview=nodes['.puzzle-preview']
        const full = nodes['.puzzle-full']
        assert.equal(full.src, 'scenes/'+[108,57,111,2,103,6][s]+'.webp')
        assert.equal(full.hidden,true)
        const before = structuredClone(state())
        preview.onclick()
        assert.equal(full.hidden,false)
        assert(cells.every(c=>c.disabled))
        preview.onclick()
        assert.equal(full.hidden,true)
        assert.deepEqual(state(),before)
        drag(0,state().tiles.indexOf(0))
        assert.equal(state().moves,1)
        assert(cells[0].disabled)
        puzzle.unmount();gu=true;puzzle.mount(root)
        assert(cells[0].disabled)
        assert.match(nodes['.puzzle-moves'].textContent,/ચાલ 1/)
        gu=false
        for(let i=1;i<count;i++){
            const j=state().tiles.indexOf(i)
            if(i!==j){click(i);click(j)}
        }
        assert(cells.every(c=>c.disabled))
        assert.equal(nodes['.puzzle-full'].hidden,false)
        assert(state().tiles.every((v,i)=>v===i))
        assert(state().moves<count)
    }
}
nodes['.puzzle-preview'].onclick()
assert.equal(store.get('puzzle-choice').scene,0)
assert(cells.every(c=>!c.disabled))
console.log('Passed 18 puzzles, preview, drag, tap, locked pieces, resume, language switch and next picture')
