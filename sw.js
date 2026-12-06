'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.90.0-edb10f70726be96831a06db2f9576687410e04d08bb64ba37e9b9293d930d83e';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./mp3-LICENSE.txt","./mp3-encoder.wasm","./mp3-worker.mjs","./payload/accompanimentView.a7e704a21cc87d1a77ba5dee27621f9bb8dc54a99e15ddcea23f3801bc0b6189.bin","./payload/app.2c512e328ce267fe5987c92cd649dce3a4be72ed0682733c325972ec63103167.bin","./payload/audio.359877c02d623b0ccf82a3944596fa5f924498552a3359116364f6ad6c57413f.bin","./payload/audioKernel.cc77d80d1236612c4a55fe4da2324327fc34ec7646d1a0ac738b37f83271f67d.bin","./payload/audioProduction.349059cc631508dbe5d313c22aa8d5f48d1cb0b00bb1ea13526972b254a9b824.bin","./payload/catalog.61be8c22e02a3a0ceceb5672f3227857b6db5dc9e309e33c17bb40efdf29b0ec.bin","./payload/events.2f688c7df92eeccc227ad136234ddb63564fb5a3e73b96816410e41af13ad501.bin","./payload/frontiers.c7dcef75e77ec6426eb3a17073b41a9f931fb1a85a289536e07a9209ce682170.bin","./payload/harmonyStatistics.01c0e5ba4d25ca94346d9d7e39e64c1322a35871e2ba992db7e2f45381ace1c8.bin","./payload/instruments.14ae5700810d6ceffc862cf96cab47ae7c174ea7e978bcbaca85e0edb5549a1d.bin","./payload/labs.3597f7db2207ca909af013128f77d12f4707ff7c23c9b5ae2540d801d50262be.bin","./payload/learning.8ff63ab668d4b822337242b565daa7f7afbe21c5e64457b5be794036feff0022.bin","./payload/midiOutput.4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531.bin","./payload/mp3Export.51368f94011eb53ca01eee985124316541259bf3e25f0c9e149568467e57d82c.bin","./payload/presentation.d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd.bin","./payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","./payload/production.8173de0ba29a31b1357455f7f0be513aa997709a6195ffdcc9e1233771ad8cdb.bin","./payload/productionView.1e20421995dc3497480203cb21fdf223274f599dc0ca740d0f304435bc1a6e36.bin","./payload/push.0df8ebcb759078046725f516116d847a3c134e84337512898507cd6d4c8391d0.bin","./payload/questions.5d12a0260853171372415490556faa712e09413287fd423bca5cc6580f2ccbe7.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.08a48de01e9215a229cc2e2067dc7e40f8e96a541f91fc2bd1995bbdc6a9c348.bin","./payload/scoreFormats.b873f58d524379c2082b4246dbaa5ee5dc4ae7b52bf5d5e7ed9a3b6dbe25756c.bin","./payload/scoreGuitarReader.604dcfc8da42095a1d55d7930e21b7e5e0ccf232bced390fc2534d0666d963cb.bin","./payload/scoreImport.8ba36c365db593aaf60c75f3f6833e87672de64526d2704409d08a899efd3479.bin","./payload/scoreModel.1aa5dfca70a17e107b41baf519028c497cb9beb3ab06319e971f6e78d235c1a0.bin","./payload/scoreOral.4d4fe0cb432073aa11c50eb49e39eb661f3b4a30c124c0d38b008fc8a29aa879.bin","./payload/scorePlayer.4234eac0da566b62027ad69a7130e38691b6871f4ed5c6a7f47abce585f11f8b.bin","./payload/scoreView.1012c27f156654f6174484ec626c4b114f6fbc81b56635ccc17fdfeaf5819205.bin","./payload/singing.cad2b8dbc1ac8705fc256c169b48e94a81c2653470d0b481913f4cf2c4cedfb4.bin","./payload/singingCapture.aca8be43db21b7a4f59d66ac2829dac058ce45b8eb440fd668e886a4d403115a.bin","./payload/singingView.232693d9a26466abf4b7f467725f0fd216369418a67a40b7010c563654df3b8f.bin","./payload/storage.308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff.bin","./payload/stylePerformance.56238f26b7f5e7163e0efbf5252f8e97a41e82401e8fd85341937dae6d59528e.bin","./payload/sustain.a0b5df740b31aed7c558f4dc067ed1e68c4ac6adb7ffe8e12406582efd8b195b.bin","./payload/timeline.1a7c73f80eb40d8063f35ed59459d36826703f0a56efd82e5a01eb041297ee41.bin","./payload/vocal.3ede4f10a47ecc61369f02f925d2ac99611c2c1ae3b41894725526ae79534d07.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-ueE1uIn3HZVBjoG8eJ6osBIXayEKHnxZILyKY8yPMkA=","./README.md":"sha256-jjYKfZYQkQMG+DDsAZ9+Wa2wNrelpjO8NTG2j8LLs5U=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-ipWeDaIhwfNuxaoDYxNsAbbte74imG6fzczF/XPhJVk=","./loader.js":"sha256-j3zEFXbsY62t34EHCTFi+6aziTHgqIRRyiR99W9UAhU=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./mp3-LICENSE.txt":"sha256-njy76C2bEaUILTflO6RhJPEjJjMtp7AWYh+eEzo66fs=","./mp3-encoder.wasm":"sha256-hegXGSULmmZ7ElgUP2id2nDj5Xp+fCmrC0zvZcj265o=","./mp3-worker.mjs":"sha256-tQNcbCX+ABmb+gpij90F8zP30My0DE5r0qzftmewTM0=","./release.json":"sha256-9kiiexCaBwLO7z1I9pWvlvwg3MgDeVHJzU5ey4Cz/UY=","./score-guitar-LICENSE.txt":"sha256-Q1Tfq3gZlTbAj7EsJDuihtz76nlXrhntz/hCQ77UjlA=","./score-guitar-reader.mjs":"sha256-Uf1iinQgedqUE0sLb8BxrDHPgmLN2WHUaY25uyUqyLY=","./score-guitar-worker.js":"sha256-NvUSOO491POWc/XqDKNExcdNrm9h3+xsVfJtRQckfoc=","./styles.css":"sha256-lzF15s5zZp9XUCvDwOnDPpzSBsVC/4XvBM5A+L5Mkng="};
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
try{
const response=await fetch(event.request);
if(response.ok&&event.request.cache!=='no-store')try{
const pin=installRequest(name);
if(await matchesPin(response,pin))await (await caches.open(CACHE)).put(pin,response.clone());
}catch{}
if(response.ok||!bypass)return response;
}catch{}
if(asset&&bypass)try{
const cache=await caches.open(CACHE),hit=await cache.match(key);
if(await matchesPin(hit,installRequest(name)))return hit;
}catch{}
return new Response('Ressource indisponible hors connexion',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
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
