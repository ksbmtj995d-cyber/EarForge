'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.77.0-f59cf7025e06d2068e36d1534a051c0e9120f9de3115e2e251e07fefe3f1fb29';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.8a9b92b659b1683f59b9b6318f1ed4c268de60ce661884eefc31668bb203e921.bin","./payload/app.b9d99e00cde8667c977fb69b3c813df336d93049abe9783a9894f59e5e646f6c.bin","./payload/audio.1639e89ed7cf21b992cb1d8f1f1b06a94f71133e67e5971c2a04098bbda034b7.bin","./payload/audioKernel.c8b6bd4ccdd816f50351e9070028627462fddd3f20f9537eff0c8ef5e135dd63.bin","./payload/audioProduction.916a7054bd63463bcfbd8e8be59b9ba7d5f27e8c8f6b020cab7a65002dd3e314.bin","./payload/catalog.1c081ace7623ab74e6524010f394ed19aa9afc9c5cdcae1b130992d81b94fc1b.bin","./payload/events.b614b40456f3212aa424ac51e96923e3bb520005ede4780c31a939394cd05474.bin","./payload/frontiers.7ce50b0a6b488bd610bbf90d835405d8b1740b063d5cd9fca427e8f48c633524.bin","./payload/instruments.a3dc2438fd1bd4722cf714798f7b9d55ddafd0fa9d48fbc3fcc1262882937eb0.bin","./payload/labs.5677de48d38a68f75a76c0df9ba4c97c0f486da476b8eb1e2ce81def06a421bf.bin","./payload/learning.5289324fbc177c72afe90ff0289c7ec469c6e362a9e31b8c9588d4cae5de2a1b.bin","./payload/midiOutput.8a1f5ca1152c1f28313a487570aa1620cc94b342c8a36c119d8fd2701880d0ed.bin","./payload/presentation.539eaf18577d6a7ab8e3f169d8236ec4b02fb906e51907dce60f2db1f58614ba.bin","./payload/probeRenderers.7e66c34b3f943cc3bb57946a3f23d8c34fc40ac55dc181415db4a72c6613f1d4.bin","./payload/production.a21c6444908b432d9d322e69b1e5905ad5711628199c55c55f1afb3d746f1de2.bin","./payload/productionView.195a11c42bbaa776d68d5089f0719f091859ecae5720138f323e6b74c3b1999b.bin","./payload/push.5c2e3d4c963151ded09749e196ac0c1bb8454fa38d009819d2271050500daff4.bin","./payload/questions.d87c8dec6234b723594bb2ac267a4becd2fb8cfe16b75708ce2d22cc447eb5a2.bin","./payload/reminders.d93b67b00b052dc053684206888d138661ca0b912a14f0f9a3b5c241c72266e5.bin","./payload/rhythmSession.832ec23598ed4f98eb152a76faf6cca51e4dbc6b70881f17bd9b81fa696cadf7.bin","./payload/scoreFormats.21588897a666015ac2af53aa5a2ac04d23be16fafab4124c117d4c3f799a59b0.bin","./payload/scoreGuitarReader.0605aea821dfdd222f57d2ed357614f282de6106a879e87b83945dd99269ad74.bin","./payload/scoreImport.91b1b39775ad3e3ccddb9ccc5f348675e05ca987e0f76b3cd4bdc54ec92680d8.bin","./payload/scoreModel.2d5cc3b24bf178130a1ce5e0c4b2e7aec1f74ba9a9c422bd193dcd139cc45e38.bin","./payload/scoreOral.edbfc53cbb3259751987082432384c2be721e9a23f2771fce649f9e65b87e425.bin","./payload/scorePlayer.42d2604befed15ede56c5112a985f30b95f0c0fc74e927bb7c51ede2a655520e.bin","./payload/scoreView.54ca03d558340c1c68c222db38c025730bb8bb172d40daa6dc23dfab2bb765d9.bin","./payload/singing.1ba3e50d2205d5955f40967e3fda0876069904379e7320f82a50c38f33805908.bin","./payload/singingCapture.5815698a5146cdfea039c6de343e795238658b4f510ca55ef85289f21fecf54a.bin","./payload/singingView.34958f5bcd942ae63061388d20f231253564a4bcd72aaad6d4eccff1e1b1b19d.bin","./payload/storage.91bb33e214b14a3076456235ba609c8ae92e9ed43010ca3a0679701d23806c05.bin","./payload/sustain.3383426a6c2dd99357d96c0f6fc008cd9a7d08f9444157865843cda87310f894.bin","./payload/timeline.9aa28fd12f0db825237dd70452b43ef427c3472430995d0676e41f7a341244ed.bin","./payload/vocal.a8c530d7eea370edb4571b485a7d4b6d27b12330f27076f27e8311a542e76a03.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-ueE1uIn3HZVBjoG8eJ6osBIXayEKHnxZILyKY8yPMkA=","./README.md":"sha256-zLNiTDt0XI4nB+2w052jjATDVZuwJJV54EeJcehn4ko=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-dvUfAoEw1ihQH0ma0TebmInMpvWPlJ00QDHxx/teAGM=","./loader.js":"sha256-n2u7gK6K/vARko4sdwVVwL/r1VCZORIK8YhW/PhVPlc=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./release.json":"sha256-ZvZg0ltU8BZm1WeXSySm7iXHi9jnaQ/4ebqMIh7eU80=","./score-guitar-LICENSE.txt":"sha256-bKCQBq19e6IDPs/llzDJxgyl70VS4vk2Xkq9uzoNjCc=","./score-guitar-reader.mjs":"sha256-ql1VuDDrRh1NJKFJUzAPj+woyHwF2kzzUY98dTxCC1o=","./score-guitar-worker.js":"sha256-6c2x2yx3jZ4ATpOsklZh5wtt3S2lV8skTR3KvMeoxCQ=","./styles.css":"sha256-GKExq20SUN4sAHSYdOtjdYVDAaX4+UpMknir+l7y4mw="};
const assetNames=new Map(ASSETS.map(asset=>[new URL(asset,self.registration.scope).href,asset]));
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

async function installedFile(asset){
  const request=installRequest(asset);
  let cache;
  try{
    cache=await caches.open(CACHE);
    const hit=await cache.match(request.url);
    if(await matchesPin(hit,request))return hit;
  }catch{}
  try{
    const response=await fetch(request);
    if(await matchesPin(response,request)){
      if(cache)try{await cache.put(request,response.clone());}catch{}
      return response;
    }
  }catch{}
  return new Response('Ressource de cette version indisponible ou hors connexion',{
    status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}
  });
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
  const asset=assetNames.has(url.href);
  const shell=navigation&&(!relative||relative==='index.html'||!asset&&!relative.split('/').pop().includes('.'));
  if(!shell&&!asset)return;
  if(shell&&relative.includes('/')){
    const destination=new URL(scope.href);
    destination.search=new URL(event.request.url).search;
    event.respondWith(Response.redirect(destination.href,302));
    return;
  }
  event.respondWith((async()=>{
    const name=assetNames.get(shell?new URL('index.html',scope).href:url.href);
    if(!name.startsWith('./payload/'))return installedFile(name);
    const key=url.href;
    const bypass=['reload','no-store'].includes(event.request.cache);
    if(!bypass)try{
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
