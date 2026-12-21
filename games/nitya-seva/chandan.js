// The texture and brush share a 550 × 1100 coordinate system with the murti.
// Keep the paste independent of outfits, so ornaments always draw above it.
const SevaChandan = (() => {
    const W=550,H=1100
    let paste, texture, coverage, allowed, mode='lep'
    const actions=[]
    // The four head regions can be tapped separately. The Kesar button
    // completes the offering across the shoulders and upper chest too.
    const placed=new Set()
    const regions=[
        // Centers, spread, number of filaments and typical length, in sprite pixels.
        [[260,91,25,18,205,15],[244,108,25,18,132,14],[230,120,12,12,38,11],[263,109,12,8,23,12]],
        [[290,90,22,16,178,16],[305,106,24,18,145,14],[322,118,12,13,54,11],[292,110,11,10,19,13]],
        [[231,198,11,16,85,10],[240,213,10,13,42,11]],
        [[320,198,11,16,94,10],[313,213,10,14,46,11]],
        [[177,300,38,23,194,22],[212,280,41,17,151,20],[242,274,34,18,105,19],
         [273,282,39,20,173,23],[306,295,25,25,92,22],[315,271,34,18,111,20],
         [351,283,41,20,145,21],[382,299,31,17,125,21],[267,330,26,22,58,18]]
    ]
    const clusters=[]
    const palette=['#421714','#591811','#752008','#81220e','#a4390d','#bf5317','#e7892a']
    function cluster(index,mask){
        // Seed each group independently so undo and redraw never rearrange it.
        let seed=1451+index*313
        function random(){
            seed=(Math.imul(1664525,seed)+1013904223)>>>0
            return seed/4294967296
        }
        const ctx=layer()
        ctx.canvas.height=380
        ctx.lineCap='round'
        for(const [cx,cy,rx,ry,count,length] of regions[index]){
            for(let i=0;i<count;i++){
                const angle=random()*Math.PI*2
                const radius=Math.pow(random(),.68)*(random()>.87?1.28:1)
                const x=cx+Math.cos(angle)*rx*radius
                const y=cy+Math.sin(angle)*ry*radius
                const direction=random()*Math.PI
                const dx=Math.cos(direction)*length*(.3+random()*.45)
                const dy=Math.sin(direction)*length*(.3+random()*.45)
                const curl=random()*1.8-.9
                ctx.strokeStyle=palette[Math.floor(Math.pow(random(),1.5)*palette.length)]
                ctx.lineWidth=.47+random()*.83
                ctx.globalAlpha=.65+random()*.35
                ctx.beginPath()
                ctx.moveTo(x-dx,y-dy)
                ctx.bezierCurveTo(x+dy*curl,y-dy*.4-dx*curl,
                    x-dy*curl,y+dy*.4+dx*curl,x+dx,y+dy)
                ctx.stroke()
                // The thicker stigma tip catches warmer light.
                ctx.fillStyle=palette[2+Math.floor(random()*5)]
                ctx.beginPath()
                ctx.ellipse(x+dx,y+dy,.7+random()*.85,.5,direction,0,Math.PI*2)
                ctx.fill()
            }
        }
        ctx.globalAlpha=1
        ctx.globalCompositeOperation='destination-in'
        ctx.drawImage(mask,0,0,W,H)
        if(index<4){
            ctx.globalCompositeOperation='destination-out'
            // Leave the golden topknot, tilak, brows, eyes and chinhas exposed.
            ctx.fill(new Path2D('M0 0H550V62Q277 75 0 62Z M264 149Q270 114 267 106Q277 103 285 107Q281 120 289 149Z M208 150Q230 129 264 134H290Q320 130 344 149V176H209Z M247 173H305V215H247Z M185 170H216L229 216V245H185Z M335 170H365V245H322V216Z'))
            for(const [x,y,r] of [[235,190,3.3],[276,232,4],[270,101,3]]){
                ctx.beginPath()
                ctx.ellipse(x,y,r,r,0,0,Math.PI*2)
                ctx.fill()
            }
        }else{
            // Saffron can drape across the chain but keep chest markings clear.
            ctx.globalCompositeOperation='destination-out'
            for(const [x,y,rx,ry] of [[276,257,5,10],[276,310,16,12],[277,342,10,14],
                [222,331,8,8],[337,328,8,8],[400,320,8,8],[151,333,8,8],
                [312,310,3,3],[340,316,3,3]]){
                ctx.beginPath()
                ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2)
                ctx.fill()
            }
        }
        return ctx.canvas
    }
    // Follow the two brow arches, leaving the raised tilak and chandlo clear.
    let archa=false, forehead
    function makeArcha(){
        const ctx=layer()
        ctx.canvas.height=160
        const shape=new Path2D('M216 151Q216 121 245 103Q257 106 267 107L267 137Q240 128 216 151Z M285 107Q298 106 302 103Q337 118 336 151Q315 128 285 137Z')
        const wash=ctx.createLinearGradient(216,0,336,0)
        for(const [stop,color] of [[0,'#a23708'],[.22,'#ed6506'],[.4,'#ff910d'],[.6,'#ff910d'],[.78,'#ed6506'],[1,'#a23708']])wash.addColorStop(stop,color)
        ctx.fillStyle=wash
        ctx.globalAlpha=.88
        ctx.fill(shape)
        ctx.clip(shape)
        ctx.lineCap='round'
        for(const side of [-1,1]){
            for(let i=0;i<7;i++){
                const x=276+side*(13+i*7.25)
                const bend=side*(1+i*.62)
                const end=136+i*(i-2)*.44
                ctx.beginPath()
                ctx.moveTo(x-bend,103)
                ctx.bezierCurveTo(x-bend*.4,114,x+side*.4,125,x,end)
                ctx.strokeStyle='#ffbe56'
                ctx.lineWidth=3.4
                ctx.globalAlpha=.48
                ctx.stroke()
                ctx.strokeStyle='#fff3bf'
                ctx.lineWidth=1.65-i*.075
                ctx.globalAlpha=.92-i*.045
                ctx.stroke()
            }
        }
        return ctx.canvas
    }
    function drawStrands(){
        paste.globalCompositeOperation='source-over'
        for(const index of placed){
            if(archa && index<2)continue
            paste.drawImage(clusters[index],0,0)
        }
        if(archa)paste.drawImage(forehead??=makeArcha(),0,0)
    }
    function layer(){
        const canvas=document.createElement('canvas')
        canvas.width=W
        canvas.height=H
        return canvas.getContext('2d')
    }
    function prepare(murti){
        if(texture)return
        const ctx=layer()
        ctx.drawImage(murti,0,0,W,H)
        // Exclude the head, hands, dhoti, pedestal, necklace and sacred marks.
        ctx.globalCompositeOperation='destination-out'
        ctx.fill(new Path2D('M0 0H550V250H0Z M0 310H128L124 394Q120 420 77 425H0Z M424 294H550V397Q411 433 391 392Q376 337 424 294Z M153 479L205 415Q235 469 248 464H310Q338 445 351 415L414 477V746L359 776Q322 809 276 783Q238 814 188 779L148 753Z M0 945H194L191 1025H362L357 945H550V1100H0Z M0 985H550V1100H0Z'))
        ctx.lineWidth=6
        ctx.stroke(new Path2D('M231 251Q236 359 276 358Q315 364 327 251'))
        ctx.lineWidth=4
        ctx.stroke(new Path2D('M318 344Q301 386 266 420'))
        for(const [x,y,rx,ry] of [
            [275,256,6,11],[275,309,18,14],[277,342,11,15],[222,331,9,9],
            [337,328,9,9],[400,320,9,9],[151,333,9,9],[140,401,8,9],
            [395,420,6,9],[277,443,32,17],[318,880,5,13],[234,897,5,5],
            [346,407,8,17],[209,416,5,10],[140,332,5,15],[186,332,5,16],
            [354,365,5,9],[312,310,5,5],[340,316,4,4]
        ]){
            ctx.beginPath()
            ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2)
            ctx.fill()
        }
        const pixels=ctx.getImageData(0,0,W,H)
        const data=pixels.data
        allowed=new Uint8Array(W*H)
        // Fixed grain prevents the paste from shimmering as the finger moves.
        let seed=83
        function grain(){
            seed=(Math.imul(1664525,seed)+1013904223)>>>0
            return seed/4294967296
        }
        for(let i=0;i<data.length;i+=4){
            if(!data[i+3])continue
            const red=data[i], green=data[i+1], blue=data[i+2]
            // Keep dark pinpoints, red markings and areas of fabric intact.
            if(green<55 || red-green>110 || blue>green+8){
                data[i+3]=0
                continue
            }
            allowed[i/4]=1
            const light=(red*.32+green*.68)/230
            const fleck=grain()<.014
            const noise=(grain()-.5)*23
            data[i]=97+light*164+noise
            data[i+1]=17+light*122+noise-(fleck?58:0)
            data[i+2]=4+light*24+noise*.6
        }
        // Fade inward at the edge of each protected region. Never blur
        // outward onto a chinha, a piece of clothing or the background.
        const distance=allowed.map(value=>value*8)
        for(let i=W;i<distance.length;i++){
            distance[i]=Math.min(distance[i],distance[i-1]+1,distance[i-W]+1)
        }
        for(let i=distance.length-W-1;i>=0;i--){
            distance[i]=Math.min(distance[i],distance[i+1]+1,distance[i+W]+1)
            data[i*4+3]*=Math.min(1,distance[i]/5)
        }
        ctx.putImageData(pixels,0,0)
        texture=ctx.canvas
        regions.forEach((_,i)=>clusters.push(cluster(i,murti)))
        coverage=layer()
        paste=layer()
    }
    function draw(ctx,x,y,w,h){
        if(actions.length)ctx.drawImage(paste.canvas,x,y,w,h)
    }
    function stamp(x,y,r,alpha){
        const g=coverage.createRadialGradient(x,y,0,x,y,r)
        g.addColorStop(0,'#fff')
        g.addColorStop(.73,'#fffffff0')
        g.addColorStop(1,'#ffffff00')
        coverage.fillStyle=g
        coverage.globalAlpha=alpha
        coverage.fillRect(x-r,y-r,2*r,2*r)
        coverage.globalAlpha=1
    }
    function apply(action){
        if(action.kind==='clear'){
            coverage.clearRect(0,0,W,H)
            placed.clear()
            archa=false
        }else if(action.kind==='archa'){
            archa=!archa
        }else if(action.kind==='kesar'){
            // A direct forehead tap switches back to strands in one undo step.
            // The full Kesar offering keeps Archa visible until toggled off.
            if(action.indices.length===1 && action.indices[0]<2)archa=false
            for(const index of action.indices)placed.add(index)
        }
        else if(action.kind==='full'){
            coverage.fillStyle='white'
            coverage.fillRect(0,0,W,H)
        }else for(const point of action.points)stamp(...point)
    }
    // Store brush coordinates instead of large PNGs. A saved offering is
    // separate from the live actions so previewing favorites cannot edit it.
    function offering(){
        const visible=actions.slice(actions.findLastIndex(a=>a.kind==='clear')+1)
        if(visible.length%2===0 && visible.every(a=>a.kind==='archa'))return null
        return visible
    }
    function snapshot(){
        const visible=offering()
        return visible ? JSON.stringify(visible) : undefined
    }
    function valid(value){
        if(typeof value!=='string')return false
        try{
            const list=JSON.parse(value)
            return Array.isArray(list) && list.length>0 && list.every(a=>
                a.kind==='full' || a.kind==='archa' ||
                (a.kind==='kesar' && Array.isArray(a.indices) &&
                    a.indices.every(i=>Number.isInteger(i) && i>=0 && i<regions.length)) ||
                (['lep','dots'].includes(a.kind) && Array.isArray(a.points) &&
                    a.points.every(p=>Array.isArray(p) && p.length===4 && p.every(Number.isFinite) &&
                        p[0]>=0 && p[0]<W && p[1]>=0 && p[1]<H && p[2]>0 && p[2]<=36 && p[3]>=0 && p[3]<=1)))
        }catch{return false}
    }
    function composite(){
        paste.globalCompositeOperation='copy'
        paste.drawImage(texture,0,0)
        paste.globalCompositeOperation='destination-in'
        paste.drawImage(coverage.canvas,0,0)
        drawStrands()
    }
    function replay(list){
        apply({kind:'clear'})
        for(const action of list)apply(action)
        composite()
    }
    let rendered
    const previews=new Map()
    function drawSaved(ctx,murti,value,x,y,w,h){
        if(!value)return
        const small=ctx.canvas.width<=160
        if(small && previews.has(value)){
            ctx.drawImage(previews.get(value),x,y,w,h)
            return
        }
        prepare(murti)
        if(rendered!==value){
            replay(JSON.parse(value))
            rendered=value
        }
        if(small){
            const thumb=document.createElement('canvas')
            thumb.width=110
            thumb.height=220
            thumb.getContext('2d').drawImage(paste.canvas,0,0,110,220)
            if(previews.size>=24)previews.delete(previews.keys().next().value)
            previews.set(value,thumb)
        }
        ctx.drawImage(paste.canvas,x,y,w,h)
    }
    function start(root,murti,scene,value=snapshot(),onChange=()=>{}){
        if(snapshot()!==value){
            actions.length=0
            if(value)for(const action of JSON.parse(value))actions.push(action)
        }
        rendered=undefined
        prepare(murti)
        replay(actions)
        const canvas=root.querySelector('canvas')
        const ctx=canvas.getContext('2d')
        const undo=root.querySelector('[data-undo]')
        const clear=root.querySelector('[data-clear]')
        const full=root.querySelector('[data-full]')
        const kesar=root.querySelector('[data-kesar]')
        const archaButton=root.querySelector('[data-archa]')
        const tools=root.querySelectorAll('[data-brush]')
        let pointer=null,stroke,last,frame=0
        function render(){
            frame=0
            composite()
            ctx.drawImage(scene,...SevaCatalog.groups.scene[2][0].crop,0,0,canvas.width,canvas.height)
            ctx.drawImage(murti,40,10,W,H)
            draw(ctx,40,10,W,H)
            undo.disabled=!actions.length
            clear.disabled=!offering()
            full.disabled=actions.findLast(action=>!['kesar','archa'].includes(action.kind))?.kind==='full'
            archaButton.setAttribute('aria-pressed',archa)
            kesar.disabled=placed.size===regions.length
        }
        function schedule(){
            if(!frame)frame=requestAnimationFrame(render)
        }
        function choose(kind){
            mode=kind
            tools.forEach(b=>b.setAttribute('aria-pressed',b.dataset.brush===mode))
        }
        tools.forEach(b=>b.onclick=()=>choose(b.dataset.brush))
        choose(mode)
        function persist(){onChange(snapshot())}
        function commit(kind,indices){
            if(pointer!==null)return
            actions.push({kind,indices})
            apply(actions.at(-1))
            render()
            persist()
        }
        kesar.onclick=()=>commit('kesar',regions.map((_,i)=>i))
        archaButton.onclick=()=>commit('archa')
        full.onclick=()=>commit('full')
        clear.onclick=()=>commit('clear')
        undo.onclick=()=>{
            if(pointer!==null)return
            actions.pop()
            apply({kind:'clear'})
            for(const action of actions)apply(action)
            render()
            persist()
        }
        function move(e){
            if(e.pointerId!==pointer || !stroke)return
            const box=canvas.getBoundingClientRect()
            const x=(e.clientX-box.left)*canvas.width/box.width-40
            const y=(e.clientY-box.top)*canvas.height/box.height-10
            if(!last && x>=214 && x<=339 && y>=66 && y<=224){
                const index=(y<151?0:2)+(x<276?0:1)
                if(!placed.has(index) || (archa && index<2)){
                    const action={kind:'kesar',indices:[index]}
                    actions.push(action)
                    apply(action)
                    schedule()
                }
                stroke=null
                return
            }
            const distance=last?Math.hypot(x-last.x,y-last.y):0
            const dots=stroke.kind==='dots'
            const spacing=dots?32:6
            if(last && distance<spacing)return
            const count=Math.max(1,Math.floor(distance/spacing))
            for(let i=1;i<=count;i++){
                const px=last?last.x+(x-last.x)*i/count:x
                const py=last?last.y+(y-last.y)*i/count:y
                if(px<0||px>=W||py<0||py>=H||!allowed[Math.floor(py)*W+Math.floor(px)])continue
                if(!stroke.points.length)actions.push(stroke)
                const load=Math.exp(-stroke.points.length/36)
                const point=[px,py,dots?14:19+17*load,dots?1:.48+.52*load]
                stroke.points.push(point)
                stamp(...point)
                schedule()
            }
            last={x,y}
        }
        canvas.onpointerdown=e=>{
            if(pointer!==null || e.button!==0)return
            canvas.setPointerCapture(e.pointerId)
            pointer=e.pointerId
            stroke={kind:mode,points:[]}
            last=null
            move(e)
        }
        canvas.onpointermove=move
        canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
            if(e.pointerId===pointer){
                pointer=null
                persist()
            }
        }
        canvas.oncontextmenu=e=>e.preventDefault()
        render()
        return ()=>{
            if(frame){cancelAnimationFrame(frame);render()}
            if(pointer!==null)persist()
        }
    }
    return {start,draw,drawSaved,valid,snapshot}
})()
