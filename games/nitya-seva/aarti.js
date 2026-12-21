// The thali moves independently of the still portrait, keeping the deep upright.
const SevaAarti=(()=>{
    function bind(root,paint){
        const dialog=root.querySelector('.sh-aarti')
        const stage=dialog.querySelector('.aarti-stage')
        const plate=dialog.querySelector('.aarti-plate')
        const hold=dialog.querySelector('.aarti-hold')
        const audio=dialog.querySelector('audio')
        const close=dialog.querySelector('.aarti-close')
        const status=dialog.querySelector('[role=status]')
        const restingTop=74
        let frame=0,source=null,last=0,angle=0,lift=0,session=0
        function move(time){
            const dt=last?Math.min(.06,(time-last)/1000):0
            last=time
            lift=Math.max(0,Math.min(1,lift+dt*(source===null?-1.7:1.25)))
            const blend=lift*lift*(3-2*lift)
            angle+=dt*blend*2*Math.PI/3.8
            const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
            const x=-Math.sin(angle)*blend*(reduced?3:12)
            const y=blend*((reduced?-4:-8.5)+(reduced?1:5.5)*Math.cos(angle))
            plate.style.left=(50+x)+'%'
            plate.style.top=(restingTop+y)+'%'
            if(source!==null || lift)frame=requestAnimationFrame(move)
            else frame=angle=last=0
        }
        function release(){
            source=null
            hold.setAttribute('aria-pressed',false)
        }
        function begin(id){
            if(source!==null || !dialog.open)return
            source=id
            hold.setAttribute('aria-pressed',true)
            if(!frame)frame=requestAnimationFrame(move)
        }
        for(const target of [stage,hold]){
            target.onpointerdown=e=>{
                if(e.button!==0 || source!==null)return
                target.setPointerCapture(e.pointerId)
                begin(e.pointerId)
            }
            target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
                if(source===e.pointerId)release()
            }
            target.oncontextmenu=e=>e.preventDefault()
        }
        hold.onkeydown=e=>{
            if(e.key===' '||e.key==='Enter'){
                e.preventDefault()
                if(!e.repeat)begin(e.key)
            }
        }
        hold.onkeyup=e=>{if(source===e.key)release()}
        hold.onblur=()=>{if(typeof source==='string')release()}
        hold.onclick=e=>{
            if(e.detail===0)source===null?begin('toggle'):release()
        }
        function stop(){
            session++
            release()
            cancelAnimationFrame(frame)
            frame=last=angle=lift=0
            plate.style.left='50%'
            plate.style.top=restingTop+'%'
            audio.pause()
            audio.currentTime=0
            window.removeEventListener('blur',release)
            document.removeEventListener('visibilitychange',visibility)
        }
        function visibility(){
            if(document.hidden)dialog.close()
        }
        dialog.onclose=()=>{if(!dialog.open)stop()}
        close.onclick=()=>dialog.close()
        root.querySelector('.aarti-open').onclick=()=>{
            const token=++session
            paint(dialog.querySelector('canvas'))
            status.textContent=''
            dialog.showModal()
            hold.focus()
            window.addEventListener('blur',release)
            document.addEventListener('visibilitychange',visibility)
            audio.play().catch(()=>{
                if(session===token)status.textContent=t('Audio unavailable','ઑડિયો ઉપલબ્ધ નથી')
            })
        }
        return ()=>{
            if(dialog.open){
                dialog.onclose=null
                dialog.close()
                stop()
            }
        }
    }
    return {bind}
})()
