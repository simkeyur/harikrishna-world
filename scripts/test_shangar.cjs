const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const store = new Map()
let gu = false
class Node {
    constructor(){this.elements={};this.children=[];this.calls=[];this.width=1080;this.height=1920}
    set innerHTML(html){
        this.children = Array.from(html.matchAll(/<button /g),()=>new Node())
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
    translate(){}
    rotate(){}
    save(){}
    restore(){}
    drawImage(img,...args){
        assert(args.every(Number.isFinite))
        if(args.length===8){
            const [x,y,w,h]=args
            assert(x>=0 && y>=0 && x+w<=img.width && y+h<=img.height)
        }
        this.calls.push([img.src,...args])
    }
    toDataURL(type){this.exported=true;return 'data:'+type}
}
const ctx=vm.createContext({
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
for(const file of ['menu','shangar']) vm.runInContext(fs.readFileSync('games/'+file+'.js','utf8'),ctx)
const game=vm.runInContext('ShriHariShangar',ctx)
;(async()=>{
    const main=new Node(), find=s=>main.querySelector(s)
    const legacy={head:3,clothes:3,haar:1,flowers:3,earrings:1,scene:2,seat:1,bangles:1}
    store.set('shangar-look',legacy)
    const classic={head:2,top:2,lengha:2,clothes:1,haar:2,flowers:2,earrings:0,shoes:2,scene:1}
    const utsav={...classic,head:6,top:5,lengha:5,clothes:0}
    const mayur={head:3,top:2,lengha:2,haar:2,flowers:2,earrings:0,shoes:2,scene:1}
    const ivory={head:4,top:3,lengha:3,haar:1,flowers:0,earrings:1,shoes:6,scene:2}
    store.set('shangar-favorites',[classic,utsav,ivory,legacy])
    await game.mount(main)
    assert.deepEqual(main.groups.map(b=>b.dataset.group),
        ['head','top','lengha','haar','flowers','shoes','earrings','scene'])
    const initial=store.get('shangar-look')
    assert.deepEqual(initial,{head:4,top:0,lengha:0,haar:1,flowers:3,shoes:0,earrings:1,scene:2})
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
        find('.sh-options').children[index].onclick()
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
        const counts={head:13,top:13,lengha:7,haar:4,flowers:4,shoes:7,earrings:6,scene:6}
        assert.equal(options.children.length,counts[b.dataset.group])
        for(let i=0;i<options.children.length;i++){
            options.children[i].onclick()
            assert.equal(store.get('shangar-look')[b.dataset.group],i)
            assert.equal(find('.shrine canvas').calls.filter(c=>c[0].endsWith('murti.webp')).length,1)
        }
    }
    const last=store.get('shangar-look')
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
    assert.match(find('.sh-looks').children[0].lastChild.children[1]['aria-label'],/ઉત્સવ મયૂર/)
    assert.match(find('.sh-looks').children[1].lastChild.children[0]['aria-label'],/વસ્ત્ર કેસરી ખેસ/)
    assert.deepEqual(store.get('shangar-look'),last)
    assert.match(find('.sh-looks').children[2].lastChild.children[1]['aria-label'],/બાંધણી/)
    assert.match(find('[data-act=favorite]').textContent,/સાચવ્યું/)
    assert.match(removeButton(0)['aria-label'],/કાઢો/)
    removeButton(0).onclick()
    assert.deepEqual(store.get('shangar-favorites'),[mayur,ivory,initial])
    assert.deepEqual(store.get('shangar-look'),last)
    console.log('Passed Utsav, Vastra, Bandhani and Gujarati crafts presets, wardrobe, legacy favorites, reset, undo, Darshan layers, PNG handler and Gujarati remount')
})().catch(e=>{console.error(e);process.exitCode=1})
