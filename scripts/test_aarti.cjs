const fs=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const nodes=new Map(), melted=[]
function querySelector(key){
    if(!nodes.has(key))nodes.set(key,{
        querySelector,style:{setProperty(k,v){this[k]=v}},width:1080,height:1920,focus(){},
        getContext(){return {drawImage(...a){melted.push(a)},getImageData:()=>({data:[1,2,3,255]})}},setPointerCapture(){},
        setAttribute(k,v){this[k]=v},
        showModal(){this.open=true},
        close(){this.open=false;this.onclose?.()}
    })
    return nodes.get(key)
}
const events={}
const window={
    addEventListener(k,f){events[k]=f},removeEventListener(k){delete events[k]},
    matchMedia(){return {matches:false}}
}
let frame,painted=0,playing=false
const aarti=vm.runInNewContext(fs.readFileSync('games/nitya-seva/aarti.js','utf8')+';SevaAarti',{
    window,innerWidth:402,innerHeight:874,document:window,requestAnimationFrame(f){frame=f;return 1},cancelAnimationFrame(){frame=null}
})
const audio=querySelector('audio')
audio.play=async()=>{playing=true}
audio.pause=()=>{playing=false}
const dispose=aarti.bind({querySelector},()=>painted++)
const open=querySelector('.aarti-open').onclick
const hold=querySelector('.aarti-hold')
const stage=querySelector('.aarti-stage')
const plate=querySelector('.aarti-plate')
open()
assert(playing && painted===1)
// A tall phone gets the edge colours above and below, then the picture itself, and passes the colour on for the clock.
assert.equal(melted.length,3)
assert.equal(querySelector('.sh-aarti').style['--top'],'rgb(1,2,3)')
stage.onpointerdown({pointerId:4,button:0})
for(let i=1;i<=110;i++)frame(i*16)
assert(parseFloat(plate.style.top)<80)
assert(parseFloat(plate.style.left)<50)
stage.onpointercancel({pointerId:4})
for(let i=111;i<=180 && frame;i++)frame(i*16)
assert.equal(plate.style.top,'74%')
// Sample a complete turn including the initial lift and return. The forearms
// must extend below the portrait while both lateral edges stay inside it.
const css=fs.readFileSync('games/nitya-seva/wardrobe.css','utf8')
const width=Number(css.match(/\.aarti-plate\{[^}]*width:([\d.]+)%/)[1])
const image=fs.readFileSync('games/shangar/aarti.webp')
assert.equal(image.toString('ascii',12,16),'VP8X')
const height=width*9/16*(image.readUIntLE(27,3)+1)/(image.readUIntLE(24,3)+1)
function checkPosition(){
    const x=parseFloat(plate.style.left)
    const y=parseFloat(plate.style.top)
    assert(x-width/2>=0 && x+width/2<=100,'hands outside portrait')
    assert(y>=60 && y<=74,"keep the thali low and crop the forearms")
    assert(y+height*.44<100,"keep the grip visible")
    assert(y+height>101,'forearms end inside portrait')
}
stage.onpointerdown({pointerId:5,button:0})
for(let i=1;i<=320;i++){
    frame(i*16)
    checkPosition()
}
stage.onpointerup({pointerId:5})
for(let i=321;i<=370;i++){
    frame(i*16)
    checkPosition()
}

assert(playing)
hold.onkeydown({key:' ',preventDefault(){}})
assert(hold['aria-pressed'])
hold.onkeyup({key:' '})
assert(!hold['aria-pressed'])
querySelector('.aarti-close').onclick()
assert(!playing && !frame && audio.currentTime===0)
open()
window.hidden=true
events.visibilitychange()
assert(!playing)
open()
dispose()
assert(!playing && !Object.keys(events).length)
const worker=fs.readFileSync('sw.js','utf8')
const html=fs.readFileSync('games/nitya-seva/aarti.js','utf8')
for(const file of ['games/nitya-seva/aarti.mp3','games/shangar/aarti.webp']){
    assert(worker.includes(file) && html.includes(file) && fs.existsSync(file))
}
const read=vm.runInNewContext(worker.slice(worker.indexOf('async function aartiAudio'),worker.indexOf("self.addEventListener('fetch'"))+';aartiAudio',{Response})
;(async()=>{
    const bytes=fs.readFileSync('games/nitya-seva/aarti.mp3')
    const cache={match:async()=>new Response(bytes)}
    for(const [range,status] of [['bytes=0-1',206],['bytes=100-',206],['bytes=99999999-',416]]){
        const response=await read(cache,{headers:new Headers({range})},'track')
        assert.equal(response.status,status)
        if(status===206)assert.deepEqual(Buffer.from(await response.arrayBuffer()),range==='bytes=0-1'?bytes.subarray(0,2):bytes.subarray(100))
    }
    console.log('Passed Aarti hold, release, keyboard, playback cleanup and offline audio ranges')
})().catch(error=>{console.error(error);process.exitCode=1})
