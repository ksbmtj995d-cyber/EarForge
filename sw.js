'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.82.0-fa2ce87fe6633ec051c6ac1e1186cd866fa2f9d1706ad029cfe3825525cd1ef8';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.d0ee28f1a65d0e4365f0c1988c47cb44665a296aff507fdaf1cdb3bcbcc5b77f.bin","./payload/app.e4ab5a2aa2bf07f5bceb91ccb6d68f409ee367d4f58fadb47657188071865406.bin","./payload/audio.1d30aa8f9e9fd9109adad211162e4bade3237829e57137b2f82a3936e6b27682.bin","./payload/audioKernel.536281400076f67a83ac02d65c1c54e14e3a437639a71034f770136b2f66c8cd.bin","./payload/audioProduction.d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b.bin","./payload/catalog.cf2458132680dab41c8f06e23defc6cd74ad3af6d9ee969762c2a717b9de5e0e.bin","./payload/events.15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe.bin","./payload/frontiers.1e5f396e97ddb9e108f068259047f9b20d91f26d3aa85d18175806dd3ae4cf13.bin","./payload/instruments.63570f3cbd15d05855cdd9921cede619ea4b8c3aec2c62255e6317274ce0c362.bin","./payload/labs.8d2bf2317adf54aadb2be60a66cc126149fd4afd16cf2fed811b76b7076a252c.bin","./payload/learning.097c5c02cf1317ddb02073a0934a8452ff8b7aecf124814b3a106106a07c764d.bin","./payload/midiOutput.fd4b64154745e44c2dca03e584285376d2dec867295c04a76f9bc6baeb82cd48.bin","./payload/presentation.0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984.bin","./payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","./payload/production.21b10415a5fd1d27476da98ebbab751ebc55a014743c20b03027e4cf5866995a.bin","./payload/productionView.4cd6a767dfc01f459703aae416f287726e5e6e6081f43f8379f77396af26d7e6.bin","./payload/push.b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4.bin","./payload/questions.a996f8db99123455ab80ac7e4141baab275aa5106dc05b6d7ca843caf49e7454.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.1332a45b6c2ccd4dfea076ae18b62beae02249963c07f3a061ec4020ada02315.bin","./payload/scoreFormats.0b3404f3de32d525ff65cf287ef535d05264a012322f6e05181de9c77b6738ab.bin","./payload/scoreGuitarReader.e896991e5117e2699af62a74034ca9a102f2043a3efa8a89113144af736defd2.bin","./payload/scoreImport.5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380.bin","./payload/scoreModel.59c47b3e2c84763eacc85baed9b307649f77d1df02532b8ca43f6b3e68921a73.bin","./payload/scoreOral.71d3bfe33f65ff14285a0a7c3562268e7175053f0067422ac5263fafb369b9e9.bin","./payload/scorePlayer.99d890c463499edc8d7c0953a7d77c4e7132d494f674d45233de288ac5ca8b21.bin","./payload/scoreView.fd97e7a7519941362b1321c03dbb45212ac87b2c7a7a9b49112f4341055e6f1d.bin","./payload/singing.e265510517e45b743bc3b1e695def68ec47eac2938842bebaee26e1a5ca062be.bin","./payload/singingCapture.8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3.bin","./payload/singingView.062039dc1632eb310999b0ce082967c60d0e8b6ad262a0e741b21acd9b7e5616.bin","./payload/storage.308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff.bin","./payload/sustain.434943fd382199df82e1e8cc351da0452258b2aecd624a6e275ab026cd0ec334.bin","./payload/timeline.9b75a19d887bcb0251d6b0787144f38a27f8fd0e20a09c1baea6d71332f4aee9.bin","./payload/vocal.cb427a748889714e67def3f3cb491632e1fc0a0c0ca494978126eddd18276ee9.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-ueE1uIn3HZVBjoG8eJ6osBIXayEKHnxZILyKY8yPMkA=","./README.md":"sha256-1qbG6e5KDSC0BuJm9kfMqD5Hd9ExNBkTBuvZlnxOtwY=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-DrE4N1tRc5d4Zn4taoi4b61vwIe2VcjKyFk4UbjYAjQ=","./loader.js":"sha256-48yX/kXFSjrGvJwx7feuR3OUCzGyIBCnxLNgrY+qMgc=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./release.json":"sha256-poN0GwuZASfZ2bDzfVjKJxaCaldL03vpoGGlQHKSbwY=","./score-guitar-LICENSE.txt":"sha256-WNlpToF/svYZXrvQJ8wS5x1o9hVTQ2oGGB36qMJcXW8=","./score-guitar-reader.mjs":"sha256-qpiKLD1KU2TxkDU9rGK0boXPubknYTnqVBv7R5M05C4=","./score-guitar-worker.js":"sha256-Pw1mc2UGqMYZeYMG2v/VswviZIgmxJRrNfwBF+OJ0oU=","./styles.css":"sha256-hUiBBbn82toW6ZRvq7T24m28Mho8dcwD6hjHKkyHAPg="};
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
