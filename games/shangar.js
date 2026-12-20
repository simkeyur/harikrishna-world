// Rectangles in the source sheets and on a 990 x 1760 portrait stage.
const ShriHariShangar = (() => {
    const item = (en, gu, sheet, crop, ...placements) => ({ en, gu, sheet, crop, placements })
    const plain = (en='None', gu='વગર') => ({en,gu})
    const backdrop = [0,0,990,1760]
    const mala = [359,553,272,413]
    // Each column in the Utsav sheet holds one fitted outfit at stage scale.
    const utsavColors = [['Ruby rose','લાલ ગુલાબ'],['Mayur','મયૂર'],['Ivory','ધવલ']]
    const utsav = (row,x,y,w,h) => utsavColors.map((name,i)=>
        item(...name,'utsav',[640*i,row,w,h],[x,y,w,h]))
    const vastra = (row,x,y,w,h,names) => names.map((name,i)=>
        item(...name,'vastra',[480*i,row,w,h],[x,y,w,h]))
    const shoes = [370,1492,252,128]
    const designs = [
        ['Ruby','માણેક'], ['Peacock','મોર'], ['Lotus','કમળ'], ['Emerald','પન્ના']
    ]
    const mukuts = designs.slice(1).map(([en,gu],i)=>
        item(en+' mukut',gu+' મુગટ','mukut',[400*(i+1),0,400,436],[297,60,400,436]))
    const jhumkas = designs.map(([en,gu],i)=>
        item(en+' jhumka',gu+' ઝુમખાં','mukut',[400*i,444,144,192],[377,451,64,86],[554,447,64,86]))
    const bandhani = [['Kesar red','કેસરી લાલ'],['Mor pankh','મોરપીંછ'],['Jamuni','જાંબલી']]
    const paaghs = bandhani.map(([en,gu],i)=>
        item(en+' Bandhani',gu+' બાંધણી','bandhani',[640*i,0,492,424],[250,66,492,424]))
    const newTops = (row,names) => names.map((name,i)=>
        item(...name,'bandhani',[640*i,row,640,624],[176,512,640,624]))
    const groups = {
        head: ['Mukut & pagh','મુગટ અને પાઘ',[
            plain(),
            // Saved ruby mukuts now use the red Bandhani paagh. Other slots stay unchanged.
            paaghs[0],
            ...utsav(0,250,66,492,424),
            ...mukuts,
            ...vastra(0,281,64,480,380,[['White fan','સફેદ છોગું'],['Golden fan','પીળું છોગું'],['Pink fan','ગુલાબી છોગું']]),
            ...paaghs.slice(1)
        ]],
        top: ['Tops','ઉપરનાં વાઘા',[
            plain(), ...utsav(424,176,512,640,624),
            ...vastra(380,206,520,480,610,[['Saffron sash','કેસરી ખેસ'],['Red sash','લાલ ખેસ'],['Sky sash','આસમાની ખેસ']]),
            ...newTops(424,bandhani.map(([en,gu])=>[en+' Bandhani',gu+' બાંધણી'])),
            ...newTops(1048,[['Peacock angarkha','મોર અંગરખું'],['Patola jacket','પટોળાનું જાકીટ'],['Kutch kediyu','કચ્છી કેડિયું']])
        ]],
        lengha: ['Lengha & dhoti','લેંઘો અને ધોતી',[
            plain(), ...utsav(1048,256,732,480,816),
            ...vastra(990,280,730,432,810,[['Green & white','લીલી સફેદ'],['Pitambar','પીતાંબર'],['White silk','સફેદ રેશમ']])
        ]],
        haar: ['Haar','હાર',[
            plain(),
            item('Ruby','માણેક','accessories',[320,0,289,542],[409,535,173,239]),
            item('Pearls','મોતી','accessories',[940,0,298,534],[403,536,184,246]),
            item('Sapphire','નીલમ','jewels',[861,418,365,421],[398,535,194,212])
        ]],
        flowers: ['Flowers','ફૂલમાળા',[
            plain(),
            item('Jasmine','મોગરો','accessories',[616,0,317,535],mala),
            item('Rose','ગુલાબ','jewels',[52,418,324,414],mala),
            item('Marigold','ગલગોટા','jewels',[457,418,346,418],mala)
        ]],
        shoes: ['Mojaris','મોજડી',[
            plain(),
            item('Saffron','કેસરી','accessories',[0,550,312,192],shoes),
            item('Emerald','લીલો','accessories',[355,550,314,192],shoes),
            item('Rose','ગુલાબી','accessories',[717,550,313,192],shoes),
            ...utsav(1864,362,1486,268,140)
        ]],
        earrings: ['Earrings','કુંડળ',[
            plain('Original','મૂળ'),
            item('Ruby drops','માણેકનાં લટકણ','jewels',[908,845,267,398],[385,458,47,70],[562,454,47,70]),
            ...jhumkas
        ]],
        scene: ['Background','પૃષ્ઠભૂમિ',[
            item('Mandir','મંદિર','scenes',[14,0,529,941],backdrop),
            item('Vrindavan','વૃંદાવન','scenes',[571,0,529,941],backdrop),
            item('Himalayas','હિમાલય','scenes',[1128,0,529,941],backdrop),
            item('Sharad Purnima','શરદ પૂનમ','darshan',[13,0,529,941],backdrop),
            item('Waterfall','ધોધ','darshan',[571,0,529,941],backdrop),
            item('Diwali','દિવાળી','darshan',[1130,0,529,941],backdrop)
        ]]
    }
    const utsavLooks = [
        {head:2,top:1,lengha:1,haar:1,flowers:0,earrings:1,shoes:4,scene:0},
        {head:3,top:2,lengha:2,haar:2,flowers:0,earrings:0,shoes:5,scene:1},
        {head:4,top:3,lengha:3,haar:1,flowers:0,earrings:1,shoes:6,scene:2}
    ]
    const vastraLooks = [
        {head:8,top:4,lengha:4,haar:0,flowers:0,earrings:0,shoes:0,scene:0},
        {head:9,top:5,lengha:5,haar:0,flowers:0,earrings:0,shoes:0,scene:1},
        {head:10,top:6,lengha:6,haar:0,flowers:0,earrings:0,shoes:0,scene:2}
    ]
    const bandhaniLooks = [
        {head:1,top:7,lengha:5,haar:0,flowers:0,earrings:2,shoes:1,scene:5},
        {head:11,top:8,lengha:4,haar:0,flowers:0,earrings:5,shoes:2,scene:4},
        {head:12,top:9,lengha:6,haar:0,flowers:0,earrings:4,shoes:3,scene:3}
    ]
    const craftLooks = [
        {head:8,top:10,lengha:6,haar:0,flowers:0,earrings:0,shoes:3,scene:4},
        {head:3,top:11,lengha:5,haar:0,flowers:0,earrings:3,shoes:1,scene:3},
        {head:9,top:12,lengha:1,haar:0,flowers:0,earrings:2,shoes:4,scene:5}
    ]
    const keys = Object.keys(groups)
    function migrate(saved) {
        if(!saved || typeof saved!=='object')return null
        const next={top:0,lengha:0,shoes:0,...saved}
        // Only earlier saves contain the ghaghro slot. Retain Utsav items and
        // match retired Classic pieces to the corresponding Utsav set once.
        if('clothes' in saved){
            next.head=[0,1,3,4,2,2,3,4][next.head]
            next.top=[0,1,2,3,1,2,3][next.top]
            next.lengha=[0,1,2,3,1,2,3][next.lengha]
        }
        if(!keys.every(k=>Number.isInteger(next[k]) && groups[k][2][next[k]]))return null
        return Object.fromEntries(keys.map(k=>[k,next[k]]))
    }
    const original = Object.fromEntries(keys.map(k => [k,0]))
    const same = (a,b) => keys.every(k => a[k] === b[k])
    const images = {}
    let look, favorites, main, category='head', revision=0
    const history = []
    const removed = []
    function drawPart(ctx, part, [x,y,w,h,angle=0]) {
        ctx.save()
        ctx.translate(x+w/2,y+h/2)
        ctx.rotate(angle*Math.PI/180)
        ctx.drawImage(images[part.sheet],...part.crop,-w/2,-h/2,w,h)
        ctx.restore()
    }
    function compose(canvas, outfit) {
        const ctx = canvas.getContext('2d')
        ctx.setTransform(canvas.width/990,0,0,canvas.height/1760,0,0)
        ctx.imageSmoothingQuality='high'
        for(const k of ['scene','murti','lengha','top','head','earrings','shoes','haar','flowers']) {
            if(k==='murti'){
                ctx.drawImage(images.murti,111,180,768,1536)
                continue
            }
            const part=groups[k][2][outfit[k]]
            for(const rect of part.placements || []) drawPart(ctx,part,rect)
        }
    }
    function unmount(){
        revision++
        main?.querySelector('dialog')?.close()
        main=null
    }
    async function mount(el){
        const token=++revision
        main=el
        if(!look){
            const last=get('shangar-look',null), saved=get('shangar-favorites',[])
            look=migrate(last) || utsavLooks[0]
            favorites=[]
            if(Array.isArray(saved)){
                for(const outfit of saved.map(migrate)){
                    if(outfit && !favorites.some(f=>same(f,outfit))) favorites.push(outfit)
                }
            }
            save('shangar-favorites',favorites)
        }
        main.innerHTML=gameMenu('shangar')+'<p role="status">'+t('Preparing the wardrobe…','શણગાર તૈયાર થઈ રહ્યો છે…')+'</p>'
        try{
            await Promise.all(['murti','accessories','jewels','scenes','utsav','mukut','vastra','bandhani','darshan'].map(async name=>{
                if(images[name])return
                const img=new Image()
                img.src='games/shangar/'+name+'.webp'
                await img.decode()
                images[name]=img
            }))
        }catch{
            if(token!==revision)return
            main.innerHTML=gameMenu('shangar')+'<button class="minor">'+t('Could not load pictures. Try again','ચિત્રો લોડ ન થયાં. ફરી પ્રયાસ કરો')+'</button>'
            main.querySelector('button').onclick=()=>mount(el)
            return
        }
        if(token!==revision)return
        main.innerHTML=gameMenu('shangar')+`
        <section class="shangar">
          <div class="sh-stage">
            <div class="shrine">
              <canvas width="1080" height="1920" aria-label="${t('Shri Hari in your chosen shangar','તમારા શણગારમાં શ્રી હરિ')}"></canvas>
              <button class="darshan-open" aria-label="${t('Darshan','દર્શન')}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>${t('Darshan','દર્શન')}</span></button>
            </div>
            <div class="sh-tools">
              <button data-act="undo"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg><span>${t('Undo','પાછું')}</span></button>
              <button data-act="reset"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg><span>${t('Original','મૂળ')}</span></button>
              <button data-act="favorite"></button>
              <a class="sh-download" download="Shri-Hari-Shangar.png"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg><span>${t('Download','ડાઉનલોડ')}</span></a>
            </div>
          </div>
          <div class="wardrobe">
            <div class="sh-categories">${keys.map(k=>`<button data-group="${k}"><canvas width="96" height="96" aria-hidden="true"></canvas><span>${t(...groups[k])}</span></button>`).join('')}</div>
            <div class="sh-options"></div>
            <div class="sh-deleted" hidden>
              <span role="status"></span>
              <button data-act="restore">↶ ${t('Undo delete','પાછું લાવો')}</button>
            </div>
            <div class="sh-looks"></div>
          </div>
        </section>
        <dialog class="sh-darshan" aria-label="${t('Darshan','દર્શન')}">
          <canvas width="1080" height="1920" aria-label="${t('Darshan · Tap to show or hide controls','દર્શન · બટન બતાવવા કે છુપાવવા ટૅપ કરો')}"></canvas>
          <div>
            <button aria-label="${t('Close','બંધ કરો')}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M6 18 18 6"/></svg></button>
            <a class="sh-download" download="Shri-Hari-Shangar.png">${t('Download','ડાઉનલોડ')} ↓</a>
          </div>
        </dialog>`
        const dialog=main.querySelector('dialog')
        const portrait=dialog.querySelector('canvas')
        const controls=dialog.querySelector('div')
        const openDarshan=()=>{
            compose(portrait,look)
            controls.hidden=false
            dialog.showModal()
        }
        main.querySelector('.darshan-open').onclick=openDarshan
        main.querySelector('.shrine canvas').onclick=openDarshan
        portrait.onclick=()=>{ controls.hidden=!controls.hidden }
        dialog.onkeydown=e=>{ if(e.key==='Tab')controls.hidden=false }
        dialog.querySelector('button').onclick=()=>dialog.close()
        main.querySelectorAll('.sh-download').forEach(link=>{
            link.href='#shangar'
            link.onclick=()=>{
                // Export just the artwork, independent of viewport size and viewer controls.
                const canvas=dialog.open ? portrait : main.querySelector('.shrine canvas')
                link.href=canvas.toDataURL('image/png')
            }
        })
        main.querySelectorAll('[data-group]').forEach(b=>{
            const part=groups[b.dataset.group][2].find(p=>p.sheet)
            const canvas=b.querySelector('canvas')
            if(part && canvas){
                const [,,w,h]=part.crop, scale=Math.min(88/w,88/h)
                drawPart(canvas.getContext('2d'),part,[(96-w*scale)/2,(96-h*scale)/2,w*scale,h*scale])
            }
            b.onclick=()=>{
                category=b.dataset.group
                options()
                centerItem(b)
            }
        })
        main.querySelector('[data-act=undo]').onclick=()=>{if(history.length){look=history.pop();refresh()}}
        main.querySelector('[data-act=reset]').onclick=()=>change(original)
        main.querySelector('[data-act=favorite]').onclick=()=>{
            const index=favorites.findIndex(f=>same(f,look))
            if(index>=0)return deleteFavorite(index)
            favorites.unshift(look)
            removed.length=0
            saveFavorites()
        }
        main.querySelector('[data-act=restore]').onclick=()=>{
            const {index,outfit}=removed.pop()
            favorites.splice(index,0,outfit)
            saveFavorites()
            if(!removed.length)main.querySelector('[data-act=favorite]').focus({preventScroll:true})
        }
        refresh()
    }
    function saveFavorites(){
        save('shangar-favorites',favorites)
        looks()
    }
    function deleteFavorite(index){
        const [outfit]=favorites.splice(index,1)
        removed.push({index,outfit})
        saveFavorites()
        main.querySelector('[data-act=restore]').focus({preventScroll:true})
    }
    function change(next){
        if(same(look,next))return
        history.push(look)
        if(history.length>50)history.shift()
        look=next
        refresh()
    }
    function centerItem(button){
        const strip=button.parentElement
        if(strip && strip.scrollWidth>strip.clientWidth){
            strip.scrollLeft=button.offsetLeft-(strip.clientWidth-button.offsetWidth)/2
        }
    }
    function options(){
        main.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===category))
        const row=main.querySelector('.sh-options')
        row.innerHTML=groups[category][2].map((part,i)=>`<button aria-pressed="${look[category]===i}">
            ${part.sheet?'<canvas width="160" height="160"></canvas>':'<span aria-hidden="true">∅</span>'}
            ${t(part.en,part.gu)}</button>`).join('')
        row.querySelectorAll('button').forEach((b,i)=>{
            const part=groups[category][2][i]
            if(part.sheet){
                const [,,w,h]=part.crop, scale=Math.min(150/w,150/h)
                drawPart(b.querySelector('canvas').getContext('2d'),part,[(160-w*scale)/2,(160-h*scale)/2,w*scale,h*scale])
            }
            if(look[category]===i)centerItem(b)
            b.onclick=()=>{change({...look,[category]:i});row.children[i].focus({preventScroll:true})}
        })
    }
    function looks(){
        const favorite=main.querySelector('[data-act=favorite]')
        const saved=favorites.some(f=>same(f,look))
        favorite.textContent=saved?t('♥ Saved','♥ સાચવ્યું'):t('♡ Save','♡ સાચવો')
        favorite.setAttribute('aria-pressed',saved)
        const notice=main.querySelector('.sh-deleted')
        notice.hidden=!removed.length
        notice.querySelector('span').textContent=removed.length?t('Removed from favorites','મનપસંદમાંથી કાઢ્યું'):''
        const row=main.querySelector('.sh-looks')
        const scroll=removed.length ? row.querySelector('.sh-saved')?.scrollLeft || 0 : 0
        row.innerHTML=''
        for(const [list,label] of [
            [utsavLooks,t('Utsav','ઉત્સવ')],
            [vastraLooks,t('Vastra','વસ્ત્ર')],
            [bandhaniLooks,t('Bandhani','બાંધણી')],
            [craftLooks,t('Gujarati crafts','ગુજરાતી કળા')],
            [favorites,t('My favorites','મારા મનપસંદ')]
        ]){
            if(!list.length)continue
            const group=document.createElement('div')
            group.innerHTML='<b>'+label+'</b><div></div>'
            list.forEach((outfit,i)=>{
                const b=document.createElement('button')
                const part=groups.top[2][outfit.top]
                b.setAttribute('aria-label',label+' '+(list===favorites?n(i+1):t(part.en,part.gu)))
                b.setAttribute('aria-pressed',same(outfit,look))
                b.innerHTML='<canvas width="108" height="192"></canvas>'
                compose(b.firstChild,outfit)
                b.onclick=()=>change(outfit)
                if(list===favorites){
                    const card=document.createElement('div')
                    card.className='sh-favorite'
                    const del=document.createElement('button')
                    del.className='sh-delete'
                    del.setAttribute('aria-label',t('Delete saved shangar ','મનપસંદ શણગાર કાઢો ')+n(i+1))
                    del.innerHTML='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>'
                    del.onclick=()=>deleteFavorite(i)
                    card.append(b)
                    card.append(del)
                    group.lastChild.append(card)
                }else group.lastChild.append(b)
            })
            row.append(group)
            if(list===favorites){
                group.lastChild.className='sh-saved'
                group.lastChild.scrollLeft=scroll
            }
        }
    }
    function refresh(){
        save('shangar-look',look)
        compose(main.querySelector('.shrine canvas'),look)
        main.querySelector('[data-act=undo]').disabled=!history.length
        options()
        looks()
    }
    return {mount,unmount}
})()
