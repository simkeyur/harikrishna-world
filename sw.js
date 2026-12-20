const cacheName='shikshapatri-kids-v92'
const files=[...Array.from({length:212},(_,i)=>'scenes/'+(i+1)+'.webp'),'./','games/menu.js','games/words.js','games/words.css','games/shangar/preview.webp','games/shangar.js','games/shangar.css','games/shangar/icon.webp','games/shangar/jewels.webp','games/shangar/murti.webp','games/shangar/mukut.webp','games/shangar/scenes.webp','games/shangar/utsav.webp','games/shangar/vastra.webp','games/shangar/bandhani.webp','games/shangar/darshan.webp','games/shangar/accessories.webp','games/puzzle.js','games/puzzle.css','games/memory.js','games/memory.css','games/memory.webp','games/gems-engine.js','games/gems.js','games/gems.css','games/gems.webp','games/play.webp','harikrishna-world.webp','harikrishna-logo.png','index.html','playlists.js','app.js','gita.js','gita-quiz.js','bhag-quiz.js','vach.js','practice.js','bhag.js','bhag/index.json','bhag/img/hero.webp','vach/sections.json',...Array.from({length:11},(_,i)=>'vach/img/'+(i+1)+'.webp'),'gita/chapters.json','gita/krishna-arjuna.webp','gita/chapters-1-9.webp','gita/chapters-10-18.webp',...Array.from({length:18},(_,i)=>'gita/'+(i+1)+'.json'),'db.js','lib/sql-wasm.js','lib/sql-wasm.wasm','shikshapatri.db','style.css','fonts.css','0.ttf','1.ttf','2.ttf','3.ttf','4.ttf','icons.webp','bhag/img/bal-krishna.webp','study/shikshapatri.webp','study/geeta.webp','study/vachanamrut.webp','story.webp','manifest.webmanifest','apple-touch-icon.png','icon-32.png','icon-192.png','icon-512.png']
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
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url)
  if(req.method!=='GET'||url.origin!==location.origin||!paths.has(url.pathname)&&!url.pathname.includes('/vach/')&&!url.pathname.includes('/bhag/'))return
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName)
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
