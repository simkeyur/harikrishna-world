const fs=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
let now=0, frame, blur, drops=0, lowest=0, angle=0
const noop=()=>{}
const gradient=()=>({addColorStop:noop})
const coating=new Set()
const paint={
    clearRect:noop,setTransform:noop,drawImage:noop,save:noop,restore:noop,translate:noop,
    beginPath:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop,scale:noop,
    fill:noop,stroke:noop,fillRect:noop,clip:noop,rect:noop,createLinearGradient:gradient,
    rotate:a=>{angle=a},
    ellipse(x,y,w,h){
        assert([x,y,w,h].every(Number.isFinite))
        if(y>150 && y<440 && Math.abs(x-138)<55)coating.add(this.fillStyle)
        lowest=Math.max(lowest,y)
        if(y>250 && Math.abs(x-138)>60 && y<470)drops++
    }
}
const element=()=>({getContext:()=>paint,setPointerCapture:noop,
    setAttribute(k,v){this[k]=v},getBoundingClientRect:()=>({left:0,width:360})})
const canvas=element(),pour=element(),reset=element()
const ctx=vm.createContext({
    Path2D:class{rect(){}},document:{createElement:element},performance:{now:()=>now},
    window:{addEventListener:(k,f)=>blur=f,removeEventListener:()=>blur=null},
    requestAnimationFrame:f=>{assert(!frame);frame=f;return 1},
    cancelAnimationFrame:()=>frame=null
})
for(const file of ['catalog','vessels','water','milk','abhishek']){
    vm.runInContext(fs.readFileSync('games/nitya-seva/'+file+'.js','utf8'),ctx)
}
const options=[element(),element(),element()]
const stop=vm.runInContext('Abhishek',ctx).start({
    querySelectorAll:()=>options,
    querySelector:s=>({'canvas':canvas,'[data-pour]':pour,'[data-clean]':reset})[s]
},{},{})
function advance(n){
    while(frame && n--){
        const callback=frame
        frame=null
        callback(now+=1000/30)
    }
}
assert(!frame)
lowest=0
canvas.onpointerdown({button:0,pointerId:1,clientX:180})
advance(10)
assert.equal(lowest,0,'the first stream is still falling from the kalash')
advance(6)
assert(angle< -1.5 && lowest>25 && lowest<150)
canvas.onpointermove({pointerId:1,clientX:340})
canvas.onpointerup({pointerId:2})
assert.equal(pour['aria-pressed'],true)
advance(82)
assert(lowest>500 && drops>0)
canvas.onpointercancel({pointerId:1})
advance(15)
assert.equal(angle===0,true)
assert(frame,'milk continues to drain after release')
advance(130)
assert(!frame)
const shades=vm.runInContext('SevaMilk.colors',ctx)
for(const i of [1,2]){
    coating.clear()
    options[i].onclick()
    advance(1)
    assert.equal(options[i]['aria-pressed'],true)
    assert.deepEqual([...coating],[shades[i-1].body],'selection preserves previous milk')
    pour.onpointerdown({pointerId:4,button:0})
    advance(35)
    pour.onpointerup({pointerId:4})
    advance(150)
    assert(!frame)
    coating.clear()
    options[i].onclick()
    advance(1)
    assert.deepEqual([...coating],[shades[i].body],'new coating stays after draining')
}
pour.onkeydown({key:' ',preventDefault:noop})
advance(22)
assert(angle< -1)
blur()
assert.equal(pour['aria-pressed'],false)
coating.clear()
reset.onclick()
advance(1)
assert.equal(coating.size,0)
assert(!frame)
pour.onpointerdown({button:0,pointerId:3})
advance(20)
stop()
assert(!frame && !blur)
// Verify the shared fluid state after the animation has stopped. A dry
// frame must retain every unwashed side even when the mode changes.
const water=vm.runInContext('SevaWater.color',ctx)
const fluid=vm.runInContext('SevaMilk.create()',ctx)
const sides=new Set()
const probe={...paint,ellipse(x,y){
    if(y>25 && y<490 && shades.some(color=>color.body===this.fillStyle)){
        sides.add(x<138?'left':'right')
    }
}}
function offer(color,aim,frames){
    for(let i=0;i<frames;i++)fluid.draw(probe,1/30,1,aim,color)
    for(let i=0;i<180;i++){
        sides.clear()
        if(!fluid.draw(probe,1/30,0,0,color))return
    }
    assert.fail('animation never settled')
}
for(const shade of shades){
    offer(shade,0,45)
    offer(water,0,0)
    assert.equal(sides.size,2,'choosing Jal preserves milk')
    offer(water,0,5)
    assert.equal(sides.size,2,'short rinse only dilutes')
    offer(water,-1,36)
    assert.deepEqual([...sides],['right'],'rinse follows the selected side')
    offer(water,0,36)
    assert.equal(sides.size,0,'centered rinse clears both sides')
}
console.log('Passed directional Jal rinses, dilution, switching back to milk')
console.log('Passed color selection, retained coating, pouring, travel time, droplets, cancellation, keyboard, reset and cleanup')
