'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.103.0-64f2fda535dc4f8ea30654f526787eae8d4a4e119fbbdc29cdb4e0be2ffd0734';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./audio-canonical-control-worklet.js","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./mp3-LICENSE.txt","./mp3-capture.mjs","./mp3-compatible.bin","./mp3-compatible.mjs","./mp3-encoder.wasm","./mp3-worker.mjs","./music-preparation.791fc292d570cc9ef9ae6e7ecac7982def3d5fec97cd47775d399a9b5d50857b.mjs","./payload/accompanimentView.6a7365efdc2094885d8b2499deb64ffbb543daffda385d63956dbcf8784bad58.bin","./payload/app.d3d656d2a2abf55a6ab656d3456898f3e09e00bf0137f27a40224bb2f6eef759.bin","./payload/audio.6da350663c877c682b7eb047328bd70c36ec4fe9ea8ad3ba2757012f836481c4.bin","./payload/audioKernel.e664d022ab5089fcec5deff5d4fee4c3a8cbe5c999536ee1e2bbe51e929b64c6.bin","./payload/audioProduction.14bfe7123c8958cf2a936e535a8d7e19d3a6fc9c5cb47e905e3f523e6de6ae56.bin","./payload/canonicalControl.2ec47551b7212d1c4ae0ee12e7a706132a2731a0dba616cc4d80355e6a929d5a.bin","./payload/catalog.f9b6cb8a9f3c92811fd07e91a7e3dcba2b5accc872090c67868dbb22a3268972.bin","./payload/compositionGraph.8693c84f4217bc8af591df1dc82186e9b63b4a7d353a463bb0c8e1c569990c45.bin","./payload/controlCoordinates.266dc6bac0308809afc0ed965f2c04d4e539a143d9d6088af47a9eede3f05401.bin","./payload/events.94fd876a821ced70c159a8886c0fd8d4e9ef67392b6fcad1aad1844a0f1614eb.bin","./payload/frontiers.12695dd94cf6667af37ca6d83c6f9ca0b52a0343c9e565782f9ef126898466ef.bin","./payload/harmonyStatistics.ae07e9787a97c99d6cc58d1b3edcec8ff3a60f57795fa1020dd74f574de842b5.bin","./payload/instrumentExpression.da54a89e1a9a787cb4a74e80e7bd920d7200cd1c033b8e470466c78cec4374c9.bin","./payload/instrumentExpressionData.821d57d0c14d84b227fd15567ecf7026e2396166c5912ed7543a5ba90def0f3a.bin","./payload/instruments.48920b63efe11e84b962bdc3b99bcf8f0d4471b0df2ac38e2d87dd7e48a9f76a.bin","./payload/labs.a0a0401564f8f33ef90167d830a2ea6ed405283af38a64ad6d4378b690055a99.bin","./payload/learning.8dc91ea54d5a31c8d2acc7d336c589b62662044f9217f1b34ea5afb56464da6a.bin","./payload/midiOutput.31c061411d3c2ae02230c35154b717cdfd847a697398680736a8308f7fb0699c.bin","./payload/mp3Export.3863217581d3d3906ca171c68f2277b43d036758f159ff220d60913e1c84ad05.bin","./payload/percussionGraph.1599620f92a35d4c425dbc7bd76dcc74f2752f69967e61aeee5a8e598b87afc8.bin","./payload/percussionGraphData.b1f96b6e4644bcec658990e6392d885a3cfc6fda17285fe1a8d6dc68c1d95123.bin","./payload/presentation.d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd.bin","./payload/probeRenderers.0d941b2cfd93dddd9919e4ac21f73f7e3cb69f360be3b0310197956ac0cc17e3.bin","./payload/production.ef8eac03daca854a84f059e7e20daedaea3da70a388e7d4f548e49686373083d.bin","./payload/productionView.dcd032a7e4110b7605f520dcc54d928981e37c2a760c95a4ab9817fdb264b6c2.bin","./payload/push.1bcc211f7a8d7e11c1313c4856e8819a8c36e2028db7f35db272bc53298666be.bin","./payload/questions.43b6472e4623cb383250e870052b26568a19cae44b5165cea8c32307efaab590.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.5476f4d433d81b788fb0385015f01d6265d69c4d97dec994e10575b57632c4b2.bin","./payload/scoreFormats.d1afdd1ab096389e46cc6fca7041ffb57cfadd45eff79a63e4e2d076aacbe31c.bin","./payload/scoreGuitarReader.07f3918b4299761a790e795be4b34130abcbd7704520bc53ed2a086146c4ef4d.bin","./payload/scoreImport.4ce812cec1bc480fa8d42fd379259e6f5cbf7a960eebaddbe0d2cce82916e415.bin","./payload/scoreModel.b6a730a065cb647a5fce9cfdbb310502424bf0ff0b8641f647bf00df9018307f.bin","./payload/scoreOral.3d6c672af0ec3a2d53b18d1df0222dc91f67e2179455ce70e22850cc92eae9df.bin","./payload/scorePlayer.9c2ef3112da31db637784a47b558fddd9f87ceca9898223cf29408ba9bfa8766.bin","./payload/scoreView.b48527ba2780c3c0ef4faeb8a1b269423b48f9e98527012f16a2b54c7f4c864b.bin","./payload/sectionPerformance.0469fdd29c60e6e6598b1df6b13d9a223a744fed10db8b1e91974d7bb1335a51.bin","./payload/singing.faba2bea765ef283a3cc325a108487d9545c9e78511de48e205f68a0fe77c351.bin","./payload/singingCapture.d87a1cdc1df9b38f9163634e071a15b62a7770bd10a61bdf42599f52be315641.bin","./payload/singingView.a71ec7f9fca67ce149c0696d679a4760ac68595575190f527db25a04c6f5dacc.bin","./payload/storage.d873f3d98875ccea763fa2bd9ada26b829103b9bf69e24c7452b45266d832096.bin","./payload/stylePerformance.24c2b7ae68db85f46302f74eb268cb70ce6dc0e66752f02298d4561813cb95e1.bin","./payload/sustain.0b475dc329d5507ea5a8b8118f30682aca6374e1aa4c963f2821cbc49e67555c.bin","./payload/timeline.cac67c8fe83308e9d20c4c66ff891a409a7dbeb193327884c8022c1800d2f483.bin","./payload/vocal.6ac8d5721c9a19c206036baf8cd5fca8d7c072adec76f549de7a43ac325dbda4.bin","./payload/vocalPerformance.244af49077357f576d1f0da5d2e2cb1c83f5eb330ee54870a390b01450a85c49.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./singing-clock.mjs","./styles.css","./vocal-request.ce53e8df8a1cba36abb1f89e1edf308cf4563fae38a63450a8c5b468a8f0bf03.mjs"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-Wgrurh5qN/CihxTnpeQtRxlU3HYLE+z3nOerA5tPAwQ=","./README.md":"sha256-ObPSf4qkKF11fHUD1iTapJnl6Vm2JV/0eAe12akPf1k=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./audio-canonical-control-worklet.js":"sha256-fsu0XHbpzBWyTWkAIrE2RHZzVaPG7zur/EUZTOHPZOM=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-r7/zahaSzu1ZAz8GfBdC8AchiVShVlVvc58Y3l/4zt8=","./loader.js":"sha256-BhuupZU2kVMUpT2sPXa++hW7E+E1jmebzzo94haKJwA=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./mp3-LICENSE.txt":"sha256-xX10d8z5zK1GpGOMln3QYUyCLskGBpOosNPViW0Jk4Y=","./mp3-capture.mjs":"sha256-AxjwU+4iHJPfqlDJ7w9qgKQhuKkLUEHdGcXQzIL/z7c=","./mp3-compatible.bin":"sha256-ExeYjaKkwzdjzT5WXMcmcfFuaZEqL27AXqk3R0AKXrw=","./mp3-compatible.mjs":"sha256-VTUNwTK84mmO1tVXt+txU0wxu3w4li/oRmuLJKk2E98=","./mp3-encoder.wasm":"sha256-hegXGSULmmZ7ElgUP2id2nDj5Xp+fCmrC0zvZcj265o=","./mp3-worker.mjs":"sha256-M3uWJpr1NftK3JQjbZAN5V+fZtK/ObfrvMXDg3sLloQ=","./music-preparation.791fc292d570cc9ef9ae6e7ecac7982def3d5fec97cd47775d399a9b5d50857b.mjs":"sha256-eR/CktVwzJ75rm5+yseYLe89X+yXzUd3XTmam11QhXs=","./release.json":"sha256-HAM/JkMZAX47j9aedECJKlw0XtjMyzcHMBMwTeXC6Yc=","./score-guitar-LICENSE.txt":"sha256-rCnW21nZD4GA6FgmK6UqfVU93xNKkF9H8TnCrj5hWOA=","./score-guitar-reader.mjs":"sha256-la1iARxvg7bcca7TTqyr6YWZJhipLbztjtQ0BfE00To=","./score-guitar-worker.js":"sha256-r24vELKdQv2Ppo/mG/A5Q2pAGbP2kGQ++k2XIe2hOUA=","./singing-clock.mjs":"sha256-EGqfV1PTtHzRZQREV9KPOPEp2yP56F/l5kNTRXaY4mA=","./styles.css":"sha256-epA+5TuU+wRdwfrHnhVpH51RdYT5uV/VLkJ4ZugIUC0=","./vocal-request.ce53e8df8a1cba36abb1f89e1edf308cf4563fae38a63450a8c5b468a8f0bf03.mjs":"sha256-zlPo34ocujarsfieHt8wjPRWP644pjRQqMW0aKjwvwM="};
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
