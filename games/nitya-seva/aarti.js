// The thali moves independently of the still portrait, keeping the deep upright.
const SevaAarti=(()=>{
    // Tall phones have room above and below the 9:16 picture. Carry its edge colours on to fill that, whichever background
    // was chosen. The canvas is tiny on purpose: scaled up it is already soft, and iOS darkens the edges of a CSS blur.
    // Wide screens keep the plain dark surround.
    function melt(dialog,picture){
        let back=dialog.querySelector('.sh-melt')
        if(innerHeight/innerWidth<=16/9){
            back?.remove()
            dialog.style.removeProperty('--top')
            return
        }
        if(!back){
            back=document.createElement('canvas')
            back.className='sh-melt'
            back.ariaHidden='true'
            dialog.append(back)
        }
        const W=picture.width,H=picture.height,w=back.width=27,h=back.height=Math.round(w*innerHeight/innerWidth)
        const ctx=back.getContext('2d')
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(picture,0,0,W,H*.025,0,0,w,h/2)
        ctx.drawImage(picture,0,H*.975,W,H*.025,0,h/2,w,h/2)
        ctx.drawImage(picture,0,(h-48)/2,w,48)
        const [r,g,b]=ctx.getImageData(w>>1,0,1,1).data
        dialog.style.setProperty('--top',`rgb(${r},${g},${b})`)
    }
    function markup(live=false){
        return `<dialog class="sh-aarti" aria-label="${t('Aarti','આરતી')}">
          <div class="aarti-stage">
            ${live ? "" : `<canvas width="1080" height="1920" aria-label="${t('Aarti of Harikrishna Maharaj','હરિકૃષ્ણ મહારાજની આરતી')}"></canvas>`}
            <div class="aarti-plate" aria-hidden="true"><img src="${live ? 'games/lok-yatra/art/aarti.webp' : 'games/shangar/aarti.webp'}" alt="" draggable="false"><i></i><i></i><i></i><i></i><i></i></div>
          </div>
          <button class="aarti-close" aria-label="${t('Close','બંધ કરો')}">×</button>
          <div class="aarti-actions">
            <span role="status"></span>
            <button class="aarti-hold" aria-pressed="false">${live ? t('Tap to perform Aarti','આરતી કરવા અડો') : t('Hold to perform Aarti','આરતી કરવા દબાવી રાખો')}</button>
          </div>
          <audio preload="none" src="games/nitya-seva/aarti.mp3"></audio>
        </dialog>`
    }
    function bind(root,paint,onClose){
        const dialog=root.querySelector('.sh-aarti')
        const stage=dialog.querySelector('.aarti-stage')
        const plate=dialog.querySelector('.aarti-plate')
        const hold=dialog.querySelector('.aarti-hold')
        const audio=dialog.querySelector('audio')
        const close=dialog.querySelector('.aarti-close')
        const status=dialog.querySelector('[role=status]')
        const restingTop=74
        // Akshar Udaan starts and stops with a tap. Nitya Seva keeps its own hold.
        const tap=!paint
        let frame=0,source=null,last=0,angle=0,lift=0,session=0,active=false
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
            if(tap)hold.textContent=t('Tap to perform Aarti','આરતી કરવા અડો')
        }
        function begin(id){
            if(source!==null || !dialog.open)return
            source=id
            hold.setAttribute('aria-pressed',true)
            if(tap)hold.textContent=t('Tap to rest','થોભવા અડો')
            if(!frame)frame=requestAnimationFrame(move)
        }
        const toggle=()=>source===null?begin('toggle'):release()
        if(tap)stage.onclick=hold.onclick=toggle
        else for(const target of [stage,hold]){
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
        if(!tap)hold.onkeydown=e=>{
            if(e.key===' '||e.key==='Enter'){
                e.preventDefault()
                if(!e.repeat)begin(e.key)
            }
        }
        if(!tap)hold.onkeyup=e=>{if(source===e.key)release()}
        if(!tap)hold.onblur=()=>{if(typeof source==='string')release()}
        if(!tap)hold.onclick=e=>{
            if(e.detail===0)toggle()
        }
        function stop(){
            if(!active)return
            active=false
            session++
            release()
            if(frame)cancelAnimationFrame(frame)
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
        dialog.onclose=()=>{if(!dialog.open){stop();onClose?.()}}
        close.onclick=()=>dialog.close()
        function open(){
            const token=++session
            if(paint){
                const picture=dialog.querySelector('canvas')
                paint(picture)
                melt(dialog,picture)
            }
            status.textContent=''
            dialog.showModal()
            active=true
            hold.focus()
            window.addEventListener('blur',release)
            document.addEventListener('visibilitychange',visibility)
            audio.play().catch(()=>{
                if(session===token)status.textContent=t('Audio unavailable','ઑડિયો ઉપલબ્ધ નથી')
            })
        }
        if(paint)root.querySelector('.aarti-open').onclick=open
        else open()
        return ()=>{
            dialog.onclose=null
            if(dialog.open){
                dialog.close()
            }
            stop()
        }
    }
    return {markup,bind,melt}
})()
