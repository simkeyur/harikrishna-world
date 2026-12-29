const cacheName='shikshapatri-kids-1983bf44af6e'
// Needed to open the app without a connection. Downloaded on the first visit, so keep it small.
const core=[
  'games/lok-yatra/art.js','games/lok-yatra/logo-en.webp','games/lok-yatra/logo-gu.webp','./','games/menu.js','games/lok-yatra/lok.js',
  'games/lok-yatra/world.js','games/lok-yatra/kit.js','games/lok-yatra/space.js','games/lok-yatra/dham.js','games/lok-yatra/beyond.js','games/lok-yatra/darshan.js',
  'games/lok-yatra/lok.css','games/nitya-puja/japa.css','games/nitya-puja/japa.js','games/nitya-puja/guide.js','games/nitya-puja/puja.js',
  'games/nitya-puja/puja.css','games/nitya-puja/pose-0.webp','games/words.js','games/words.css','games/shangar/preview.webp',
  'games/nitya-seva/catalog.js','games/nitya-seva/wardrobe.js','games/nitya-seva/stage.js','games/nitya-seva/vessels.js','games/nitya-seva/water.js',
  'games/nitya-seva/milk.js','games/nitya-seva/abhishek.js','games/nitya-seva/abhishek.css','games/nitya-seva/chandan.js',
  'games/nitya-seva/chandan.css','games/nitya-seva/aarti.js','games/nitya-seva/index.js','games/nitya-seva/wardrobe.css','games/puzzle.js',
  'games/puzzle.css','games/memory.js','games/memory.css','games/memory.webp','games/gems-engine.js','games/gems.js','games/gems.css','games/gems.webp',
  'games/play.webp','harikrishna-world.webp','index.html','playlists.js','sync.js','admin.js','countries.json','saarthiAI.js','saarthiAI.css','saarthiAI-icon.webp',
  'saarthiAI-face.webp','saarthiAI-paper.webp','app.js','offline.js','gita.js','gita-quiz.js','bhag-quiz.js','vach.js','practice.js','bhag.js','kirtans.js',
  'kirtans.css','bhag/index.json','vach/sections.json','gita/chapters.json','db.js','lib/sql-wasm.js','lib/sql-wasm.wasm','shikshapatri.db','style.css',
  'fonts.css','0.ttf','1.ttf','2.ttf','3.ttf','4.ttf','icons.webp','bhag/img/bal-krishna.webp','study/shikshapatri.webp','study/geeta.webp',
  'study/vachanamrut.webp','study/kirtans.webp','story.webp','story-small.webp','manifest.webmanifest','apple-touch-icon.png','icon-32.png',
  'icon-192.png','icon-512.png',
]
// Saved when a game or book is opened (offline.js), or all together from Settings.
const packs={
scenes:Array.from({length:212},(_,i)=>'scenes/'+(i+1)+'.webp').filter(f=>!/\/(108|57|111|2|103|6)\./.test(f)),
puzzle:[
  'scenes/2.webp','scenes/6.webp','scenes/57.webp','scenes/103.webp','scenes/108.webp','scenes/111.webp',
],
gita:[
  'gita/krishna-arjuna.webp','gita/chapters-1-9.webp','gita/chapters-10-18.webp','gita/1.json','gita/2.json','gita/3.json','gita/4.json','gita/5.json',
  'gita/6.json','gita/7.json','gita/8.json','gita/9.json','gita/10.json','gita/11.json','gita/12.json','gita/13.json','gita/14.json','gita/15.json',
  'gita/16.json','gita/17.json','gita/18.json',
],
vach:[
  'vach/img/1.webp','vach/img/2.webp','vach/img/3.webp','vach/img/4.webp','vach/img/5.webp','vach/img/6.webp','vach/img/7.webp','vach/img/8.webp',
  'vach/img/9.webp','vach/img/10.webp','vach/img/11.webp',
],
bhag:[
  'bhag/img/hero.webp',
],
kirtans:[
  'kirtans/explain/daily.json','kirtans/all_aarti_ashtak_collection.json','kirtans/nitya_kriya.json','kirtans/img/aarti.webp','kirtans/img/chesta.webp',
  'kirtans/img/shayan.webp','kirtans/img/dhyan.webp','kirtans/img/godi.webp','kirtans/img/muktanand.jpg','kirtans/img/premanand.jpg',
  'kirtans/img/brahmanand.jpg','kirtans/img/nishkulanand.jpg','kirtans/img/devanand.jpg','kirtans/img/other_paramhansas.jpg',
  'kirtans/img/acharya_parampara.jpg',
],
seva:[
  'games/shangar/icon.webp','games/shangar/jewels.webp','games/shangar/murti.webp','games/shangar/poshak.webp','games/shangar/abhushan.webp',
  'games/shangar/zevar.webp','games/shangar/raj.webp','games/shangar/velvet.webp','games/shangar/hand.webp','games/shangar/mukut.webp',
  'games/shangar/scenes.webp','games/shangar/utsav.webp','games/shangar/vastra.webp','games/shangar/bandhani.webp','games/shangar/darshan.webp',
  'games/shangar/accessories.webp',
],
aarti:[
  'games/lok-yatra/art/aarti.webp','games/shangar/aarti.webp','games/nitya-seva/aarti.mp3',
],
murti:[
  'games/nitya-puja/japa-murti.webp',
],
puja:[
  'games/nitya-puja/mantra.ttf','games/nitya-puja/mala.webp','games/nitya-puja/tulsi.webp','games/nitya-puja/meru.webp',
  'games/nitya-puja/japa-medallion.webp','games/nitya-puja/board.webp','games/nitya-puja/wrapped.webp','games/nitya-puja/steps.webp',
  'games/nitya-puja/dhyan.m4a','games/nitya-puja/pose-1.webp','games/nitya-puja/pose-2.webp','games/nitya-puja/pose-3.webp',
  'games/nitya-puja/pose-4.webp','games/nitya-puja/pose-5.webp','games/nitya-puja/pose-6.webp','games/nitya-puja/pose-7.webp',
  'games/nitya-puja/pose-8.webp',
],
loks:[
  'games/lok-yatra/art/airavat.webp','games/lok-yatra/art/thaal.webp','games/lok-yatra/art/rose-red.webp','games/lok-yatra/art/rose-pink.webp',
  'games/lok-yatra/art/rose-blush.webp','games/lok-yatra/art/arch.webp','games/lok-yatra/art/back.webp','games/lok-yatra/art/brahma.webp',
  'games/lok-yatra/art/canopy.webp','games/lok-yatra/art/carriage.webp','games/lok-yatra/art/child.webp','games/lok-yatra/art/cloud.webp',
  'games/lok-yatra/art/cow.webp','games/lok-yatra/art/feather.webp','games/lok-yatra/art/flowers.webp','games/lok-yatra/art/gajra.webp',
  'games/lok-yatra/art/garud.webp','games/lok-yatra/art/gold-wall.webp','games/lok-yatra/art/golok.webp','games/lok-yatra/art/gopi-kalash.webp',
  'games/lok-yatra/art/gopi-manjira.webp','games/lok-yatra/art/gopi-matki.webp','games/lok-yatra/art/gopi-phool.webp','games/lok-yatra/art/jay.webp',
  'games/lok-yatra/art/vijay.webp','games/lok-yatra/art/lakshmiji.webp','games/lok-yatra/art/radhikaji.webp','games/lok-yatra/art/harikrishna.webp',
  'games/lok-yatra/art/welcome.webp','games/lok-yatra/art/horse.webp','games/lok-yatra/art/hut.webp','games/lok-yatra/art/jewel-floor.webp',
  'games/lok-yatra/art/lotus.webp','games/lok-yatra/art/shastra.webp','games/lok-yatra/art/hibiscus.webp','games/lok-yatra/art/yellow-flower.webp',
  'games/lok-yatra/art/mandir.webp','games/lok-yatra/art/mukta.webp','games/lok-yatra/art/mukta-front.webp','games/lok-yatra/art/mukta-turn.webp',
  'games/lok-yatra/art/mukta-side.webp','games/lok-yatra/art/neck.webp','games/lok-yatra/art/palace.webp','games/lok-yatra/art/pillar.webp',
  'games/lok-yatra/art/prayer.webp','games/lok-yatra/art/rath.webp','games/lok-yatra/art/rishi.webp','games/lok-yatra/art/spokes.webp',
  'games/lok-yatra/art/maha-vishnu.webp','games/lok-yatra/art/sudarshan.webp','games/lok-yatra/art/bhuma-resting.webp','games/lok-yatra/art/nar-narayan.webp','games/lok-yatra/art/kshirsagar.webp','games/lok-yatra/art/vaikunth.webp','games/lok-yatra/art/virat-purush.webp',
  'games/lok-yatra/art/sunburst.webp','games/lok-yatra/art/throne.webp','games/lok-yatra/art/tree.webp','games/lok-yatra/art/viman.webp',
  'games/lok-yatra/art/wing.webp','games/lok-yatra/earth.webp','lib/three.module.min.js','games/lok-yatra/cover.webp',
],
gems:[
  'harikrishna-logo.webp',
],
}
const files=[...core,...Object.values(packs).flat()]
// One fingerprint per file above, in the same order. Written by scripts/update_offline.cjs.
const marks='07ee218105a0 f0bde6c19051 64b573b9f9bd 149c422e6125 7975fb36f0a3 aee2e2d95ceb 53027f14e2b4 f5e3c40f74f2 1fb21a0bbd77 2dacc93f4304 85c02dd0c094 e7f477f77f3c d661dafaa1db a00ea253324d db51d4ceab2e b858dbbd0754 54921d978429 81d089877fb5 1eb358ee5d0f e72f48d4191b 568fcfcd2822 bd145bc05715 62a45b251e85 c86c882eacb2 166c38554f20 853d701a354c 337d2a25a5e3 51c474314bb0 bbc8ec3d09ee e2f7bbc4b8f5 88d3ee34b8e2 e401f4759548 1416c7b8d8b5 4c7d1c8992e4 e5e389a7e6ce 842659a93774 2b0c7ceaf7e2 9f193ca4ad8c d687f4cc9ac1 a4ee9c482414 40a1608617e5 a2f77f063465 47b78c6eb2ae 15d885b22bbd 49c2bed25be5 0da6060bfb09 149c422e6125 699326bc5ffd 0cce0da44512 5b606c31f2f9 a406c11443ff b566fdf8f017 f2115cc87f24 55d397d0c76b 4b3714f72b0b 6eb68c952090 22950f1a46c4 d12e0c2d27ca 0f3c52453dee e529b53255a1 91e488accccc 4fca66331a6c eebfcb19ad17 198ef6b76d6c 0c880f856938 e7d58c01387b 7bbe87f70b00 ff0ac06bb9ba 98bf7039f509 862ef9d4502e 2ef9c614e826 18fc45ef410e 003527f3d5af 3e1c0c9d539c 689d0c69c7b8 99a6754d6cc3 db932b3668b6 ceb6eec0a584 1a025dfce6e6 c5776505c7b3 ac54b7c5a42c 59b2a289de6d c15b23524a0b 50fe334e78a0 64465d6d95c4 10589b9794e0 0dca439bbb42 87d3fc17267a bb059865a9fc f5257f434f0c cfeabab1fe49 6f38f90b3cf9 f9dde46c60b3 2e7d35ea1c5f 8670b1bd7ea2 d42b3446426d d452030cc8ac 016fb82b4a36 df5b6508a5d3 85f36ac27d66 7024e15909bc 72527186f071 5b70303159ed 82de81072403 24ffb80ba51d 46bad3bc8369 de4e64b17ff2 66a0e9de3017 fbddbe6ac62e de8397db623a ce69e5891f87 b118c128e169 c2ce58db01c2 aa7c46826a5d d5f0ac015e00 17a7a2544c79 2a2aae83a3b8 46cbf9041dd7 a90e2ac93e4e d5d3f40f167b 1743e060d0a6 6c411f9ce5f2 c5ce8fc9ff3c ecc86f9e801c 9fb5179f013a 158cf67e127a 640b13188e3d c5a2432d98a1 b62af98eb187 e02a1a0990a8 5ac25fb71377 9fee0ca9f48e 6d62ed8a9a6d faa07f07feef 6eae00efa16d ecad3ce4c6e4 e9be9ae7c93b e95a260b77a7 b2bc8a956adb 5c29c8f9fa7c 418bc6c4ed4e eb1e846bc8a7 501fe4ebb0f0 31fe30fa5c61 049a40b0aeba 66bfd1a68e51 35ffb383c2db 076e64006ec5 0e53b788e18d 0e0c49663e03 7c942ff34557 ae120fd85cc9 1312f66386f1 bf5b29ad98cb 6d1b539e43f6 58195f15b930 990f79329a50 5cf8a5c58ed1 ceb5a38060bc c2ddca4d48d8 419d3c95f767 1aa2dce07623 3dc113df2852 980709c3b442 cc83a752e06e 90bea9830a0e 30835857c3ea 8394c5c96c12 e196384e18b6 c4291cbb007e 732193ed0a36 7bc6dae5daf5 dcf100fe7855 0c9df132810d 55069955b272 db17bb40bb32 d85b7e7e4982 b36729af2b3e 9de918656782 58db071b698f 913164b05fa0 e126a28805fb 67874473f591 09b658708923 4a2ee0c2decf e91c24d494eb b9b876f611f0 078c53c043dd 550a9e91e878 e9da8e484192 c62a7e5d0534 718aac8d4c7e 4c35033a456e 19a78f8aa435 2b021309f9f2 16c9986c9174 8e28024d8d14 a70a9f19910d f6fbf4d4f965 68d6ec4ee3f2 d4f4492cff24 e24d887314a2 073838ce82a4 4c60e4620023 4f0e948ac12f d2096b01c289 efa36b2efce0 749e876fc641 7f6b21a85a44 8daf08354ea8 7b0c45e54158 5b71b7d3e8ee 27d8cb285a0b 83ecd3fb9716 7e4f0c42a6e0 94725f4b1b32 f5e22babe7c2 bf77e0d152a7 c42a5b0ae72e 8d599d142a71 58d86e616df6 4f623cc52224 e3774a1fe0f3 95ac9c9dd77b 97cd503c5379 65de60295427 a90785ec2bfa 343974f1734e 44fa7bd0155e b3ba461bdb62 fe0016fa6688 2309e01d1b36 8f2693c2661a 4cd1f280f650 e525c8c63bc3 9d11f1693b2c 805fcd10922b 22a9250772e0 bdf7f109ff76 b8cfec81551f ebb4157e55e0 17f6aea1b5ad cd65b27d43cc 7a1dad3431eb 62ab2ab5ef6c 20a5f624097c ddfe219ee250 819089b0e5a8 9827d1adc3a5 f89b045a4943 ae12a1e6b40c cc165e16d4ca 0200f4cd8d0b 2bbf07993510 c5699db53789 73e22b9e0f15 08127d5a4f6a 411e6f8a23fc b97ab3a47e57 1fde4ccfcca7 6299c218c5af 8a4bec13690b ef6212cf7252 4d488fae7131 594e061896a5 5e6373e5e3cc be2df1eb3683 0768a20cfc1f a72d3217278c 6215ed1f5b34 ebb6e476f54e 13546d7149bb 83bdf7364403 e799ffc3a57b 9f3ab7d9a184 70c87afc2662 1a55663f55e4 8d586e4984a5 bfe70f2013b4 eef6f823c860 6617cf4a4e71 fc50414b5bb0 6c919dad537f 2fa1ab4ff5fe c87438c820c8 6eaa62538442 bd6b58bc3c80 5d8aaa69074b 4764b637f2d4 e146d597a392 7eaf61bdc5e8 579d4766b57c 45046e8b3d68 19c1aa1fabf0 aa3e68d7206e 48e9a76816d9 ff2f46a19df8 7b957291e6cc 6df9b849ba23 5d27eb3f53ba 8127ab51d209 e88ef59c2969 f5a0ad754633 0764ec55fa48 bb75aea1d11c 122f159f02a9 037e8f204972 58566313aed9 ccd3622fbf0f 88de6c76957a 09c1b362f64d b736786f8f3d 009112424565 ace6fb3a3294 d70f96a7a429 b4966c696105 801014bcc52b de2eb8a412d7 75a3e2926e3d 2866359080af 9a93dc9d5f29 99c120c888b1 73b9f20d7729 5fb6a0e362a3 3c213bc056c8 79b314846f34 17a1ab8d3df1 30238cd58621 dfbf69473035 ae443cd38e3c 8c8a582bec8f f17f008d203c fb934c731026 c4afd0d35875 0f28185fd777 4acf44f2d29f 8fa6f99d121e 1adc84c23924 270baaabd979 8997d7b75b13 d2c2f5a3a770 e9f11e6df4ac e7756bbb2eff fdaf50f1ce23 fbf2959de129 88af260c3138 ce44d6925a7d 2c09b575feb1 d5a2e28e8fb8 c47de64f1e6a b603fe35160b f45ec839ac45 7653882ce0bd 6f4a0b91592b 00d822225d0d 3b2378ac4d4c e7555e3ee33a 14707c5eecb6 fe2114ddd13e 42ceaad8b86b b7f866a3c03f c101835044a2 4ae51de4ecf2 968abf400fee f1b3a3a7f683 cba785133ebf a11c17b6a4dc 9603002732b9 f004d0956c33 45ca4b05ade4 ce2d555f62d3 810b4fe577a0 bf432d16d263 f8392afa68b6 f0a1fe93370c 273871b7ac5b 3649dbcf7f44 3bed2952a2e9 ff5285eb8cd1 cb20187c5d21 06fd3aae9571 41e5a08e0656 ae32b4c848c5 d1354f26aff6 1a9512284e18 21e9ebd9a8c5 d97d27cf9836 db490a52f8bb 54ee0b4b7f28 d9fe9e825a25 ab846d5beb59 6c1533029b47 93faa957f19f 93e83d4dc012 3c6adcc1bdee a6d15c08d815 4d8260841e2f 80576b2f91aa 4589a5252483 eb6f2831891c 2f023b31d35d e05cedb39869 d4689e6d5ea4 a49b014b722d b97e02d8924f 9533b82b1de0 3eaedfc2a41f 7bad766a09fb 122bb8b3e691 915098f7a6d3 07e6a8878e9b 61b4801a299e 4d9863fc48a1 dacf004adfa4 6df477697a7c aaa4daafe9ef 3097e6d99e59 dc7a3a6b35f0 8850b07421c3 4d2a139e46a1 54b3853edc81 8a85353d34b1 29c9d4d4546b 1f71e0752747 7d44aca7d394 5f91a6500e6e 30dcdae3675a e6edb2630f24 a2acfb196d6a 0dc333531ac2 a1ecf4834be2 21b91a34a8ee 522aede54d97 2accfe6e8f51 c10e6db5d8f5 cdb7ffbf78d3 48aef702d8ee ade9c517215c ab7ac5ea5907 353b263a7280 7ac0c72796bf b33b9b776a16 0ef7acce7c9f 115478d87b10 8bc9bab8cc93 3fdbaf2fbffc a85dbc4bd83c e5355bd00e8b b42304f9cc5c 2fb8938574c3 b5a08b7997c6 08fd7545d13d f135c3f193db 01e75d810103'.split(' ')
// Size of each file in KB, in the same order.
const sizes='4 94 92 4 4 80 38 75 15 50 19 7 16 8 13 16 28 16 32 12 3 87 11 2 4 4 3 11 7 3 17 2 6 21 11 10 3 6 4 75 5 14 9 101 222 79 4 4 36 13 17 122 10 19 58 55 76 7 10 131 63 11 23 12 34 14 20 68 81 15 51 600 804 72 1 409 408 123 123 123 192 36 37 51 50 30 494 111 1 55 3 61 379 95 85 83 80 89 90 90 67 59 72 67 62 60 69 72 67 68 68 69 72 68 66 63 65 64 73 70 66 57 74 64 71 61 65 72 63 70 69 58 62 62 67 68 69 70 60 62 66 59 60 61 68 73 63 75 47 67 63 63 68 71 65 73 67 57 62 64 66 70 72 72 63 75 64 73 77 64 61 75 69 77 68 62 68 69 70 70 69 72 66 67 64 64 65 72 71 67 63 63 64 65 54 62 80 73 74 75 70 72 67 61 70 70 69 78 71 70 74 70 67 77 72 67 80 64 70 73 68 62 75 68 69 61 69 67 67 69 72 72 63 74 74 70 58 71 66 69 72 69 75 70 69 61 72 70 59 75 64 58 64 64 55 51 59 62 60 74 64 61 75 64 61 56 59 69 75 66 66 72 63 65 70 71 68 72 71 70 63 64 74 69 72 69 53 62 64 61 67 62 69 68 70 64 65 70 70 85 79 67 68 185 73 115 584 640 123 260 152 153 107 168 110 109 129 159 225 78 129 103 79 95 106 298 116 79 69 71 73 76 77 73 78 75 50 73 353 185 152 28 31 27 28 24 58 67 71 46 17 46 25 41 704 165 763 929 689 459 124 142 337 256 1289 303 1225 475 385 99 212 1824 127 14 9 44 25 39 566 50 233 590 34 30 31 22 21 14 31 45 73 106 5 5 6 88 62 100 38 102 64 22 53 69 71 86 78 177 161 42 50 49 48 105 98 80 110 500 222 84 137 196 37 8 15 9 94 15 14 13 14 16 110 44 15 117 74 16 126 180 231 143 228 262 335 105 86 70 101 57 168 676 17 45'
const paths=new Set(files.map(f=>new URL(f,self.registration.scope).pathname))
async function mark(response){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',await response.arrayBuffer()))
  return Array.from(bytes.slice(0,6),b=>b.toString(16).padStart(2,'0')).join('')
}
// Keep every file the phone already has, and download only new or changed ones.
async function install(){
  const cache=await caches.open(cacheName)
  const earlier=[]
  for(const key of await caches.keys()){
    if(key.startsWith('shikshapatri-kids-')&&key!==cacheName)earlier.push(await caches.open(key))
  }
  const save=async i=>{
    const path=new URL(files[i],self.registration.scope).pathname
    for(const shelf of [cache,...earlier]){
      const saved=await shelf.match(path)
      if(!saved||await mark(saved.clone())!==marks[i])continue
      if(shelf!==cache)await cache.put(path,saved)
      return
    }
    await cache.add(new Request(files[i],{cache:'reload'}))
  }
  const each=async(from,to,work)=>{
    for(let i=from;i<to;i+=6)await Promise.all(Array.from({length:Math.min(6,to-i)},(_,k)=>work(i+k)))
  }
  // The app itself must be complete.
  await each(0,core.length,save)
  // Games and books already on this phone stay on it. Refresh the changed files, or keep the old copy if that fails.
  await each(core.length,files.length,async i=>{
    const path=new URL(files[i],self.registration.scope).pathname
    let held
    for(const shelf of [cache,...earlier])if(held=await shelf.match(path))break
    if(held)await save(i).catch(()=>cache.put(path,held)).catch(()=>{})
  })
  // Lessons opened before stay readable offline.
  for(const shelf of earlier)for(const req of await shelf.keys()){
    const path=new URL(req.url).pathname
    if(paths.has(path)||!/\/(vach|bhag|kirtans)\//.test(path)||await cache.match(path))continue
    await cache.put(path,await shelf.match(path)).catch(()=>{})
  }
  await self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(install()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith('shikshapatri-kids-')&&key!==cacheName)await caches.delete(key)
  }
  await self.clients.claim()
})()))
// Mobile media players request byte ranges even for a fully cached track.
async function aartiAudio(cache,req,path){
  const saved=await cache.match(path)
  const range=req.headers.get('Range')
  if(!saved){
    const res=await fetch(req)
    if(!range&&res.status===200)await cache.put(path,res.clone()).catch(()=>{})
    return res
  }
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
// Pictures, sounds, fonts and the 3D library. Each release refreshes the saved ones, so they never wait for the network.
const steady=/\.(webp|png|jpg|ttf|wasm)$|\/lib\//
const patience=3000
// How each open page was loaded: 'saved' (slow or no network), 'new' (a release this phone has not saved yet) or 'same'.
const pages=new Map()
const later=ms=>new Promise(done=>setTimeout(done,ms))
async function answer(event,path){
  const req=event.request,cache=await caches.open(cacheName)
  if(/\.(mp3|m4a)$/.test(path))return aartiAudio(cache,req,path)
  const listed=paths.has(path),saved=await cache.match(path)
  if(saved&&listed&&steady.test(path))return saved
  const opening=req.mode==='navigate',page=opening?event.resultingClientId:event.clientId
  if(opening&&pages.size>50)pages.clear()
  if(saved&&!opening&&pages.get(page)==='saved')return saved
  const network=fetch(req).then(async res=>{
    // Saved app files change only with a whole release (install above), so old and new are never mixed.
    if(res.ok&&!res.redirected&&!(listed&&saved))await cache.put(path,res.clone()).catch(()=>{})
    // A stalled download counts as slow too, so wait for all of it when there is a saved copy to show instead.
    if(saved)await res.clone().arrayBuffer()
    return res.status<500?res:null
  }).catch(()=>null)
  if(!saved)return (await network)||Response.error()
  event.waitUntil(network)
  // A page from a newer release needs its own files, so it waits for them.
  const res=await(!opening&&listed&&pages.get(page)==='new'?network:Promise.race([network,later(patience)]))
  if(!res){
    if(opening||pages.get(page)!=='new')pages.set(page,'saved')
    return saved
  }
  if(opening)pages.set(page,await mark(res.clone())===await mark(saved.clone())?'same':'new')
  return res
}
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'||url.origin!==location.origin||!paths.has(url.pathname)&&!/\/(vach|bhag|kirtans)\//.test(url.pathname))return
  event.respondWith(answer(event,url.pathname))
})
// offline.js asks which files of some packs (or of all) are not saved yet, then fetches them through this worker.
self.addEventListener('message',event=>{
  if(event.data?.type!=='offline-missing')return
  event.waitUntil((async()=>{
    const wanted=new Set((event.data.packs||Object.keys(packs)).flatMap(k=>packs[k]||[]))
    const cache=await caches.open(cacheName)
    const held=new Set((await cache.keys()).map(r=>new URL(r.url).pathname))
    const kb=sizes.split(' ')
    const missing=files.map((f,i)=>({path:new URL(f,self.registration.scope).pathname,kb:+kb[i],f}))
      .filter(x=>wanted.has(x.f)&&!held.has(x.path)).map(({path,kb})=>({path,kb}))
    event.ports[0].postMessage({missing})
  })())
})
