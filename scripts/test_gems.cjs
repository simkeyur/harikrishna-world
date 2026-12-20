const assert=require('node:assert/strict')
const Gems=require('../games/gems-engine.js')
let seed=7216
const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
let wins=0,turns=0
for(let level=0;level<10;level++)for(let game=0;game<40;game++){
 const e=new Gems(level,random)
 assert.equal(e.groups().length,0);assert(e.hint())
 const original=JSON.stringify(e.board),moves=e.moves
 assert.equal(e.swap(6,7).valid,false);assert.equal(e.moves,moves);assert.equal(JSON.stringify(e.board),original)
 // Every suggested move must resolve to a stable, playable board or a finished round.
 while(e.status()==='playing'){
  const [a,b]=e.hint(),before=e.moves,response=e.swap(a,b)
  assert(response.valid);assert.equal(e.moves,before-1);assert.equal(e.board.length,49);assert.equal(e.groups().length,0)
  assert(e.board.every(t=>t&&t.type>=-1&&t.type<=4));assert(e.status()!=='playing'||e.hint())
  assert(response.frames.every(f=>f.board.length===49&&f.board.every(Boolean)));turns++
 }
 if(e.won())wins++
 const score=e.score;assert.equal(e.swap(0,1).valid,false);assert.equal(e.score,score)
}
// A rainbow swap collects every tile of the selected color.
const rainbow=new Gems(0,random);rainbow.board[0]={type:-1,special:'rainbow'}
const wanted=rainbow.board[1].type,targets=rainbow.board.flatMap((t,i)=>t.type===wanted?[i]:[])
const rainbowTurn=rainbow.swap(0,1)
assert(rainbowTurn.valid);assert(rainbowTurn.frames[0].clear.includes(0));assert(rainbow.collected[wanted]>=targets.length)
// Two rainbow gems clear the whole board.
const pair=new Gems(0,random);pair.board[0]=pair.board[1]={type:-1,special:'rainbow'}
assert.equal(pair.swap(0,1).frames[0].clear.length,49)
// Construct a four-match and a five-match to verify special creation.
for(const size of [4,5]){
 const e=new Gems(0,random)
 e.board.forEach((tile,i)=>{tile.type=(i%7+Math.floor(i/7)*2)%5;tile.special=''})
 for(let i=0;i<size;i++)e.board[i]={type:0,special:''}
 e.board[2]={type:1,special:''};e.board[9]={type:0,special:''}
 const r=e.swap(2,9)
 assert(r.valid)
 const special=r.frames[1].board.find(t=>t.special===(size===5?'rainbow':'row'))
 assert(special,'special created for '+size)
}
console.log(`Passed 400 complete rounds, ${turns} valid turns, rainbow and special creation. Hint-only play won ${wins}/400 rounds.`)

// Exercise the game UI's event handlers and persistence without a browser.
const vm=require('node:vm'),fs=require('node:fs')
class Element {
 constructor(){this.content='';this.nodes=new Map();this.style={};this.classList={add(){},remove(){}};this.isConnected=true}
 set innerHTML(value){this.content=value;this.nodes.clear()}
 get innerHTML(){return this.content}
 querySelector(selector){if(!this.nodes.has(selector))this.nodes.set(selector,new Element());return this.nodes.get(selector)}
 querySelectorAll(selector){return []}
 setAttribute(){}
 focus(){}
 setPointerCapture(){}
 showModal(){this.open=true}
 close(){this.onclose?.()}
 remove(){this.isConnected=false}
}
function ui(saved={}){
 const local=structuredClone(saved),root=new Element(),dialogs=[]
 const context=vm.createContext({console,GemsEngine:Gems,setTimeout,clearTimeout,document:{querySelector:()=>null,createElement:()=>new Element(),body:{append:d=>dialogs.push(d)}},matchMedia:()=>({matches:true}),window:{}})
 // Evaluate before app helpers, matching the HTML's script loading order.
 vm.runInContext(fs.readFileSync('games/menu.js','utf8'),context)
 vm.runInContext(fs.readFileSync('games/gems.js','utf8'),context)
 Object.assign(context,{setSubnav:o=>context.subnav=o,root,get:(k,d)=>local[k]??d,save:(k,v)=>local[k]=structuredClone(v),t:(a,b)=>context.language?b:a,n:i=>i,prevIcon:'←',nextIcon:'→',language:0})
 vm.runInContext('HarikrishaGems.mount(root)',context)
 return {local,root,context,dialogs,run:code=>vm.runInContext(code,context)}
}
;(async()=>{
 const game=ui()
 assert.equal(game.context.subnav.title,'Harikrishna Gems')
 assert.equal((game.root.querySelector('.gems-board').innerHTML.match(/data-cell=/g)||[]).length,49)
 const restoredEngine=new Gems(0,random)
 const invalid=(()=>{for(let i=0;i<48;i++)if(restoredEngine.adjacent(i,i+1)&&!restoredEngine.swap(i,i+1).valid)return[i,i+1]})()
 const data={level:0,board:restoredEngine.board,moves:22,score:0,collected:[0,0,0,0,0]}
 const current=ui({'gems-session':data})
 const click=i=>current.root.querySelector('.gems-board').onclick({target:{closest:()=>({dataset:{cell:i}})}})
 click(invalid[0]);click(invalid[1])
 assert.equal(current.local['gems-session'].moves,22)
 const pair=restoredEngine.hint();click(pair[0]);click(pair[1])
 assert.equal(current.local['gems-session'].moves,21)
 await new Promise(r=>setTimeout(r,50))
 assert(current.local['gems-session'].score>0)
 const resumed=ui(current.local)
 assert.match(resumed.root.innerHTML,/>21<\/b>/)
 assert.equal(resumed.root.querySelector('.gems-board').innerHTML,current.root.querySelector('.gems-board').innerHTML)
 resumed.context.language=1;resumed.run('HarikrishaGems.unmount();HarikrishaGems.mount(root)')
 assert.match(resumed.root.innerHTML,/ચાલ બાકી/)
 const bad=ui({'gems-session':{...data,board:[null]}})
 assert.equal((bad.root.querySelector('.gems-board').innerHTML.match(/data-cell=/g)||[]).length,49)
 const won=ui({'gems-session':{...data,collected:[100,100,100,100,100]}})
 assert.equal(won.local['gems-progress'].stars[0],3)
 assert(won.dialogs.at(-1).open)
 for(const g of [game,current,resumed,bad,won])g.run('HarikrishaGems.unmount()')
 console.log('Passed UI startup, 49 tiles, invalid swaps, saved turns, resume, Gujarati, corrupt-save recovery and star awards.')
})().catch(err=>{console.error(err);process.exitCode=1})
