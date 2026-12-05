'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.78.0-3bee129f6d1785dfdba1ab3d37c588b9bad6113bd9c3653329614b234d22dd49';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.822366b38a7c5d6b8d05de517cd58cc4e7060fe22c5a296fe81f629b019315c3.bin","./payload/app.6e72f7e8f246563be63509a0620c3bd3455aaa0abbff242c3e56b210bda1a03c.bin","./payload/audio.35450dcd1c86f4afa768136f0f7db330192d5bebe80fa4fea8b7844fc39f2bc6.bin","./payload/audioKernel.8e1c91c4d4f0505b369c12152543dc1259f1afd6171b5b76f7c391088d828911.bin","./payload/audioProduction.1407b47e81086191127e6f87b5fae3cb803ce9b080b7cf51c3e154ab9eafcdc0.bin","./payload/catalog.4f4e88a0d8acf8ebe12355e5346b35f73158289c9c13ec52d130ddcff353d67a.bin","./payload/events.6da60baab5ef06e01a1fea79c6984ce13055ea053828d2cfcaab8592a1a73b66.bin","./payload/frontiers.9e5e40ed1cf2a313fb3c189b8e8bcfb9af3ac1c1cdab60e954c8ea94b39cc171.bin","./payload/instruments.9ab87df3fb51761a3cb217ee1ee60419a02889435cbf3982d24e8ba8169e7c4d.bin","./payload/labs.61602a91ba50ca93002d37917c5c9d103b012aa1423bce1faff4136a3015e0ae.bin","./payload/learning.3809f03bb1de7ff906f156ef0e15395932c6a047de1e09b398a361ab7d627a85.bin","./payload/midiOutput.bc937e35092096a09fcffe1acb16fb2ee3eca69e892b2d1a96e4ec94198984d5.bin","./payload/presentation.1961fef3dc7211e6afbee747e7082bce97b938af55d007118faaf154054ced3a.bin","./payload/probeRenderers.4231555b54973667d422e6db5daed39bae305c4ac873d3846eeae11bb51d1ab3.bin","./payload/production.734dd4582e2c7de1fe1451aa0c19758fb293f74d88f9439ebc393729e201c617.bin","./payload/productionView.2fe95a0172b1a334cfd6ba9f69475a76e7fd2d8c37fc51cce4189f2fe8523cbf.bin","./payload/push.643d0165583b25de578f869c09cd16290578e0aef448d02c04c0af980fec8e5e.bin","./payload/questions.751b74a3456e7dc7c69d4b8be55a5bcdbc75c9d80a01ac858bfdd734856b02c1.bin","./payload/reminders.f7c19e7045294e1c520b243d2b728c7f4efc963f75f76d95c6ce7c3bfad7cd4b.bin","./payload/rhythmSession.23a8777eb7f3b898e46a3f8613cf67ce56d890b7e830674a752d0137082332c4.bin","./payload/scoreFormats.2267ec1f6cd56f10cc8915959b383f68ed01230da1d41a4935abde4e9fb42135.bin","./payload/scoreGuitarReader.5893d790316e1ecaa21a9ec2e245801b053e17930f51fbbd2f9bd2369d7d6b8d.bin","./payload/scoreImport.e8c984c672cd2de85fd4715e577745d544f016d559da2719819642751333e0fc.bin","./payload/scoreModel.cde0fde9eefbd1644b2adf4bb162402a2710619c0034dca3766b12c1e6382a7b.bin","./payload/scoreOral.487007e65d615f0348d40c436b75d67bb9b53b9ec2d2fafc625d41fe830f6149.bin","./payload/scorePlayer.f614c16488bcdea97cd0c2915111ff3af6101cd181a8915639f38320748ea479.bin","./payload/scoreView.3b9d680c806ea4f2f860e61a68d8049df0d0239e65f76218d7fa71da9be2fb33.bin","./payload/singing.37a1846822fe26d471563a695f5c383b43e4e92363bc4a953c98603899fc51a2.bin","./payload/singingCapture.6b76fd2b6ad315ce8e8275dee26289681422499c36d4ecfc9ca33393c1245a2f.bin","./payload/singingView.7cde3a86b1606324a9e085cd434646b7aa27eebdd17754a14a9f75be94a12c0d.bin","./payload/storage.b96122a456126e9029c66ed6861d92fc210c29ee0eb03314aed9c0320644ebc7.bin","./payload/sustain.eb105ec7b828d8e33c24eb59acf418f72cb3c199318027747733af01017f102b.bin","./payload/timeline.1f027f3523cf603cdfd40c69dcbbb43fbf6a358266271a33054619f51d5146e7.bin","./payload/vocal.76caad958537ebf66bb8ee2f9b26809c6133894cc8602628616e20478f4040f9.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-ueE1uIn3HZVBjoG8eJ6osBIXayEKHnxZILyKY8yPMkA=","./README.md":"sha256-zLNiTDt0XI4nB+2w052jjATDVZuwJJV54EeJcehn4ko=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-whUxiYe82EiWrFz1mqwHpnp3MFtVwEwZ5at0WqDXcMM=","./loader.js":"sha256-omJ9tIYGjwuw7Uc/kouoX8JDly+ZJCnAyecWrNcuAOU=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./release.json":"sha256-SJ4aWt6wbLFHos6eZb/ohqkbqSc5SbtOTZzFQpEiGlc=","./score-guitar-LICENSE.txt":"sha256-bKCQBq19e6IDPs/llzDJxgyl70VS4vk2Xkq9uzoNjCc=","./score-guitar-reader.mjs":"sha256-QqrrugwQ2kelpR5cVQSyDvam/YMBtDp6FKb7GBuhZHE=","./score-guitar-worker.js":"sha256-CIht2YWWSxR96qrTk4KLWQakSRakwmRyPvxRv11Debs=","./styles.css":"sha256-AautLWGVEvl78thfqrYa1Okhnh/KARxADWCq6Vaxaf0="};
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
