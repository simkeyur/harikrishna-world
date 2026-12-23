const cacheName='shikshapatri-kids-v179'
const files=[
...Array.from({length:212},(_,i)=>'scenes/'+(i+1)+'.webp'),
'games/lok-yatra/art.js',
'games/lok-yatra/art/airavat.webp',
'games/lok-yatra/art/aarti.webp',
'games/lok-yatra/art/thaal.webp',
'games/lok-yatra/art/rose-red.webp',
'games/lok-yatra/art/rose-pink.webp',
'games/lok-yatra/art/rose-blush.webp',
'games/lok-yatra/art/arch.webp',
'games/lok-yatra/art/back.webp',
'games/lok-yatra/art/brahma.webp',
'games/lok-yatra/art/canopy.webp',
'games/lok-yatra/art/carriage.webp',
'games/lok-yatra/art/child.webp',
'games/lok-yatra/art/cloud.webp',
'games/lok-yatra/art/cow.webp',
'games/lok-yatra/art/feather.webp',
'games/lok-yatra/art/flowers.webp',
'games/lok-yatra/art/gajra.webp',
'games/lok-yatra/art/garud.webp',
'games/lok-yatra/art/gold-wall.webp',
'games/lok-yatra/art/golok.webp',
'games/lok-yatra/art/gopi-kalash.webp',
'games/lok-yatra/art/gopi-manjira.webp',
'games/lok-yatra/art/gopi-matki.webp',
'games/lok-yatra/art/gopi-phool.webp',
'games/lok-yatra/art/harikrishna.webp',
'games/lok-yatra/art/welcome.webp',
'games/lok-yatra/art/horse.webp',
'games/lok-yatra/art/hut.webp',
'games/lok-yatra/art/jewel-floor.webp',
'games/lok-yatra/art/lotus.webp',
'games/lok-yatra/art/mandir.webp',
'games/lok-yatra/art/mukta.webp',
'games/lok-yatra/art/mukta-front.webp',
'games/lok-yatra/art/mukta-turn.webp',
'games/lok-yatra/art/mukta-side.webp',
'games/lok-yatra/art/neck.webp',
'games/lok-yatra/art/palace.webp',
'games/lok-yatra/art/pillar.webp',
'games/lok-yatra/art/prayer.webp',
'games/lok-yatra/art/rath.webp',
'games/lok-yatra/art/rishi.webp',
'games/lok-yatra/art/spokes.webp',
'games/lok-yatra/art/sunburst.webp',
'games/lok-yatra/art/throne.webp',
'games/lok-yatra/art/tree.webp',
'games/lok-yatra/art/viman.webp',
'games/lok-yatra/art/wing.webp',
'./','games/menu.js','games/lok-yatra/lok.js','games/lok-yatra/world.js','games/lok-yatra/kit.js','games/lok-yatra/space.js','games/lok-yatra/dham.js','games/lok-yatra/earth.webp','lib/three.module.min.js','games/lok-yatra/lok.css','games/lok-yatra/cover.webp','games/nitya-puja/japa.css','games/nitya-puja/mantra.ttf','games/nitya-puja/mala.webp','games/nitya-puja/tulsi.webp','games/nitya-puja/meru.webp','games/nitya-puja/japa-murti.webp','games/nitya-puja/japa-medallion.webp','games/nitya-puja/japa.js','games/nitya-puja/guide.js','games/nitya-puja/puja.js','games/nitya-puja/puja.css','games/nitya-puja/board.webp','games/nitya-puja/wrapped.webp','games/nitya-puja/steps.webp','games/nitya-puja/dhyan.m4a',...Array.from({length:9},(_,i)=>'games/nitya-puja/pose-'+i+'.webp'),'games/words.js','games/words.css','games/shangar/preview.webp','games/nitya-seva/catalog.js','games/nitya-seva/wardrobe.js','games/nitya-seva/stage.js','games/nitya-seva/vessels.js','games/nitya-seva/water.js','games/nitya-seva/milk.js','games/nitya-seva/abhishek.js','games/nitya-seva/abhishek.css','games/nitya-seva/chandan.js','games/nitya-seva/chandan.css','games/nitya-seva/aarti.js','games/shangar/aarti.webp','games/nitya-seva/aarti.mp3','games/nitya-seva/index.js','games/nitya-seva/wardrobe.css','games/shangar/icon.webp','games/shangar/jewels.webp','games/shangar/murti.webp','games/shangar/poshak.webp','games/shangar/abhushan.webp','games/shangar/zevar.webp','games/shangar/raj.webp','games/shangar/velvet.webp','games/shangar/hand.webp','games/shangar/mukut.webp','games/shangar/scenes.webp','games/shangar/utsav.webp','games/shangar/vastra.webp','games/shangar/bandhani.webp','games/shangar/darshan.webp','games/shangar/accessories.webp','games/puzzle.js','games/puzzle.css','games/memory.js','games/memory.css','games/memory.webp','games/gems-engine.js','games/gems.js','games/gems.css','games/gems.webp','games/play.webp','harikrishna-world.webp','harikrishna-logo.png','index.html','playlists.js','app.js','gita.js','gita-quiz.js','bhag-quiz.js','vach.js','practice.js','bhag.js','bhag/index.json','bhag/img/hero.webp','vach/sections.json',...Array.from({length:11},(_,i)=>'vach/img/'+(i+1)+'.webp'),'gita/chapters.json','gita/krishna-arjuna.webp','gita/chapters-1-9.webp','gita/chapters-10-18.webp',...Array.from({length:18},(_,i)=>'gita/'+(i+1)+'.json'),'db.js','lib/sql-wasm.js','lib/sql-wasm.wasm','shikshapatri.db','style.css','fonts.css','0.ttf','1.ttf','2.ttf','3.ttf','4.ttf','icons.webp','bhag/img/bal-krishna.webp','study/shikshapatri.webp','study/geeta.webp','study/vachanamrut.webp','story.webp','manifest.webmanifest','apple-touch-icon.png','icon-32.png','icon-192.png','icon-512.png']
const paths=new Set(files.map(f=>new URL(f,self.registration.scope).pathname))
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  const reload=f=>new Request(f,{cache:'reload'})
  await cache.addAll(files.slice(212).map(reload))
  for(let i=0;i<212;i+=6){
    await Promise.all(files.slice(i,Math.min(i+6,212)).map(f=>
      cache.add(reload(f)).catch(()=>cache.add(f)).catch(()=>{})))
  }
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith('shikshapatri-kids-')&&key!==cacheName)await caches.delete(key)
  }
  await self.clients.claim()
})()))
// Mobile media players request byte ranges even for a fully cached track.
async function aartiAudio(cache,req,path){
  const saved=await cache.match(path)
  if(!saved)return fetch(req)
  const range=req.headers.get('Range')
  if(!range)return saved
  const match=/^bytes=(\d+)-(\d*)$/i.exec(range)
  if(!match)return fetch(req)
  const blob=await saved.blob()
  const start=Number(match[1]),end=Math.min(Number(match[2]||blob.size-1),blob.size-1)
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}})
  return new Response(blob.slice(start,end+1),{status:206,headers:{
    'Content-Type':saved.headers.get('Content-Type')||'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),
    'Content-Range':'bytes '+start+'-'+end+'/'+blob.size
  }})
}
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url)
  if(req.method!=='GET'||url.origin!==location.origin||!paths.has(url.pathname)&&!url.pathname.includes('/vach/')&&!url.pathname.includes('/bhag/'))return
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    if(/\.(mp3|m4a)$/.test(url.pathname))return aartiAudio(cache,req,url.pathname)
    if(url.pathname.includes('/scenes/')){
      const saved=await cache.match(url.pathname)
      if(saved)return saved
    }
    try{
      const res=await fetch(req)
      if(res.ok&&!res.redirected) await cache.put(url.pathname,res.clone()).catch(()=>{})
      if(res.status<500)return res
    }catch{}
    return (await cache.match(url.pathname))||Response.error()
  })())
})
