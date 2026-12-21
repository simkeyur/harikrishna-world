// Keep all layers in the same portrait coordinates, including Darshan and thumbnails.
const SevaStage = (() => {
    const {groups} = SevaCatalog
    const images = {}
    const sheets = new Set(['murti'])
    for (const [,,parts] of Object.values(groups)) {
        for (const part of parts) if (part.sheet) sheets.add(part.sheet)
    }
    // Separate the fixed rose from the grip once, before scaling for either
    // seva. Paths are in the original 838 × 1676 murti sprite coordinates.
    function emptyHand(img) {
        const base=document.createElement('canvas')
        base.width=img.width
        base.height=img.height
        const ctx=base.getContext('2d')
        ctx.drawImage(img,0,0)
        ctx.save()
        ctx.clip(new Path2D('M95 465H187V532L162 534Q142 537 117 535H95Z M122 636Q134 635 145 636V650H122Z'))
        ctx.clearRect(95,465,92,185)
        ctx.restore()

        // Continue the adjacent palm texture across the exposed lower stem.
        ctx.save()
        ctx.clip(new Path2D('M138 616L148 612Q141 624 138 636H127Q132 624 138 616Z'))
        ctx.drawImage(img,138,612,22,25,126,612,22,25)
        ctx.restore()
        return base
    }
    async function load(name) {
        if (images[name]) return images[name]
        const img = new Image()
        img.src = 'games/shangar/' + name + '.webp'
        await img.decode()
        images[name] = name==='murti' ? emptyHand(img) : img
        return images[name]
    }
    function loadWardrobe() {
        return Promise.all([...sheets].map(load))
    }
    function drawPart(ctx, part, [x,y,w,h,angle=0]) {
        ctx.save()
        ctx.translate(x+w/2,y+h/2)
        ctx.rotate(angle*Math.PI/180)
        ctx.drawImage(images[part.sheet],...part.crop,-w/2,-h/2,w,h)
        ctx.restore()
    }
    // Cutouts in the 990 × 1760 stage keep garments behind the hands.
    const fingers='M210 671H273V747H210Z'
    const palm='M659 643Q666 585 708 600Q765 602 754 674L731 735L665 747Z'
    const feet='M-200 -300H1200V1500H589L614 1599H378L398 1500H-200Z'
    function outside(ctx,path){
        ctx.clip(new Path2D('M-200 -300H1200V1800H-200Z '+path),'evenodd')
    }
    function compose(canvas,outfit){
        const ctx=canvas.getContext('2d')
        ctx.setTransform(canvas.width/990,0,0,canvas.height/1760,0,0)
        ctx.imageSmoothingQuality='high'
        function piece(key){
            const part=groups[key][2][outfit[key]??0]
            for(const rect of part.placements||[])drawPart(ctx,part,rect)
        }
        piece('scene')
        ctx.save()
        if(outfit.kalgi){
            ctx.translate(495,1660)
            ctx.scale(.87,.87)
            ctx.translate(-495,-1660)
        }
        piece('gadi')
        piece('khes')
        ctx.save()
        if(outfit.gadi)ctx.clip(new Path2D(feet))
        if(outfit.lengha>=7)outside(ctx,'M320 822H670V1298H320Z')
        ctx.drawImage(images.murti,111,180,768,1536)
        SevaChandan.drawSaved(ctx,images.murti,outfit.paste,111,180,768,1536)
        ctx.restore()
        piece('lengha')
        ctx.save()
        if(outfit.top>=13)outside(ctx,palm+' '+fingers)
        piece('top')
        ctx.restore()
        piece('skirt')
        piece('head')
        piece('kalgi')
        piece('earrings')
        piece('shoes')
        piece('haar')
        piece('flowers')
        piece('jewelry')
        ctx.save()
        if(outfit.hand>=7)outside(ctx,fingers)
        piece('hand')
        ctx.restore()
        ctx.restore()
    }
    return {load, loadWardrobe, drawPart, compose}
})()
