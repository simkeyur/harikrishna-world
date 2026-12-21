// Water follows the same sampled paths as milk. Only an arriving wave can
// dilute a coating, so switching the selected vessel never clears the murti.
const SevaWater = (() => {
    const color={body:'#a7e2f4',light:'#f8ffff',edge:'#457990'}
    function rinse(p,amount,dt,aim){
        p.offset=aim*9*Math.max(0,(54-p.y)/29)
        if(p.coat){
            p.coat.remaining-=dt*amount*1.6
            if(p.coat.remaining<=0)p.coat=null
        }
        p.wet=Math.min(1,(p.wet||0)+dt*amount*7)
    }
    function surface(c,p,amount,phase,dt,bands){
        if(!amount)p.wet=Math.max(0,p.wet-dt*.65)
        const wave=Math.sin(phase*18+p.seed)+.56*Math.cos(phase*34-p.seed)
        const glint=Math.max(0,Math.sin(phase*29+p.seed+p.y*.087))
        const x=p.x+p.offset+Math.sin(phase*9+p.seed)*.8
        const r=Math.max(.62,p.w*(.37+.15*wave)*amount*p.texture)
        if(amount>.01){
            if(bands && !p.coat && amount>.3){
                const i=wave<0?0:1
                bands[i] ??= new Path2D()
                bands[i].rect(x-r,p.y-1,2*r,2)
            }
            c.globalAlpha=amount*(.14+.055*wave)
            c.fillStyle='#284858'
            c.beginPath()
            c.ellipse(x,p.y,r,Math.max(1.15,r*.7),0,0,Math.PI*2)
            c.fill()
            c.globalAlpha=amount*(.22+.22*glint)
            c.fillStyle='#dbf8ff'
            c.fillRect(x-r*.85,p.y-1,r*.78,2)
        }
        c.globalAlpha=Math.min(1,amount*.7+p.wet*.32)*(.07+.93*glint*glint)
        c.fillStyle='#fff'
        c.beginPath()
        c.ellipse(x-r*.62,p.y,.45+.56*glint,1.55,0,0,Math.PI*2)
        c.fill()
    }
    // Both sides of a ripple bend the underlying image in opposite
    // directions. Batch the strips into two clipped draws per frame.
    function refract(c,bands,murti){
        bands.forEach((band,i)=>{
            c.save()
            c.clip(band)
            c.globalAlpha=.37
            c.drawImage(murti,i?1.9:-1.9,i?1:-1,275,550)
            c.restore()
        })
    }
    return {color,rinse,surface,refract}
})()
