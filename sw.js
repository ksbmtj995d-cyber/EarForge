'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.71.0-40ed54b19a99ab7cf602281b477602a10fcce764392a8b189f5ce37c240ecc42';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.9c575aa88c20beda9d3813d70ea66608d1f28ebdd60111ea882ba863bc974cef.bin","./payload/app.4a0e4e5db03ee2df218522e00218a5756b89f14d41de18378be2b317123b8149.bin","./payload/audio.f9e6bdf3f1f79310c2f905c9b1ae69a4b9ae033ee474f4a86cbd1dd7239b3ba7.bin","./payload/audioKernel.5902e2d48732d11b7c39a38de667427db0250e2c0f85b5640a82fcd6c62f172d.bin","./payload/audioProduction.916a7054bd63463bcfbd8e8be59b9ba7d5f27e8c8f6b020cab7a65002dd3e314.bin","./payload/catalog.1ae05f2eae46bc3473d48ea3990df2ca92d3ea7b11300db5dfb0e884a34db618.bin","./payload/events.b614b40456f3212aa424ac51e96923e3bb520005ede4780c31a939394cd05474.bin","./payload/frontiers.ebda6ebdbb0f6e48acbd29af40b1bd36266379f0fed29c9d66fab648acbb90dd.bin","./payload/instruments.efb82db5b6e45e4260f0197e6c5c7ecc4a695e9e1e3c104fca47356bb626fa41.bin","./payload/labs.e6d3e2e571553d89322e3ba90f1f7df68104f27fddddf684f10501b858e2a3d5.bin","./payload/learning.cec387bf4bc47374b4fdd305e269fa4eaa1d6a11d5c3f97931cdcd0c1c3ce63e.bin","./payload/midiOutput.4e8490e9009c872173f0138664ef5fcc5287f55d28f299a8bf8012377143d9ab.bin","./payload/presentation.e44ffcc9f435911f75e704839303f537da3e817ea5db2b559dfc08b002044823.bin","./payload/probeRenderers.7e66c34b3f943cc3bb57946a3f23d8c34fc40ac55dc181415db4a72c6613f1d4.bin","./payload/production.e409cbf9ab30de273105b9ebedda07ffbac7fc81d9c6dd668c62cb09b0bc4693.bin","./payload/productionView.544d8119779a34046752772ba1ef999fb0f457974a48b58cc2806a4ac196b359.bin","./payload/push.8d93ca7d6cc2687d90ef53dabb241a4d8f64683f84ed86e0aceccbd68ae171f1.bin","./payload/questions.eb27c367f074ae1a97386e55e44f7d0b3b7ee09ff8031cad086da273508944e3.bin","./payload/reminders.f13ee7cc141b9170ddc246253238033fbb28a33c735ce44cd335e84999ad53a8.bin","./payload/rhythmSession.4e80a81828200e0357f3fdbe95691948287619e89e5917b0d1262e526df5da60.bin","./payload/scoreFormats.db8c6068def7d7ea6637d70427f4976da8410fc63c7bfa4426de83ecf5e494eb.bin","./payload/scoreGuitarReader.a77620d561d07a7a24a62aa7824572f714d8b96dcc2b748407d6d4792e73965c.bin","./payload/scoreImport.b149b7b9e2217ff540551ed76aea952651d672d60ebd6a01af8a62584d3a9ac0.bin","./payload/scoreModel.1b1de372ad1c43b4a84783dc8fec0abec5b20d531c9b8720948b3ce3e11647e3.bin","./payload/scoreOral.8206bef2df6dca830c2dda2732fe934533078db460cd7463f6ec533f24a14871.bin","./payload/scorePlayer.02a3192031f0980dd358c2d2854d51d53028b580370f5a8010ced4d4fe48df9f.bin","./payload/scoreView.7410a7a33b668b49ff797e8d89a6626eb256ad7114304ed4235f345c715c208d.bin","./payload/singing.1ba3e50d2205d5955f40967e3fda0876069904379e7320f82a50c38f33805908.bin","./payload/singingCapture.7adb650ee68a4626bc4eaea9cf52b1a909bc74481825ab34d351939f7d1aae29.bin","./payload/singingView.b044e3b8abf42bcabd803813327e7366f6ede4d38dfd22b8de741765eb20757c.bin","./payload/storage.e11e32411d343da71125984af37f36c70e0e095961b49e74c6c3bbebe14648bf.bin","./payload/sustain.3383426a6c2dd99357d96c0f6fc008cd9a7d08f9444157865843cda87310f894.bin","./payload/timeline.9aa28fd12f0db825237dd70452b43ef427c3472430995d0676e41f7a341244ed.bin","./payload/vocal.a8c530d7eea370edb4571b485a7d4b6d27b12330f27076f27e8311a542e76a03.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css","./sw.js"];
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
