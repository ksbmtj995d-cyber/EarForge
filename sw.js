'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.91.0-d6e4b65e91be7cee70daf849f5e9f76ff1c66006cc8ade75054f32d5a041a271';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./mp3-LICENSE.txt","./mp3-compatible.bin","./mp3-compatible.mjs","./mp3-encoder.wasm","./mp3-worker.mjs","./payload/accompanimentView.9c8f8de08e9143b45c9451de961ce45df9a8f01f29c66d5e010d7dc3922f6cd2.bin","./payload/app.41bcb82675121fc5bde493ec908f108d8aadf2e5009b1a1f98c528dd3001643b.bin","./payload/audio.06f8eb7af6e15c9bb10d84bc30d585b53958589512044deabf39870b98414dea.bin","./payload/audioKernel.ae46920b15eff442c3a2be55ad105eb3698e12306c5d6b7a7c6c87aa483d7945.bin","./payload/audioProduction.372c0632b1ed8326110cc9864903e32fdf613b4a8727d04e4da18904d507339a.bin","./payload/catalog.f9b6cb8a9f3c92811fd07e91a7e3dcba2b5accc872090c67868dbb22a3268972.bin","./payload/events.56743f20c8905f87cd6f4cce4a03504e2fe4e88b8e5718fa295db112d19d0619.bin","./payload/frontiers.16a67191ff002ee797b487b44577d1920930239464b7ca2ce09cf739a87b493f.bin","./payload/harmonyStatistics.e481290dd69c877ea0b6f3f24e2d0a4458d37fe22914741aa6d106697b74f12f.bin","./payload/instruments.d67cac4b7c68635a37a7a0fcb325d9dab9b3b5c4d0f2bf5b587277ae71899b19.bin","./payload/labs.a0a0401564f8f33ef90167d830a2ea6ed405283af38a64ad6d4378b690055a99.bin","./payload/learning.7b1c31966a9bfb92758bd9674f58c1ca4618fe7096be6ca89d3042f50250553c.bin","./payload/midiOutput.4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531.bin","./payload/mp3Export.3ac027b369712de09b32a56f121c3079645393ca854520e17514e14a0df689f1.bin","./payload/presentation.d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd.bin","./payload/probeRenderers.0d941b2cfd93dddd9919e4ac21f73f7e3cb69f360be3b0310197956ac0cc17e3.bin","./payload/production.ef8eac03daca854a84f059e7e20daedaea3da70a388e7d4f548e49686373083d.bin","./payload/productionView.dcd032a7e4110b7605f520dcc54d928981e37c2a760c95a4ab9817fdb264b6c2.bin","./payload/push.1bcc211f7a8d7e11c1313c4856e8819a8c36e2028db7f35db272bc53298666be.bin","./payload/questions.ccaaab932b4cc9c45ff5c38192725b1bfedfca6d0e5d71359f383b00864a7daf.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.21c63f9bfc99cbd88a574d0bdacf7fb1d05c661e08d62a723491ca951ba544dd.bin","./payload/scoreFormats.ce26b9b56ec7b3147013c85f607031f28cd937af8d5b34ce7b7eed2fbb7d5b8f.bin","./payload/scoreGuitarReader.07f3918b4299761a790e795be4b34130abcbd7704520bc53ed2a086146c4ef4d.bin","./payload/scoreImport.5b01af588e2863448764797f3505e8361027375b07d1db253b5a3df4ec24d0d8.bin","./payload/scoreModel.2cb863622cff50ca928cf82881a2b61158176e00cd47eddabfd6733d7b2cc0c8.bin","./payload/scoreOral.d31fa1dac4a5667490f6e0e1d9baae0b05f9cc2344d2e3660022f76a9bfb3a4d.bin","./payload/scorePlayer.4c5402b56db38e4f38c135b969303da14841e9066f8e11bdcc6e99dcc2e09244.bin","./payload/scoreView.c85ab663e91fa1f04a361636ff06ae04983ca4adfd95ccbbd16c1ebf1bab29ac.bin","./payload/sectionPerformance.0469fdd29c60e6e6598b1df6b13d9a223a744fed10db8b1e91974d7bb1335a51.bin","./payload/singing.f883d1f373468a7526734bf16f96dec369810ecc6e1c6431d71755497a76264d.bin","./payload/singingCapture.621cb4727ec7fff30d14182269fc59f1afeae43fae4c50efdcdd81ea7b9a67bd.bin","./payload/singingView.8ac8173ecee1de597112c22cf398a74b69a589886a2ebfa154a6678e8d896c66.bin","./payload/storage.e3c508f01a12c9d3e05ad057f6c3bb6f9ba8d3afcbca9daa6f92e5e25e8465a6.bin","./payload/stylePerformance.cd52dfea255191640044e97cc51e296b275b044826bb0b9e569082be6ccbe586.bin","./payload/sustain.b37c071c8f543536c27c0a2625460748b85c569490ee2eacf62f2476176e8811.bin","./payload/timeline.b5176bec3c5f8c56527facd4dac283196a4ceadb76be09882544ea0543782f99.bin","./payload/vocal.93198654ce00a3f0b4461b8bd6a49ce6fb5d2c118eba7cfa6480442f2a4bbd3e.bin","./payload/vocalPerformance.244af49077357f576d1f0da5d2e2cb1c83f5eb330ee54870a390b01450a85c49.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-hwQTOn5A5STD/YVIeqWVsQq55sa/GQhIKwjVf+lZvtA=","./README.md":"sha256-PYymIBlXv8pZVKTjJne2nkL7OsfeaLPGleodAHvAHJY=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-ipWeDaIhwfNuxaoDYxNsAbbte74imG6fzczF/XPhJVk=","./loader.js":"sha256-4G++GsHta/UjceguR90lxg2P3ielRqxU2w2B4JzeafI=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./mp3-LICENSE.txt":"sha256-xX10d8z5zK1GpGOMln3QYUyCLskGBpOosNPViW0Jk4Y=","./mp3-compatible.bin":"sha256-ExeYjaKkwzdjzT5WXMcmcfFuaZEqL27AXqk3R0AKXrw=","./mp3-compatible.mjs":"sha256-VTUNwTK84mmO1tVXt+txU0wxu3w4li/oRmuLJKk2E98=","./mp3-encoder.wasm":"sha256-hegXGSULmmZ7ElgUP2id2nDj5Xp+fCmrC0zvZcj265o=","./mp3-worker.mjs":"sha256-M3uWJpr1NftK3JQjbZAN5V+fZtK/ObfrvMXDg3sLloQ=","./release.json":"sha256-rEevbCtTPcefdXoNZFJQB1fi5M9arvieSbln9KUeg9A=","./score-guitar-LICENSE.txt":"sha256-rCnW21nZD4GA6FgmK6UqfVU93xNKkF9H8TnCrj5hWOA=","./score-guitar-reader.mjs":"sha256-la1iARxvg7bcca7TTqyr6YWZJhipLbztjtQ0BfE00To=","./score-guitar-worker.js":"sha256-Pvy1iBtXf/GIwbbh8dvA+6aOrEPT+I8L6+Z5ZncuqY4=","./styles.css":"sha256-lzF15s5zZp9XUCvDwOnDPpzSBsVC/4XvBM5A+L5Mkng="};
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
