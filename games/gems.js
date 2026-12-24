/* Harikrisha Gems. Reuses the app's bilingual helpers and local progress store. */
const HarikrishaGems=(()=>{
 const icons=[
  '<span class="gem-portrait"><img src="harikrishna-logo.webp" alt="" draggable="false"></span>',
  ...[1,2,3,4].map(i=>'<span class="gem-picture picture-'+i+'" aria-hidden="true"></span>')
 ]
 const names=[['Maharaj','મહારાજ'],['Krishna','કૃષ્ણ'],['Hanumanji','હનુમાનજી'],['Cow','ગાય'],['Lotus','કમળ']]
 const lessons=[['Be kind to every living being.','દરેક જીવ પ્રત્યે દયા રાખીએ.'],['Share a little joy with someone today.','આજે કોઈને આનંદ આપીએ.'],['Speak gently and truthfully.','મીઠું અને સાચું બોલીએ.'],['Help your family with a small task.','નાનું કામ કરીને પરિવારને મદદ કરીએ.'],['Remember Bhagwan with a grateful heart.','કૃતજ્ઞ હૃદયે ભગવાનને યાદ કરીએ.']]
 let engine=null,root=null,busy=false,selected=-1,generation=0,timer,progress={stars:[]},sound=false,loaded=false
  const unlocked=()=>Math.min(9,progress.stars.filter(s=>s>0).length)
 const tileHtml=(tile)=>tile.type<0?'<span class="gem-prism" aria-hidden="true"></span>':icons[tile.type]
 const tileName=tile=>tile.type<0?t('Rainbow','મેઘધનુષ'):t(...names[tile.type])
 function persist(){save('gems-session',engine?{level:engine.level,moves:engine.moves,score:engine.score,collected:engine.collected,board:engine.board}:null)}
 function restore(){
  const s=get('gems-session',null)
  if(!s||!Number.isInteger(s.level)||s.level<0||s.level>unlocked()||!Number.isInteger(s.moves)||s.moves<0||s.moves>40||!Number.isFinite(s.score)||s.score<0||s.board?.length!==49||s.collected?.length!==5||!s.collected.every(v=>Number.isFinite(v)&&v>=0)||!s.board.every(v=>v&&Number.isInteger(v.type)&&v.type>=-1&&v.type<5&&['','row','column','rainbow'].includes(v.special)))return
  const e=new GemsEngine(s.level);Object.assign(e,s);if(!e.groups().length&&e.hint())engine=e
 }
 function start(level){engine=new GemsEngine(level);selected=-1;persist();render()}
 function mount(el){if(!loaded){progress=get('gems-progress',{stars:[]});if(!Array.isArray(progress?.stars))progress={stars:[]};sound=get('gems-sound',false);loaded=true}root=el;generation++;busy=false;selected=-1;if(!engine)restore();if(!engine)engine=new GemsEngine(unlocked());render()}
 function unmount(){generation++;clearTimeout(timer);document.querySelector('.gems-dialog')?.close();root=null;busy=false}
 function render(){
  if(!root)return
  clearTimeout(timer)
  root.innerHTML=gameMenu('gems')+`<section class="gems-game">
   <div class="gems-panel"><div class="gems-panel-head"><div><span>${t('CHHAPAIYA GARDEN','છપૈયાનો બગીચો')}</span><h2>${t('Level ','રમત ')+n(engine.level+1)}</h2></div><button class="minor" id="gems-sound" aria-pressed="${sound}">${sound?'♫':'♪'} ${t(sound?'Sound on':'Sound off',sound?'અવાજ ચાલુ':'અવાજ બંધ')}</button><div class="gems-moves"><b>${n(engine.moves)}</b><span>${t('moves left','ચાલ બાકી')}</span></div></div>
   <div class="gems-goals">${GemsEngine.levels[engine.level].goals.map(g=>`<div class="gems-goal gem-${g.type}"><span>${icons[g.type]}</span><div><small>${t(...names[g.type])}</small><b>${n(Math.min(g.count,engine.collected[g.type]))} / ${n(g.count)} ${engine.collected[g.type]>=g.count?'✓':''}</b></div></div>`).join('')}<div class="gems-score"><small>${t('Score','ગુણ')}</small><b>${n(engine.score)}</b></div></div>
   <div class="gems-board" role="group" aria-label="${t('Gem board. Select two neighboring tiles.','રત્નો. પાસપાસેનાં બે ચિત્રો પસંદ કરો.')}" aria-busy="false"></div>
   <div class="gems-bottom"><button class="minor" id="gems-hint"><span class="gem-bulb" aria-hidden="true"></span> ${t('Hint','સંકેત')}</button><p role="status" class="gems-message">${t('Swap neighbors to match 3.','પાસપાસેનાં ચિત્રો બદલીને ૩ જોડો.')}</p><button class="minor" id="gems-retry">↻ ${t('Retry','ફરી રમો')}</button></div>
   </div><div class="gems-journey"><div><h2>${t('Your garden journey','તમારી બગીચાની સફર')}</h2><p>${t('Ten little adventures. Take your time.','દસ નાની રમતો. આરામથી રમીએ.')}</p></div><div class="gems-levels">${GemsEngine.levels.map((_,i)=>`<button ${i>unlocked()?'disabled':''} class="${i===engine.level?'current':''}" data-level="${i}" aria-label="${t('Level ','રમત ')+n(i+1)}${i>unlocked()?t(' locked',' બંધ'):''}"><b>${i>unlocked()?'♧':n(i+1)}</b><small>${progress.stars[i]?'★'.repeat(progress.stars[i]):'· · ·'}</small></button>`).join('')}</div></div></section>`
  board(engine.board)
  root.querySelector('#gems-hint').onclick=hint
  root.querySelector('#gems-sound').onclick=()=>{if(busy)return;sound=!sound;save('gems-sound',sound);render()}
  root.querySelector('#gems-retry').onclick=()=>confirmChange(()=>start(engine.level))
  root.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{if(!busy)confirmChange(()=>start(+b.dataset.level))})
  const grid=root.querySelector('.gems-board')
  grid.onclick=e=>{if(swiped&&e.detail)return;const b=e.target.closest('[data-cell]');if(b)choose(+b.dataset.cell)}
  let pointer=null,swiped=false
  grid.onpointerdown=e=>{swiped=false;const b=e.target.closest('[data-cell]');if(b&&!busy){pointer={i:+b.dataset.cell,x:e.clientX,y:e.clientY};b.setPointerCapture(e.pointerId)}}
  grid.onpointerup=e=>{
   if(!pointer||busy)return
   const p=pointer;pointer=null;const dx=e.clientX-p.x,dy=e.clientY-p.y
   if(Math.max(Math.abs(dx),Math.abs(dy))<16)return
   const dest=Math.abs(dx)>Math.abs(dy)?p.i+(dx>0?1:-1):p.i+(dy>0?7:-7)
   swiped=true;turn(p.i,dest)
  }
  grid.onpointercancel=()=>pointer=null
  grid.onkeydown=e=>{
   const b=e.target.closest('[data-cell]');if(!b)return
   const dirs={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7},i=+b.dataset.cell
   if(e.key in dirs){e.preventDefault();const j=i+dirs[e.key];if(engine.adjacent(i,j))grid.querySelector('[data-cell="'+j+'"]').focus()}
  }
  if(engine.status()!=='playing')result();else scheduleHint()
 }
 function board(tiles,clear=[]){
  if(!root)return
  root.querySelector('.gems-board').innerHTML=tiles.map((tile,i)=>`<button type="button" class="gem gem-${tile.type} ${clear.includes(i)?'gem-collect':''} ${tile.special?'gem-special gem-'+tile.special:''} ${i===selected?'gem-selected':''}" data-cell="${i}" aria-label="${tileName(tile)}, ${t('row ','પંક્તિ ')+n(Math.floor(i/7)+1)}, ${t('column ','કૉલમ ')+n(i%7+1)}${tile.special?', '+tile.special:''}" aria-pressed="${i===selected}">${tileHtml(tile)}${tile.special&&tile.special!=='rainbow'?'<i>'+ (tile.special==='row'?'↔':'↕')+'</i>':''}</button>`).join('')
 }
 function choose(i){
  if(busy||engine.status()!=='playing')return
  clearTimeout(timer)
  if(selected===i)selected=-1
  else if(selected>=0&&engine.adjacent(selected,i)){turn(selected,i);return}
  else selected=i
  board(engine.board);root.querySelector('[data-cell="'+i+'"]').focus();scheduleHint()
 }
 function message(text){if(root)root.querySelector('.gems-message').textContent=text}
 function hint(){
  if(busy||engine.status()!=='playing')return
  root.querySelectorAll('.gem-hint').forEach(b=>b.classList.remove('gem-hint'))
  for(const i of engine.hint()||[])root.querySelector('[data-cell="'+i+'"]').classList.add('gem-hint')
  message(t('Try matching these neighbors.','આ પાસપાસેનાં ચિત્રો જોડવાનો પ્રયાસ કરો.'))
 }
 function scheduleHint(){clearTimeout(timer);timer=setTimeout(hint,9000)}
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms))
 function animateSwap(grid,a,b,valid){
  const first=grid.children[a],second=grid.children[b]
  const x=second.offsetLeft-first.offsetLeft,y=second.offsetTop-first.offsetTop
  return Promise.all([first,second].map((cell,i)=>{
   cell.classList.remove('gem-selected','gem-hint')
   cell.style.zIndex=i?'2':'3'
   const sign=i?-1:1
   return cell.animate([
    {transform:'translate(0,0)'},
    {transform:`translate(${sign*(x*.5+y*.14)}px,${sign*(y*.5-x*.14)}px) scale(${i ? .94 : 1.09})`},
    {transform:`translate(${sign*x}px,${sign*y}px)`}
   ],{duration:valid?215:165,easing:'ease-in-out',iterations:valid?1:2,direction:'alternate',fill:'forwards'}).finished
  }))
 }
 function animateDrops(grid,drops){
  const step=grid.children[7].offsetTop-grid.children[0].offsetTop
  return Promise.all(drops.map((rows,i)=>{
   if(!rows)return
   return grid.children[i].animate([
    {transform:`translateY(${-step*rows}px)`},
    {transform:'translateY(3px)',offset:.8},
    {transform:'translateY(0)'}
   ],{duration:180+rows*36,easing:'ease-out'}).finished
  }))
 }
 async function turn(a,b){
  if(busy||!engine.adjacent(a,b)||engine.status()!=='playing')return
  busy=true;clearTimeout(timer);const token=generation;selected=-1
  const response=engine.swap(a,b);persist()
  const grid=root.querySelector('.gems-board')
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof grid.animate==='function'
  if(motion){
   await animateSwap(grid,a,b,response.valid)
   if(token!==generation||!root)return
  }
  if(!response.valid){busy=false;board(engine.board);message(t('Try another pair. Your move is safe!','બીજી જોડી અજમાવો. તમારી ચાલ બચી ગઈ!'));scheduleHint();return}
  root.querySelector('.gems-board').setAttribute('aria-busy','true')
  for(const frame of response.frames){
   if(token!==generation||!root)return
   board(frame.board,frame.clear)
   if(frame.clear.length){tone(frame.chain);message(frame.chain>1?t('Lovely cascade! ×','સુંદર જોડી! ×')+n(frame.chain):t('A little sparkle!','નાનકડી ચમક!'))}
   if(motion&&frame.drops)await animateDrops(grid,frame.drops)
   else await wait(frame.clear.length?255:80)
  }
  if(token!==generation||!root)return
  busy=false;render()
  if(response.shuffled)message(t('A fresh arrangement, with a match ready.','નવી ગોઠવણી, નવી જોડી તૈયાર.'))
 }
 function tone(chain){
  if(!sound)return
  try{const Audio=window.AudioContext||window.webkitAudioContext;audio??=new Audio();audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.connect(gain);gain.connect(audio.destination);osc.type='sine';osc.frequency.value=440*Math.pow(1.12,Math.min(chain,8));gain.gain.setValueAtTime(.05,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.3);osc.start();osc.stop(audio.currentTime+.3)}catch{}
 }
 let audio
 function confirmChange(action){
  if(busy)return
  if(engine.status()!=='playing'||engine.moves===GemsEngine.levels[engine.level].moves)return action()
  showDialog(t('Start a fresh board?','નવી રમત શરૂ કરીએ?'),t('This round will restart. Your earned stars are saved.','આ રમત ફરી શરૂ થશે. મેળવેલા તારા સચવાયેલા છે.'),[{label:t('Keep playing','રમતા રહીએ'),action:()=>{}},{label:t('Start fresh','ફરી શરૂ કરીએ'),action}])
 }
 function showDialog(title,body,actions){
  document.querySelector('.gems-dialog')?.remove()
  const d=document.createElement('dialog');d.className='gems-dialog'
  d.innerHTML='<div class="gems-result-icon" aria-hidden="true"></div><h2>'+title+'</h2><p>'+body+'</p><div class="gems-dialog-actions">'+actions.map((a,i)=>'<button class="'+(i===actions.length-1?'cta':'minor')+'" data-action="'+i+'">'+a.label+'</button>').join('')+'</div>'
  document.body.append(d);d.onclose=()=>d.remove();d.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{d.close();actions[+b.dataset.action].action()});d.showModal()
 }
 function result(){
  const won=engine.won(),stars=engine.moves>=7?3:engine.moves>=3?2:1
  if(won){progress.stars[engine.level]=Math.max(progress.stars[engine.level]||0,stars);save('gems-progress',progress)
   root.querySelectorAll('[data-level]').forEach((b,i)=>{b.disabled=i>unlocked();b.querySelector('b').textContent=i>unlocked()?'♧':n(i+1);b.querySelector('small').textContent=progress.stars[i]?'★'.repeat(progress.stars[i]):'· · ·'})}
  const lesson=t(...lessons[Math.floor(engine.level/2)])
  showDialog(won?t('Beautifully done!','ખૂબ સરસ!'):t('A fresh chance awaits','ફરી પ્રયાસ કરીએ'),won?'<span class="gems-earned">'+'★'.repeat(stars)+'</span>'+lesson:t('A few more matches next time. Try again whenever you’re ready.','આગલી વખતે થોડી વધુ જોડીઓ બનાવીએ. તૈયાર થાઓ ત્યારે ફરી રમીએ.'),[
   {label:t('View garden','બગીચો જુઓ'),action:()=>{}},
   {label:won&&engine.level<9?t('Next level','આગળની રમત'):t('Play again','ફરી રમો'),action:()=>start(won&&engine.level<9?engine.level+1:engine.level)}])
 }
 return {mount,unmount}
})()
