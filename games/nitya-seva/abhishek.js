const Abhishek = (() => {
    // Keep the offering when switching tabs or changing language in this page.
    let liquid, selected=0
    const flightMs=110
    // Sample earlier positions of the lip as the jet falls. The lower end
    // trails a moving vessel and keeps falling when the pour stops.
    function fallingStream(c,trail,color,water){
        const tip=trail[0]
        const last=trail.at(-1)
        const gradient=c.createLinearGradient(tip.x-5,0,tip.x+5,0)
        const stops=water ? ['#3759718c','#ffffffea','#b6deee66','#effcffcf','#68809299']
                          : [color.edge,color.light,color.body,color.body,color.edge]
        stops.forEach((shade,i)=>gradient.addColorStop(i/4,shade))
        let k=0
        for(let i=0;i<=40;i++){
            const f=i/40
            const age=tip.time-flightMs*f
            while(k<trail.length-1 && trail[k+1].time>=age)k++
            const a=trail[k], b=trail[k+1] || last
            const t=(a.time-age)/(a.time-b.time||1)
            const amount=a.flow+(b.flow-a.flow)*t
            if(amount<.01)continue
            const x=a.x+(b.x-a.x)*t
            const y=a.y+(b.y-a.y)*t
            const ripple=Math.sin(age*.039)+.43*Math.cos(age*.084)
            const r=(water?4.8:5.7)*amount*(1-.29*f+.06*ripple)
            const height=y-2+(107-y)*(.53*f+.47*f*f)
            c.fillStyle=gradient
            c.fillRect(x-r+.37*ripple,height,2*r,2.3)
            c.fillStyle=water?'#ffffff9c':'#ffffff60'
            c.fillRect(x-r*.55+.6*ripple,height,.8,1.9)
        }
    }
    function start(root,murti,scene,water=false) {
        const canvas=root.querySelector('canvas')
        const button=root.querySelector('[data-pour]')
        const reset=root.querySelector('[data-clean]')
        const c=canvas.getContext('2d')
        const base=document.createElement('canvas')
        base.width=canvas.width
        base.height=canvas.height
        const b=base.getContext('2d')
        b.setTransform(2,0,0,2,0,0)
        b.drawImage(scene,...SevaCatalog.groups.scene[2][0].crop,0,0,360,620)
        SevaVessels.basin(b)
        b.drawImage(murti,42.5,80,275,550)
        liquid ??= SevaMilk.create(murti)
        const pots=water ? [SevaVessels.pot(SevaWater.color.body,true)] : SevaMilk.colors.map(color=>SevaVessels.pot(color.body))
        const choices=root.querySelectorAll('[data-milk]')
        function select(index){
            selected=index
            choices.forEach((choice,i)=>choice.setAttribute('aria-pressed',i===index))
        }
        choices.forEach((choice,i)=>choice.onclick=()=>{select(i);wake()})
        select(selected)
        let tilt=0, aim=0, target=0, held=false, pointer=null, frame=0, last=0
        const trail=[]
        function render(now) {
            frame=0
            const dt=Math.min(.05,(now-last)/1000)
            last=now
            tilt=Math.min(1,Math.max(0,tilt+dt*(held?2.4:-2.9)))
            aim+=(target-aim)*(1-Math.exp(-dt*16))
            const eased=tilt*tilt*(3-2*tilt)
            const flow=Math.max(0,(eased-.6)/.4)
            const x=180+aim*9+Math.max(0,1-eased/.6)*28
            const y=13+eased*56
            c.setTransform(2,0,0,2,0,0)
            c.drawImage(base,0,0,360,620)
            const color=water ? SevaWater.color : SevaMilk.colors[selected]
            trail.unshift({x,y,aim,flow,color,time:now})
            while(trail.length>1 && trail.at(-2).time<=now-flightMs)trail.pop()
            const impact=trail.at(-1)
            const active=liquid.draw(c,dt,impact.flow,impact.aim,impact.color)
            const falling=trail.some(sample=>sample.flow>0)
            if(falling)fallingStream(c,trail,color,water)
            c.save()
            c.translate(x,y)
            c.rotate(-1.75*eased)
            c.drawImage(pots[water?0:selected],-14,-5.6,57.6,57.6)
            c.restore()
            if(held || tilt || falling || active) frame=requestAnimationFrame(render)
        }
        function wake(){
            if(!frame){
                last=performance.now()
                frame=requestAnimationFrame(render)
            }
        }
        function hold(value){
            held=value
            button.setAttribute('aria-pressed',value)
            if(!value) pointer=null
            wake()
        }
        function move(e){
            if(e.pointerId!==pointer)return
            const bounds=canvas.getBoundingClientRect()
            target=Math.max(-1,Math.min(1,((e.clientX-bounds.left)/bounds.width-.5)*4))
        }
        function release(e){
            if(e.pointerId===pointer) hold(false)
        }
        for(const el of [canvas,button]){
            el.onpointerdown=e=>{
                if(pointer!==null || e.button!==0)return
                pointer=e.pointerId
                el.setPointerCapture(pointer)
                target=0
                if(el===canvas)move(e)
                hold(true)
            }
            el.onpointermove=move
            el.onpointerup=el.onpointercancel=el.onlostpointercapture=release
            el.oncontextmenu=e=>e.preventDefault()
            el.onkeydown=e=>{
                if(e.key===' '||e.key==='Enter'){
                    e.preventDefault()
                    if(!e.repeat)hold(true)
                }
                if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='ArrowDown'){
                    e.preventDefault()
                    target=e.key==='ArrowDown'?0:e.key==='ArrowLeft'?-1:1
                }
            }
            el.onkeyup=e=>{if(e.key===' '||e.key==='Enter')hold(false)}
            el.onblur=()=>{if(pointer===null && held)hold(false)}
        }
        // Assistive technology can activate the control without pointer events.
        button.onclick=e=>{if(e.detail===0)hold(!held)}
        reset.onclick=()=>{
            hold(false)
            trail.length=0
            tilt=aim=target=0
            liquid=SevaMilk.create(murti)
        }
        function stop(){
            hold(false)
        }
        window.addEventListener('blur',stop)
        render(performance.now())
        return ()=>{
            window.removeEventListener('blur',stop)
            cancelAnimationFrame(frame)
        }
    }
    return {start}
})()
