const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const store = new Map()
let gu = false
class Node {
    constructor(){this.elements={};this.children=[];this.calls=[];this.width=1080;this.height=1920;this.style={setProperty(){}}}
    set innerHTML(html){
        this.children = Array.from(html.matchAll(/<button /g),()=>new Node())
        for(const [i,m] of Array.from(html.matchAll(/data-item="(\d+)"/g)).entries())this.children[i].item=Number(m[1])
        this.groups = Array.from(html.matchAll(/data-group="([^"]+)"/g),m=>Object.assign(new Node(),{dataset:{group:m[1]}}))
    }
    get firstChild(){return this.querySelector('canvas')}
    get lastChild(){return this.querySelector('div')}
    querySelector(s){return this.elements[s] ??= new Node()}
    querySelectorAll(s){return s==='[data-group]' ? this.groups : s==='.sh-download' ? [this.querySelector('a')] : this.children}
    append(n){this.children.push(n)}
    setAttribute(k,v){this[k]=v}
    focus(){}
    showModal(){this.open=true}
    close(){this.open=false}
    getContext(){return this}
    setTransform(){this.calls=[]}
    scale(){}
    clip(){}
    clearRect(){}
    translate(){}
    getImageData(){return {data:[0,0,0,255]}}
    rotate(){}
    save(){}
    restore(){}
    drawImage(img,...args){
        assert(args.every(Number.isFinite))
        if(args.length===8){
            const [x,y,w,h]=args
            assert(x>=0 && y>=0 && x+w<=img.width && y+h<=img.height)
        }
        this.calls.push([img.src ?? img.calls[0][0],...args])
    }
    toDataURL(type){this.exported=true;return 'data:'+type}
}
const ctx=vm.createContext({
    innerWidth:402,innerHeight:874,
    Path2D:class{},
    document:{createElement:()=>new Node()},
    Image:class{
        async decode(){
            const data=fs.readFileSync(this.src)
            assert.equal(data.toString('ascii',8,12),'WEBP')
            // Read the actual WebP canvas size so changing an atlas also checks its new crop bounds.
            const chunk=data.toString('ascii',12,16)
            if(chunk==='VP8X'){
                this.width=1+data.readUIntLE(24,3)
                this.height=1+data.readUIntLE(27,3)
            }else if(chunk==='VP8L'){
                const size=data.readUInt32LE(21)
                this.width=1+(size & 0x3fff)
                this.height=1+((size >>> 14) & 0x3fff)
            }else{
                assert.equal(chunk,'VP8 ')
                this.width=data.readUInt16LE(26) & 0x3fff
                this.height=data.readUInt16LE(28) & 0x3fff
            }
        }
    },
    get:(k,d)=>store.get(k)??d,save:(k,v)=>store.set(k,structuredClone(v)),
    t:(a,b)=>gu?b:a,n:String,prevIcon:'‹',nextIcon:'›'
})
const html = fs.readFileSync('index.html','utf8')
const worker = fs.readFileSync('sw.js','utf8')
for (const [,file] of html.matchAll(/<script src="(games\/(?:menu|nitya-seva\/\w+)\.js)/g)) {
    assert(worker.includes("'"+file+"'"), file+' missing from offline cache')
    vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file})
}
for(const file of ['hand.webp','murti.webp','poshak.webp','abhushan.webp','zevar.webp','raj.webp','velvet.webp'])assert(worker.includes("'games/shangar/"+file+"'"))
for(const [,file] of html.matchAll(/href="(games\/nitya-seva\/\w+\.css)/g))assert(worker.includes("'"+file+"'"))
ctx.setSubnav = nav => { ctx.title = nav.title }
const game=vm.runInContext('NityaSeva',ctx)
;(async()=>{
    const main=new Node(), find=s=>main.querySelector(s)
    const legacy={head:3,clothes:3,haar:1,flowers:3,earrings:1,scene:2,seat:1,bangles:1}
    store.set('shangar-look',legacy)
    const classic={head:2,top:2,lengha:2,clothes:1,haar:2,flowers:2,earrings:0,shoes:2,scene:1}
    const utsav={...classic,head:6,top:5,lengha:5,clothes:0}
    const mayur={skirt:0,kalgi:0,khes:0,jewelry:0,gadi:0,hand:0,head:3,top:2,lengha:2,haar:2,flowers:2,earrings:0,shoes:2,scene:1}
    const ivory={skirt:0,kalgi:0,khes:0,jewelry:0,gadi:0,hand:0,head:4,top:3,lengha:3,haar:1,flowers:0,earrings:1,shoes:6,scene:2}
    store.set('shangar-favorites',[classic,utsav,ivory,legacy])
    await game.mount(main)
    assert.equal(ctx.title,"Nitya Seva")
    assert.deepEqual(main.groups.map(b=>b.dataset.group),
        ['head','kalgi','top','skirt','lengha','khes','haar','flowers','hand','jewelry','shoes','earrings','scene','gadi'])
    const initial=store.get('shangar-look')
    assert.deepEqual(initial,{skirt:0,kalgi:0,khes:0,jewelry:0,gadi:0,hand:0,head:4,top:0,lengha:0,haar:1,flowers:3,shoes:0,earrings:1,scene:2})
    assert.deepEqual(store.get('shangar-favorites'),[mayur,ivory,initial])
    const collections=find('.sh-looks').children
    assert.deepEqual(collections.map(group=>group.lastChild.children.length),[3,3,3,3,3])
    const expectedLayers=[[4,4,4],[0,0,0],[0,0,0],[0,1,2],[3,4,1]]
    for(const [index,group] of collections.entries()){
        for(const [i,entry] of group.lastChild.children.entries()){
            const button=index<4?entry:entry.children[0]
            button.onclick()
            const layers=find('.shrine canvas').calls
            assert.equal(layers.filter(c=>c[0].endsWith('utsav.webp')).length,expectedLayers[index][i])
            const vastra=layers.filter(c=>c[0].endsWith('vastra.webp'))
            if(index===2 || index===3){
                const pieces=layers.filter(c=>c[0].endsWith('bandhani.webp'))
                assert.deepEqual(pieces.map(c=>c.slice(1,3)),index===2?
                    [[640*i,424],[640*i,0]]:[[640*i,1048]])
                assert(layers[0][0].endsWith('darshan.webp'))
            }
            assert.deepEqual(button.firstChild.calls,layers)
            const expectedVastra=[
                [],
                [[480*i,990],[480*i,380],[480*i,0]],
                [[[480,990]],[[0,990]],[[960,990]]][i],
                [[[960,990],[0,0]],[[480,990]],[[480,0]]][i],
                []
            ]
            assert.deepEqual(vastra.map(c=>c.slice(1,3)),expectedVastra[index])
        }
    }
    assert.deepEqual(store.get('shangar-look'),initial)
    const removeButton=i=>find('.sh-looks').children[4].lastChild.children[i].children[1]
    const restore=find('[data-act=restore]')
    assert(find('.sh-deleted').hidden)
    assert.match(removeButton(1)['aria-label'],/Delete saved shangar 2/)
    removeButton(1).onclick()
    assert.deepEqual(store.get('shangar-favorites'),[mayur,initial])
    assert.deepEqual(store.get('shangar-look'),initial)
    assert(!find('.sh-deleted').hidden)
    removeButton(1).onclick()
    assert.equal(find('[data-act=favorite]')['aria-pressed'],false)
    removeButton(0).onclick()
    assert.deepEqual(store.get('shangar-favorites'),[])
    assert.equal(find('.sh-looks').children.length,4)
    assert.deepEqual(store.get('shangar-look'),initial)
    restore.onclick()
    restore.onclick()
    restore.onclick()
    assert(find('.sh-deleted').hidden)
    assert.deepEqual(store.get('shangar-favorites'),[mayur,ivory,initial])
    const select=(group,index)=>{
        main.groups.find(b=>b.dataset.group===group).onclick()
        find('.sh-options').children.find(b=>b.item===index).onclick()
    }
    const royal=find('.sh-royal').children
    assert.equal(royal.length,3)
    for(const [i,button] of royal.entries()){
        button.onclick()
        assert.equal(store.get('shangar-look').skirt,i+1)
        if(i===2){
            const layers=find('.shrine canvas').calls
            const murti=layers.findIndex(c=>c[0].endsWith('murti.webp'))
            const drapes=layers.filter(c=>c[0].endsWith('raj.webp') && c[1]===385)
            assert.equal(drapes.length,2)
            assert(drapes.every(c=>layers.indexOf(c)<murti))
        }
        assert.deepEqual(button.firstChild.calls,find('.shrine canvas').calls)
        find('[data-act=undo]').onclick()
        assert.deepEqual(store.get('shangar-look'),initial)
    }
    for(const [i,head] of [1,5,6,7].entries()){
        select('head',head)
        select('earrings',i+2)
        const gems=find('.shrine canvas').calls.filter(c=>c[0].endsWith('mukut.webp'))
        const expected=[[i*400,444],[i*400,444]]
        if(i)expected.unshift([i*400,0])
        else assert(find('.shrine canvas').calls.some(c=>c[0].endsWith('bandhani.webp') && c[2]===0))
        assert.deepEqual(gems.map(c=>c.slice(1,3)),expected)
    }
    for(const b of main.groups){
        b.onclick()
        const options=find('.sh-options')
        const counts={head:15,kalgi:2,top:16,skirt:4,lengha:10,khes:2,haar:7,flowers:6,hand:9,jewelry:2,shoes:7,earrings:7,scene:9,gadi:2}
        assert.equal(options.children.length,counts[b.dataset.group])
        const ids=options.children.map(button=>button.item)
        assert.equal(ids[0],0,'original or none must be first')
        assert.equal(new Set(ids).size,ids.length)
        if(b.dataset.group==='head')assert.deepEqual(ids.slice(1,5),[13,5,6,7])
        for(const id of ids){
            options.children.find(button=>button.item===id).onclick()
            assert.equal(store.get('shangar-look')[b.dataset.group],id)
            assert.equal(find('.shrine canvas').calls.filter(c=>c[0].endsWith('murti.webp')).length,1)
        }
    }
    const last=store.get('shangar-look')
    assert.equal(last.hand,8)
    assert(find('.shrine canvas').calls.at(-1)[0].endsWith('raj.webp'))
    assert.notDeepEqual(last,initial)
    find('[data-act=favorite]').onclick()
    assert.deepEqual(store.get('shangar-favorites'),[last,mayur,ivory,initial])
    find('[data-act=reset]').onclick()
    assert(Object.values(store.get('shangar-look')).every(v=>!v))
    find('[data-act=undo]').onclick()
    assert.deepEqual(store.get('shangar-look'),last)
    find('.darshan-open').onclick()
    assert(find('dialog').open)
    assert.deepEqual(find('dialog').firstChild.calls,find('.shrine canvas').calls)
    find('a').onclick()
    assert.equal(find('a').href,'data:image/png')
    const dialog=find('dialog'), controls=dialog.querySelector('div')
    assert(dialog.firstChild.exported)
    dialog.firstChild.onclick()
    assert.equal(controls.hidden,true)
    dialog.firstChild.onclick()
    assert.equal(controls.hidden,false)
    dialog.querySelector('button').onclick()
    assert.equal(dialog.open,false)
    find('a').onclick()
    assert(find('.shrine canvas').exported)
    find('.shrine canvas').onclick()
    assert(dialog.open)
    game.unmount()
    gu=true
    await game.mount(main)
    assert.equal(ctx.title,"નિત્ય સેવા")
    assert.match(find('.sh-looks').children[0].lastChild.children[1]['aria-label'],/ઉત્સવ મયૂર/)
    assert.match(find('.sh-looks').children[1].lastChild.children[0]['aria-label'],/વસ્ત્ર કેસરી ખેસ/)
    assert.deepEqual(store.get('shangar-look'),last)
    assert.match(find('.sh-looks').children[2].lastChild.children[1]['aria-label'],/બાંધણી/)
    assert.match(find('[data-act=favorite]').textContent,/સાચવ્યું/)
    assert.match(removeButton(0)['aria-label'],/કાઢો/)
    removeButton(0).onclick()
    assert.deepEqual(store.get('shangar-favorites'),[mayur,ivory,initial])
    assert.deepEqual(store.get('shangar-look'),last)
    const paste=JSON.stringify([{kind:'full'},{kind:'kesar',indices:[0,1,2,3,4]}])
    const dressed={...last,paste}
    store.set('shangar-look',dressed)
    store.set('shangar-favorites',[dressed,last,{...initial,paste:'invalid'}])
    const restored=vm.runInContext('SevaWardrobe.load()',ctx)
    assert.equal(restored.look.paste,paste)
    assert.equal(restored.look.hand,8)
    assert.deepEqual(store.get('shangar-favorites'),[dressed,last,initial])
    const cuffs={...dressed,shoes:7,jewelry:1}
    store.set('shangar-look',cuffs)
    store.set('shangar-favorites',[cuffs,{...cuffs,jewelry:2}])
    const cleaned=vm.runInContext('SevaWardrobe.load()',ctx)
    const expected={...dressed,shoes:0,jewelry:0}
    assert.deepEqual(structuredClone(cleaned.look),expected)
    assert.deepEqual(store.get('shangar-favorites'),[expected,{...expected,jewelry:2}])
    store.delete('shangar-look')
    const bare=structuredClone(vm.runInContext('SevaWardrobe.original',ctx))
    assert.deepEqual(structuredClone(vm.runInContext('SevaWardrobe.load().look',ctx)),bare)
    const chandan=vm.runInContext('SevaChandan',ctx)
    let applyPaste
    chandan.start=(root,murti,scene,value,save)=>{applyPaste=save}
    chandan.drawSaved=()=>{}
    const favorites=store.get('shangar-favorites')
    for(const offering of [paste,undefined]){
        game.unmount()
        await game.mount(main,'chandan')
        applyPaste(offering)
        game.unmount()
        await game.mount(main)
        const base=offering?{...bare,paste:offering}:bare
        assert.deepEqual(store.get('shangar-look'),base)
        assert(find('[data-act=undo]').disabled)
        assert(find('.sh-royal').children.every(b=>!b['aria-pressed']))
        find('.sh-royal').children[1].onclick()
        assert.equal(store.get('shangar-look').top,14)
        find('[data-act=reset]').onclick()
        assert.deepEqual(store.get('shangar-look'),base)
        find('[data-act=undo]').onclick()
        assert.equal(store.get('shangar-look').top,14)
        assert.deepEqual(store.get('shangar-favorites'),favorites)
    }
    console.log('Passed Suvarna, Rangoli, Moti, Utsav, Vastra, Bandhani and Gujarati crafts presets, wardrobe, legacy favorites, reset, undo, Darshan layers, PNG handler and Gujarati remount')
})().catch(e=>{console.error(e);process.exitCode=1})
