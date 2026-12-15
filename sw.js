'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.104.0-1af106d695c6fbf46e24fc83f28299928dcaa28fdf46e40b8a49f67a0034b830';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./audio-canonical-control-worklet.js","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./mp3-LICENSE.txt","./mp3-capture.mjs","./mp3-compatible.bin","./mp3-compatible.mjs","./mp3-encoder.wasm","./mp3-worker.mjs","./music-preparation.2d61e3c78be09761f031f5aceeb9d9fec2de482c55d46f7e353cfbe198d2fa11.mjs","./payload/accompanimentView.6a7365efdc2094885d8b2499deb64ffbb543daffda385d63956dbcf8784bad58.bin","./payload/app.38c6b93b4ed52b128be6e063d2051d5f3ed7426318e906ef38878c27db86a529.bin","./payload/audio.2933d98a9dd83740c6252558b2ab1e204619e9eb3af64c4a6875e09a21f382d2.bin","./payload/audioKernel.0d8c1572b1d15214b20195bab4ba966752ad0c3750a92ec175b7d31ed3c17f65.bin","./payload/audioProduction.6a1fc471373aec574f57881a7077542702c34de0d6318026b558cf416ee463be.bin","./payload/canonicalControl.5640bd72a91a050e8f8b8d8e2d4aa7ecaf418489ea4c65587d9c3c8939e6b1a7.bin","./payload/catalog.b34f779fdf45848e1deaa9a36ce2fb3ae673c72a5fc5cdec19530b805a047651.bin","./payload/compositionGraph.8693c84f4217bc8af591df1dc82186e9b63b4a7d353a463bb0c8e1c569990c45.bin","./payload/controlCoordinates.266dc6bac0308809afc0ed965f2c04d4e539a143d9d6088af47a9eede3f05401.bin","./payload/events.e686e433a652a6b2df1f1cc9c08de1fbd9ad59cd947fd0e4016fe3df732a8317.bin","./payload/frontiers.12695dd94cf6667af37ca6d83c6f9ca0b52a0343c9e565782f9ef126898466ef.bin","./payload/harmonyStatistics.ae07e9787a97c99d6cc58d1b3edcec8ff3a60f57795fa1020dd74f574de842b5.bin","./payload/instrumentExpression.71a218c207980ef73ccf00aa79e02c972305a0104427d97222a96d83e4c1fb46.bin","./payload/instrumentExpressionData.82c5f15cc5387e70108e29ee452cc019d0421ef72f61a728771f4258b9980dc5.bin","./payload/instruments.18d7bfe1a8d903952a720c94ba0f67c0b24ee72b982ee8f54cd7124ea8d1118f.bin","./payload/labs.a0a0401564f8f33ef90167d830a2ea6ed405283af38a64ad6d4378b690055a99.bin","./payload/learning.8dc91ea54d5a31c8d2acc7d336c589b62662044f9217f1b34ea5afb56464da6a.bin","./payload/midiOutput.45eafad99b336e4b1df579e1e4dcf605ec7b3058a5d557af584626fc71a44a1c.bin","./payload/mp3Export.3863217581d3d3906ca171c68f2277b43d036758f159ff220d60913e1c84ad05.bin","./payload/percussionGraph.1599620f92a35d4c425dbc7bd76dcc74f2752f69967e61aeee5a8e598b87afc8.bin","./payload/percussionGraphData.b1f96b6e4644bcec658990e6392d885a3cfc6fda17285fe1a8d6dc68c1d95123.bin","./payload/presentation.d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd.bin","./payload/probeRenderers.0d941b2cfd93dddd9919e4ac21f73f7e3cb69f360be3b0310197956ac0cc17e3.bin","./payload/production.504bb64fdb7a1998ab5ddf046d3bf29eb111ac5c4188acefc9e65d74c2c2d281.bin","./payload/productionView.dcd032a7e4110b7605f520dcc54d928981e37c2a760c95a4ab9817fdb264b6c2.bin","./payload/push.1bcc211f7a8d7e11c1313c4856e8819a8c36e2028db7f35db272bc53298666be.bin","./payload/questions.5bd03d0f20540e1cc86510f5d566a724ec563f098dd4ae554f8ab401ecc0d8dd.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.5476f4d433d81b788fb0385015f01d6265d69c4d97dec994e10575b57632c4b2.bin","./payload/scoreFormats.d1afdd1ab096389e46cc6fca7041ffb57cfadd45eff79a63e4e2d076aacbe31c.bin","./payload/scoreGuitarReader.07f3918b4299761a790e795be4b34130abcbd7704520bc53ed2a086146c4ef4d.bin","./payload/scoreImport.4ce812cec1bc480fa8d42fd379259e6f5cbf7a960eebaddbe0d2cce82916e415.bin","./payload/scoreModel.26ff2466feffa20e8bc9375078d702ffb02e504404942fc31bc2aac47372b4e3.bin","./payload/scoreOral.3d6c672af0ec3a2d53b18d1df0222dc91f67e2179455ce70e22850cc92eae9df.bin","./payload/scorePlayer.9875606a3112c0d1d6dcfe9efca3ccda558f850ac0ec280ef429598ab87d6d18.bin","./payload/scoreView.b48527ba2780c3c0ef4faeb8a1b269423b48f9e98527012f16a2b54c7f4c864b.bin","./payload/sectionPerformance.0469fdd29c60e6e6598b1df6b13d9a223a744fed10db8b1e91974d7bb1335a51.bin","./payload/singing.faba2bea765ef283a3cc325a108487d9545c9e78511de48e205f68a0fe77c351.bin","./payload/singingCapture.d87a1cdc1df9b38f9163634e071a15b62a7770bd10a61bdf42599f52be315641.bin","./payload/singingView.974faa9f1548c4496af2011f51b9a2133ab75fed7b2be8c02a064b6e1e35d7a5.bin","./payload/storage.d873f3d98875ccea763fa2bd9ada26b829103b9bf69e24c7452b45266d832096.bin","./payload/stylePerformance.24c2b7ae68db85f46302f74eb268cb70ce6dc0e66752f02298d4561813cb95e1.bin","./payload/sustain.101a6b4799408201acf2c027a881e32fa945092beea2f1760db72adaadff0537.bin","./payload/timeline.79eab12bd82fa69c1105e23c0e7674f5c51e118744cf6e0f774da61ea837e33b.bin","./payload/vocal.a2643f53538fd33c38d464dcb0845dbe148ca8923f1d8b75a10cbe24604aad99.bin","./payload/vocalPerformance.244af49077357f576d1f0da5d2e2cb1c83f5eb330ee54870a390b01450a85c49.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./singing-clock.mjs","./styles.css","./vocal-request.1b0dbec599f8bbe5d4c81b66376db080c0443a849dd812cad62508add6d68131.mjs"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-Wgrurh5qN/CihxTnpeQtRxlU3HYLE+z3nOerA5tPAwQ=","./README.md":"sha256-Njc2g+M7HEjiPH3HP6i0hpbZymfItvTkYq6kt3sKcLc=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./audio-canonical-control-worklet.js":"sha256-fsu0XHbpzBWyTWkAIrE2RHZzVaPG7zur/EUZTOHPZOM=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-oqcBiWY3oBF8VzJe01AOe57pEyzxQxoQt3fDNL9Ww3I=","./loader.js":"sha256-OxUG1NpmUIQjdmwYkK+IMnRkbuqcumdn+hxtwmy2vFw=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./mp3-LICENSE.txt":"sha256-xX10d8z5zK1GpGOMln3QYUyCLskGBpOosNPViW0Jk4Y=","./mp3-capture.mjs":"sha256-AxjwU+4iHJPfqlDJ7w9qgKQhuKkLUEHdGcXQzIL/z7c=","./mp3-compatible.bin":"sha256-ExeYjaKkwzdjzT5WXMcmcfFuaZEqL27AXqk3R0AKXrw=","./mp3-compatible.mjs":"sha256-VTUNwTK84mmO1tVXt+txU0wxu3w4li/oRmuLJKk2E98=","./mp3-encoder.wasm":"sha256-hegXGSULmmZ7ElgUP2id2nDj5Xp+fCmrC0zvZcj265o=","./mp3-worker.mjs":"sha256-M3uWJpr1NftK3JQjbZAN5V+fZtK/ObfrvMXDg3sLloQ=","./music-preparation.2d61e3c78be09761f031f5aceeb9d9fec2de482c55d46f7e353cfbe198d2fa11.mjs":"sha256-LWHjx4vgl2HwMfWs7rnZ/sLeSCxV1G9+NTz74ZjS+hE=","./release.json":"sha256-RTGUyhO0s2C2Zo2NZEvWAc8wr78jMTVOsKoAKdAqpaA=","./score-guitar-LICENSE.txt":"sha256-rCnW21nZD4GA6FgmK6UqfVU93xNKkF9H8TnCrj5hWOA=","./score-guitar-reader.mjs":"sha256-la1iARxvg7bcca7TTqyr6YWZJhipLbztjtQ0BfE00To=","./score-guitar-worker.js":"sha256-r24vELKdQv2Ppo/mG/A5Q2pAGbP2kGQ++k2XIe2hOUA=","./singing-clock.mjs":"sha256-EGqfV1PTtHzRZQREV9KPOPEp2yP56F/l5kNTRXaY4mA=","./styles.css":"sha256-vfWGG/dQtDSB9FwWtYyNHklRfUIKyfK7l+5mF+9SOI0=","./vocal-request.1b0dbec599f8bbe5d4c81b66376db080c0443a849dd812cad62508add6d68131.mjs":"sha256-Gw2+xZn4u+XUyBtmN22wgMBEOoSd2BLK1iUIrdbWgTE="};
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
