'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.73.0-73babc5d8bfc6536dc8735532cf09c4d9d07755bb79bad135999b10d2ddf2b30';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.9c575aa88c20beda9d3813d70ea66608d1f28ebdd60111ea882ba863bc974cef.bin","./payload/app.f6814e411505b241a00233f8b6d4ce8bc745ee6dc2a020f6ffc5ddeeb3af8159.bin","./payload/audio.f9e6bdf3f1f79310c2f905c9b1ae69a4b9ae033ee474f4a86cbd1dd7239b3ba7.bin","./payload/audioKernel.5902e2d48732d11b7c39a38de667427db0250e2c0f85b5640a82fcd6c62f172d.bin","./payload/audioProduction.916a7054bd63463bcfbd8e8be59b9ba7d5f27e8c8f6b020cab7a65002dd3e314.bin","./payload/catalog.1ae05f2eae46bc3473d48ea3990df2ca92d3ea7b11300db5dfb0e884a34db618.bin","./payload/events.b614b40456f3212aa424ac51e96923e3bb520005ede4780c31a939394cd05474.bin","./payload/frontiers.ebda6ebdbb0f6e48acbd29af40b1bd36266379f0fed29c9d66fab648acbb90dd.bin","./payload/instruments.efb82db5b6e45e4260f0197e6c5c7ecc4a695e9e1e3c104fca47356bb626fa41.bin","./payload/labs.b950065e6aaa97eb5a15de44edaf592bd518e7b29bdc4b14ec30c794f19ef7df.bin","./payload/learning.ea8c647e62c44fe4dac4eee7104f914602aef4edf6a343b52e942fccf0bd81c9.bin","./payload/midiOutput.4e8490e9009c872173f0138664ef5fcc5287f55d28f299a8bf8012377143d9ab.bin","./payload/presentation.e44ffcc9f435911f75e704839303f537da3e817ea5db2b559dfc08b002044823.bin","./payload/probeRenderers.7e66c34b3f943cc3bb57946a3f23d8c34fc40ac55dc181415db4a72c6613f1d4.bin","./payload/production.c5cd6a712ddf70e8c1a15c1f007ef0450d236c955a41dcfe7fa03fa91cafac51.bin","./payload/productionView.69044c6e1cbbfb25cdc0915aa32451a953e437b03428574ee654c092120cacfa.bin","./payload/push.8d93ca7d6cc2687d90ef53dabb241a4d8f64683f84ed86e0aceccbd68ae171f1.bin","./payload/questions.eb27c367f074ae1a97386e55e44f7d0b3b7ee09ff8031cad086da273508944e3.bin","./payload/reminders.f13ee7cc141b9170ddc246253238033fbb28a33c735ce44cd335e84999ad53a8.bin","./payload/rhythmSession.4e80a81828200e0357f3fdbe95691948287619e89e5917b0d1262e526df5da60.bin","./payload/scoreFormats.7e284a9a79bae67691356261c429013f051bcf6ec7c26e1519c7b87e05e259f0.bin","./payload/scoreGuitarReader.a77620d561d07a7a24a62aa7824572f714d8b96dcc2b748407d6d4792e73965c.bin","./payload/scoreImport.3e88f9fb2ff519f17db9926d979b45cabc0124060beed689a7f9385b882a1094.bin","./payload/scoreModel.f04c0eece1dd1e8656a2897f07af1f61944a19d565f8302a2718e84a31a3c63a.bin","./payload/scoreOral.fd71b7bb1c0f96a0705fe7d55aec797ef19db6473f54321839ffa3057429a59d.bin","./payload/scorePlayer.121b43014e2c459d49be0b8e735b4599eb23871b200b31a511023ce347f07176.bin","./payload/scoreView.7410a7a33b668b49ff797e8d89a6626eb256ad7114304ed4235f345c715c208d.bin","./payload/singing.1ba3e50d2205d5955f40967e3fda0876069904379e7320f82a50c38f33805908.bin","./payload/singingCapture.33315b58a808f04b5d37a4dfdf653c45354793f5e562324d56699b3e35131ac7.bin","./payload/singingView.8de91b23d62978aee456c2d6d07c330ac2fd01c0c222207cb95cf5199c6c722d.bin","./payload/storage.35141e66d8fe62ff2b249a1d665fd6cd76e9833a34f7292a10181e4d7c0adf5b.bin","./payload/sustain.3383426a6c2dd99357d96c0f6fc008cd9a7d08f9444157865843cda87310f894.bin","./payload/timeline.9aa28fd12f0db825237dd70452b43ef427c3472430995d0676e41f7a341244ed.bin","./payload/vocal.a8c530d7eea370edb4571b485a7d4b6d27b12330f27076f27e8311a542e76a03.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-ueE1uIn3HZVBjoG8eJ6osBIXayEKHnxZILyKY8yPMkA=","./README.md":"sha256-By8Yljodv2pPI7u3eZiofPEGjyZKF2E7zp4Pjy3sTMU=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-kb35/zaH/yR7x6RzdGHagN7wqxuZjBdP6e5llN1jS9c=","./loader.js":"sha256-R9EhfD/QN81wJG7Z8Uv6l2FXwkpMtO8d3j90cQzjb14=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./release.json":"sha256-nLbU6aMRBQRW9H7Dg4YNMttd8CC2H5jbQi2VjrSOU3c=","./score-guitar-LICENSE.txt":"sha256-bKCQBq19e6IDPs/llzDJxgyl70VS4vk2Xkq9uzoNjCc=","./score-guitar-reader.mjs":"sha256-Dfn410TqJrsoHCrgEyui7EPYz9NmsQVq9bw2MUK0N+w=","./score-guitar-worker.js":"sha256-6c2x2yx3jZ4ATpOsklZh5wtt3S2lV8skTR3KvMeoxCQ=","./styles.css":"sha256-kCnTSsKvJRw5XsjOmwig+f4TGOjTRgdMBsu4SJIaFEo="};
const assetURLs=new Set(ASSETS.map(asset=>new URL(asset,self.registration.scope).href));
function installRequest(asset){
  let integrity=INTEGRITY[asset];
  if(asset.startsWith('./payload/')){
    const name=/\.([a-f0-9]{64})\.bin$/.exec(asset);
    if(!name)throw new Error('Empreinte de ressource manquante');
    const bytes=name[1].match(/../g).map(pair=>parseInt(pair,16));
    integrity='sha256-'+btoa(String.fromCharCode(...bytes));
  }
  if(!integrity)throw new Error('Empreinte de ressource manquante');
  return new Request(new URL(asset,self.registration.scope),{cache:'reload',integrity});
}
const retiredBank='earforge-piano-offline:'+new URL(self.registration.scope).pathname;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const names=await caches.keys();
  const cache=await caches.open(CACHE);
  try{
    await cache.addAll(ASSETS.map(installRequest));
  }catch(error){
    if(!names.includes(CACHE))await caches.delete(CACHE);
    throw error;
  }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name===retiredBank||(name.startsWith(PREFIX)&&name!==CACHE)).map(name=>caches.delete(name)));
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  const navigation=event.request.mode==='navigate';url.search='';url.hash='';
  if(!navigation&&!assetURLs.has(url.href))return;
  event.respondWith((async()=>{
    if(!['reload','no-store'].includes(event.request.cache))try{
      const cache=await caches.open(CACHE),hit=await cache.match(navigation?'./index.html':url.href);
      if(hit)return hit;
    }catch{}
    try{return await fetch(event.request);}catch{return new Response('Ressource indisponible hors connexion',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
  })());
});
self.addEventListener('push',event=>{

  let data;try{data=event.data?.json();}catch{}
  const n=data?.web_push===8030&&data.notification&&typeof data.notification==='object'?data.notification:{};
  const title=typeof n.title==='string'&&n.title.trim()?n.title.slice(0,100):'EarForge';
  const options={body:typeof n.body==='string'?n.body.slice(0,500):'Votre séance EarForge vous attend.',lang:'fr',dir:'ltr',icon:new URL('icon-192.png',self.registration.scope).href,tag:'earforge-session',data:{url:self.registration.scope},silent:false};
  event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(windows=>{
    const existing=windows.find(w=>w.url.startsWith(self.registration.scope));
    return existing?existing.focus():self.clients.openWindow(self.registration.scope);
  }));
});
