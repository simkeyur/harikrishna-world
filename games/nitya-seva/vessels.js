// Silverware drawn once at portrait resolution. The kalash pivots at its lower lip.
const SevaVessels = (() => {
    function gradient(c,x,y,w,h,colors) {
        const g=c.createLinearGradient(x,y,x+w,y+h)
        colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
        return g
    }
    const silver=['#595460','#c4c5cf','#fffefa','#b1b7c1','#fff','#eee5d4','#91919a','#514950','#dbd7ce','#88878b']
    const gold=['#894318','#ffde85','#fff6bd','#cc8021','#ffdb74','#773710']
    function oval(c,x,y,w,h,fill,edge) {
        c.beginPath()
        c.ellipse(x,y,w,h,0,0,Math.PI*2)
        c.fillStyle=fill
        c.fill()
        if(edge){ c.strokeStyle=edge; c.stroke() }
    }
    function pot(fill,copper=false) {
        const canvas=document.createElement('canvas')
        canvas.width=288
        canvas.height=288
        const c=canvas.getContext('2d')
        c.setTransform(4,0,0,4,144,28)
        const metal=gradient(c,-31,0,62,0,copper
            ? ['#6c2819','#d47743','#ffe3b8','#b65632','#fff2d3','#e68b56','#a44928','#682413','#f39f65','#85381d']
            : silver)
        const trim=gradient(c,-28,0,56,0,gold)
        const body=new Path2D('M-21 0 Q-9 10 -22 19 C-40 30 -29 57 -13 59 Q0 63 13 59 C29 57 40 30 22 19 Q9 10 21 0 Z')
        c.fillStyle=metal
        c.fill(body)
        c.strokeStyle='#564946'
        c.lineWidth=.65
        c.stroke(body)
        c.save()
        c.clip(body)
        c.fillStyle=gradient(c,0,0,0,60,['#35212ad4','#fff1','#ffffff96','#21203223','#34233188','#fff4'])
        c.fillRect(-32,0,64,62)
        for(let i=-6;i<=6;i++){
            const a=i*.245
            c.save()
            c.translate(30*Math.sin(a),35+5*Math.cos(a))
            c.scale(Math.cos(a),1)
            c.beginPath()
            c.moveTo(0,-7)
            c.quadraticCurveTo(7,0,0,9)
            c.quadraticCurveTo(-7,0,0,-7)
            c.fillStyle='#fff4'
            c.fill()
            c.strokeStyle='#514a45'
            c.stroke()
            oval(c,0,1,1.5,2.8,'#ffe6a2','#8c5628')
            c.restore()
        }
        for(const y of [6,12,19,23,45,49,55]){
            c.beginPath()
            c.moveTo(-32,y)
            c.quadraticCurveTo(0,y+11,32,y)
            c.lineWidth=3
            c.strokeStyle='#473c39'
            c.stroke()
            c.lineWidth=1.8
            c.strokeStyle=y===23||y===45?trim:metal
            c.stroke()
        }
        c.restore()
        oval(c,0,0,23,6,trim,'#664020')
        oval(c,0,0,20,4.6,'#65595b')
        oval(c,0,1,19,3.4,fill)
        return canvas
    }
    function basin(c) {
        const metal=gradient(c,38,0,284,0,silver)
        const rim=gradient(c,38,0,284,0,gold)
        oval(c,180,607,137,18,'#4f321b55')
        oval(c,180,599,116,19,metal,'#665450')
        oval(c,180,596,121,19,rim)
        oval(c,180,585,139,26,metal,'#615963')
        for(let i=-24;i<=24;i++){
            const a=i*.061
            oval(c,180+136*Math.sin(a),582+23*Math.cos(a),3.5*Math.cos(a),3.8,'#fff8','#736661')
        }
        oval(c,180,577,143,23,rim,'#725442')
        oval(c,180,577,140,21,metal)
        oval(c,180,577,132,18,gradient(c,0,559,0,36,['#564c49','#9da2ad','#f9f3e8','#adb1b9']))
    }
    return {pot,basin}
})()
