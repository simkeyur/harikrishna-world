const $=s=>document.querySelector(s),get=(k,d)=>{try{return JSON.parse(localStorage.getItem('sp-'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('sp-'+k,JSON.stringify(v))}catch{}}
let lang=get('lang',0),stars=new Set(get('stars',[])),last=get('last',1),data
const t=(a,b)=>lang?b:a,n=i=>lang?String(i).replace(/\d/g,x=>'૦૧૨૩૪૫૬૭૮૯'[x]):i
const topics=[
[1,'A Letter of Love','પ્રેમભર્યો પત્ર','#fff0d8','Who would you like to write a kind letter to?','તમે કોને પ્રેમથી પત્ર લખશો?'],
[11,'Kindness & Care','દયા અને કાળજી','#e5f4e4','How could you show this kind of care at home?','ઘરે આ રીતે કાળજી કેવી રીતે રાખશો?'],
[49,'Daily Puja','રોજની પૂજા','#fce6eb','Which part of your morning would you like to share with Krishna?','સવારનું કયું કામ કૃષ્ણને યાદ કરીને કરશો?'],
[63,'Life in Satsang','સત્સંગમાં જીવન','#e3f1fc','What could we try together at our next mandir visit?','હવે મંદિરે જઈએ ત્યારે સાથે શું કરીશું?'],
[93,'Knowing Bhagwan','ભગવાનને ઓળખીએ','#f0ebff','Which word would you like someone to explain with a story?','કયો શબ્દ વાર્તાથી સમજવો ગમશે?'],
[123,'Our Acharyas','આપણા આચાર્યો','#fff3d1','How does this duty help the Acharya care for others?','આ ફરજથી આચાર્ય બીજાની સંભાળ કેવી રીતે રાખે છે?'],
[135,'Family & Community','પરિવાર અને સમાજ','#fce9de','Ask an elder how this custom was followed in their village.','વડીલને પૂછો કે તેમના ગામમાં આ રિવાજ કેવી રીતે પળાતો.'],
[175,'A Life of Devotion','ભક્તિભર્યું જીવન','#e0f3ed','How is this different from your day at home?','તમારા ઘરની દિનચર્યા કરતાં અહીં શું જુદું છે?'],
[203,'Final Blessings','અંતિમ આશીર્વાદ','#fce6ed','Which teaching would you like to remember tomorrow?','કાલે કઈ શિખામણ યાદ રાખશો?']]
const end=i=>(topics[i+1]?.[0]||213)-1,group=k=>topics.findLastIndex(x=>x[0]<=k)
const art=i=>'<div aria-hidden="true" class="art" style="--x:'+i%3*50+'%;--y:'+Math.floor(i/3)*50+'%"></div>'
const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+p+'</svg>'
const book=svg('<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>'),home=svg('<path d="M3 10l9-8 9 8v11h-6v-7H9v7H3z"/>'),star=svg('<path fill="#ffcd43" stroke="#da8a10" d="M12 2l3.1 6.2 7 1-5 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5-5 7-1z"/>'),logo=svg('<path fill="#eb692d" stroke="none" d="M12 1Q4 9 12 16Q20 9 12 1M2 6q0 10 9 11Q8 8 2 6m20 0q0 10-9 11 3-9 9-11"/><path stroke="#188057" d="M2 16q6 5 10 5 5-1 10-5"/>')
const all=()=>t('All Shlokas','બધા શ્લોક'),label=k=>t('Shloka ','શ્લોક ')+n(k)
function render(){
let [view,id]=location.hash.slice(1).split('/'),k=+id
if(!['stars','all','topic','read'].includes(view)||view==='topic'&&!topics[k]||view==='read'&&!data[k-1])view='home'
document.documentElement.lang=lang?'gu':'en'
$('header').innerHTML='<a class="brand" href="#home"><img src="apple-touch-icon.png" alt="">'+'<span>'+t('Shikshapatri <b>Kids</b>','શિક્ષાપત્રી <b>બાળકો માટે</b>')+'</span></a><nav>'+[['home',home,t('Home','ઘર')],['all',book,all()],['stars',star,t('My Stars','મારા તારા')]].map(([v,x,y])=>'<a href="#'+v+'" class="'+(view===v?'active':'')+'">'+x+y+'</a>').join('')+'</nav><div class="lang">'+['English','ગુજરાતી'].map((v,i)=>'<button class="'+(lang===i?'on':'')+'" aria-pressed="'+(lang===i)+'" onclick="switchLang('+i+')">'+v+'</button>').join('')+'</div>'
$('footer').innerHTML=t('Short lessons for children, adapted from the Sanskrit shlokas at ','બાળકો માટે સરળ ભાવાર્થ. મૂળ સંસ્કૃત શ્લોકોનો સ્રોત ')+ '<a href="https://vachanamrut.in/" target="_blank" rel="noopener">Vachanamrut.in</a>'
setupNav(view,k);const main=$('main')
if(view==='home'){
main.innerHTML='<section class="hero"><div class="intro"><h1>'+t('Shikshapatri <span>for Kids</span>','બાળકો માટે <span>શિક્ષાપત્રી</span>')+'</h1><p>'+t('Discover all 212 shlokas of Bhagwan Swaminarayan in simple words.','ભગવાન સ્વામિનારાયણના બધા ૨૧૨ શ્લોકો સરળ ભાષામાં સમજીએ.')+'</p><a class="cta" href="#read/'+last+'">'+book+(last>1?t('Continue at ','આગળ વાંચો ')+label(last):t('Start Reading','વાંચવાનું શરૂ કરીએ'))+'</a></div></section><div class="title"><h2>'+t('Explore by Topic','વિષય પ્રમાણે વાંચીએ')+'</h2><a href="#all">'+t('View all 212','બધા ૨૧૨ જુઓ')+'</a></div><div class="grid">'+topics.map((x,i)=>'<a class="card" style="background:'+x[3]+'" href="#topic/'+i+'">'+art(i)+'<div><h3>'+x[1+lang]+'</h3><small>'+t('Shlokas ','શ્લોક ')+n(x[0])+' - '+n(end(i))+'</small></div></a>').join('')+'</div>'
}else if(view==='read'){
last=k;save('last',k)
let i=group(k),x=topics[i],v=data[k-1],adult=k>=123&&k<203
main.innerHTML='<div class="reader"><div class="actions"><a class="link" href="#topic/'+i+'">'+x[1+lang]+'</a><a class="link" href="#all">'+all()+'</a></div><article class="page" style="background:'+x[3]+'">'+scene(k)+'<h2>'+label(k)+'</h2>'+(adult?'<small>'+t('Read together · A rule for adults','સાથે વાંચીએ · વડીલો માટેનો નિયમ')+'</small>':'')+'<p>'+v[lang]+'</p><button id="collect" class="cta" onclick="collect('+k+')"></button><details><summary>'+t('Original Sanskrit shloka','મૂળ સંસ્કૃત શ્લોક')+'</summary><pre lang="sa"></pre></details><div class="prompt"><b>'+t('Let’s talk','ચાલો વાત કરીએ')+'</b>'+question(k,x)+'</div></article><div class="actions">'+(k>1?'<a class="minor" href="#read/'+(k-1)+'">'+t('Previous','પાછળ')+'</a>':'<a class="minor" href="#home">'+t('Home','ઘર')+'</a>')+'<b>'+n(k)+' / '+n(212)+'</b>'+(k<212?'<a class="minor" href="#read/'+(k+1)+'">'+t('Next','આગળ')+'</a>':'<a class="minor" href="#stars">'+t('My Stars','મારા તારા')+'</a>')+'</div></div>'
$('pre').textContent=v[2];paint(k)
}else{
let title=view==='topic'?topics[k][1+lang]:view==='stars'?t('My Stars','મારા તારા')+' · '+n(stars.size)+' / '+n(212):all()
main.innerHTML='<div class="title"><h2>'+title+'</h2><a href="#'+(view==='topic'?'all':'home')+'">'+(view==='topic'?all():t('Home','ઘર'))+'</a></div>'+(view==='stars'?'<p>'+t('Collect a star after you read a shloka. Stars are saved on this device.','શ્લોક વાંચીને તારો મેળવો. તારા આ ઉપકરણમાં સચવાય છે.')+'</p>':'<input type="search" aria-label="'+all()+'" placeholder="'+t('Find a shloka by number or word','નંબર કે શબ્દથી શ્લોક શોધો')+'">')+'<div class="rows"></div>'
function list(){
let q=($('input')?.value||'').trim().toLowerCase().replace(/[૦-૯]/g,c=>'૦૧૨૩૪૫૬૭૮૯'.indexOf(c))
$('.rows').innerHTML=data.map((v,j)=>{
let m=j+1,i=group(m)
if(view==='topic'&&k!==i||view==='stars'&&!stars.has(m)||q&&(/^\d+$/.test(q)?+q!==m:!v.join(' ').toLowerCase().includes(q)))return ''
return '<a class="row" href="#read/'+m+'">'+scene(m,true)+'<div><b>'+label(m)+'</b>'+v[lang]+'</div>'+(stars.has(m)?star:'')+'</a>'
}).join('')||(view==='stars'?'<a class="cta" href="#read/1">'+book+t('Read your first shloka','પહેલો શ્લોક વાંચો')+'</a>':'<p>'+t('No match. Try another word or number.','બીજો શબ્દ કે નંબર શોધો.')+'</p>')
}
if($('input'))$('input').oninput=list;list()
}}
function question(k,x){
let a={
3:['Who stands behind the two Acharyas?','બંને આચાર્યોની પાછળ કોણ ઊભું છે?'],
4:['Who is reading the letter to the family?','પરિવારને પત્ર કોણ વાંચી સંભળાવે છે?'],
5:['Who has come to listen to Muktanand Swami?','મુક્તાનંદ સ્વામીની વાત સાંભળવા કોણ આવ્યું છે?'],
6:['Look at the children’s hands. How do you receive blessings?','બાળકોના હાથ જુઓ. તમે આશીર્વાદ કેવી રીતે લો છો?'],
7:['Can you find the little squirrel? How can we care for tiny creatures too?','નાની ખિસકોલી દેખાય છે? આપણે નાના જીવોની કાળજી કેવી રીતે લઈ શકીએ?'],
8:['Who would you like to read a shloka with today?','આજે તમને કોની સાથે શ્લોક વાંચવો ગમશે?'],
9:['Where could the children play ball next time to keep the pots safe?','ફરી કૂંડું ન તૂટે એ માટે બાળકો દડાથી ક્યાં રમી શકે?'],
1:['Who stands to Krishna’s left?','કૃષ્ણની ડાબી બાજુએ કોણ છે?'],2:['Where did Maharaj write His letter?','મહારાજે પત્ર ક્યાંથી લખ્યો?'],11:['What could you do if an ant is on your path?','રસ્તામાં કીડી હોય તો શું કરશો?'],14:['Which grown-up could you talk to today?','તમે આજે કયા વડીલ સાથે વાત કરી શકો?'],17:['What would you say before picking a flower?','ફૂલ લેતાં પહેલાં તમે શું કહેશો?'],49:['Who will you remember when you wake up?','ઊઠીને કોને યાદ કરશો?'],145:['If you spend two coins, how many are left?','બે સિક્કા વાપરો તો કેટલા બચે?'],182:['When does helping come first?','મદદ કરવી ક્યારે સૌથી જરૂરી છે?'],201:['Who can help you feel safe?','તમને સુરક્ષિત રહેવામાં કોણ મદદ કરી શકે?'],212:['Who would you like to pray for today?','આજે કોના માટે પ્રાર્થના કરશો?']}[k]
return a?a[lang]:k%3===0?t('How would you explain this shloka to a friend?','આ શ્લોક મિત્રને કેવી રીતે સમજાવશો?'):k%3===1?t('What would you like to ask an elder about this?','આ વાત વિશે વડીલને શું પૂછવું ગમશે?'):x[4+lang]}
function paint(k){let b=$('#collect'),on=stars.has(k);b.classList.toggle('earned',on);b.setAttribute('aria-pressed',on);b.innerHTML=star+(on?t('Star collected!','તારો મળ્યો!'):t('Collect a star','તારો મેળવો'))}
function collect(k){if(stars.has(k))stars.delete(k);else stars.add(k);save('stars',[...stars]);paint(k)}
function switchLang(i){let q=$('input')?.value,d=$('details')?.open;lang=i;save('lang',i);render();if(q){$('input').value=q;$('input').oninput()}if(d)$('details').open=true}
fetch('verses.json').then(r=>r.json()).then(a=>{data=a;render();window.onhashchange=()=>{render();scrollTo(0,0)}})

let installEvent
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault()
 installEvent=e
})
window.addEventListener('appinstalled',()=>{$('#install')?.remove();installEvent=null})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline reading unavailable',e))

function setupNav(view,k){
 const nav=$('nav')
 const resume=view==='read'?k:last
 const mark=svg('<path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z"/>')
 const tabs=[
 ['home',home,t('Home','મુખ્ય')],
 ['all',book,t('Shlokas','શ્લોકો')],
 ['read/'+resume,mark,t('Read','વાંચો')],
 ['stars',star,t('My Stars','મારા તારા')]
 ]
 nav.innerHTML=tabs.map(([route,icon,name])=>{
  const active=(view==='topic'?'all':view)===route.split('/')[0]
  return '<a href="#'+route+'" '+(active?'class="active" aria-current="page"':'')+'>'+icon+'<span>'+name+'</span></a>'
 }).join('')
 nav.querySelectorAll('a')[2].title=label(resume)
 if(!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone){
  $('footer').insertAdjacentHTML('afterbegin','<button id="install" class="minor">'+svg('<path d="M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6"/>')+' '+t('Add to Home Screen','હોમ સ્ક્રીન પર ઉમેરો')+'</button>')
  $('#install').onclick=async()=>{
   if(installEvent){const e=installEvent;installEvent=null;await e.prompt();return}
   const dialog=document.createElement('dialog')
   dialog.innerHTML='<h3>'+t('Add to Home Screen','હોમ સ્ક્રીન પર ઉમેરો')+'</h3><p><b>iPhone / iPad</b><br>'+t('Open this page in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown and tap Add.','Safariમાં આ પાનું ખોલો. Share દબાવી Add to Home Screen પસંદ કરો. Open as Web App દેખાય તો ચાલુ કરો અને Add દબાવો.')+'</p><p><b>Android</b><br>'+t('Open the Chrome menu and choose Add to Home screen or Install app.','Chromeના મેનુમાં Add to Home screen કે Install app પસંદ કરો.')+'</p><button class="minor">'+t('Close','બંધ કરો')+'</button>'
   document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.showModal()
  }
 }
}

const descriptions=[
 ['Maharaj meditates on Radha and Krishna in Vrindavan.','મહારાજ વૃંદાવનનાં રાધાકૃષ્ણનું ધ્યાન ધરે છે.'],
 ['Maharaj writes beside an inkpot with Vadtal mandir in the distance.','મહારાજ ખડિયા પાસે બેસીને પત્ર લખે છે. દૂર વડતાલનું મંદિર દેખાય છે.'],
 ['The two young Acharyas stand with their fathers at the mandir.','મંદિરમાં બંને યુવાન આચાર્યો પોતાના પિતા સાથે ઊભા છે.'],
 ['A brahmachari reads the letter with a father and two children.','એક બ્રહ્મચારી પિતા અને બે બાળકો સાથે પત્ર વાંચે છે.'],
 ['Muktanand Swami reads the letter to women and men in the sabha.','મુક્તાનંદ સ્વામી સભામાં બહેનો અને ભાઈઓને પત્ર વાંચી સંભળાવે છે.'],
 ['Maharaj raises His hand to bless two children who have joined their palms.','બે બાળકો હાથ જોડીને બેઠાં છે. મહારાજ હાથ ઊંચો કરીને આશીર્વાદ આપે છે.'],
 ['A cow, a fawn, a squirrel and two children gather around Maharaj.','મહારાજની આસપાસ ગાય, હરણનું બચ્ચું, ખિસકોલી અને બે બાળકો છે.'],
 ['Two smiling children read a holy book together in the garden.','બે બાળકો બગીચામાં હસતાં હસતાં સાથે ધર્મગ્રંથ વાંચે છે.'],
 ['A girl comforts a sad boy beside a ball and a broken flowerpot.','દડો અને તૂટેલું કૂંડું પાસે પડ્યાં છે. છોકરી ઉદાસ છોકરાને સાંત્વના આપે છે.']
]
descriptions.push(...[
 [
  "Children treasure Maharaj’s letter.",
  "બાળકો મહારાજનો પત્ર પ્રેમથી સાચવે છે."
 ],
 [
  "A boy watches for ants on the path.",
  "છોકરો રસ્તા પરની કીડીઓનું ધ્યાન રાખે છે."
 ],
 [
  "A girl gives a goat flowers.",
  "છોકરી બકરીને ફૂલ આપે છે."
 ],
 [
  "A prince helps a fallen friend.",
  "રાજકુમાર પડી ગયેલા મિત્રને મદદ કરે છે."
 ],
 [
  "A mother comforts her child.",
  "મા બાળકને સાંત્વના આપે છે."
 ],
 [
  "Children choose a vegetarian meal.",
  "બાળકો શાકાહારી ભોજન પસંદ કરે છે."
 ],
 [
  "Children mend a kite together.",
  "બાળકો સાથે મળીને પતંગ સાંધે છે."
 ],
 [
  "A girl asks the gardener about picking flowers.",
  "છોકરી ફૂલ લેવા માળીને પૂછે છે."
 ],
 [
  "A couple walks past a dice game.",
  "દંપતી પાસાની રમત પાસેથી આગળ નીકળી જાય છે."
 ],
 [
  "A child asks grandmother about prasad.",
  "બાળકી દાદીને પ્રસાદ વિશે પૂછે છે."
 ],
 [
  "A boy tells his mother about a broken cup.",
  "છોકરો માને તૂટેલા કપની વાત કહે છે."
 ],
 [
  "Children respectfully listen to an elder.",
  "બાળકો આદરથી વડીલને સાંભળે છે."
 ],
 [
  "A family brings a gentle offering near the goats.",
  "બકરીઓની પાસે પરિવાર પૂજાની ભેટ લાવે છે."
 ],
 [
  "Children bow at a Shiva temple.",
  "બાળકો શિવમંદિરે નમન કરે છે."
 ],
 [
  "A child prepares for school while his father gets ready for work.",
  "દીકરો શાળા માટે અને પિતા કામ માટે તૈયાર થાય છે."
 ],
 [
  "A sadhu shares a Krishna story.",
  "સાધુ કૃષ્ણકથા કહે છે."
 ],
 [
  "A girl tells her teacher about a friend.",
  "છોકરી શિક્ષિકાને મિત્ર વિશે કહે છે."
 ],
 [
  "Children return a lost purse.",
  "બાળકો ખોવાયેલું પાકીટ પાછું આપે છે."
 ],
 [
  "A boy sees a man with prayer beads looking at money.",
  "છોકરો માળાવાળા માણસને પૈસા તરફ જોતાં જુએ છે."
 ],
 [
  "Grandmother shows a picture of Varaha.",
  "દાદી વરાહ ભગવાનનું ચિત્ર બતાવે છે."
 ],
 [
  "A mother strains water through cloth.",
  "મા કપડાથી પાણી ગાળે છે."
 ],
 [
  "A doctor explains a medicine to a family.",
  "ડૉક્ટર પરિવારને દવા વિશે સમજાવે છે."
 ],
 [
  "Children clean a riverbank.",
  "બાળકો નદીકિનારો સાફ કરે છે."
 ],
 [
  "Children ask to enter at the front door.",
  "બાળકો બારણે ઊભાં રહી અંદર આવવા પૂછે છે."
 ],
 [
  "A calm conversation in a royal court.",
  "રાજદરબારમાં શાંતિથી વાત થાય છે."
 ],
 [
  "Children greet their teacher.",
  "બાળકો શિક્ષકને નમન કરે છે."
 ],
 [
  "A boy practises writing on a slate.",
  "છોકરો પાટી પર લખવાનો અભ્યાસ કરે છે."
 ],
 [
  "A child offers flowers to a guru.",
  "બાળકી ગુરુને ફૂલ આપે છે."
 ],
 [
  "Children play ball in comfortable clothes.",
  "બાળકો અનુકૂળ કપડાંમાં દડો રમે છે."
 ],
 [
  "A boy shares fruit near a Krishna shrine.",
  "છોકરો કૃષ્ણની મૂર્તિ પાસે ફળ વહેંચે છે."
 ],
 [
  "Devotees leave room for each other at the mandir.",
  "મંદિરમાં ભક્તો એકબીજા માટે જગ્યા રાખે છે."
 ],
 [
  "A father shows his son a tulsi kanthi.",
  "પિતા દીકરાને તુલસીની કંઠી બતાવે છે."
 ],
 [
  "A child prepares sandalwood paste.",
  "બાળક ચંદન ઘસે છે."
 ],
 [
  "A mother makes a chandlo inside a tilak.",
  "મા તિલકની વચ્ચે ચાંદલો કરે છે."
 ],
 [
  "Devotees wear tulsi beads and tilak.",
  "ભક્તોએ તુલસીની કંઠી અને તિલક ધારણ કર્યાં છે."
 ],
 [
  "A wooden necklace is offered to Krishna.",
  "કૃષ્ણને લાકડાની કંઠી ધરાવાય છે."
 ],
 [
  "An elder shows rudraksha beads.",
  "વડીલ રુદ્રાક્ષની માળા બતાવે છે."
 ],
 [
  "Narayan and Shiv share a radiant glow.",
  "નારાયણ અને શિવ એક જ તેજમાં દેખાય છે."
 ],
 [
  "A child takes care of a loose sandal.",
  "બાળક ઢીલું પડેલું ચંપલ સરખું કરે છે."
 ],
 [
  "A boy wakes and prays at dawn.",
  "છોકરો વહેલી સવારે ઊઠીને પ્રાર્થના કરે છે."
 ],
 [
  "A boy brushes his teeth.",
  "છોકરો દાંત સાફ કરે છે."
 ],
 [
  "A child sits on a mat for achaman.",
  "બાળક આચમન કરવા આસન પર બેઠું છે."
 ],
 [
  "Parents prepare their forehead marks for puja.",
  "માતાપિતા પૂજા માટે તિલક ચાંદલો કરે છે."
 ],
 [
  "An elderly devotee remembers Krishna in her mind.",
  "વૃદ્ધ ભક્ત મનમાં કૃષ્ણને યાદ કરે છે."
 ],
 [
  "Children bow to Radha and Krishna.",
  "બાળકો રાધાકૃષ્ણને પ્રણામ કરે છે."
 ],
 [
  "King Ambarish worships Krishna.",
  "અંબરીષ રાજા કૃષ્ણની પૂજા કરે છે."
 ],
 [
  "A devotee worships a Shaligram with sandalwood.",
  "ભક્ત ચંદનથી શાલિગ્રામની પૂજા કરે છે."
 ],
 [
  "Children sing a kirtan with cymbals.",
  "બાળકો મંજીરાં સાથે કીર્તન ગાય છે."
 ],
 [
  "A family offers a meal to Krishna.",
  "પરિવાર કૃષ્ણને થાળ ધરાવે છે."
 ],
 [
  "A devotee gazes at Krishna in golden light.",
  "ભક્ત સોનેરી પ્રકાશમાં કૃષ્ણનાં દર્શન કરે છે."
 ],
 [
  "Water and fruit are offered to Krishna.",
  "કૃષ્ણને પાણી અને ફળ ધરાવાય છે."
 ],
 [
  "An elder entrusts a murti to another devotee.",
  "વડીલ બીજા ભક્તને મૂર્તિની સેવા સોંપે છે."
 ],
 [
  "An Acharya gives a devotee a Krishna murti.",
  "આચાર્ય ભક્તને કૃષ્ણની મૂર્તિ આપે છે."
 ],
 [
  "Devotees sing at the mandir at sunset.",
  "સાંજે મંદિરમાં ભક્તો ગાય છે."
 ],
 [
  "Children celebrate with music and kirtan.",
  "બાળકો વાજિંત્રો અને કીર્તન સાથે ઉત્સવ ઊજવે છે."
 ],
 [
  "Children read scripture with grandfather.",
  "બાળકો દાદા સાથે શાસ્ત્ર વાંચે છે."
 ],
 [
  "Children share the work of preparing flowers.",
  "બાળકો ફૂલ તૈયાર કરવાનું કામ વહેંચે છે."
 ],
 [
  "A family thanks a helper with food and clothes.",
  "પરિવાર મદદ કરનારને ભોજન અને કપડાં આપે છે."
 ],
 [
  "A child speaks quietly near books.",
  "બાળક પુસ્તકો પાસે ધીમેથી વાત કરે છે."
 ],
 [
  "Children welcome an elderly guru.",
  "બાળકો વૃદ્ધ ગુરુને આવકારે છે."
 ],
 [
  "Children sit respectfully in sabha.",
  "બાળકો સભામાં આદરથી બેઠાં છે."
 ],
 [
  "A family brings a gift to the Acharya.",
  "પરિવાર આચાર્ય માટે ભેટ લાવે છે."
 ],
 [
  "Devotees welcome the Acharya at the gate.",
  "ભક્તો દ્વારે આચાર્યને આવકારે છે."
 ],
 [
  "A runner stops to help a friend.",
  "દોડતો છોકરો મિત્રની મદદ માટે રોકાય છે."
 ],
 [
  "A girl follows an elder’s example by watering plants.",
  "છોકરી વડીલ પાસેથી શીખીને છોડને પાણી આપે છે."
 ],
 [
  "A child speaks privately with grandmother.",
  "બાળક દાદી સાથે અંગત વાત કરે છે."
 ],
 [
  "Children make a promise to Krishna in the rainy season.",
  "ચોમાસામાં બાળકો કૃષ્ણ સામે નિયમ લે છે."
 ],
 [
  "Children sing and chant with prayer beads.",
  "બાળકો કીર્તન ગાય છે અને માળા ફેરવે છે."
 ],
 [
  "A child bows fully before God.",
  "બાળક ભગવાનને દંડવત્ પ્રણામ કરે છે."
 ],
 [
  "A family decorates Krishna’s swing.",
  "પરિવાર કૃષ્ણનો હિંડોળો શણગારે છે."
 ],
 [
  "A devotee studies during the day.",
  "ભક્ત દિવસે અભ્યાસ કરે છે."
 ],
 [
  "Vitthalnathji studies a religious calendar.",
  "વિઠ્ઠલનાથજી પંચાંગ જુએ છે."
 ],
 [
  "A family prepares a shrine for a festival.",
  "પરિવાર ઉત્સવ માટે ઘરમંદિર શણગારે છે."
 ],
 [
  "Pilgrims approach Dwarka by the sea.",
  "યાત્રાળુઓ સમુદ્રકાંઠે દ્વારકા પહોંચે છે."
 ],
 [
  "Vishnu, Shiv, Ganapati, Parvati and Surya.",
  "વિષ્ણુ, શિવ, ગણપતિ, પાર્વતી અને સૂર્ય."
 ],
 [
  "A mother and son pray before Hanuman.",
  "મા અને દીકરો હનુમાનજી સામે પ્રાર્થના કરે છે."
 ],
 [
  "A family prays indoors during an eclipse.",
  "ગ્રહણ વખતે પરિવાર ઘરમાં પ્રાર્થના કરે છે."
 ],
 [
  "A family gives grain in charity.",
  "પરિવાર અનાજનું દાન કરે છે."
 ],
 [
  "A family welcomes a new baby.",
  "પરિવાર નવજાત શિશુને આવકારે છે."
 ],
 [
  "A scholar and a guard serve their village.",
  "વિદ્વાન અને રક્ષક ગામની સેવા કરે છે."
 ],
 [
  "Farmers bring grain to a merchant.",
  "ખેડૂતો વેપારી પાસે અનાજ લાવે છે."
 ],
 [
  "A family offers flowers in memory of their ancestors.",
  "પરિવાર પૂર્વજોની યાદમાં ફૂલ અર્પે છે."
 ],
 [
  "Children put a fallen plant back in the soil.",
  "બાળકો પડી ગયેલા છોડને ફરી વાવે છે."
 ],
 [
  "A teacher opens a scripture beside other holy books.",
  "ગુરુ બીજા ગ્રંથો પાસે એક શાસ્ત્ર ખોલે છે."
 ],
 [
  "Krishna teaches Arjun on a chariot.",
  "કૃષ્ણ રથમાં અર્જુનને ઉપદેશ આપે છે."
 ],
 [
  "Yajnavalkya Rishi writes beside a stack of books.",
  "યાજ્ઞવલ્ક્ય ઋષિ ગ્રંથો પાસે બેસીને લખે છે."
 ],
 [
  "Children sit under a tree listening to scripture.",
  "બાળકો ઝાડ નીચે બેસીને શાસ્ત્ર સાંભળે છે."
 ],
 [
  "Scholars compare a book with its explanation.",
  "વિદ્વાનો ગ્રંથ અને તેની સમજ સાથે વાંચે છે."
 ],
 [
  "A teacher shows two parts of the Bhagavat.",
  "ગુરુ ભાગવતના બે ભાગ બતાવે છે."
 ],
 [
  "Three books represent devotion, yoga and dharma.",
  "ત્રણ ગ્રંથ ભક્તિ, યોગ અને ધર્મની યાદ અપાવે છે."
 ],
 [
  "Ramanujacharya writes an explanation of scripture.",
  "રામાનુજાચાર્ય શાસ્ત્રની સમજ લખે છે."
 ],
 [
  "A girl finds Krishna in a book.",
  "બાળકીને પુસ્તકમાં કૃષ્ણનું ચિત્ર મળે છે."
 ],
 [
  "A child shares food near a shrine.",
  "બાળક મંદિર પાસે ભોજન વહેંચે છે."
 ],
 [
  "A girl offers a lotus to Krishna.",
  "છોકરી કૃષ્ણને કમળ અર્પે છે."
 ],
 [
  "A boy leaves his toys to focus on Krishna.",
  "છોકરો રમકડાં મૂકીને કૃષ્ણમાં ધ્યાન આપે છે."
 ],
 [
  "A tiny light shines at a boy’s heart.",
  "છોકરાના હૃદયમાં નાનકડો પ્રકાશ ઝળકે છે."
 ],
 [
  "A child sees his reflection through a haze.",
  "બાળક ઝાંખા પ્રકાશમાં પોતાનું પ્રતિબિંબ જુએ છે."
 ],
 [
  "A child remembers Krishna within her heart.",
  "બાળકી પોતાના હૃદયમાં કૃષ્ણને યાદ કરે છે."
 ],
 [
  "The golden murti of Harikrishna Maharaj stands by a lotus pond with one hand raised in blessing.",
  "કમળના તળાવ પાસે હરિકૃષ્ણ મહારાજની સુવર્ણ મૂર્તિ ઊભી છે. એક હાથ આશીર્વાદ આપે છે."
 ],
 [
  "Radha with Krishna and Lakshmi with Narayan.",
  "રાધાકૃષ્ણ અને લક્ષ્મીનારાયણનાં દર્શન."
 ],
 [
  "Nar and Narayan sit in the mountains.",
  "નરનારાયણ પર્વતોમાં બિરાજે છે."
 ],
 [
  "Radha stays close to Krishna as He plays.",
  "કૃષ્ણ વાંસળી વગાડે છે ત્યારે રાધાજી પાસે છે."
 ],
 [
  "Krishna and Vishnu appear in a single glow.",
  "કૃષ્ણ અને વિષ્ણુ એક જ પ્રકાશમાં દેખાય છે."
 ],
 [
  "People of different ages sing to Krishna.",
  "જુદી જુદી ઉંમરના ભક્તો કૃષ્ણને ભજે છે."
 ],
 [
  "Children sing with saints.",
  "બાળકો સંતો સાથે કીર્તન ગાય છે."
 ],
 [
  "A girl meditates before a Krishna murti.",
  "બાળકી કૃષ્ણની મૂર્તિ સામે ધ્યાન ધરે છે."
 ],
 [
  "A boy meditates in golden light.",
  "છોકરો સોનેરી પ્રકાશમાં ધ્યાન ધરે છે."
 ],
 [
  "Grandfather shares a story of little Krishna.",
  "દાદા બાળ કૃષ્ણની વાર્તા કહે છે."
 ],
 [
  "Devotees read scripture together at a holy place.",
  "ભક્તો તીર્થમાં સાથે મળીને પાઠ કરે છે."
 ],
 [
  "A girl calls for help for a boy who fell.",
  "છોકરી પડી ગયેલા છોકરા માટે મદદ બોલાવે છે."
 ],
 [
  "An elder chooses baskets to suit each person.",
  "વડીલ દરેકની શક્તિ પ્રમાણે ટોપલી આપે છે."
 ],
 [
  "Devotees serve Krishna among the cows of Golok.",
  "ગોલોકમાં ગાયો વચ્ચે ભક્તો કૃષ્ણની સેવા કરે છે."
 ],
 [
  "Maharaj speaks to families and saints together.",
  "મહારાજ પરિવારો અને સંતો સાથે વાત કરે છે."
 ],
 [
  "Two Acharyas discuss their duties.",
  "બે આચાર્યો પોતાની ફરજ વિશે વાત કરે છે."
 ],
 [
  "An Acharya takes care of a bird.",
  "આચાર્ય પક્ષીની સંભાળ રાખે છે."
 ],
 [
  "An Acharya gently declines money.",
  "આચાર્ય નમ્રતાથી પૈસા લેવાની ના પાડે છે."
 ],
 [
  "An Acharya checks grain stored at the mandir.",
  "આચાર્ય મંદિરમાં રાખેલું અનાજ તપાસે છે."
 ],
 [
  "An Acharya worships Ganapati and Hanuman.",
  "આચાર્ય ગણપતિ અને હનુમાનજીનું પૂજન કરે છે."
 ],
 [
  "Maharaj blesses the two Acharyas.",
  "મહારાજ બંને આચાર્યોને આશીર્વાદ આપે છે."
 ],
 [
  "An Acharya welcomes saffron-robed sadhus.",
  "આચાર્ય ભગવાં વસ્ત્રવાળા સાધુઓને આવકારે છે."
 ],
 [
  "An Acharya oversees worship of Lakshmi-Narayan.",
  "આચાર્ય લક્ષ્મીનારાયણની સેવા જુએ છે."
 ],
 [
  "A traveller receives a meal at the mandir.",
  "મંદિરમાં મુસાફરને ભોજન મળે છે."
 ],
 [
  "An Acharya visits a classroom full of children.",
  "આચાર્ય બાળકોના વર્ગમાં આવે છે."
 ],
 [
  "An Acharya’s wife gives a woman a kanthi.",
  "આચાર્યનાં પત્ની એક બહેનને કંઠી આપે છે."
 ],
 [
  "An Acharya’s wife greets visitors across a courtyard.",
  "આચાર્યનાં પત્ની આંગણાની સામે ઊભેલા મહેમાનોને નમન કરે છે."
 ],
 [
  "Two people greet each other from a distance.",
  "બે વ્યક્તિ દૂરથી એકબીજાને નમન કરે છે."
 ],
 [
  "A family gathers in an open courtyard.",
  "પરિવાર ખુલ્લા આંગણામાં ભેગો થાય છે."
 ],
 [
  "A man walks away from the palace.",
  "એક પુરુષ મહેલથી દૂર જાય છે."
 ],
 [
  "A family offers food to a guest.",
  "પરિવાર મહેમાનને જમાડે છે."
 ],
 [
  "A girl brings water for her grandfather.",
  "છોકરી દાદા માટે પાણી લાવે છે."
 ],
 [
  "A farmer feeds his oxen.",
  "ખેડૂત બળદને ચારો આપે છે."
 ],
 [
  "A family puts grain away for later.",
  "પરિવાર આગળ માટે અનાજ ભરી રાખે છે."
 ],
 [
  "Children bring water for cattle.",
  "બાળકો ગાય અને વાછરડા માટે પાણી લાવે છે."
 ],
 [
  "Men record a land agreement in front of a witness.",
  "સાક્ષી સામે જમીનનું લખાણ થાય છે."
 ],
 [
  "Families discuss a written agreement at a wedding.",
  "પરિવારો લગ્નમાં લખાણ વિશે વાત કરે છે."
 ],
 [
  "A girl counts coins before buying a toy.",
  "છોકરી રમકડું ખરીદતાં પહેલાં સિક્કા ગણે છે."
 ],
 [
  "A boy records money in a notebook.",
  "છોકરો નોટમાં પૈસાનો હિસાબ લખે છે."
 ],
 [
  "Parents set aside grain for Krishna.",
  "માતાપિતા કૃષ્ણ માટે અનાજ અલગ રાખે છે."
 ],
 [
  "A family celebrates the completion of a vow.",
  "પરિવાર વ્રતનું ઉજવણું કરે છે."
 ],
 [
  "A child offers bilva leaves to Mahadev.",
  "બાળકી મહાદેવને બીલીપત્ર ચડાવે છે."
 ],
 [
  "A man leaves the temple vessels in their place.",
  "પુરુષ મંદિરનાં વાસણો ત્યાં જ રહેવા દે છે."
 ],
 [
  "A family politely declines food on the way to the mandir.",
  "પરિવાર મંદિરના રસ્તે ભોજન લેવાની નમ્રતાથી ના પાડે છે."
 ],
 [
  "A carpenter is paid for his work.",
  "સુથારને તેના કામના પૈસા મળે છે."
 ],
 [
  "A family looks at farmland dried by drought.",
  "પરિવાર દુકાળથી સુકાયેલું ખેતર જુએ છે."
 ],
 [
  "A family travels to a greener village by cart.",
  "પરિવાર ગાડામાં હરિયાળા ગામ તરફ જાય છે."
 ],
 [
  "A family offers grain in a peaceful yagna.",
  "પરિવાર અહિંસક યજ્ઞમાં અનાજની આહુતિ આપે છે."
 ],
 [
  "Devotees decorate a mandir for a festival.",
  "ભક્તો ઉત્સવ માટે મંદિર શણગારે છે."
 ],
 [
  "A king looks after village children.",
  "રાજા ગામનાં બાળકોની કાળજી રાખે છે."
 ],
 [
  "A king studies a map with his advisers.",
  "રાજા મંત્રીઓ સાથે નકશો જુએ છે."
 ],
 [
  "A woman brings water to her husband.",
  "પત્ની પતિ માટે પાણી લાવે છે."
 ],
 [
  "A married couple honours their wedding vows.",
  "પતિપત્ની લગ્નનાં વચન યાદ કરે છે."
 ],
 [
  "A woman arranges her sari.",
  "બહેન સાડીનો પાલવ સરખો કરે છે."
 ],
 [
  "A woman puts her jewellery away.",
  "બહેન ઘરેણાં સાચવીને મૂકે છે."
 ],
 [
  "A widow offers flowers to Krishna.",
  "વિધવા બહેન કૃષ્ણને ફૂલ અર્પે છે."
 ],
 [
  "An older woman greets a visitor from a distance.",
  "વડીલ બહેન દૂરથી મહેમાનને આવકારે છે."
 ],
 [
  "An older woman lovingly holds a baby.",
  "વડીલ બહેન બાળકને પ્રેમથી તેડે છે."
 ],
 [
  "Two women study a scripture together.",
  "બે બહેનો સાથે શાસ્ત્ર ભણે છે."
 ],
 [
  "A woman sets aside money for her needs.",
  "બહેન પોતાની જરૂરિયાત માટે પૈસા અલગ રાખે છે."
 ],
 [
  "A woman sits by a simple meal and mat.",
  "બહેન સાદા ભોજન અને સાદડી પાસે બેઠાં છે."
 ],
 [
  "A woman folds plain white cloth.",
  "બહેન સાદું સફેદ કપડું વાળે છે."
 ],
 [
  "Women speak softly in a courtyard.",
  "બહેનો આંગણામાં ધીમેથી વાત કરે છે."
 ],
 [
  "A young woman sits with her family.",
  "યુવતી પરિવાર સાથે બેઠી છે."
 ],
 [
  "A woman prays as others play Holi outside.",
  "બહાર સૌ હોળી રમે છે ત્યારે એક બહેન પ્રાર્થના કરે છે."
 ],
 [
  "A mother and daughter talk in private.",
  "મા અને દીકરી એકાંતમાં વાત કરે છે."
 ],
 [
  "A calendar, a water pot and clean clothes.",
  "દિવસિયું, પાણીનો લોટો અને સ્વચ્છ કપડાં."
 ],
 [
  "A brahmachari bows to his teacher.",
  "બ્રહ્મચારી ગુરુને નમે છે."
 ],
 [
  "A brahmachari finds a quiet spot by the river.",
  "બ્રહ્મચારી નદીકાંઠે શાંત જગ્યા શોધે છે."
 ],
 [
  "A brahmachari looks at a painting of Radha and Krishna.",
  "બ્રહ્મચારી રાધાકૃષ્ણનાં ચિત્રનાં દર્શન કરે છે."
 ],
 [
  "A brahmachari draws a lotus.",
  "બ્રહ્મચારી કમળ દોરે છે."
 ],
 [
  "A brahmachari sings with sadhus.",
  "બ્રહ્મચારી સંતો સાથે કીર્તન ગાય છે."
 ],
 [
  "A brahmachari speaks to his teacher with folded hands.",
  "બ્રહ્મચારી હાથ જોડીને ગુરુ સાથે વાત કરે છે."
 ],
 [
  "A brahmachari raises his hand to ask for space.",
  "બ્રહ્મચારી હાથ ઊંચો કરીને જગ્યા માગે છે."
 ],
 [
  "A brahmachari reaches out with a stick to help a woman on the river.",
  "બ્રહ્મચારી નદીમાં હોડીમાં બેઠેલાં બહેનને મદદ કરવા લાકડી લંબાવે છે."
 ],
 [
  "A brahmachari sits by a simple meal near a tray of sweets.",
  "મીઠાઈની બાજુમાં બ્રહ્મચારી સાદું ભોજન લઈને બેઠા છે."
 ],
 [
  "A man offers food to a brahmachari.",
  "એક ભાઈ બ્રહ્મચારીને ભોજન આપે છે."
 ],
 [
  "A teacher and a brahmachari study a scripture together.",
  "ગુરુ અને બ્રહ્મચારી સાથે શાસ્ત્ર ભણે છે."
 ],
 [
  "A Brahmin pours water from a brass pot.",
  "બ્રાહ્મણ પિત્તળના લોટામાંથી પાણી રેડે છે."
 ],
 [
  "A Brahmin prays before Vishnu at sunrise.",
  "સૂર્યોદયે બ્રાહ્મણ વિષ્ણુની પ્રાર્થના કરે છે."
 ],
 [
  "A sadhu and a brahmachari walk through a crowd.",
  "સંત અને બ્રહ્મચારી ભીડમાંથી પસાર થાય છે."
 ],
 [
  "A sadhu walks past a sweet shop.",
  "સંત મીઠાઈની દુકાન પાસેથી ચાલ્યા જાય છે."
 ],
 [
  "A sadhu folds his hands as a man offers a pouch.",
  "એક ભાઈ થેલી આપે છે ત્યારે સંત હાથ જોડે છે."
 ],
 [
  "Two sadhus travel together by lantern light.",
  "બે સંતો ફાનસના અજવાળે સાથે ચાલે છે."
 ],
 [
  "A sadhu chooses plain saffron cloth.",
  "સંત સાદું ભગવું કપડું પસંદ કરે છે."
 ],
 [
  "A family listens to a sadhu at home.",
  "પરિવાર ઘરે સંતની વાત સાંભળે છે."
 ],
 [
  "A man offers a plate of food to a sadhu.",
  "એક ભાઈ સંતને ભોજનનો થાળ આપે છે."
 ],
 [
  "A sadhu cooks near a shrine to Krishna.",
  "સંત કૃષ્ણની મૂર્તિ પાસે રસોઈ કરે છે."
 ],
 [
  "Bharatji walks quietly beside a river.",
  "ભરતજી નદીકાંઠે શાંતિથી ચાલે છે."
 ],
 [
  "Two devotees politely turn down an offer of paan.",
  "બે ભક્તો પાન લેવાની નમ્રતાથી ના પાડે છે."
 ],
 [
  "A sadhu and a brahmachari visit a family at mealtime.",
  "સંત અને બ્રહ્મચારી ભોજનના સમયે એક પરિવારને મળે છે."
 ],
 [
  "A sadhu reads under a tree away from the chatter.",
  "સંત વાતોથી દૂર ઝાડ નીચે વાંચે છે."
 ],
 [
  "A sadhu spreads a simple mat beside a lamp.",
  "સંત દીવા પાસે સાદડી પાથરે છે."
 ],
 [
  "A sadhu walks calmly past an angry man.",
  "સંત ગુસ્સે થયેલા માણસ પાસેથી શાંતિથી પસાર થાય છે."
 ],
 [
  "A sadhu walks away from two men whispering.",
  "બે માણસો અંદરોઅંદર વાત કરે છે ત્યાંથી સંત દૂર જાય છે."
 ],
 [
  "Maharaj shares a letter with the gathering.",
  "મહારાજ સભામાં સૌને પત્ર બતાવે છે."
 ],
 [
  "Maharaj writes a letter surrounded by holy books.",
  "મહારાજ શાસ્ત્રોની વચ્ચે બેસીને પત્ર લખે છે."
 ],
 [
  "Two children help Grandma sweep the courtyard.",
  "બે બાળકો દાદીને આંગણું વાળવામાં મદદ કરે છે."
 ],
 [
  "A path of lotuses leads to Krishna.",
  "કમળવાળો રસ્તો કૃષ્ણ પાસે જાય છે."
 ],
 [
  "Friends read together under a tree.",
  "મિત્રો ઝાડ નીચે સાથે વાંચે છે."
 ],
 [
  "A girl reads the Shikshapatri to a boy.",
  "દીકરી બાળકને શિક્ષાપત્રી વાંચી સંભળાવે છે."
 ],
 [
  "A boy offers flowers to the Shikshapatri.",
  "બાળક શિક્ષાપત્રીને ફૂલ અર્પે છે."
 ],
 [
  "A girl gives a friend a book wrapped in red cloth.",
  "દીકરી મિત્રને લાલ કપડામાં વીંટાળેલું પુસ્તક આપે છે."
 ],
 [
  "Maharaj finishes writing the Shikshapatri in Vadtal.",
  "મહારાજ વડતાલમાં શિક્ષાપત્રી લખવાનું પૂરું કરે છે."
 ],
 [
  "Krishna blesses the children, families and sadhus.",
  "કૃષ્ણ બાળકોને, પરિવારોને અને સંતોને આશીર્વાદ આપે છે."
 ]
])
function scene(m,thumbnail=false){
 if(!descriptions[m-1]) return art(group(m))
 return '<img class="'+(thumbnail?'sceneThumb':'scene')+'" src="scenes/'+m+'.webp" width="500" height="329" decoding="async" loading="'+(thumbnail?'lazy':'eager')+'" alt="'+(thumbnail?'':descriptions[m-1][lang])+'">'
}
