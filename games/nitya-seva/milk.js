// Coordinates follow murti.webp at 275 × 550. Each control point gives x, y
// and stream width. Sample along arc length so the wave travels around bends.
const SevaMilk = (() => {
    const colors=[
        {name:['White','સફેદ'],body:'#fffaf0',light:'#ffffff',edge:'#dfd7c9'},
        {name:['Kesar','કેસર'],body:'#ffbc45',light:'#ffe9a6',edge:'#d58417'},
        {name:['Rose','ગુલાબ'],body:'#ff98b5',light:'#ffe1ec',edge:'#c8547a'}
    ]
    const clamp=x=>Math.max(0,Math.min(1,x))
    // Cubic interpolation keeps the flow tangent continuous at each bend.
    function curve(a,b,c,d,t){
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
    }
    function route(points,side,delay,drip=false) {
        const samples=[]
        let distance=0
        for(let i=1;i<points.length;i++){
            const [x,y,w]=points[i-1], [u,v,b]=points[i]
            const length=Math.hypot(u-x,v-y)
            const steps=Math.ceil(length/1.55)
            const before=points[i-2]||points[0], after=points[i+1]||points[i]
            for(let j=0;j<steps;j++){
                const f=j/steps
                const arc=distance+length*f
                const seed=side*1.87+delay*37
                const bend=Math.sin(arc*.105+seed)+.37*Math.cos(arc*.28+seed)
                const spread=Math.min(1,arc/30)*Math.min(1,Math.abs(arc-60)/45+.28)
                samples.push({
                    x:curve(before[0],x,u,after[0],f)+bend*spread*1.15,
                    y:curve(before[1],y,v,after[1],f),
                    w:curve(before[2],w,b,after[2],f),
                    seed,lag:delay+arc/272,texture:.88+.13*bend+.07*Math.sin(arc*.54)
                })
            }
            distance+=length
        }
        return {samples,side,drip,end:points.at(-1),next:0}
    }
    function paths(){
        const list=[]
        for(const side of [-1,1]){
            const mirror=points=>points.map(([x,y,w])=>[138+side*x,y,w])
            list.push(route(mirror([[0,25,15],[10,27,11],[15,34,7],[17,45,10],[24,53,8],
                [28,68,5],[29,86,4],[26,100,6],[17,113,6],[15,124,7],[24,132,12],
                [34,141,9],[28,166,5],[31,185,6],[28,209,4],[35,227,7],[38,249,5],
                [43,274,4],[40,311,7],[33,350,4],[30,388,6],[27,431,3],[29,466,4],
                [25,478,5],[32,500,7],[33,511,9]]),side,0))
            list.push(route(mirror([[0,25,9],[5,38,6],[8,50,5],[13,62,2],[24,68,1.6],
                [25,82,2],[21,93,2.4],[17,104,3],[7,116,4],[2,120,3]]),side,.02,true))
            list.push(route(mirror([[17,114,6],[13,131,7],[9,145,5],[15,168,4],[10,193,3],
                [13,218,6],[7,238,5],[8,284,3],[11,321,4],[16,342,3],[14,380,4],
                [17,407,3],[15,445,2],[16,473,3],[13,491,4],[14,508,5]]),side,.41))
            list.push(route(mirror([[20,129,9],[40,136,10],[57,141,9],[65,148,6],
                [71,161,5],[73,182,4],[78,201,6],[80,218,4],[82,227,3]]),side,.47,true))
            list.push(route(mirror([[28,132,8],[48,143,7],[55,154,4],[61,178,3],[65,199,4],
                [71,216,3],[76,226,2]]),side,.52,true))
        }
        return list
    }
    function deposit(p,h,wave,amount){
        if(p.coat && h.flow<.9 && amount<=p.coat.amount)return
        // Pressure pulses travel down the paths. The thin film stays behind
        // when a pulse narrows, while its opaque center moves with the pour.
        const pulse=.76+.32*Math.sin(wave*11+p.seed)+.19*Math.sin(wave*24-p.seed)+.13*Math.cos(wave*43)
        const width=p.w*amount*p.texture
        const x=p.x+Math.sin(wave*7+p.seed)*Math.min(1.3,width*.23)+h.aim*9*clamp((54-p.y)/29)
        const coat=p.coat ||= {}
        coat.x=x
        coat.r=Math.max(.38,width*(.16+.46*pulse))
        coat.film=Math.max(coat.r,width*.82)
        coat.amount=amount
        coat.color=h.color
        coat.remaining=1
        coat.pulse=pulse
    }
    function paintMilk(c,p){
        const {x,r,film,color,remaining,pulse,amount}=p.coat
        const opacity=clamp(amount*1.4)*remaining
        c.fillStyle=color.body
        c.globalAlpha=opacity*.21
        c.beginPath()
        c.ellipse(x,p.y,film,Math.max(1.2,film*.59),0,0,Math.PI*2)
        c.fill()
        c.globalAlpha=opacity*clamp(pulse*1.24)
        c.beginPath()
        c.ellipse(x,p.y,r,Math.max(1.15,r*.8),0,0,Math.PI*2)
        c.fill()
        if(r>1.25){
            c.fillStyle=color.light
            c.globalAlpha=opacity*.82
            c.fillRect(x-r*.56,p.y-1,r*.4,2)
        }
    }
    function create(murti){
        // Keep attached liquid on the sprite. Drops and splashes fall freely.
        let layer
        if(murti){
            const canvas=document.createElement('canvas')
            canvas.width=550
            canvas.height=1100
            layer=canvas.getContext('2d')
            layer.setTransform(2,0,0,2,0,0)
        }
        const streams=paths(), drops=[], history=[], ripples=[]
        let time=0, nextSplash=0, pool=0
        let poolColor=colors[0]
        function collect(color,volume){
            if(color===SevaWater.color){
                pool=clamp(pool-volume*2.5)
            }else{
                pool=clamp(pool+volume)
                poolColor=color
            }
        }
        function bead(x,y,vx,vy,r,floor,color){
            drops.push({x,y,vx,vy,r,floor,color})
        }
        function draw(c,dt,flow,aim,color=colors[0]) {
            time+=dt
            history.unshift({time,flow,aim,color})
            while(history.length && time-history.at(-1).time>3.4) history.pop()
            c.save()
            c.translate(42.5,80)
            c.lineCap='round'
            const surface=layer || c
            const bands=layer?[]:null
            layer?.clearRect(0,0,275,550)
            let wet=false
            for(const path of streams){
                let k=0, amount=0, arriving
                for(const p of path.samples){
                    while(k<history.length && time-history[k].time<p.lag) k++
                    const h=history[k]
                    const rinsing=h?.color===SevaWater.color
                    amount=h ? h.flow*(rinsing ? clamp(1+h.aim*path.side*1.4) : .77+.43*h.aim*path.side) : 0
                    if(rinsing && amount>.01){
                        arriving=h.color
                        SevaWater.rinse(p,amount,dt,h.aim)
                    }else if(amount>.01){
                        arriving=h.color
                        deposit(p,h,time-p.lag,amount)
                    }
                    if(p.coat)paintMilk(surface,p)
                    if(p.wet){
                        SevaWater.surface(surface,p,rinsing?amount:0,time-p.lag,dt,bands)
                        wet ||= p.wet>0
                    }
                }
                // Surface tension holds a growing bead at the low point
                // before it detaches. Small secondary drops follow it.
                if(path.drip && amount>.15 && time<path.next){
                    const [x,y]=path.end
                    const growth=clamp(1-(path.next-time)/path.interval)
                    const radius=path.size*growth
                    c.globalAlpha=arriving===SevaWater.color ? .56 : .97
                    c.fillStyle=arriving.body
                    c.beginPath()
                    c.ellipse(x,y+growth,radius,radius*(1+growth*.65),0,0,Math.PI*2)
                    c.fill()
                }
                if(path.drip && amount>.15 && time>=path.next){
                    const [x,y]=path.end
                    const water=arriving===SevaWater.color
                    const size=path.size || 1.2
                    bead(x,y,Math.random()*11-5.5,water?44:18,size,y<130?146:498,arriving)
                    if(Math.random()<.52)bead(x,y,Math.random()*16-8,4,size*.44,y<130?146:498,arriving)
                    path.size=(.62+Math.random()*.6)*(.7+amount*1.34)
                    path.interval=(water ? .045 : .08)+Math.random()*.13/amount
                    path.next=time+path.interval
                }
                if(!path.drip && amount>.1){
                    collect(arriving,dt*amount*.19)
                }
            }
            c.globalAlpha=1
            if(layer){
                SevaWater.refract(layer,bands,murti)
                layer.globalAlpha=1
                layer.globalCompositeOperation='destination-in'
                layer.drawImage(murti,0,0,275,550)
                layer.globalCompositeOperation='source-over'
                c.drawImage(layer.canvas,0,0,275,550)
            }
            if(flow && time>nextSplash){
                bead(138+aim*9,25,Math.random()*150-75,-45-Math.random()*68,.6+Math.random(),35,color)
                nextSplash=time+.032
            }
            for(let i=drops.length-1;i>=0;i--){
                const d=drops[i]
                d.vy+=810*dt
                d.x+=d.vx*dt
                d.y+=d.vy*dt
                if(d.y>=d.floor){
                    drops.splice(i,1)
                    if(d.floor===498){
                        collect(d.color,.017)
                        ripples.push({x:d.x,age:0,water:d.color===SevaWater.color})
                        bead(d.x,496,Math.random()*98-49,-65,1,499,d.color)
                    }
                    continue
                }
                const water=d.color===SevaWater.color
                const stretch=1+Math.min(1.5,Math.abs(d.vy)/295)
                c.globalAlpha=water ? .56 : .97
                c.fillStyle=water ? '#d6edf2' : d.color.body
                c.beginPath()
                c.ellipse(d.x,d.y,d.r/Math.sqrt(stretch),d.r*stretch,0,0,Math.PI*2)
                c.fill()
                c.globalAlpha=.94
                c.fillStyle='#fff'
                c.beginPath()
                c.ellipse(d.x-d.r*.24,d.y-d.r*.45,d.r*.26,d.r*.66,0,0,Math.PI*2)
                c.fill()
            }
            if(pool||ripples.length){
                c.globalAlpha=.87*pool
                c.beginPath()
                c.ellipse(137.5,497,130,17,0,0,Math.PI*2)
                c.clip()
                c.beginPath()
                c.rect(0,470,275,55)
                c.ellipse(137.5,497,74,27,0,0,Math.PI*2)
                c.clip('evenodd')
                c.fillStyle=poolColor.body
                c.fillRect(7,480,261,34)
                for(let i=ripples.length-1;i>=0;i--){
                    const ring=ripples[i]
                    ring.age+=dt*2.3
                    if(ring.age>=1){ripples.splice(i,1);continue}
                    c.globalAlpha=(1-ring.age)*.85
                    c.strokeStyle=ring.water?'#f5ffff':'#fff8ea'
                    c.lineWidth=.85
                    c.beginPath()
                    c.ellipse(ring.x,498,ring.age*22,ring.age*5,0,0,Math.PI*2)
                    c.stroke()
                }
            }
            c.restore()
            return wet || ripples.length>0 || drops.length>0 || history.some(h=>h.flow>0)
        }
        return {draw}
    }
    return {create,colors}
})()
