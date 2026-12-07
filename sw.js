'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.97.0-dbcae1f5337fe52c14b9d37d759491faddc21fc06f86005c39817be984fe20c6';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./mp3-LICENSE.txt","./mp3-capture.mjs","./mp3-compatible.bin","./mp3-compatible.mjs","./mp3-encoder.wasm","./mp3-worker.mjs","./payload/accompanimentView.c5b1de8f04fee418ce0505758e4642e822ff9ef59e9ede277e9be0fc4d183b24.bin","./payload/app.4a23656c284b753532cbfda5db91eb2a844630414f6c765e4920fb372d2618bd.bin","./payload/audio.ae60c46a571cf9b6dd919462790c6bd8f387c11dd2e988b6d120805c7c2c116b.bin","./payload/audioKernel.d002e1fc16593a29403789e57533c7402d09d89a5854efc07ba16e5662a7d4b6.bin","./payload/audioProduction.ddfe4abc8297049b3f4926dc895da618b0b7ea0cc17f6e1ca1ba85fe2220b882.bin","./payload/catalog.f9b6cb8a9f3c92811fd07e91a7e3dcba2b5accc872090c67868dbb22a3268972.bin","./payload/events.57072fd4ff4cd864e1668609cd332216e529d04f614fa098760c6b98c8d92347.bin","./payload/frontiers.12695dd94cf6667af37ca6d83c6f9ca0b52a0343c9e565782f9ef126898466ef.bin","./payload/harmonyStatistics.193fefed7fefb502cfc21dbb9e4e83197fdbbc26096dd1bb5ac621fd4d1af251.bin","./payload/instruments.f0803e74465826beff25b1fa7c7b4643d30998aca2a0627d93ee2046822ec503.bin","./payload/labs.a0a0401564f8f33ef90167d830a2ea6ed405283af38a64ad6d4378b690055a99.bin","./payload/learning.17d41f1781abfab3dad8d8ed446f9a51d1927871c2edeff6e8dc27b5fbc357ac.bin","./payload/midiOutput.4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531.bin","./payload/mp3Export.4ebeb2fa9aae829c99476a2f7ca7d6fa5b30e4c5f36da69f99b555ddea6f6abd.bin","./payload/presentation.d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd.bin","./payload/probeRenderers.0d941b2cfd93dddd9919e4ac21f73f7e3cb69f360be3b0310197956ac0cc17e3.bin","./payload/production.ef8eac03daca854a84f059e7e20daedaea3da70a388e7d4f548e49686373083d.bin","./payload/productionView.dcd032a7e4110b7605f520dcc54d928981e37c2a760c95a4ab9817fdb264b6c2.bin","./payload/push.1bcc211f7a8d7e11c1313c4856e8819a8c36e2028db7f35db272bc53298666be.bin","./payload/questions.40fe03ccf7f475b418e3ffd756c2c3f4a8d07333215fc2ab37300c8cc0faeeda.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.5476f4d433d81b788fb0385015f01d6265d69c4d97dec994e10575b57632c4b2.bin","./payload/scoreFormats.0d1668dc1c9dd09a9754029e7f8c64f9b43bdcc3ae040a2215cf67b91bf6ca60.bin","./payload/scoreGuitarReader.07f3918b4299761a790e795be4b34130abcbd7704520bc53ed2a086146c4ef4d.bin","./payload/scoreImport.f2256ad917f3db54dee5f07880b820994b66650eb5472844f45eef754401f974.bin","./payload/scoreModel.3f3f31028cb8e483568cca2680a0da1090e98a6cf5840975c0dc8cdb95ef25c9.bin","./payload/scoreOral.cfe8e5a1f8edce684e2d624d9994e282b81115c8f51bb33e7a8f35ea02165f26.bin","./payload/scorePlayer.4effb308d0e87d9d2910513a72d657ad353fdf2539c140243e8405010b072757.bin","./payload/scoreView.ec6ec7f86c988ab9ab7d270ce5a91be7fabe4af264b0f682b5966645c1f42c68.bin","./payload/sectionPerformance.0469fdd29c60e6e6598b1df6b13d9a223a744fed10db8b1e91974d7bb1335a51.bin","./payload/singing.b6ba1e78d358501c91b5e0e9d4a28119468b573af98673ccd4d7475cf0e4895a.bin","./payload/singingCapture.2a863410f548e0f6bbac543535852c43314097abe2f2f8f4062547cd57398545.bin","./payload/singingView.a71ec7f9fca67ce149c0696d679a4760ac68595575190f527db25a04c6f5dacc.bin","./payload/storage.e3c508f01a12c9d3e05ad057f6c3bb6f9ba8d3afcbca9daa6f92e5e25e8465a6.bin","./payload/stylePerformance.880d55040792437ab63f737d511d3567d07302a9b4d8281e6f9e9a262aafdeae.bin","./payload/sustain.dad74365b8530f1dccdf2cc45608f1e355a93643bde92327d395de8f23ad43db.bin","./payload/timeline.085f68755bd5e5926f565caa94603da2449380d050526cc29d17047f28fa0417.bin","./payload/vocal.381d2d68fc1a1b846782f39f2288b98c8db0cd20f379f8fbf9a794ae3e7fa2c0.bin","./payload/vocalPerformance.244af49077357f576d1f0da5d2e2cb1c83f5eb330ee54870a390b01450a85c49.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-yazTb30ve9KMA9fbdCnmXoTD6gykpPPxkl9svlw8TRE=","./README.md":"sha256-lblhRmRKNdWLvfhed7dOSwjia8dXIKIIo2cTvwQ7BCs=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-ipWeDaIhwfNuxaoDYxNsAbbte74imG6fzczF/XPhJVk=","./loader.js":"sha256-0MmCxcO3wCoxSosy76M90VlnTn34J28rTmQcnE0mUpM=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./mp3-LICENSE.txt":"sha256-xX10d8z5zK1GpGOMln3QYUyCLskGBpOosNPViW0Jk4Y=","./mp3-capture.mjs":"sha256-AxjwU+4iHJPfqlDJ7w9qgKQhuKkLUEHdGcXQzIL/z7c=","./mp3-compatible.bin":"sha256-ExeYjaKkwzdjzT5WXMcmcfFuaZEqL27AXqk3R0AKXrw=","./mp3-compatible.mjs":"sha256-VTUNwTK84mmO1tVXt+txU0wxu3w4li/oRmuLJKk2E98=","./mp3-encoder.wasm":"sha256-hegXGSULmmZ7ElgUP2id2nDj5Xp+fCmrC0zvZcj265o=","./mp3-worker.mjs":"sha256-M3uWJpr1NftK3JQjbZAN5V+fZtK/ObfrvMXDg3sLloQ=","./release.json":"sha256-cConW7xQxJQIDCmSEP5bGkHE0F7x6HN2t3d/5YzwkKY=","./score-guitar-LICENSE.txt":"sha256-rCnW21nZD4GA6FgmK6UqfVU93xNKkF9H8TnCrj5hWOA=","./score-guitar-reader.mjs":"sha256-la1iARxvg7bcca7TTqyr6YWZJhipLbztjtQ0BfE00To=","./score-guitar-worker.js":"sha256-ASaE7cR8psrDrR6lthd2AvdiJ550BrRppAeokiCCrpM=","./styles.css":"sha256-lzF15s5zZp9XUCvDwOnDPpzSBsVC/4XvBM5A+L5Mkng="};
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
