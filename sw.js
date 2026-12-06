'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.86.0-2b690755e371ca9205c4947283cb857e453ffed41f014f103595087e8782ae7e';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.86142aefacd5d3f2058dac7802b8d6d263752e4e1af9fa3b173c28bc0a602ab5.bin","./payload/app.b7fbec8d124a1a7ecc1c943141523a19674727b78af4e615938cac154655583b.bin","./payload/audio.45e47177d49acd7d0a57b0b2add77528f5fe18153ea1030a9394505e31535e79.bin","./payload/audioKernel.289b64e54d84cb3074716e7717d9f843562ba8db64fb97de407911db2bc93cec.bin","./payload/audioProduction.d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b.bin","./payload/catalog.36bf6e1e8271f6ccda25515af2342fcca20a64e1410a5ae6853483336ebe299a.bin","./payload/events.15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe.bin","./payload/frontiers.c7dcef75e77ec6426eb3a17073b41a9f931fb1a85a289536e07a9209ce682170.bin","./payload/instruments.7d52b411df3c531ffe17ce5393f1e41c465c44702eeee7710e59856e23321ff7.bin","./payload/labs.a79b58bab7ded2bbd694d45c32352af21c0da48f11b8135fd56e2b607e9966a4.bin","./payload/learning.2c5ec2c9bf926b35d39d90d7c136dde993ac7cafb19f3c2be2701b301277922d.bin","./payload/midiOutput.4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531.bin","./payload/presentation.0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984.bin","./payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","./payload/production.0b381392e0d739bdb15768df0fe9ac0b28a163d5ba4f9755dcf49b81f66d2c24.bin","./payload/productionView.ea388c5ade1415183ff1c315ca47f1ac20e542df52bff86ce62b238a091a8689.bin","./payload/push.b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4.bin","./payload/questions.f71efd56255b5230157a7f34103481c696e30acf70775cc3a1bbb83040319d58.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.08a48de01e9215a229cc2e2067dc7e40f8e96a541f91fc2bd1995bbdc6a9c348.bin","./payload/scoreFormats.683366b659d4539682b1dbd30dcfa239d32aa6df65419b1676868e51901d7cb7.bin","./payload/scoreGuitarReader.e896991e5117e2699af62a74034ca9a102f2043a3efa8a89113144af736defd2.bin","./payload/scoreImport.5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380.bin","./payload/scoreModel.fc2e35b45b2e55cc17141fc57104c234235c0f7cff27fbd2989c544dd1be608d.bin","./payload/scoreOral.5ea91ac4f92e88dd5a1686c06384948ae06e79e8673b5585b51afd364bd8113f.bin","./payload/scorePlayer.78b7478a3a3e39c02468b84faa484411eefa2a6e1d2cd6d37ae691cfb54775d0.bin","./payload/scoreView.db7b48883e12cafe30f3c0ae215d11e4a2da349b92ef8c82335c1cc438754093.bin","./payload/singing.fb2f0dbfa4100e7f89816e986dc6fa93b7557f03af0df37ac60e90f1c7513ed1.bin","./payload/singingCapture.8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3.bin","./payload/singingView.232693d9a26466abf4b7f467725f0fd216369418a67a40b7010c563654df3b8f.bin","./payload/storage.308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff.bin","./payload/sustain.28b677e8378c723e688fce7df8f48b92271657d9ab80fc480fe08a0754f283e5.bin","./payload/timeline.0c53747047a3e0984727e3d3a82615e40f1eca8dfee4f2d146f6722f56501037.bin","./payload/vocal.3ede4f10a47ecc61369f02f925d2ac99611c2c1ae3b41894725526ae79534d07.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-ueE1uIn3HZVBjoG8eJ6osBIXayEKHnxZILyKY8yPMkA=","./README.md":"sha256-ylTU2PeGojIZJ5AVkPd93R/b3RiQyJEBtKEmpE781gs=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-DrE4N1tRc5d4Zn4taoi4b61vwIe2VcjKyFk4UbjYAjQ=","./loader.js":"sha256-ozZA9fwsK0xkSQH/veG41qGwSgDm5jOF5rkLeXLhxs8=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./release.json":"sha256-8Pt6faQf3EnPkQH+83nSnqvcvMuzNK7wh24Bm3SiarI=","./score-guitar-LICENSE.txt":"sha256-WNlpToF/svYZXrvQJ8wS5x1o9hVTQ2oGGB36qMJcXW8=","./score-guitar-reader.mjs":"sha256-qpiKLD1KU2TxkDU9rGK0boXPubknYTnqVBv7R5M05C4=","./score-guitar-worker.js":"sha256-Pw1mc2UGqMYZeYMG2v/VswviZIgmxJRrNfwBF+OJ0oU=","./styles.css":"sha256-hUiBBbn82toW6ZRvq7T24m28Mho8dcwD6hjHKkyHAPg="};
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
