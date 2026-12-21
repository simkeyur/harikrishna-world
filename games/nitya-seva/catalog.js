// Rectangles in the source sheets and on a 990 x 1760 portrait stage.
const SevaCatalog = (() => {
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
        hand: ['In hand','હાથમાં',[
            plain(),
            ...[['Rose','ગુલાબ'],['Rose bouquet','ગુલાબનો ગુલદસ્તો'],['Mixed bouquet','રંગીન ગુલદસ્તો'],
                ['Gold staff','સોનેરી છડી'],['Silver staff','ચાંદીની છડી'],['Sapphire staff','નીલમની છડી']]
                .map(([en,gu],i)=>{
                    const part=item(en,gu,'hand',[400*i,0,400,1440],[138,400,200,720])
                    part.icon=i<3?[400*i+40,245,320,300]:[400*i+112,60,176,400]
                    return part
                })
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
    // Append new slots so existing favorites keep their original catalog IDs.
    const royalNames=[['Suvarna','સુવર્ણ'],['Rangoli','રંગોળી'],['Moti','મોતી']]
    function silk(crops,rects){
        return royalNames.map(([en,gu],i)=>item(en,gu,'poshak',crops[i],rects[i]))
    }
    groups.top[2].push(...silk([[57,66,328,316],[460,64,336,319],[867,67,334,315]],
        [[281,529,432,310],[281,529,432,310],[281,529,432,310]]))
    groups.lengha[2].push(...silk([[122,801,194,394],[524,801,200,391],[934,801,199,394]],
        [[346,817,302,671],[346,817,302,671],[346,817,302,671]]))
    groups.skirt=['Ghagharo','ઘાઘરો',[plain(),...silk(
        [[12,462,410,275],[426,462,401,270],[834,458,406,277]],
        [[86,774,820,492],[26,777,940,487],[84,774,824,495]])]]
    groups.head[2].push(
        item('Diamond mukut','હીરા મુગટ','abhushan',[16,28,394,374],[348,150,294,330]),
        item('Moti pagh','મોતી પાઘ','abhushan',[830,15,409,378],[192,58,455,356]))
    groups.kalgi=['Kalgi','કલગી',[plain(),
        item('Peacock','મોર','abhushan',[459,15,336,392],[385,-80,218,264])]]
    groups.haar[2].push(
        item('Ruby collar','માણેક કંઠો','abhushan',[434,452,386,271],[370,525,250,148]),
        item('Gold haar','સોનાનો હાર','abhushan',[862,415,362,343],[355,535,280,300]),
        item('Pearl collar','મોતીનો કંઠો','zevar',[983,133,535,281],[395,526,200,91]))
    groups.flowers[2].push(
        item('Bud mala','કળીનો હાર','abhushan',[63,768,298,471],[316,532,360,657]),
        item('Pearl layers','મોતીની સેર','abhushan',[467,770,322,464],[340,543,312,592]))
    groups.earrings[2].push(item('Pearl drops','મોતીનાં લટકણ','zevar',[1166,539,316,412],[376,452,56,74],[558,450,56,74]))
    groups.khes=['Khes','ખેસ',[plain(),
        item('Pearl drapes','મોતીનો ખેસ','raj',[385,70,237,1090],[177,739,119,809,5],[686,699,119,849,-5])]]
    groups.hand[2].push(
        {...item('Peacock staff','મોર છડી','raj',[125,16,188,1196],[161,448,189,1142]),icon:[125,16,188,320]},
        item('Pink rumal','ગુલાબી રૂમાલ','raj',[663,165,266,783],[179,556,120,339,-10]))
    groups.jewelry=['Ornaments','આભૂષણ',[plain(),
        {retired:true}, // Keep Hathphool at saved ID 2.
        item('Hathphool','હાથફૂલ','zevar',[572,74,374,390],[672,662,59,62])]]
    groups.scene[2].push(...[['Emerald','લીલો મખમલ'],['Magenta','રાણી મખમલ'],['Pink','ગુલાબી મખમલ']].map(
        ([en,gu],i)=>item(en,gu,'velvet',[i*418+14,0,390,1254],backdrop)))
    groups.gadi=['Gadi','ગાદી',[plain(),item('Peacock gadi','મોર ગાદી','raj',[39,1243,946,240],[177,1490,636,164])]]
    const royalLooks=[
        {head:13,kalgi:1,top:13,lengha:7,skirt:1,haar:4,flowers:4,hand:7,jewelry:2,shoes:0,earrings:0,khes:0,scene:6,gadi:1},
        {head:13,kalgi:1,top:14,lengha:8,skirt:2,haar:5,flowers:4,hand:8,jewelry:2,shoes:0,earrings:0,khes:0,scene:7,gadi:1},
        {head:14,kalgi:0,top:15,lengha:9,skirt:3,haar:6,flowers:5,hand:1,jewelry:0,shoes:0,earrings:6,khes:1,scene:8,gadi:1}
    ]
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
    for(const look of [...utsavLooks,...vastraLooks,...bandhaniLooks,...craftLooks])Object.assign(look,{hand:0,skirt:0,kalgi:0,khes:0,jewelry:0,gadi:0})
    const keys = ['head','kalgi','top','skirt','lengha','khes','haar','flowers','hand','jewelry','shoes','earrings','scene','gadi']
    // Display order is independent of the IDs stored in favorites. Keep the
    // original choice first, then group crowns, fan paghs, Bandhani, etc.
    const displayOrder={
        head:[13,5,6,7,14,8,9,10,1,11,12,2,3,4],
        top:[13,14,15,1,2,3,7,8,9,10,11,12,4,5,6],
        lengha:[7,8,9,1,2,3,4,5,6],
        haar:[4,6,5,1,2,3],
        flowers:[4,1,2,3,5],
        hand:[1,2,3,7,4,5,6,8],
        earrings:[6,1,2,3,4,5]
    }
    function choicesFor(key){
        const parts=groups[key][2]
        const ids=new Set([0,...(displayOrder[key]||[]),...parts.keys()])
        return Array.from(ids,id=>[id,parts[id]]).filter(([,part])=>!part.retired)
    }
    return {groups, keys, choicesFor, royalLooks, utsavLooks, vastraLooks, bandhaniLooks, craftLooks}
})()
