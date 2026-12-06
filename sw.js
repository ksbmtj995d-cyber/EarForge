'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.88.0-075481f2e4e092f0707815014b55c1bab31b94d10aa99745f07544b995e4ef7b';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.37cbf01fd540957de87e753b6ab7778be91742f626a5fb85923f578e9ae17ebf.bin","./payload/app.1b704112f7a32ec1baacdb912c4f78c203a7f292fc422f9eb92b67ca36ef8858.bin","./payload/audio.bcc2a8d1ff75a262e913721b3daeaef9f29c708b6dc9d51ed2938b9371ef3bee.bin","./payload/audioKernel.cc77d80d1236612c4a55fe4da2324327fc34ec7646d1a0ac738b37f83271f67d.bin","./payload/audioProduction.07128bc52c25b54b998624fa0c1ccfdb0d8e56d61ac4276535ea64db81402de0.bin","./payload/catalog.36bf6e1e8271f6ccda25515af2342fcca20a64e1410a5ae6853483336ebe299a.bin","./payload/events.15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe.bin","./payload/frontiers.c7dcef75e77ec6426eb3a17073b41a9f931fb1a85a289536e07a9209ce682170.bin","./payload/instruments.14ae5700810d6ceffc862cf96cab47ae7c174ea7e978bcbaca85e0edb5549a1d.bin","./payload/labs.3597f7db2207ca909af013128f77d12f4707ff7c23c9b5ae2540d801d50262be.bin","./payload/learning.79f8dcf21e3578736b21f55d5e268463b8ea5058370beff423287b3cd680902f.bin","./payload/midiOutput.4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531.bin","./payload/presentation.0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984.bin","./payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","./payload/production.8173de0ba29a31b1357455f7f0be513aa997709a6195ffdcc9e1233771ad8cdb.bin","./payload/productionView.1e20421995dc3497480203cb21fdf223274f599dc0ca740d0f304435bc1a6e36.bin","./payload/push.b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4.bin","./payload/questions.cde1366da86c80c66601ae3983b91f545a3d2bd0a4845eb7f144bf487521421b.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.08a48de01e9215a229cc2e2067dc7e40f8e96a541f91fc2bd1995bbdc6a9c348.bin","./payload/scoreFormats.b873f58d524379c2082b4246dbaa5ee5dc4ae7b52bf5d5e7ed9a3b6dbe25756c.bin","./payload/scoreGuitarReader.604dcfc8da42095a1d55d7930e21b7e5e0ccf232bced390fc2534d0666d963cb.bin","./payload/scoreImport.8ba36c365db593aaf60c75f3f6833e87672de64526d2704409d08a899efd3479.bin","./payload/scoreModel.4e4c59dd2174989407638e4529544b81d069ec4e6de44ad3ebd4de425fcefcf4.bin","./payload/scoreOral.4d4fe0cb432073aa11c50eb49e39eb661f3b4a30c124c0d38b008fc8a29aa879.bin","./payload/scorePlayer.fa9d599c2b0cbcc9b985b747fcaa77c812c9c3e8c62cd3139a34362082407096.bin","./payload/scoreView.404ec4aa6cd596b989070bbc92845500651258ab46d63ef477ba82430553bed0.bin","./payload/singing.cad2b8dbc1ac8705fc256c169b48e94a81c2653470d0b481913f4cf2c4cedfb4.bin","./payload/singingCapture.8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3.bin","./payload/singingView.232693d9a26466abf4b7f467725f0fd216369418a67a40b7010c563654df3b8f.bin","./payload/storage.308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff.bin","./payload/sustain.28b677e8378c723e688fce7df8f48b92271657d9ab80fc480fe08a0754f283e5.bin","./payload/timeline.3ad10e70a37cf89960be785f135887cbb480b4e3828bcf5a3ec5e2b17158a17b.bin","./payload/vocal.3ede4f10a47ecc61369f02f925d2ac99611c2c1ae3b41894725526ae79534d07.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-ueE1uIn3HZVBjoG8eJ6osBIXayEKHnxZILyKY8yPMkA=","./README.md":"sha256-GblQxpdCRGQejtVTMJC/orZ6FyEx8NtxJEKhzYE1RZM=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-DrE4N1tRc5d4Zn4taoi4b61vwIe2VcjKyFk4UbjYAjQ=","./loader.js":"sha256-AwM5Q4kgP6Lzq5gDz8K5AAnq/sKQlbz5d5p8ItUvS1A=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./release.json":"sha256-zmE8ST6PGut5+xjrdcSCfdZwgL+5vp5WZI1Xv7Kaop0=","./score-guitar-LICENSE.txt":"sha256-Q1Tfq3gZlTbAj7EsJDuihtz76nlXrhntz/hCQ77UjlA=","./score-guitar-reader.mjs":"sha256-Uf1iinQgedqUE0sLb8BxrDHPgmLN2WHUaY25uyUqyLY=","./score-guitar-worker.js":"sha256-NvUSOO491POWc/XqDKNExcdNrm9h3+xsVfJtRQckfoc=","./styles.css":"sha256-hUiBBbn82toW6ZRvq7T24m28Mho8dcwD6hjHKkyHAPg="};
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
