const $=s=>document.querySelector(s),get=(k,d)=>{try{return JSON.parse(localStorage.getItem('sp-'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('sp-'+k,JSON.stringify(v))}catch{}}
let lang=get('lang',0),last=get('last',1),topics=[],data=[],quizzes=[],backRoute='',activeQuiz=null
const t=(a,b)=>lang?b:a,n=i=>lang?String(i).replace(/\d/g,x=>'૦૧૨૩૪૫૬૭૮૯'[x]):i
const art=i=>'<div aria-hidden="true" class="art" style="--x:'+i%3*50+'%;--y:'+Math.floor(i/3)*50+'%"></div>'
const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+p+'</svg>'
const book=svg('<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>'),home=svg('<path d="M3 10l9-8 9 8v11h-6v-7H9v7H3z"/>'),star=svg('<path fill="#ffcd43" stroke="#da8a10" d="M12 2l3.1 6.2 7 1-5 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5-5 7-1z"/>'),logo=svg('<path fill="#eb692d" stroke="none" d="M12 1Q4 9 12 16Q20 9 12 1M2 6q0 10 9 11Q8 8 2 6m20 0q0 10-9 11 3-9 9-11"/><path stroke="#188057" d="M2 16q6 5 10 5 5-1 10-5"/>'),prevIcon=svg('<path d="M15 18l-6-6 6-6"/>'),nextIcon=svg('<path d="M9 18l6-6-6-6"/>'),quizIcon=svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),musicIcon=svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),calIcon=svg('<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>'),sparkIcon=svg('<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>')
const all=()=>t('All Shlokas','બધા શ્લોક'),label=k=>t('Shloka ','શ્લોક ')+n(k)
const topicTitle=x=>lang?x.title_gu:x.title_en
const shlokaKids=v=>lang?v.kids_gu:v.kids_en
const quizTitle=q=>lang?q.title_gu:q.title_en
const quizDesc=q=>lang?q.desc_gu:q.desc_en
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function shuffle(arr){
const a=arr.slice()
for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
return a
}
function renderStars(count,max=3){
return '<span class="quiz-stars" aria-label="'+count+' / '+max+' stars">'+Array.from({length:max},(_,i)=>'<span class="'+(i<count?'on':'off')+'">'+star+'</span>').join('')+'</span>'
}
function render(){
let [view,id]=location.hash.slice(1).split('/'),k=+id
if(view==='stars'){view='quiz';id=undefined;k=0}
if(!['world','home','quiz','all','topic','read'].includes(view)||view==='topic'&&!topics[k]||view==='read'&&!data[k-1]||(view==='quiz'&&id&&!quizzes.find(q=>q.id===k)))view='world'
const isQuizPlay=view==='quiz'&&!!id&&k>0
document.documentElement.lang=lang?'gu':'en'
document.body.dataset.view=isQuizPlay?'quiz-play':view
$('header').innerHTML='<a class="brand" href="#world"><img src="apple-touch-icon.png" alt="">'+'<span>'+t('Harikrishna <b>World</b>','હરિકૃષ્ણ <b>વર્લ્ડ</b>')+'</span></a><nav>'+[['world',home,t('World','વર્લ્ડ')],['home',book,t('Shikshapatri','શિક્ષાપત્રી')],['quiz',quizIcon,t('Quiz','ક્વિઝ')]].map(([v,x,y])=>'<a href="#'+v+'" class="'+(view===v?'active':'')+'">'+x+y+'</a>').join('')+'</nav><div class="lang">'+['English','ગુજરાતી'].map((v,i)=>'<button class="'+(lang===i?'on':'')+'" aria-pressed="'+(lang===i)+'" onclick="switchLang('+i+')">'+v+'</button>').join('')+'</div>'
$('footer').innerHTML=''
if(view!=='read'){
backRoute=view==='topic'?'#topic/'+k:isQuizPlay?'#quiz':'#'+view
document.body.style.removeProperty('--topic-bg')
$('meta[name="theme-color"]')?.setAttribute('content','#fffdf7')
}
setupNav(view,k);renderSliderDock(view,k);syncStickyOffset();const main=$('main')
if(view==='world'){
activeQuiz=null
const prog=ShikshapatriDB.getQuizProgress()
main.innerHTML='<section class="world-hero"><img class="world-logo" src="apple-touch-icon.png" alt="'+t('Harikrishna Maharaj','હરિકૃષ્ણ મહારાજ')+'"><div class="world-intro"><span class="world-tag">'+sparkIcon+t('Kids Satsang App','બાળકોની સત્સંગ એપ')+'</span><h1>'+t('Harikrishna <span>World</span>','હરિકૃષ્ણ <span>વર્લ્ડ</span>')+'</h1><p>'+t('A joyful place for kids to learn shlokas, play quizzes, and grow with Bhagwan Swaminarayan every day.','બાળકો માટે શ્લોક શીખવાનું, ક્વિઝ રમવાનું અને રોજ ભગવાન સ્વામિનારાયણ સાથે આગળ વધવાનું આનંદમય સ્થાન.')+'</p><a class="cta" href="#home">'+book+t('Open Shikshapatri','શિક્ષાપત્રી ખોલો')+'</a></div></section><div class="title"><h2>'+t('Explore Apps','એપ્સ જુઓ')+'</h2></div><div class="world-apps"><div class="app-card live featured"><img class="app-card-art" src="story.webp" alt=""><div class="app-card-body"><span class="app-badge open">'+t('Available Now','હવે ઉપલબ્ધ')+'</span><h3>'+t('Shikshapatri for Kids','બાળકો માટે શિક્ષાપત્રી')+'</h3><p>'+t('Read all 212 illustrated shlokas in simple English and Gujarati, with original Sanskrit and 12 interactive topic quizzes.','મૂળ સંસ્કૃત, સરળ ગુજરાતી-અંગ્રેજી સમજ અને ૧૨ વિષયવાર ક્વિઝ સાથે ૨૧૨ ચિત્રમય શ્લોકો વાંચો.')+'</p><div class="app-open-row"><a class="cta" href="#home">'+book+t('Open App','એપ ખોલો')+'</a><a class="nav-pill" href="#quiz">'+quizIcon+'<span>'+t('Quiz','ક્વિઝ')+(prog.totalStars?' · '+n(prog.totalStars)+' ★':'')+'</span></a></div></div></div><div class="app-card soon" style="background:#e5f4e4"><div class="app-card-icon">'+musicIcon+'</div><span class="app-badge soon">'+t('Coming Soon','જલ્દી આવે છે')+'</span><h3>'+t('Daily Kirtan','રોજનું કીર્તન')+'</h3><p>'+t('Sing along with beloved kirtans and learn what the verses mean.','પ્યારા કીર્તનો ગાઈએ અને તેનો સુંદર અર્થ સમજીએ.')+'</p></div><div class="app-card soon" style="background:#e3f1fc"><div class="app-card-icon">'+book+'</div><span class="app-badge soon">'+t('Coming Soon','જલ્દી આવે છે')+'</span><h3>'+t('Vachanamrut Stories','વચનામૃત વાર્તાઓ')+'</h3><p>'+t('Short illustrated talks of Maharaj told simply for young readers.','મહારાજની અમૃતવાણી બાળકો માટે સરળ અને ચિત્રમય વાર્તાઓમાં.')+'</p></div><div class="app-card soon" style="background:#f0ebff"><div class="app-card-icon">'+calIcon+'</div><span class="app-badge soon">'+t('Coming Soon','જલ્દી આવે છે')+'</span><h3>'+t('Festival Calendar','ઉત્સવ કેલેન્ડર')+'</h3><p>'+t('Ekadashi, Janmashtami, and Satsang festival dates with fun facts.','એકાદશી, જન્માષ્ટમી અને સત્સંગ ઉત્સવોની તારીખ અને રોચક માહિતી.')+'</p></div><div class="app-card soon" style="background:#fce6eb"><div class="app-card-icon">'+sparkIcon+'</div><span class="app-badge soon">'+t('Coming Soon','જલ્દી આવે છે')+'</span><h3>'+t('Bhakta Stories','ભક્ત ચરિત્રો')+'</h3><p>'+t('Inspiring stories of devoted saints, elders, and brave children.','સંતો, વડીલો અને બહાદુર બાળભક્તોની પ્રેરણાદાયી વાર્તાઓ.')+'</p></div></div>'
}else if(view==='home'){
activeQuiz=null
main.innerHTML='<a class="back-world" href="#world">'+prevIcon+'<span>'+t('Harikrishna World','હરિકૃષ્ણ વર્લ્ડ')+'</span></a><section class="hero"><div class="intro"><h1>'+t('Shikshapatri <span>for Kids</span>','બાળકો માટે <span>શિક્ષાપત્રી</span>')+'</h1><p>'+t('Discover all 212 shlokas of Bhagwan Swaminarayan in simple words.','ભગવાન સ્વામિનારાયણના બધા ૨૧૨ શ્લોકો સરળ ભાષામાં સમજીએ.')+'</p><a class="cta" href="#read/'+last+'">'+book+(last>1?t('Continue at ','આગળ વાંચો ')+label(last):t('Start Reading','વાંચવાનું શરૂ કરીએ'))+'</a></div></section><div class="title"><h2>'+t('Explore by Topic','વિષય પ્રમાણે વાંચીએ')+'</h2><a href="#all">'+t('View all 212','બધા ૨૧૨ જુઓ')+'</a></div><div class="grid">'+topics.map((x,i)=>'<a class="card" style="background:'+x.color+'" href="#topic/'+i+'">'+art(i)+'<div><h3>'+topicTitle(x)+'</h3><small>'+t('Shlokas ','શ્લોક ')+n(x.start_shloka)+' - '+n(x.end_shloka)+'</small></div></a>').join('')+'</div>'
}else if(view==='read'){
activeQuiz=null
last=k;save('last',k)
let v=data[k-1],i=v.topic_id,x=topics[i]
document.body.style.setProperty('--topic-bg',x.color)
$('meta[name="theme-color"]')?.setAttribute('content',x.color)
let backHref=backRoute||('#topic/'+i),orig=lang?v.orig_gu:v.orig_en
main.innerHTML='<div class="reader"><div class="actions reader-top"><a class="nav-pill" href="'+backHref+'">'+prevIcon+'<span>'+t('Back','પાછળ')+'</span></a><a class="nav-pill" href="#all">'+book+'<span>'+all()+'</span></a></div><article class="page"><h2>'+label(k)+'</h2>'+(v.is_adult_rule?'<small>'+t('Read together · A rule for adults','સાથે વાંચીએ · વડીલો માટેનો નિયમ')+'</small>':'')+'<div class="shloka-sa"><pre lang="sa"></pre></div>'+scene(v)+'<p>'+shlokaKids(v)+'</p>'+(orig?'<div class="orig-trans"><small>'+t('Original English translation','મૂળ ગુજરાતી ભાષાંતર')+'</small><p lang="'+(lang?'gu':'en')+'"></p></div>':'')+'<div class="prompt"><b>'+t('Let’s talk','ચાલો વાત કરીએ')+'</b>'+question(v,x)+'</div></article></div>'
$('pre').textContent=v.sanskrit
if(orig)$('.orig-trans p').textContent=orig
bindSwipe(k)
}else if(view==='quiz'&&!isQuizPlay){
activeQuiz=null
renderQuizHub(main)
}else if(isQuizPlay){
if(!activeQuiz||activeQuiz.quiz.id!==k){
startQuiz(k)
}else{
renderQuizPlay(main)
}
}else{
activeQuiz=null
let title=view==='topic'?topicTitle(topics[k]):all()
main.innerHTML='<div class="title"><h2>'+title+'</h2><a href="#'+(view==='topic'?'all':'home')+'">'+(view==='topic'?all():t('Home','ઘર'))+'</a></div><input type="search" aria-label="'+all()+'" placeholder="'+t('Find a shloka by number or word','નંબર કે શબ્દથી શ્લોક શોધો')+'"><div class="rows"></div>'
function list(){
let q=($('input')?.value||'').trim().toLowerCase().replace(/[૦-૯]/g,c=>'૦૧૨૩૪૫૬૭૮૯'.indexOf(c))
$('.rows').innerHTML=data.map(v=>{
let m=v.id
if(view==='topic'&&k!==v.topic_id)return ''
if(q&&(/^\d+$/.test(q)?+q!==m:![v.kids_en,v.kids_gu,v.sanskrit,v.orig_en,v.orig_gu].join(' ').toLowerCase().includes(q)))return ''
return '<a class="row" href="#read/'+m+'">'+scene(v,true)+'<div><b>'+label(m)+'</b>'+shlokaKids(v)+'</div></a>'
}).join('')||'<p>'+t('No match. Try another word or number.','બીજો શબ્દ કે નંબર શોધો.')+'</p>'
}
if($('input'))$('input').oninput=list;list()
}}
function renderQuizHub(main){
const prog=ShikshapatriDB.getQuizProgress()
const maxStars=quizzes.length*3
const recentHtml=prog.recentSessions.length?'<div class="quiz-recent"><h3>'+t('Recent Quiz Scores','તાજેતરના સ્કોર')+'</h3><div class="quiz-recent-list">'+prog.recentSessions.map(s=>{
const qz=quizzes.find(q=>q.id===s.quiz_id)
if(!qz)return ''
const pct=Math.round(s.correct_count/Math.max(1,s.total_questions)*100)
return '<div class="quiz-recent-row"><span>'+esc(quizTitle(qz))+'</span><span>'+n(s.correct_count)+' / '+n(s.total_questions)+' ('+n(pct)+'%) '+renderStars(s.stars_earned)+'</span></div>'
}).join('')+'</div></div>':''
main.innerHTML='<div class="title"><h2>'+t('Shikshapatri Quiz','શિક્ષાપત્રી ક્વિઝ')+'</h2><a href="#home">'+t('Home','ઘર')+'</a></div><p style="margin:0 0 8px;color:#466057;font-weight:600">'+t('Pick any topic quiz below. Questions shuffle randomly every time you play so every round feels fresh!','નીચેથી કોઈ પણ વિષયની ક્વિઝ પસંદ કરો. દરેક વખતે પ્રશ્નો નવા ક્રમમાં આવશે જેથી રમવાની મજા આવે!')+'</p><div class="quiz-stats"><div class="stat-card"><b>'+n(prog.totalStars)+' / '+n(maxStars)+'</b><small>'+t('Stars Earned','મેળવેલા તારા')+'</small></div><div class="stat-card"><b>'+n(prog.completedCount)+' / '+n(quizzes.length)+'</b><small>'+t('Quizzes Played','રમેલી ક્વિઝ')+'</small></div><div class="stat-card"><b>'+n(prog.accuracy)+'%</b><small>'+t('Accuracy','ચોકસાઈ')+'</small></div><div class="stat-card"><b>'+n(prog.totalAnswered)+'</b><small>'+t('Answered','આપેલા જવાબ')+'</small></div></div><div class="quiz-grid">'+quizzes.map(qz=>{
const p=prog.byQuiz[qz.id]
const bestText=p?t('Best ','શ્રેષ્ઠ ')+n(p.bestCorrect)+'/'+n(p.bestTotal)+' ('+n(p.bestPct)+'%)':t('Not played yet','હજી રમ્યા નથી')
return '<a class="quiz-card" style="background:'+qz.color+'" href="#quiz/'+qz.id+'"><div class="quiz-card-top"><span class="quiz-num">'+t('Quiz ','ક્વિઝ ')+n(qz.sort_order)+'</span>'+renderStars(p?p.bestStars:0)+'</div><div class="quiz-card-main"><div class="quiz-card-text"><h3>'+esc(quizTitle(qz))+'</h3><p>'+esc(quizDesc(qz))+'</p><div class="quiz-card-foot"><span>'+n(qz.question_count)+' '+t('Questions','પ્રશ્નો')+' · '+n(qz.start_shloka)+'-'+n(qz.end_shloka)+'</span><span class="'+(p?'quiz-best':'')+'">'+bestText+'</span></div></div><div aria-hidden="true" class="quiz-card-art" style="--x:'+qz.topic_id%3*50+'%;--y:'+Math.floor(qz.topic_id/3)*50+'%"></div></div></a>'
}).join('')+'</div>'+recentHtml
}
async function startQuiz(quizId){
const qz=quizzes.find(q=>q.id===quizId)
if(!qz)return
const rawQuestions=ShikshapatriDB.getQuizQuestions(quizId)
const shuffledQuestions=shuffle(rawQuestions).map(q=>({...q,options:shuffle(q.options)}))
activeQuiz={
quiz:qz,
questions:shuffledQuestions,
index:0,
selectedOptionId:null,
answers:[],
correctCount:0,
sessionId:null,
done:false
}
renderQuizPlay($('main'))
const sid=await ShikshapatriDB.startQuizSession(quizId,shuffledQuestions.length)
if(activeQuiz&&activeQuiz.quiz.id===quizId)activeQuiz.sessionId=sid
}
function renderQuizPlay(main){
const st=activeQuiz,qz=st.quiz
if(!st.questions.length){
main.innerHTML='<div class="quiz-play"><div class="actions reader-top"><a class="nav-pill" href="#quiz">'+prevIcon+'<span>'+t('All Quizzes','બધી ક્વિઝ')+'</span></a></div><div class="quiz-result" style="background:'+qz.color+'"><h3>'+t('No questions yet','હજી પ્રશ્નો નથી')+'</h3></div></div>'
return
}
if(st.done){
const total=st.questions.length
const pct=Math.round(st.correctCount/Math.max(1,total)*100)
const stars=ShikshapatriDB.starsForScore(st.correctCount,total)
const msg=pct>=80?t('Wonderful! You really know these shlokas well.','શાબાશ! તમને આ શ્લોકો ખૂબ સરસ આવડે છે.'):pct>=50?t('Great job! Play again to earn all 3 stars.','ખૂબ સરસ! ૩ તારા મેળવવા ફરી પ્રયાસ કરો.'):t('Nice try! Read the shlokas and try once more.','સરસ પ્રયાસ! શ્લોકો વાંચીને ફરી રમો.')
const nextQz=quizzes.find(q=>q.sort_order===qz.sort_order+1)
const reviewHtml=st.answers.map(a=>'<div class="quiz-review-item"><span class="quiz-mark '+(a.isCorrect?'ok':'no')+'">'+(a.isCorrect?'✓':'✕')+'</span><span><b>'+label(a.shlokaId)+':</b> '+esc(lang?a.questionGu:a.questionEn)+'</span></div>').join('')
main.innerHTML='<div class="quiz-play"><div class="actions reader-top"><a class="nav-pill" href="#quiz">'+prevIcon+'<span>'+t('All Quizzes','બધી ક્વિઝ')+'</span></a><a class="nav-pill" href="#home">'+home+'<span>'+t('Home','ઘર')+'</span></a></div><div class="quiz-result" style="background:'+qz.color+'">'+renderStars(stars)+'<div class="quiz-score-big">'+n(st.correctCount)+' / '+n(total)+'</div><div class="quiz-chip">'+n(pct)+'% · '+esc(quizTitle(qz))+'</div><p>'+msg+'</p><div class="quiz-result-actions"><button type="button" class="cta" id="quiz-retry">'+t('Play Again (Shuffled)','ફરી રમો (નવો ક્રમ)')+'</button>'+(nextQz?'<a class="nav-pill" href="#quiz/'+nextQz.id+'"><span>'+t('Next Quiz','આગળની ક્વિઝ')+'</span>'+nextIcon+'</a>':'')+'<a class="nav-pill" href="#quiz"><span>'+t('All Quizzes','બધી ક્વિઝ')+'</span></a></div><div class="quiz-review">'+reviewHtml+'</div></div></div>'
$('#quiz-retry').onclick=()=>startQuiz(qz.id)
return
}
const q=st.questions[st.index],total=st.questions.length,answered=st.selectedOptionId!==null
const pct=Math.round(((st.index+(answered?1:0))/total)*100)
const diffLabel=q.difficulty===3?t('Challenge','પડકાર'):q.difficulty===2?t('Medium','મધ્યમ'):t('Easy','સરળ')
const keys=['A','B','C','D']
const optsHtml=q.options.map((o,idx)=>{
let cls='quiz-opt'
if(answered){
if(o.is_correct)cls+=' correct'
else if(o.id===st.selectedOptionId)cls+=' wrong'
else cls+=' dim'
}
return '<button type="button" class="'+cls+'" data-opt="'+o.id+'"'+(answered?' disabled':'')+'><span class="opt-key">'+keys[idx]+'</span><span>'+esc(lang?o.text_gu:o.text_en)+'</span></button>'
}).join('')
const selectedObj=answered?q.options.find(o=>o.id===st.selectedOptionId):null
const wasRight=selectedObj?!!selectedObj.is_correct:false
const explainHtml=answered?'<div class="quiz-explain '+(wasRight?'':'is-wrong')+'"><div class="quiz-explain-head"><b>'+(wasRight?t('Great job! Correct answer!','શાબાશ! સાચો જવાબ!'):t('Good try! Here is why:','સરસ પ્રયાસ! સાચી સમજ:'))+'</b><a class="link" href="#read/'+q.shloka_id+'">'+t('Read ','વાંચો ')+label(q.shloka_id)+'</a></div><p>'+esc(lang?q.explanation_gu:q.explanation_en)+'</p></div><div class="quiz-next-row"><button type="button" class="cta" id="quiz-next">'+(st.index<total-1?t('Next Question','આગળનો પ્રશ્ન')+nextIcon:t('See My Score','મારો સ્કોર જુઓ')+nextIcon)+'</button></div>':''
main.innerHTML='<div class="quiz-play"><div class="actions reader-top"><a class="nav-pill" href="#quiz">'+prevIcon+'<span>'+t('All Quizzes','બધી ક્વિઝ')+'</span></a><span class="quiz-chip">'+esc(quizTitle(qz))+'</span></div><div class="quiz-prog-wrap"><div class="quiz-prog-meta"><span>'+t('Question ','પ્રશ્ન ')+n(st.index+1)+' / '+n(total)+'</span><span>'+t('Score: ','સ્કોર: ')+n(st.correctCount)+'</span></div><div class="quiz-prog-bar"><div class="quiz-prog-fill" style="width:'+pct+'%"></div></div></div><div class="quiz-panel" style="background:'+qz.color+'"><div class="quiz-meta-row"><span class="quiz-chip">'+label(q.shloka_id)+'</span><span class="quiz-chip">'+diffLabel+'</span></div><div class="quiz-q">'+esc(lang?q.question_gu:q.question_en)+'</div><div class="quiz-opts">'+optsHtml+'</div>'+explainHtml+'</div></div>'
if(!answered){
main.querySelectorAll('.quiz-opt').forEach(btn=>{
btn.onclick=async()=>{
const optId=+btn.dataset.opt
const chosen=q.options.find(o=>o.id===optId)
if(!chosen||st.selectedOptionId!==null)return
st.selectedOptionId=optId
const isCorrect=!!chosen.is_correct
if(isCorrect)st.correctCount+=1
st.answers.push({shlokaId:q.shloka_id,questionEn:q.question_en,questionGu:q.question_gu,isCorrect})
renderQuizPlay(main)
await ShikshapatriDB.recordQuizResponse({sessionId:st.sessionId,quizId:qz.id,shlokaId:q.shloka_id,questionId:q.id,selectedOptionId:optId,isCorrect})
}
})
}else{
$('#quiz-next').onclick=async()=>{
if(st.index<total-1){
st.index+=1
st.selectedOptionId=null
renderQuizPlay(main)
scrollTo(0,0)
}else{
st.done=true
if(st.sessionId!=null)await ShikshapatriDB.completeQuizSession(st.sessionId,st.correctCount,total)
renderQuizPlay(main)
scrollTo(0,0)
}
}
}
}
function question(v,x){
let custom=lang?v.prompt_gu:v.prompt_en
if(custom)return custom
return v.id%3===0?t('How would you explain this shloka to a friend?','આ શ્લોક મિત્રને કેવી રીતે સમજાવશો?'):v.id%3===1?t('What would you like to ask an elder about this?','આ વાત વિશે વડીલને શું પૂછવું ગમશે?'):(lang?x.default_prompt_gu:x.default_prompt_en)
}
function renderSliderDock(view,k){
let dock=$('#slider-dock')
if(!dock){
dock=document.createElement('div')
dock.id='slider-dock'
dock.setAttribute('role','navigation')
document.body.append(dock)
}
if(view!=='read'){dock.hidden=true;return}
dock.hidden=false
dock.setAttribute('aria-label',t('Shloka navigation','શ્લોક નેવિગેશન'))
const total=data.length||212
const pct=((k-1)/(total-1)*100).toFixed(2)+'%'
dock.innerHTML='<button type="button" class="dock-btn" id="dock-prev" aria-label="'+t('Previous shloka','પાછળનો શ્લોક')+'"'+(k<=1?' disabled':'')+'>'+prevIcon+'</button><div class="dock-mid"><span class="dock-label" id="dock-label">'+label(k)+' / '+n(total)+'</span><input type="range" id="shloka-slider" min="1" max="'+total+'" step="1" value="'+k+'" style="--pct:'+pct+'" aria-label="'+t('Choose shloka number','શ્લોક નંબર પસંદ કરો')+'"></div><button type="button" class="dock-btn dock-next" id="dock-next" aria-label="'+t('Next shloka','આગળનો શ્લોક')+'"'+(k>=total?' disabled':'')+'>'+nextIcon+'</button>'
const slider=$('#shloka-slider'),lbl=$('#dock-label')
$('#dock-prev').onclick=()=>{if(k>1)location.hash='#read/'+(k-1)}
$('#dock-next').onclick=()=>{if(k<total)location.hash='#read/'+(k+1)}
slider.oninput=()=>{
const val=+slider.value
lbl.textContent=label(val)+' / '+n(total)
slider.style.setProperty('--pct',((val-1)/(total-1)*100).toFixed(2)+'%')
}
slider.onchange=()=>{
const val=+slider.value
if(val!==k)location.hash='#read/'+val
}
}
function syncStickyOffset(){
const h=$('header')
const top=h&&getComputedStyle(h).position==='sticky'?h.getBoundingClientRect().height:0
document.documentElement.style.setProperty('--header-h',Math.ceil(top)+'px')
}
function bindSwipe(k){
const page=$('.page')
if(!page)return
let x0=0,y0=0,swiping=false
page.addEventListener('touchstart',e=>{
if(e.touches.length!==1){swiping=false;return}
swiping=true;x0=e.touches[0].clientX;y0=e.touches[0].clientY
},{passive:true})
page.addEventListener('touchend',e=>{
if(!swiping)return
swiping=false
const t0=e.changedTouches[0]
const dx=t0.clientX-x0,dy=t0.clientY-y0
if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.5)return
if(dx<0&&k<data.length)location.hash='#read/'+(k+1)
else if(dx>0&&k>1)location.hash='#read/'+(k-1)
},{passive:true})
}
function scene(v,thumbnail=false){
const alt=thumbnail?'':(lang?v.alt_gu:v.alt_en)||''
return '<img class="'+(thumbnail?'sceneThumb':'scene')+'" src="'+v.image_path+'" width="500" height="329" decoding="async" loading="'+(thumbnail?'lazy':'eager')+'" alt="'+alt+'">'
}
function switchLang(i){let q=$('input')?.value;lang=i;save('lang',i);render();if(q){$('input').value=q;$('input').oninput()}}
window.addEventListener('resize',syncStickyOffset)
if(document.fonts?.ready)document.fonts.ready.then(syncStickyOffset)
window.addEventListener('keydown',e=>{
if(e.altKey||e.ctrlKey||e.metaKey||/input|textarea|select/i.test(e.target?.tagName||''))return
const [view,id]=location.hash.slice(1).split('/'),k=+id
if(view!=='read'||!data?.[k-1])return
if(e.key==='ArrowRight'&&k<data.length)location.hash='#read/'+(k+1)
else if(e.key==='ArrowLeft'&&k>1)location.hash='#read/'+(k-1)
})
ShikshapatriDB.ready().then(db=>{
topics=db.getTopics()
data=db.getShlokas()
quizzes=db.getQuizzes()
render()
window.onhashchange=()=>{render();scrollTo(0,0)}
}).catch(err=>{
console.error('Failed to open Shikshapatri database:',err)
$('main').innerHTML='<p style="text-align:center;padding:40px 20px">'+t('Could not load the Shikshapatri database. Please refresh and try again.','શિક્ષાપત્રી ડેટાબેઝ લોડ થઈ શક્યો નથી. કૃપા કરીને ફરીથી પ્રયાસ કરો.')+'</p>'
})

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
 ['world',home,t('World','વર્લ્ડ')],
 ['home',book,t('Shikshapatri','શિક્ષાપત્રી')],
 ['read/'+resume,mark,t('Read','વાંચો')],
 ['quiz',quizIcon,t('Quiz','ક્વિઝ')]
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
