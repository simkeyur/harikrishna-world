// Preserve the original storage keys so returning families keep their looks.
const SevaWardrobe = (() => {
    const {keys, groups} = SevaCatalog
    function migrate(saved) {
        if(!saved || typeof saved!=='object')return null
        const next={skirt:0,kalgi:0,khes:0,jewelry:0,gadi:0,hand:0,top:0,lengha:0,shoes:0,...saved}
        // Discard retired cuffs without losing the rest of a saved outfit.
        if(next.shoes===7)next.shoes=0
        if(next.jewelry===1)next.jewelry=0
        // Only earlier saves contain the ghaghro slot. Retain Utsav items and
        // match retired Classic pieces to the corresponding Utsav set once.
        if('clothes' in saved){
            next.head=[0,1,3,4,2,2,3,4][next.head]
            next.top=[0,1,2,3,1,2,3][next.top]
            next.lengha=[0,1,2,3,1,2,3][next.lengha]
        }
        if(!keys.every(k=>Number.isInteger(next[k]) && groups[k][2][next[k]]))return null
        const outfit=Object.fromEntries(keys.map(k=>[k,next[k]]))
        if(SevaChandan.valid(next.paste))outfit.paste=next.paste
        return outfit
    }
    const original = Object.fromEntries(keys.map(k => [k,0]))
    const same = (a,b) => a.paste===b.paste && keys.every(k => a[k] === b[k])
    function load() {
        const last=get('shangar-look',null), saved=get('shangar-favorites',[])
        const look=migrate(last) || original
        const favorites=[]
        if(Array.isArray(saved)){
            for(const outfit of saved.map(migrate)){
                if(outfit && !favorites.some(f=>same(f,outfit))) favorites.push(outfit)
            }
        }
        saveFavorites(favorites)
        return {look, favorites}
    }
    function saveLook(look) {
        save('shangar-look',look)
    }
    function saveFavorites(favorites) {
        save('shangar-favorites',favorites)
    }
    return {load, saveLook, saveFavorites, original, same}
})()
