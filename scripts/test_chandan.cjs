const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
let pending, draws=0, dabs=0, clusters=0
const noop=()=>{}
const pixels=new Uint8ClampedArray(550*1100*4)
for(let i=0;i<pixels.length;i+=4)pixels.set([240,182,93,255],i)
// Transparent background and a red marking on the mock gold surface.
pixels.set([0,0,0,0],0)
pixels.set([224,16,18,255],4*(300*550+180))
const brush={
    getImageData:()=>({data:pixels}),putImageData:noop,
    beginPath:noop,ellipse:noop,fill:noop,stroke:noop,moveTo:noop,bezierCurveTo(...coords){assert(coords.every(Number.isFinite))},clearRect:noop,drawImage(src){if(src.height===380)clusters++},
    clip:noop,createLinearGradient:()=>({addColorStop:noop}),
    createRadialGradient(){dabs++;return {addColorStop:noop}},
    fillRect:noop
}
const ctx=vm.createContext({
    Path2D:class{},SevaCatalog:{groups:{scene:[0,0,[{crop:[0,0,529,941]}]]}},
    document:{createElement:()=>({getContext(){return {...brush,canvas:this}}})},
    requestAnimationFrame:f=>{pending=f;return 1},cancelAnimationFrame:()=>pending=null
})
vm.runInContext(fs.readFileSync('games/nitya-seva/chandan.js','utf8'),ctx)
const game=vm.runInContext('SevaChandan',ctx)
const canvas={width:630,height:1120,getContext:()=>brush,setPointerCapture:noop,
    getBoundingClientRect:()=>({left:10,top:30,width:315,height:560})}
const tools=['lep','dots'].map(brush=>({dataset:{brush},setAttribute(k,v){this[k]=v}}))
const undo={},clear={},full={},kesar={},archa={setAttribute(k,v){this[k]=v}}
const root={querySelectorAll:()=>tools,querySelector:s=>({
    canvas,'[data-archa]':archa,'[data-kesar]':kesar,'[data-undo]':undo,'[data-clear]':clear,'[data-full]':full
})[s]}
const mount=()=>game.start(root,{}, {})
const event=(x,y)=>({pointerId:1,button:0,clientX:10+(x+40)/2,clientY:30+(y+10)/2})
function touch(x,y,end){
    canvas.onpointerdown(event(x,y))
    if(end)canvas.onpointermove(event(...end))
    canvas.onpointerup(event(x,y))
    if(pending){const callback=pending;pending=null;callback()}
}
let stop=mount()
assert(undo.disabled && clear.disabled)
archa.onclick()
assert(archa['aria-pressed'])
const marked=game.snapshot()
assert(game.valid(marked))
archa.onclick()
assert.equal(game.snapshot(),undefined)
undo.onclick()
assert.equal(game.snapshot(),marked)
touch(247,120)
assert(!archa['aria-pressed'])
undo.onclick()
assert(archa['aria-pressed'])
clusters=0
kesar.onclick()
assert.equal(clusters,3,'Archa preserves cheek and chest strands')
clear.onclick()
assert(!archa['aria-pressed'])
undo.onclick()
assert(archa['aria-pressed'] && kesar.disabled)
undo.onclick()
undo.onclick()
assert(undo.disabled)
clusters=0
touch(0,0)
touch(180,300)
assert(undo.disabled,'transparent and red pixels reject new strokes')
touch(233,187)
assert.equal(clusters,1,'one cheek receives one cluster')
touch(233,187)
undo.onclick()
assert(undo.disabled,'repeat taps do not stack duplicate strands')
clusters=0
for(const point of [[247,120],[300,120],[235,190],[310,190]])touch(...point)
assert(!kesar.disabled,'shoulders and chest can still be covered')
kesar.onclick()
assert(kesar.disabled)
clear.onclick()
assert(!kesar.disabled)
undo.onclick()
assert(kesar.disabled,'undo clear restores all strands')
undo.onclick()
assert(!kesar.disabled,'undo whole application retains tapped regions')
for(let i=0;i<4;i++)undo.onclick()
clusters=0
full.onclick()
assert.equal(clusters,0,'full lep leaves the face untouched')
kesar.onclick()
assert.equal(clusters,5)
assert(full.disabled && kesar.disabled)
undo.onclick()
assert(full.disabled && !kesar.disabled)
undo.onclick()
touch(180,310,[235,360])
assert(dabs>5 && !undo.disabled,'interpolate fast strokes')
const before=dabs
tools[1].onclick()
touch(320,850)
assert.equal(dabs,before+1)
stop()
stop=mount()
assert.equal(tools[1]['aria-pressed'],true)
assert(!clear.disabled)
const target={drawImage:()=>draws++}
game.draw(target,0,0,100,200)
assert.equal(draws,1,'paste remains available to the wardrobe')
full.onclick()
assert(full.disabled)
clear.onclick()
assert(clear.disabled)
undo.onclick()
assert(full.disabled,'undo clear restores full lep')
for(let i=0;i<3;i++)undo.onclick()
assert(undo.disabled)
game.draw(target,0,0,100,200)
assert.equal(draws,1,'undoing everything leaves the base unchanged')
canvas.onpointerdown(event(190,310))
stop()
assert(!pending)
const snapshot=game.snapshot()
assert(game.valid(snapshot))
assert(!game.valid('[{"kind":"dots","points":[[42,900,-1,1]]}]'))
assert(!game.valid('[{"kind":"kesar","indices":[7]}]'))
const k=JSON.stringify([{kind:'full'},{kind:'archa'},{kind:'kesar',indices:[1,3]}])
const preview={canvas:{width:108},drawImage:noop}
game.drawSaved(preview,{},k,0,0,108,192)
assert.equal(game.snapshot(),snapshot,'preview does not overwrite active offering')
const close=game.start(root,{}, {}, k)
assert.equal(game.snapshot(),k)
assert(archa['aria-pressed'])
assert(full.disabled)
close()
console.log('Passed Archa, Chandan masking, strokes, dots, full lep, clear, undo, remount and cleanup')
