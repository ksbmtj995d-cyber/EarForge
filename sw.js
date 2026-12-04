'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.70.0-be95bf58b24ea67db51f0471fae7320ad256d74521aa45f540d2c298520251bb';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.9c575aa88c20beda9d3813d70ea66608d1f28ebdd60111ea882ba863bc974cef.bin","./payload/app.05f2535dcdd2069bab17e39e0e1a20c2be9e0c80c7178ab9fb25555a612c38c7.bin","./payload/audio.f9e6bdf3f1f79310c2f905c9b1ae69a4b9ae033ee474f4a86cbd1dd7239b3ba7.bin","./payload/audioKernel.5902e2d48732d11b7c39a38de667427db0250e2c0f85b5640a82fcd6c62f172d.bin","./payload/audioProduction.916a7054bd63463bcfbd8e8be59b9ba7d5f27e8c8f6b020cab7a65002dd3e314.bin","./payload/catalog.1ae05f2eae46bc3473d48ea3990df2ca92d3ea7b11300db5dfb0e884a34db618.bin","./payload/events.b614b40456f3212aa424ac51e96923e3bb520005ede4780c31a939394cd05474.bin","./payload/frontiers.ebda6ebdbb0f6e48acbd29af40b1bd36266379f0fed29c9d66fab648acbb90dd.bin","./payload/instruments.efb82db5b6e45e4260f0197e6c5c7ecc4a695e9e1e3c104fca47356bb626fa41.bin","./payload/labs.e6d3e2e571553d89322e3ba90f1f7df68104f27fddddf684f10501b858e2a3d5.bin","./payload/learning.cec387bf4bc47374b4fdd305e269fa4eaa1d6a11d5c3f97931cdcd0c1c3ce63e.bin","./payload/midiOutput.4e8490e9009c872173f0138664ef5fcc5287f55d28f299a8bf8012377143d9ab.bin","./payload/presentation.e44ffcc9f435911f75e704839303f537da3e817ea5db2b559dfc08b002044823.bin","./payload/probeRenderers.7e66c34b3f943cc3bb57946a3f23d8c34fc40ac55dc181415db4a72c6613f1d4.bin","./payload/production.e409cbf9ab30de273105b9ebedda07ffbac7fc81d9c6dd668c62cb09b0bc4693.bin","./payload/productionView.544d8119779a34046752772ba1ef999fb0f457974a48b58cc2806a4ac196b359.bin","./payload/push.8d93ca7d6cc2687d90ef53dabb241a4d8f64683f84ed86e0aceccbd68ae171f1.bin","./payload/questions.eb27c367f074ae1a97386e55e44f7d0b3b7ee09ff8031cad086da273508944e3.bin","./payload/reminders.f13ee7cc141b9170ddc246253238033fbb28a33c735ce44cd335e84999ad53a8.bin","./payload/rhythmSession.4e80a81828200e0357f3fdbe95691948287619e89e5917b0d1262e526df5da60.bin","./payload/scoreImport.6625938a34d515510332ec5a99b427e42133589c14be66736cded03d4fadc238.bin","./payload/scoreModel.5e6fbc8999d862c11ff105931cb3cd91518710d33d423f697b77a4026b1205b6.bin","./payload/scoreOral.2a92fd24d85ecbee975517117ae10a0bc99a23a0dcfe18863fa2408b4cf7235d.bin","./payload/scorePlayer.443de6f4b9cba2892a7e5cd1a9a784aa6ead8fe0cdb8e5cfd29ca8309d53e717.bin","./payload/scoreView.595b047f3f36fe6d531696f7ccec70c6c87f46b23b492ded4ff91d04788261c3.bin","./payload/singing.1ba3e50d2205d5955f40967e3fda0876069904379e7320f82a50c38f33805908.bin","./payload/singingCapture.7adb650ee68a4626bc4eaea9cf52b1a909bc74481825ab34d351939f7d1aae29.bin","./payload/singingView.b044e3b8abf42bcabd803813327e7366f6ede4d38dfd22b8de741765eb20757c.bin","./payload/storage.e11e32411d343da71125984af37f36c70e0e095961b49e74c6c3bbebe14648bf.bin","./payload/sustain.3383426a6c2dd99357d96c0f6fc008cd9a7d08f9444157865843cda87310f894.bin","./payload/timeline.9aa28fd12f0db825237dd70452b43ef427c3472430995d0676e41f7a341244ed.bin","./payload/vocal.a8c530d7eea370edb4571b485a7d4b6d27b12330f27076f27e8311a542e76a03.bin","./release.json","./styles.css","./sw.js"];
const assetURLs=new Set(ASSETS.map(asset=>new URL(asset,self.registration.scope).href));
const retiredBank='earforge-piano-offline:'+new URL(self.registration.scope).pathname;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const names=await caches.keys();
  const cache=await caches.open(CACHE);
  try{
    await cache.addAll(ASSETS.map(asset=>new Request(new URL(asset,self.registration.scope),{cache:'reload'})));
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
