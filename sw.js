'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.75.0-628c73f3a9cd19ff3dbff29b808c38898e8536260de9ff17d7e8aa5d50db954d';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.9c575aa88c20beda9d3813d70ea66608d1f28ebdd60111ea882ba863bc974cef.bin","./payload/app.11261fa0edf973dc5636dbdd29d83a98acd266aa6ad2be06e11cef984736cd38.bin","./payload/audio.1614c64bf1b15c1079cebb0aef0d96ca7589beb661fd7107f05c89d2bf36cef4.bin","./payload/audioKernel.5902e2d48732d11b7c39a38de667427db0250e2c0f85b5640a82fcd6c62f172d.bin","./payload/audioProduction.916a7054bd63463bcfbd8e8be59b9ba7d5f27e8c8f6b020cab7a65002dd3e314.bin","./payload/catalog.1ae05f2eae46bc3473d48ea3990df2ca92d3ea7b11300db5dfb0e884a34db618.bin","./payload/events.b614b40456f3212aa424ac51e96923e3bb520005ede4780c31a939394cd05474.bin","./payload/frontiers.ebda6ebdbb0f6e48acbd29af40b1bd36266379f0fed29c9d66fab648acbb90dd.bin","./payload/instruments.a3dc2438fd1bd4722cf714798f7b9d55ddafd0fa9d48fbc3fcc1262882937eb0.bin","./payload/labs.2c64460d5bb5c0c66694788e753ae45cd10db1536f342e3b45f934692dd60be5.bin","./payload/learning.dd98e6a6c642aff5d1771fbab3a225d524f055aee88123cb139646097b6aac8f.bin","./payload/midiOutput.4e8490e9009c872173f0138664ef5fcc5287f55d28f299a8bf8012377143d9ab.bin","./payload/presentation.539eaf18577d6a7ab8e3f169d8236ec4b02fb906e51907dce60f2db1f58614ba.bin","./payload/probeRenderers.7e66c34b3f943cc3bb57946a3f23d8c34fc40ac55dc181415db4a72c6613f1d4.bin","./payload/production.a21c6444908b432d9d322e69b1e5905ad5711628199c55c55f1afb3d746f1de2.bin","./payload/productionView.50eadf59c4e57131e1edd6aff18fed82f2c07c0f7e78902364af2006ac457a21.bin","./payload/push.8d93ca7d6cc2687d90ef53dabb241a4d8f64683f84ed86e0aceccbd68ae171f1.bin","./payload/questions.a9bcbe414c04db7563e8eae59e38a72e2d4ae83492ca797d9b221bb7696d55a6.bin","./payload/reminders.f13ee7cc141b9170ddc246253238033fbb28a33c735ce44cd335e84999ad53a8.bin","./payload/rhythmSession.c8d0088439e9758ec5e77076bde2537612a9c3828d4f6771ece3ca04d0115e99.bin","./payload/scoreFormats.60465063e2875f6c79486c201012d2e459507ebd199e0214423edfa868d522ec.bin","./payload/scoreGuitarReader.0605aea821dfdd222f57d2ed357614f282de6106a879e87b83945dd99269ad74.bin","./payload/scoreImport.3e88f9fb2ff519f17db9926d979b45cabc0124060beed689a7f9385b882a1094.bin","./payload/scoreModel.f04c0eece1dd1e8656a2897f07af1f61944a19d565f8302a2718e84a31a3c63a.bin","./payload/scoreOral.ae3a45e0f34bb42a0dd09323f835e037acfb9ab8422390182a88c563e7a727c3.bin","./payload/scorePlayer.121b43014e2c459d49be0b8e735b4599eb23871b200b31a511023ce347f07176.bin","./payload/scoreView.2bb97f7779c4fcebbeda7cb1e6478e9d3590c3eaf9be0e0664db1d7519a4b7b5.bin","./payload/singing.1ba3e50d2205d5955f40967e3fda0876069904379e7320f82a50c38f33805908.bin","./payload/singingCapture.33315b58a808f04b5d37a4dfdf653c45354793f5e562324d56699b3e35131ac7.bin","./payload/singingView.8de91b23d62978aee456c2d6d07c330ac2fd01c0c222207cb95cf5199c6c722d.bin","./payload/storage.4920b5f3755ac29cb2d8b1e16c2a4a908d352c1a2f134f9af09aaab34891ac46.bin","./payload/sustain.3383426a6c2dd99357d96c0f6fc008cd9a7d08f9444157865843cda87310f894.bin","./payload/timeline.9aa28fd12f0db825237dd70452b43ef427c3472430995d0676e41f7a341244ed.bin","./payload/vocal.a8c530d7eea370edb4571b485a7d4b6d27b12330f27076f27e8311a542e76a03.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-ueE1uIn3HZVBjoG8eJ6osBIXayEKHnxZILyKY8yPMkA=","./README.md":"sha256-By8Yljodv2pPI7u3eZiofPEGjyZKF2E7zp4Pjy3sTMU=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-s7XpUT49uaYIc+vaQZXjUeI6dyFRQT6Aao84IEQCdiM=","./loader.js":"sha256-LX/M9B/QphdcA81Lkkg2ZE9USavudVzYImVqTYMAZqk=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./release.json":"sha256-JxDDZ33QKKXGCJ8HXp+muftZfIBc4hBEeSu/J6lapfo=","./score-guitar-LICENSE.txt":"sha256-bKCQBq19e6IDPs/llzDJxgyl70VS4vk2Xkq9uzoNjCc=","./score-guitar-reader.mjs":"sha256-8DgYiaNOnVX5aSN6lsaeJV3meuXtG/adl2qU86Qnxr8=","./score-guitar-worker.js":"sha256-6c2x2yx3jZ4ATpOsklZh5wtt3S2lV8skTR3KvMeoxCQ=","./styles.css":"sha256-1JMuxqO/vKkmk9YvZh/+wglytQu3/i8upnsTkaMfB7o="};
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
async function matchesPin(response,request){
  if(!response||response.status!==200)return false;
  const bytes=await response.clone().arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return 'sha256-'+btoa(String.fromCharCode(...new Uint8Array(digest)))===request.integrity;
}
async function installFiles(cache,names){
  const prior=names.filter(name=>name.startsWith(PREFIX)&&name!==CACHE).pop();
  if(!prior){await cache.addAll(ASSETS.map(installRequest));return;}
  const previous=await caches.open(prior);
  const downloads=[];
  for(const asset of ASSETS){
    const request=installRequest(asset);
    if(asset.startsWith('./payload/')){
      let response;
      try{
        const hit=await previous.match(request.url);
        if(await matchesPin(hit,request))response=hit;
      }catch{}
      if(response){
        await cache.put(request,response);
        continue;
      }
    }
    downloads.push(request);
  }
  await cache.addAll(downloads);
}
const retiredBank='earforge-piano-offline:'+new URL(self.registration.scope).pathname;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const names=await caches.keys();
  const cache=await caches.open(CACHE);
  try{
    await installFiles(cache,names);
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
  const navigation=event.request.mode==='navigate';
  url.search='';url.hash='';
  const scope=new URL(self.registration.scope);
  if(!url.pathname.startsWith(scope.pathname))return;
  const relative=url.pathname.slice(scope.pathname.length);
  if(relative==='api'||relative.startsWith('api/'))return;
  const asset=assetURLs.has(url.href);
  const shell=navigation&&(!relative||relative==='index.html'||!asset&&!relative.split('/').pop().includes('.'));
  if(!shell&&!asset)return;
  if(shell&&relative.includes('/')){
    const destination=new URL(scope.href);
    destination.search=new URL(event.request.url).search;
    event.respondWith(Response.redirect(destination.href,302));
    return;
  }
  event.respondWith((async()=>{
    const key=shell?'./index.html':url.href;
    const bypass=['reload','no-store'].includes(event.request.cache);
    if(shell||!bypass)try{
      const cache=await caches.open(CACHE),hit=await cache.match(key);
      if(hit)return hit;
    }catch{}
    try{return await fetch(event.request);}catch{

      if(asset&&bypass)try{
        const cache=await caches.open(CACHE),hit=await cache.match(key);
        if(await matchesPin(hit,installRequest('./'+relative)))return hit;
      }catch{}
      return new Response('Ressource indisponible hors connexion',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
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
