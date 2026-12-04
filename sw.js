'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.69.0-3261bc75ba9576178c350ee08d127a8c95e5c461d4d0d7bc56ac14613761c615';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.1b02847ef818c8ea3e2236638f56b3221d987a7081386e4b0903a7d3080ab300.bin","./payload/app.3ccd372a3d67bf9e815a820a4e9c1d22c9c506b777dcdd88912df038083ab77c.bin","./payload/audio.2992941067811974230f952c9e3ed7a145129c35cc31f7ad712e832758f3eccc.bin","./payload/audioKernel.5902e2d48732d11b7c39a38de667427db0250e2c0f85b5640a82fcd6c62f172d.bin","./payload/audioProduction.916a7054bd63463bcfbd8e8be59b9ba7d5f27e8c8f6b020cab7a65002dd3e314.bin","./payload/catalog.feadaa6acb3e05646a1d5e2b9b5be2a595c4a1587f7c3547bf3e98c54e6e78cf.bin","./payload/events.bbf4454b4171430307bbac8872d3a4a4115d587c54c1176be71b2db749f96b31.bin","./payload/frontiers.34d678aed962300631324036bfe52e5177bc01608dcf01fde1b2fbc22a96f059.bin","./payload/instruments.fe5f806e6533dc5d8294b533cfa10d2f27f29ca35dfe40115ad02e4618e3a665.bin","./payload/labs.e6d3e2e571553d89322e3ba90f1f7df68104f27fddddf684f10501b858e2a3d5.bin","./payload/learning.0739c518a9f1d37630a12f20680375c433ea9bc785890f73b4b31adc443e7d8f.bin","./payload/midiOutput.baf22bc411f56e85758a601b734cff4a4ed677e9252369f714559fdfc2683fdf.bin","./payload/presentation.e44ffcc9f435911f75e704839303f537da3e817ea5db2b559dfc08b002044823.bin","./payload/probeRenderers.7e66c34b3f943cc3bb57946a3f23d8c34fc40ac55dc181415db4a72c6613f1d4.bin","./payload/production.e409cbf9ab30de273105b9ebedda07ffbac7fc81d9c6dd668c62cb09b0bc4693.bin","./payload/productionView.5537bcccbfc064a8432bcac550588992150bc57a99002b242ae9315b8f36836a.bin","./payload/push.8d93ca7d6cc2687d90ef53dabb241a4d8f64683f84ed86e0aceccbd68ae171f1.bin","./payload/questions.e813072d04393c865a8931d683c12f6f0dfac9be2b235c8e4f479d982375be76.bin","./payload/reminders.f13ee7cc141b9170ddc246253238033fbb28a33c735ce44cd335e84999ad53a8.bin","./payload/rhythmSession.98de515749fa6d5f756abdf9cf0fbaa42d691f907064cbd4a083d78e01f73858.bin","./payload/scoreImport.6625938a34d515510332ec5a99b427e42133589c14be66736cded03d4fadc238.bin","./payload/scoreModel.5e6fbc8999d862c11ff105931cb3cd91518710d33d423f697b77a4026b1205b6.bin","./payload/scoreOral.2a92fd24d85ecbee975517117ae10a0bc99a23a0dcfe18863fa2408b4cf7235d.bin","./payload/scorePlayer.443de6f4b9cba2892a7e5cd1a9a784aa6ead8fe0cdb8e5cfd29ca8309d53e717.bin","./payload/scoreView.595b047f3f36fe6d531696f7ccec70c6c87f46b23b492ded4ff91d04788261c3.bin","./payload/singing.1ba3e50d2205d5955f40967e3fda0876069904379e7320f82a50c38f33805908.bin","./payload/singingCapture.7adb650ee68a4626bc4eaea9cf52b1a909bc74481825ab34d351939f7d1aae29.bin","./payload/singingView.b044e3b8abf42bcabd803813327e7366f6ede4d38dfd22b8de741765eb20757c.bin","./payload/storage.3ead5799d2af2b4f2b48d6c85f9361c961c023a63b91ea0d749be0b385566f15.bin","./payload/sustain.3383426a6c2dd99357d96c0f6fc008cd9a7d08f9444157865843cda87310f894.bin","./payload/timeline.32059f6d310a21a59248093c4351d74657ab92c12e47f7d41199c22115f967a4.bin","./payload/vocal.a8c530d7eea370edb4571b485a7d4b6d27b12330f27076f27e8311a542e76a03.bin","./release.json","./styles.css","./sw.js"];
const OPTIONAL={"file":"./piano/90dfaa015cc181e578d966f23a2a574b5a5705cb530d4e5382569dd278023f6a/assets.e913335a6735aefbee6d33ee11ff39151075c858d6ccf7a5608bc4d7f6ae981f.json","bytes":551268,"sha256":"e913335a6735aefbee6d33ee11ff39151075c858d6ccf7a5608bc4d7f6ae981f","entry":"./payload/pianoView.2e790fa6b36d9b80fb0c2876f03986429794e56cb284d7b0b3d77370927892ea.bin","bank":{"file":"./piano/90dfaa015cc181e578d966f23a2a574b5a5705cb530d4e5382569dd278023f6a/offline.5a4a807f7c2e08ba978e822cdb90523551e419db169b0293ec111e915f7f6a5e.bin","bytes":2001915,"sha256":"5a4a807f7c2e08ba978e822cdb90523551e419db169b0293ec111e915f7f6a5e","rawBytes":16540318,"rawSha256":"f5ba4306e78c8afca862e5e1a550a5fa23ada395589b45a615d755a1f0286f32","files":2158}};
const assetURLs=new Set(ASSETS.map(x=>new URL(x,self.registration.scope).href));
const optionalURL=new URL(OPTIONAL.file,self.registration.scope).href,pianoURL=new URL('./',optionalURL),pianoEntryURL=new URL(OPTIONAL.entry,self.registration.scope).href;
let optionalIndex=null;
const digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function verifiedResponse(response,ref,keepResponse=true){
  if(!response?.ok)throw new Error('Ressource Piano indisponible');
  const copy=keepResponse?response.clone():response;let bytes;
  if(copy.body){
    const reader=copy.body.getReader();bytes=new Uint8Array(ref.bytes);let length=0;
    try{for(;;){const item=await reader.read();if(item.done)break;length+=item.value.byteLength;if(length>ref.bytes)throw new Error('Ressource Piano trop volumineuse');bytes.set(item.value,length-item.value.byteLength);}}
    catch(error){try{reader.cancel().catch(()=>{});}catch{}throw error;}finally{reader.releaseLock();}
    if(length!==bytes.byteLength)throw new Error('Ressource Piano incomplète');
  }else bytes=new Uint8Array(await copy.arrayBuffer());
  if(bytes.byteLength!==ref.bytes||await digest(bytes)!==ref.sha256)throw new Error('Ressource Piano incohérente');
  return bytes;
}
const BANK_CACHE='earforge-piano-offline:'+new URL(self.registration.scope).pathname;
const bankURL=OPTIONAL.bank?new URL(OPTIONAL.bank.file,self.registration.scope).href:null;
let restoredBank,transferController,operationQueue=Promise.resolve(),copyEpoch=0,installEpoch=0;
const copyWrites=new Set();
function sharedOperation(action){
  const result=operationQueue.then(action);operationQueue=result.catch(()=>{});return result;
}
async function decodeBank(response){
  const bank=OPTIONAL.bank;
  if(!bank||!Number.isSafeInteger(bank.rawBytes)||bank.rawBytes<=OPTIONAL.bytes||bank.rawBytes>67108864)throw Error('Taille de la banque non valide');
  const compressed=await verifiedResponse(response,bank,false);
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const raw=await verifiedResponse(new Response(stream),{bytes:bank.rawBytes,sha256:bank.rawSha256},false);
  return {raw,compressed};
}
async function installedBank(){
  if(restoredBank===undefined)restoredBank=(async()=>{
    if(!bankURL||!(await caches.keys()).includes(BANK_CACHE))return null;
    const cache=await caches.open(BANK_CACHE),response=await cache.match(bankURL);
    if(!response)return null;
    try{return(await decodeBank(response)).raw;}catch{await cache.delete(bankURL);return null;}
  })().catch(()=>null);
  return restoredBank;
}
function optionalPath(url){return url.startsWith(pianoURL.href)||url===pianoEntryURL;}
async function dropIndividualCopies(){
  ++copyEpoch;await Promise.allSettled([...copyWrites]);
  const cache=await caches.open(CACHE),keys=await cache.keys();
  await Promise.all(keys.filter(key=>optionalPath(key.url)).map(key=>cache.delete(key)));
}
async function installBank(epoch=installEpoch){
  const controller=new AbortController();transferController=controller;
  try{
    if(epoch!==installEpoch)controller.abort();
    if(controller.signal.aborted)throw new DOMException('Annulé','AbortError');
    if(await installedBank()){await dropIndividualCopies();return;}
    const response=await fetch(new Request(bankURL,{cache:'no-store',signal:controller.signal}));
    const {raw,compressed}=await decodeBank(response);
    if(controller.signal.aborted)throw new DOMException('Annulé','AbortError');
    const cache=await caches.open(BANK_CACHE);
    await cache.put(bankURL,new Response(compressed,{headers:{'Content-Type':'application/octet-stream'}}));
    restoredBank=Promise.resolve(raw);
    await dropIndividualCopies();
  }finally{transferController=null;}
}
async function removeBank(){
  if(finishedUpgrade)await finishedUpgrade;
  await Promise.all((await earlierCaches()).map(name=>caches.delete(name)));
  await caches.delete(BANK_CACHE);
  restoredBank=Promise.resolve(null);optionalIndex=null;
  await dropIndividualCopies();
}
async function bankStatus(){
  return {installed:!!await installedBank(),bytes:OPTIONAL.bank.bytes,files:OPTIONAL.bank.files};
}
self.addEventListener('message',event=>{
  const msg=event.data,port=event.ports?.[0];
  if(msg?.type!=='piano-offline'||!port||!event.source?.url?.startsWith(self.registration.scope))return;
  const actions={status:bankStatus,install:installBank,remove:removeBank};
  if(msg.action==='cancel'){++installEpoch;transferController?.abort();port.postMessage({ok:true});return;}
  if(!Object.prototype.hasOwnProperty.call(actions,msg.action))return;
  const epoch=installEpoch;
  event.waitUntil((async()=>{
    try{
      if(msg.action!=='status')await sharedOperation(()=>actions[msg.action](epoch));
      port.postMessage({ok:true,...await bankStatus()});
    }catch(error){
      port.postMessage({ok:false,error:error?.name==='AbortError'?'cancelled':'unavailable'});
    }
  })());
});
async function optionalResponse(url,ref,request=null){
  const epoch=copyEpoch,bank=await installedBank();
  if(bank){
    const start=url===optionalURL?0:ref.offset,bytes=bank.subarray(start,start+ref.bytes);
    const type=url.endsWith('.mjs')?'text/javascript; charset=utf-8':url.endsWith('.json')?'application/json':'application/octet-stream';
    return {bytes,response:new Response(bytes,{headers:{'Content-Type':type,'Content-Length':String(bytes.byteLength)}})};
  }
  const bypass=request&&['reload','no-store'].includes(request.cache);let cache=null;
  try{cache=await caches.open(CACHE);}catch{}
  if(!bypass&&cache){
    let hit;try{hit=await cache.match(url);}catch{}
    if(hit)try{return {response:hit,bytes:await verifiedResponse(hit,ref)};}catch{try{await cache.delete(url);}catch{}}
  }
  const response=await fetch(request?new Request(request,{cache:'reload'}):new Request(url,{cache:'reload'}));
  const bytes=await verifiedResponse(response,ref);
  if(cache&&request?.cache!=='no-store'&&!await installedBank()&&epoch===copyEpoch){
    const write=cache.put(url,response.clone());copyWrites.add(write);
    try{await write;}catch{}finally{copyWrites.delete(write);}
  }
  return {response,bytes};
}
async function pianoIndex(){
  if(!optionalIndex)optionalIndex=(async()=>{
    if(!/^\.\/piano\/[a-f0-9]{64}\/assets\.[a-f0-9]{64}\.json$/.test(OPTIONAL.file)||!Number.isSafeInteger(OPTIONAL.bytes)||OPTIONAL.bytes<1||OPTIONAL.bytes>1048576||!/^[a-f0-9]{64}$/.test(OPTIONAL.sha256))throw new Error('Index Piano invalide');
    const {bytes}=await optionalResponse(optionalURL,OPTIONAL),data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(data.schema!=='earforge.optional-assets.v1'||!Array.isArray(data.files)||!data.files.length||data.files.length>5000)throw new Error('Index Piano invalide');
    const rows=new Map();let offset=OPTIONAL.bytes;
    for(const row of data.files){
      if(typeof row.path!=='string'||!(/^(?:piano\/[A-Za-z0-9_./-]+\.(?:json|mjs)|payload\/pianoView\.[a-f0-9]{64}\.bin)$/.test(row.path))||row.path.split('/').some(p=>['','..','.'].includes(p))||!Number.isSafeInteger(row.bytes)||row.bytes<0||row.bytes>16777216||!/^[a-f0-9]{64}$/.test(row.sha256))throw new Error('Entrée Piano invalide');
      const url=new URL(row.path,self.registration.scope).href;if(!(url.startsWith(pianoURL.href)||url===pianoEntryURL)||rows.has(url))throw new Error('Entrée Piano répétée ou invalide');rows.set(url,{...row,offset});offset+=row.bytes;
    }
    if(OPTIONAL.bank&&offset!==OPTIONAL.bank.rawBytes)throw Error('Index Piano incomplet');
    return rows;
  })().catch(error=>{optionalIndex=null;throw error;});
  return optionalIndex;
}
function previousPianoKey(url){
  const scope=self.registration.scope;
  if(!url.startsWith(scope))return null;
  const path=url.slice(scope.length);
  if(/^payload\/pianoView\.[a-f0-9]{64}\.bin$/.test(path))return '@entry';
  const match=/^piano\/[a-f0-9]{64}\/(.+\.(?:mjs|json))$/.exec(path);
  return match?match[1]:null;
}
async function storeVerifiedUpgrade(cache,url,ref,previous){
  const existing=await cache.match(url);
  if(existing)try{await verifiedResponse(existing,ref,false);return;}catch{}
  const old=previous?await previous.cache.match(previous.url):null;
  let bytes=null;
  if(old)try{bytes=await verifiedResponse(old,ref,false);}catch{}
  if(!bytes)bytes=await verifiedResponse(await fetch(new Request(url,{cache:'reload'})),ref,false);

  const type=url.endsWith('.mjs')?'text/javascript; charset=utf-8':url.endsWith('.json')?'application/json':'application/octet-stream';
  await cache.put(url,new Response(bytes,{headers:{'Content-Type':type}}));
}
async function migrateVisitedPiano(names,cache){
  if(!OPTIONAL.bank||!names.length)return;
  const visited=new Map();
  for(const name of names){
    const old=await caches.open(name);
    for(const request of await old.keys()){
      const key=previousPianoKey(request.url);
      if(key)visited.set(key,{cache:old,url:request.url});
    }
  }
  if(!visited.size)return;

  await storeVerifiedUpgrade(cache,optionalURL,OPTIONAL,null);
  const rows=await pianoIndex(),needed=[];
  const openedModule=visited.has('@entry')||[...visited.keys()].some(key=>key.endsWith('.mjs'));
  for(const [url,ref] of rows){
    const key=previousPianoKey(url),prior=visited.get(key);
    if(prior||(openedModule&&(key==='@entry'||key?.endsWith('.mjs'))))needed.push({url,ref,prior});
  }

  for(let i=0;i<needed.length;i+=4){
    const batch=await Promise.allSettled(needed.slice(i,i+4).map(x=>storeVerifiedUpgrade(cache,x.url,x.ref,x.prior)));
    const failed=batch.find(x=>x.status==='rejected');
    if(failed)throw failed.reason;
  }
}
function olderCaches(names){return names.filter(name=>name!==CACHE&&name.startsWith(PREFIX));}
async function earlierCaches(){
  const names=await caches.keys(),current=names.indexOf(CACHE);
  return current<0?[]:olderCaches(names.slice(0,current));
}
let finishedUpgrade;
function finishVisitedUpgrade(){
  if(!finishedUpgrade)finishedUpgrade=(async()=>{
    const old=await earlierCaches();
    if(!old.length)return;
    if(OPTIONAL.bank&&!await installedBank())await migrateVisitedPiano(old,await caches.open(CACHE));
    await Promise.all(old.map(name=>caches.delete(name)));
  })().catch(()=>{finishedUpgrade=null;});
  return finishedUpgrade;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const names=await caches.keys(),cache=await caches.open(CACHE);
  try{
    await cache.addAll(ASSETS.map(asset=>new Request(new URL(asset,self.registration.scope),{cache:'reload'})));
    if(bankURL&&names.includes(BANK_CACHE)){
      const full=await caches.open(BANK_CACHE);
      if((await full.keys()).length){await sharedOperation(installBank);return;}
    }
    await migrateVisitedPiano(olderCaches(names),cache);
  }catch(error){
    if(!names.includes(CACHE))await caches.delete(CACHE);
    throw error;
  }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const names=await caches.keys();

  if(OPTIONAL.bank)await finishVisitedUpgrade();
  else await Promise.all(olderCaches(names).map(name=>caches.delete(name)));
  if(bankURL&&names.includes(BANK_CACHE)){
    const full=await caches.open(BANK_CACHE);
    await Promise.all((await full.keys()).filter(k=>k.url!==bankURL).map(k=>full.delete(k)));
  }
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  const navigation=event.request.mode==='navigate';url.search='';url.hash='';
  if(navigation&&OPTIONAL.bank)event.waitUntil(finishVisitedUpgrade());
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
