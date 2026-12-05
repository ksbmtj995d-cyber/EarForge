'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.78.0-650439d8b6f67a436ba105cc3cc78453a71d5fe35047e46fa55f62f7ea4d90b5';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./payload/accompanimentView.bb3aca16439408741aedbdca3d8a31bdbefef45c8452fed011ceb92d7d8861ce.bin","./payload/app.41b4a779d4d7dd76c7691f7ac08ee4a4782349bcef5124c01788fa1d33cf33f4.bin","./payload/audio.d24399500c971381e73507bce8d2c47caef8fd9cec666777cbc7e26c1ae6cb06.bin","./payload/audioKernel.536281400076f67a83ac02d65c1c54e14e3a437639a71034f770136b2f66c8cd.bin","./payload/audioProduction.d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b.bin","./payload/catalog.14732c0dc9c72b37e6d94a45ca4585a98029d33bad6a8f8e5ec5887fac96abaa.bin","./payload/events.15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe.bin","./payload/frontiers.ac7cbfe4cbe2116608adac9914ffb20c7f159eaac745985e0c9bbba40bb5c649.bin","./payload/instruments.63570f3cbd15d05855cdd9921cede619ea4b8c3aec2c62255e6317274ce0c362.bin","./payload/labs.59eaedf3922725cac6f70ed31de4b3bd90f0f220c5edc553043f0cf69a7878fd.bin","./payload/learning.4f12b95b6327aa407e6f16713f27ad5c4a8359442e67e19c53a4343136a1edab.bin","./payload/midiOutput.fd4b64154745e44c2dca03e584285376d2dec867295c04a76f9bc6baeb82cd48.bin","./payload/presentation.9b815b445e0b6a3308263fc0bcc4d5e3183517e750b75b0447299a1353b69fba.bin","./payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","./payload/production.98441604c1b706ddaa79bc77d422f1ee5d28676899a2a6fb3c45ef01cfb296bb.bin","./payload/productionView.2fe95a0172b1a334cfd6ba9f69475a76e7fd2d8c37fc51cce4189f2fe8523cbf.bin","./payload/push.b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4.bin","./payload/questions.009a18bfe0f6379b92ae3a793dd544ef1da56625842a97b606f5c45a74070a1c.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.23ea48d7596b08dddf9ec676902f4ceb4de84424ee64dc56afea92e4c63e70e0.bin","./payload/scoreFormats.0b3404f3de32d525ff65cf287ef535d05264a012322f6e05181de9c77b6738ab.bin","./payload/scoreGuitarReader.e896991e5117e2699af62a74034ca9a102f2043a3efa8a89113144af736defd2.bin","./payload/scoreImport.5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380.bin","./payload/scoreModel.59c47b3e2c84763eacc85baed9b307649f77d1df02532b8ca43f6b3e68921a73.bin","./payload/scoreOral.71d3bfe33f65ff14285a0a7c3562268e7175053f0067422ac5263fafb369b9e9.bin","./payload/scorePlayer.37061c469fb6b6ded711177ed2ad9816fce873996cbb82362fe26a4f37e9e723.bin","./payload/scoreView.3b9d680c806ea4f2f860e61a68d8049df0d0239e65f76218d7fa71da9be2fb33.bin","./payload/singing.58c0233d09e4a8d8bd41b58712bb8ab7f34fb51ed008a8452dc28c9db7e457bc.bin","./payload/singingCapture.8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3.bin","./payload/singingView.ab8ac973adf3e769728e66374ba947cf94ad1800a54bf6f7e3998e9899fbead6.bin","./payload/storage.83f344a9d60068f69edeafc7ad57733f592e089cf90eaffd1163dc28e092870a.bin","./payload/sustain.434943fd382199df82e1e8cc351da0452258b2aecd624a6e275ab026cd0ec334.bin","./payload/timeline.9b75a19d887bcb0251d6b0787144f38a27f8fd0e20a09c1baea6d71332f4aee9.bin","./payload/vocal.88fdc8e554f804724fe24eee8c00882304a0cedfb26a32d17dcd11d59467d52d.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-ueE1uIn3HZVBjoG8eJ6osBIXayEKHnxZILyKY8yPMkA=","./README.md":"sha256-zLNiTDt0XI4nB+2w052jjATDVZuwJJV54EeJcehn4ko=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-hWkXDJnONd155IDEQiBNTVB+WJeHBJfszbYrJTJ/U9o=","./loader.js":"sha256-oJemtx9yzoVM8LgRIGf1/3hwi7m9mQQnX+o3YrlR4Xw=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./release.json":"sha256-SJ4aWt6wbLFHos6eZb/ohqkbqSc5SbtOTZzFQpEiGlc=","./score-guitar-LICENSE.txt":"sha256-WNlpToF/svYZXrvQJ8wS5x1o9hVTQ2oGGB36qMJcXW8=","./score-guitar-reader.mjs":"sha256-qpiKLD1KU2TxkDU9rGK0boXPubknYTnqVBv7R5M05C4=","./score-guitar-worker.js":"sha256-Pw1mc2UGqMYZeYMG2v/VswviZIgmxJRrNfwBF+OJ0oU=","./styles.css":"sha256-FSJLkVzhhx1Vns/brkuA5M+nHYcm8NHrryoIkY8DsOY="};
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
