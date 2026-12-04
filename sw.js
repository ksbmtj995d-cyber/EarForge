'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.65.0-7bcd6538d376a15cc2a5854452a2eca8035253f36034f4fffef7cdf518441940';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.dc8733240e322898a66bb7ac2402a63997a092cbe617ab9b7a9b235108b7d0bf.bin","./payload/app.62ed487356b49ffa01ac2ae64f3866683ca3834e7b07c731817bc5a81664f53d.bin","./payload/audio.15459dfa871b100e6b3526783d2455c3d467095e825b3e05b44a6f2eacb74e1f.bin","./payload/audioKernel.6e88b5dc46c9a56f361ef7eb50e8c7d3a335ac9bbc681d2b175014408d6fe238.bin","./payload/audioProduction.5abcd49243751d54d34b1d14abde889fbdd3b69a2495a61d731cda808bc7d12c.bin","./payload/catalog.50232d5e6f4e3d5edbd5b6dfbde6250aac537e5f954483eafeee7eef0022d5fb.bin","./payload/events.35b9216c2f94db68be56322b06f92cf07f5fa95124a40ee1a8952050ea38804d.bin","./payload/frontiers.22cc71801cb83095fd85bc25947cdabdb6f1949d7614071fbcf8fc16daae8a3a.bin","./payload/instruments.fe5f806e6533dc5d8294b533cfa10d2f27f29ca35dfe40115ad02e4618e3a665.bin","./payload/labs.37cafa6fe517bde963bf7c87bed333ab38959d1790eafcfc657581a1ad562375.bin","./payload/learning.20e768c3f3be5fe5b1e53b1836df9c16603ac888bc9c93b63127b4375c15c030.bin","./payload/midiOutput.7108becc95607668eec62adb4be4e50a6e48a94a4824bb7f749befec5bd274bf.bin","./payload/presentation.d11bb83eaacecdfc4bf17197030e733b4d1aecf11b813e084339359be5186969.bin","./payload/probeRenderers.cdeea67f92d71d37196b52759258c74a5c5344f16739631cbfda869b5e5184ec.bin","./payload/production.e409cbf9ab30de273105b9ebedda07ffbac7fc81d9c6dd668c62cb09b0bc4693.bin","./payload/productionView.185d0d471ea32b3bab88be7c17e79f247eecda148afc23ff8f1947498e9f9af3.bin","./payload/push.e036fdc57ad331284b52364bdaaf38d2c796267d76cc4a6ab6fd06a26ed7455c.bin","./payload/questions.ee334b95c1b49f451fcca35cbcf711dd4fd672bbe771ebcc60ee5020caa7549d.bin","./payload/reminders.f13ee7cc141b9170ddc246253238033fbb28a33c735ce44cd335e84999ad53a8.bin","./payload/rhythmSession.83127daee798a8128a363e434f93ba3adb5e904ce6d5316e611b8bd9df38f90d.bin","./payload/scoreImport.6625938a34d515510332ec5a99b427e42133589c14be66736cded03d4fadc238.bin","./payload/scoreModel.5e6fbc8999d862c11ff105931cb3cd91518710d33d423f697b77a4026b1205b6.bin","./payload/scoreOral.2a92fd24d85ecbee975517117ae10a0bc99a23a0dcfe18863fa2408b4cf7235d.bin","./payload/scorePlayer.0dc74bf902840475f50410ac27a7d12606f2416543d581eca76253ef430dca22.bin","./payload/scoreView.9ff5e210d3eaf5e57252ce4c468a9058080e4a7f3ca21a4bde03813069bbdfaf.bin","./payload/singing.1ba3e50d2205d5955f40967e3fda0876069904379e7320f82a50c38f33805908.bin","./payload/singingCapture.7adb650ee68a4626bc4eaea9cf52b1a909bc74481825ab34d351939f7d1aae29.bin","./payload/singingView.b044e3b8abf42bcabd803813327e7366f6ede4d38dfd22b8de741765eb20757c.bin","./payload/storage.89629733f7983fed684867de18ee92b3df1598e5d4a0301bd10629af3f2f9e94.bin","./payload/sustain.3383426a6c2dd99357d96c0f6fc008cd9a7d08f9444157865843cda87310f894.bin","./payload/timeline.373f95a4ceed6d6bf1078cac11a7f50a350759b4944a2de9fce3fc11be611084.bin","./payload/vocal.584d9af3fb62377c7d0c48d46d4d91cd066778f9242469437eb9b52d660f4a04.bin","./release.json","./styles.css","./sw.js"];
const OPTIONAL={"file":"./piano/a30e28e8f96d891c2147b685f0fdcc7a659155b50f5873c4b4f39f0613895c5a/assets.7351665f870b0bf619c1c36b30dd2fe2a914407cca93d2161914fe926cdc44fe.json","bytes":550850,"sha256":"7351665f870b0bf619c1c36b30dd2fe2a914407cca93d2161914fe926cdc44fe","entry":"./payload/pianoView.2e790fa6b36d9b80fb0c2876f03986429794e56cb284d7b0b3d77370927892ea.bin"};
const assetURLs=new Set(ASSETS.map(x=>new URL(x,self.registration.scope).href));
const optionalURL=new URL(OPTIONAL.file,self.registration.scope).href,pianoURL=new URL('./',optionalURL),pianoEntryURL=new URL(OPTIONAL.entry,self.registration.scope).href;
let optionalIndex=null;
const digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function verifiedResponse(response,ref){
  if(!response?.ok)throw new Error('Ressource Piano indisponible');
  const copy=response.clone();let bytes;
  if(copy.body){
    const reader=copy.body.getReader(),chunks=[];let length=0;
    try{for(;;){const item=await reader.read();if(item.done)break;length+=item.value.byteLength;if(length>ref.bytes)throw new Error('Ressource Piano trop volumineuse');chunks.push(item.value);}}
    catch(error){try{reader.cancel().catch(()=>{});}catch{}throw error;}finally{reader.releaseLock();}
    bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  }else bytes=new Uint8Array(await copy.arrayBuffer());
  if(bytes.byteLength!==ref.bytes||await digest(bytes)!==ref.sha256)throw new Error('Ressource Piano incohérente');
  return bytes;
}
async function optionalResponse(url,ref,request=null){
  const bypass=request&&['reload','no-store'].includes(request.cache);let cache=null;
  try{cache=await caches.open(CACHE);}catch{}
  if(!bypass&&cache){
    let hit;try{hit=await cache.match(url);}catch{}
    if(hit)try{return {response:hit,bytes:await verifiedResponse(hit,ref)};}catch{try{await cache.delete(url);}catch{}}
  }
  const response=await fetch(request?new Request(request,{cache:'reload'}):new Request(url,{cache:'reload'}));
  const bytes=await verifiedResponse(response,ref);
  if(cache&&request?.cache!=='no-store')try{await cache.put(url,response.clone());}catch{}
  return {response,bytes};
}
async function pianoIndex(){
  if(!optionalIndex)optionalIndex=(async()=>{
    if(!/^\.\/piano\/[a-f0-9]{64}\/assets\.[a-f0-9]{64}\.json$/.test(OPTIONAL.file)||!Number.isSafeInteger(OPTIONAL.bytes)||OPTIONAL.bytes<1||OPTIONAL.bytes>1048576||!/^[a-f0-9]{64}$/.test(OPTIONAL.sha256))throw new Error('Index Piano invalide');
    const {bytes}=await optionalResponse(optionalURL,OPTIONAL),data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(data.schema!=='earforge.optional-assets.v1'||!Array.isArray(data.files)||!data.files.length||data.files.length>5000)throw new Error('Index Piano invalide');
    const rows=new Map();
    for(const row of data.files){
      if(typeof row.path!=='string'||!(/^(?:piano\/[A-Za-z0-9_./-]+\.(?:json|mjs)|payload\/pianoView\.[a-f0-9]{64}\.bin)$/.test(row.path))||row.path.split('/').some(p=>['','..','.'].includes(p))||!Number.isSafeInteger(row.bytes)||row.bytes<0||row.bytes>16777216||!/^[a-f0-9]{64}$/.test(row.sha256))throw new Error('Entrée Piano invalide');
      const url=new URL(row.path,self.registration.scope).href;if(!(url.startsWith(pianoURL.href)||url===pianoEntryURL)||rows.has(url))throw new Error('Entrée Piano répétée ou invalide');rows.set(url,row);
    }
    return rows;
  })().catch(error=>{optionalIndex=null;throw error;});
  return optionalIndex;
}
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(asset=>new Request(new URL(asset,self.registration.scope),{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k.startsWith(PREFIX)).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  const navigation=event.request.mode==='navigate';url.search='';url.hash='';
  if(!navigation&&(url.href.startsWith(pianoURL.href)||url.href===pianoEntryURL)){
    event.respondWith((async()=>{
      try{
        if(url.href===optionalURL)return(await optionalResponse(optionalURL,OPTIONAL,event.request)).response;
        const rows=await pianoIndex(),ref=rows.get(url.href);
        if(!ref)return new Response('Ressource Piano inconnue',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8'}});
        return(await optionalResponse(url.href,ref,event.request)).response;
      }catch{return new Response('Ressource Piano indisponible. Reconnectez-vous puis réessayez.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
    })());return;
  }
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
