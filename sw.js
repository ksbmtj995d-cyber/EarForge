'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.68.0-a5ffe47b67bc79dd2e778b645162af2e4a07729507ab50dc09a7ccc61dd29f3b';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.1b02847ef818c8ea3e2236638f56b3221d987a7081386e4b0903a7d3080ab300.bin","./payload/app.bb69c79c0c58f2f410a4e676ff0f6f5693d75878cc52cf09b63b9ed8703f3232.bin","./payload/audio.72b19c301bd0a6a0f68c42347e1b81993e6ecd8b7ae080bb017143995a07cbcb.bin","./payload/audioKernel.9fa64cd03ac5665efb7c00408ce312117784de9c1ed1450805cd92f5381a087c.bin","./payload/audioProduction.916a7054bd63463bcfbd8e8be59b9ba7d5f27e8c8f6b020cab7a65002dd3e314.bin","./payload/catalog.50232d5e6f4e3d5edbd5b6dfbde6250aac537e5f954483eafeee7eef0022d5fb.bin","./payload/events.bbf4454b4171430307bbac8872d3a4a4115d587c54c1176be71b2db749f96b31.bin","./payload/frontiers.22cc71801cb83095fd85bc25947cdabdb6f1949d7614071fbcf8fc16daae8a3a.bin","./payload/instruments.fe5f806e6533dc5d8294b533cfa10d2f27f29ca35dfe40115ad02e4618e3a665.bin","./payload/labs.e6d3e2e571553d89322e3ba90f1f7df68104f27fddddf684f10501b858e2a3d5.bin","./payload/learning.a9db20f21280d645256fd8f39d3e521dea2105af38dd6298e09b3c73fea8d090.bin","./payload/midiOutput.baf22bc411f56e85758a601b734cff4a4ed677e9252369f714559fdfc2683fdf.bin","./payload/presentation.e44ffcc9f435911f75e704839303f537da3e817ea5db2b559dfc08b002044823.bin","./payload/probeRenderers.7e66c34b3f943cc3bb57946a3f23d8c34fc40ac55dc181415db4a72c6613f1d4.bin","./payload/production.e409cbf9ab30de273105b9ebedda07ffbac7fc81d9c6dd668c62cb09b0bc4693.bin","./payload/productionView.5537bcccbfc064a8432bcac550588992150bc57a99002b242ae9315b8f36836a.bin","./payload/push.e036fdc57ad331284b52364bdaaf38d2c796267d76cc4a6ab6fd06a26ed7455c.bin","./payload/questions.1e8da40bb52e37caee1099d9a7acf868523c723a9665779581605b6ec04387e4.bin","./payload/reminders.f13ee7cc141b9170ddc246253238033fbb28a33c735ce44cd335e84999ad53a8.bin","./payload/rhythmSession.98de515749fa6d5f756abdf9cf0fbaa42d691f907064cbd4a083d78e01f73858.bin","./payload/scoreImport.6625938a34d515510332ec5a99b427e42133589c14be66736cded03d4fadc238.bin","./payload/scoreModel.5e6fbc8999d862c11ff105931cb3cd91518710d33d423f697b77a4026b1205b6.bin","./payload/scoreOral.2a92fd24d85ecbee975517117ae10a0bc99a23a0dcfe18863fa2408b4cf7235d.bin","./payload/scorePlayer.443de6f4b9cba2892a7e5cd1a9a784aa6ead8fe0cdb8e5cfd29ca8309d53e717.bin","./payload/scoreView.595b047f3f36fe6d531696f7ccec70c6c87f46b23b492ded4ff91d04788261c3.bin","./payload/singing.1ba3e50d2205d5955f40967e3fda0876069904379e7320f82a50c38f33805908.bin","./payload/singingCapture.7adb650ee68a4626bc4eaea9cf52b1a909bc74481825ab34d351939f7d1aae29.bin","./payload/singingView.b044e3b8abf42bcabd803813327e7366f6ede4d38dfd22b8de741765eb20757c.bin","./payload/storage.89629733f7983fed684867de18ee92b3df1598e5d4a0301bd10629af3f2f9e94.bin","./payload/sustain.3383426a6c2dd99357d96c0f6fc008cd9a7d08f9444157865843cda87310f894.bin","./payload/timeline.32059f6d310a21a59248093c4351d74657ab92c12e47f7d41199c22115f967a4.bin","./payload/vocal.a8c530d7eea370edb4571b485a7d4b6d27b12330f27076f27e8311a542e76a03.bin","./release.json","./styles.css","./sw.js"];
const OPTIONAL={"file":"./piano/2b64419c2e5cebace08057fff5ab4d905ec0c59e6782ee5c06a327e5cdcb3ede/assets.5c87151daad67b18c2d395f48daf94d62779af9dd9ef428ac03f26a3985b0d47.json","bytes":551068,"sha256":"5c87151daad67b18c2d395f48daf94d62779af9dd9ef428ac03f26a3985b0d47","entry":"./payload/pianoView.2e790fa6b36d9b80fb0c2876f03986429794e56cb284d7b0b3d77370927892ea.bin"};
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
