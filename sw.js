'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.66.0-1f5167693f0c5c956d42c136754d1f2cb23855439cb2ed39a34e395cde63c48d';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.5aaf5f07932fb3f4cdcfd3762f1462acf676d9078fa4167142e65584f611b564.bin","./payload/app.9803a6ff7e241b11944ff7e4999100a7fd614c573be5424f3305049899add633.bin","./payload/audio.41cb300a1e9f4806129c263f2a43dbf076d6c4dcf726b443e9e1a7cd576134c4.bin","./payload/audioKernel.4b89a3ebfee03b4600203e379c034d39e0cbb96cd2a840e925568dfddc279d3e.bin","./payload/audioProduction.916a7054bd63463bcfbd8e8be59b9ba7d5f27e8c8f6b020cab7a65002dd3e314.bin","./payload/catalog.50232d5e6f4e3d5edbd5b6dfbde6250aac537e5f954483eafeee7eef0022d5fb.bin","./payload/events.bbf4454b4171430307bbac8872d3a4a4115d587c54c1176be71b2db749f96b31.bin","./payload/frontiers.22cc71801cb83095fd85bc25947cdabdb6f1949d7614071fbcf8fc16daae8a3a.bin","./payload/instruments.fe5f806e6533dc5d8294b533cfa10d2f27f29ca35dfe40115ad02e4618e3a665.bin","./payload/labs.c9c0130c059bc384ba523b7bd94d97aca00ca6064259a855ab3075828136d735.bin","./payload/learning.a9db20f21280d645256fd8f39d3e521dea2105af38dd6298e09b3c73fea8d090.bin","./payload/midiOutput.baf22bc411f56e85758a601b734cff4a4ed677e9252369f714559fdfc2683fdf.bin","./payload/presentation.e44ffcc9f435911f75e704839303f537da3e817ea5db2b559dfc08b002044823.bin","./payload/probeRenderers.7080fff1f74557561f720e70cfa3dbee60fac3b7a7a0c9a1e89edcfa0ccfa2c7.bin","./payload/production.e409cbf9ab30de273105b9ebedda07ffbac7fc81d9c6dd668c62cb09b0bc4693.bin","./payload/productionView.5537bcccbfc064a8432bcac550588992150bc57a99002b242ae9315b8f36836a.bin","./payload/push.e036fdc57ad331284b52364bdaaf38d2c796267d76cc4a6ab6fd06a26ed7455c.bin","./payload/questions.769742e271ce029851966cdd3cab3ac6158719b54c757cf07fe51be0e4818acc.bin","./payload/reminders.f13ee7cc141b9170ddc246253238033fbb28a33c735ce44cd335e84999ad53a8.bin","./payload/rhythmSession.98de515749fa6d5f756abdf9cf0fbaa42d691f907064cbd4a083d78e01f73858.bin","./payload/scoreImport.6625938a34d515510332ec5a99b427e42133589c14be66736cded03d4fadc238.bin","./payload/scoreModel.5e6fbc8999d862c11ff105931cb3cd91518710d33d423f697b77a4026b1205b6.bin","./payload/scoreOral.2a92fd24d85ecbee975517117ae10a0bc99a23a0dcfe18863fa2408b4cf7235d.bin","./payload/scorePlayer.443de6f4b9cba2892a7e5cd1a9a784aa6ead8fe0cdb8e5cfd29ca8309d53e717.bin","./payload/scoreView.2ebb652faae09080d2ab803fa2e0b8a64894e4d7e23900e219e157cbf82701bb.bin","./payload/singing.1ba3e50d2205d5955f40967e3fda0876069904379e7320f82a50c38f33805908.bin","./payload/singingCapture.7adb650ee68a4626bc4eaea9cf52b1a909bc74481825ab34d351939f7d1aae29.bin","./payload/singingView.b044e3b8abf42bcabd803813327e7366f6ede4d38dfd22b8de741765eb20757c.bin","./payload/storage.89629733f7983fed684867de18ee92b3df1598e5d4a0301bd10629af3f2f9e94.bin","./payload/sustain.3383426a6c2dd99357d96c0f6fc008cd9a7d08f9444157865843cda87310f894.bin","./payload/timeline.9beb057f01f281114c7a8ddbc18ba30d3c63b22279ab31c42e114f2b83f1c8c4.bin","./payload/vocal.3deee7d909285b6ecb11b9801af82921c2d62f776efcb36505d4838ffec595cd.bin","./release.json","./styles.css","./sw.js"];
const OPTIONAL={"file":"./piano/89da718c1401e6a8231d88eb07f4ac86d3d4d0dbe533349614b84c8919d7aff8/assets.ccd25ff68b623aba4aef618247419d9a3b2175dfbe4d4cf5db06a5f928c55e9d.json","bytes":551068,"sha256":"ccd25ff68b623aba4aef618247419d9a3b2175dfbe4d4cf5db06a5f928c55e9d","entry":"./payload/pianoView.2e790fa6b36d9b80fb0c2876f03986429794e56cb284d7b0b3d77370927892ea.bin"};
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
