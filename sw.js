'use strict';
const PREFIX='earforge:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'11.100.0-85058fe9f1d6cfa74fc68078ac3819d8f16d428ff635c3cd9342609d3a62df97';
const ASSETS=["./.nojekyll","./LICENSE","./README.md","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./index.html","./loader.js","./manifest.webmanifest","./maskable-512.png","./mp3-LICENSE.txt","./mp3-capture.mjs","./mp3-compatible.bin","./mp3-compatible.mjs","./mp3-encoder.wasm","./mp3-worker.mjs","./payload/accompanimentView.5bf41aff9b99998f221edc57db36691da744f827d7b69f23ece0a10780af4c3d.bin","./payload/app.b39429347ce423663d2d787efbe45f5289d5b459096709cb778dde37a0984256.bin","./payload/audio.80f6c82c217c724d065e56a28eeebb4eda006db1573337a299969dc6707698b8.bin","./payload/audioKernel.e87ee632c7920388dbc774bd23c17039a8d7d920a3cdc69183d29e64ee70fce7.bin","./payload/audioProduction.0e8dffc08ee5ce6c0d1353f3d482da5362934526ecd783b9f243ecf527f580a9.bin","./payload/catalog.f9b6cb8a9f3c92811fd07e91a7e3dcba2b5accc872090c67868dbb22a3268972.bin","./payload/events.92124f5a5d147d97164e762732547b07ef8deca4a0108311c64ec6f8d6cd167e.bin","./payload/frontiers.12695dd94cf6667af37ca6d83c6f9ca0b52a0343c9e565782f9ef126898466ef.bin","./payload/harmonyStatistics.b6e541441ee320adbca11be5758c11c995f7071f26c8a69f8d6c4ecccf4fafbc.bin","./payload/instruments.d558e784ce197c9ed36c1fa7580747c0664845ad040de16b777dcf4071d9c15d.bin","./payload/labs.a0a0401564f8f33ef90167d830a2ea6ed405283af38a64ad6d4378b690055a99.bin","./payload/learning.b5d83b3f50f876dd86821c26b773ba2c39b0acc0d1594c2d35e47453398a944f.bin","./payload/midiOutput.5a09cb31c662ff344d9c7b4d8bef5b61d08b1156967aeb5c0f9c0be4ad4e661f.bin","./payload/mp3Export.4ebeb2fa9aae829c99476a2f7ca7d6fa5b30e4c5f36da69f99b555ddea6f6abd.bin","./payload/presentation.d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd.bin","./payload/probeRenderers.0d941b2cfd93dddd9919e4ac21f73f7e3cb69f360be3b0310197956ac0cc17e3.bin","./payload/production.ef8eac03daca854a84f059e7e20daedaea3da70a388e7d4f548e49686373083d.bin","./payload/productionView.dcd032a7e4110b7605f520dcc54d928981e37c2a760c95a4ab9817fdb264b6c2.bin","./payload/push.1bcc211f7a8d7e11c1313c4856e8819a8c36e2028db7f35db272bc53298666be.bin","./payload/questions.87f1a778491d58dc35139f220facc469db20f295995c73dff924543a1ecaba6e.bin","./payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","./payload/rhythmSession.5476f4d433d81b788fb0385015f01d6265d69c4d97dec994e10575b57632c4b2.bin","./payload/scoreFormats.5217bb1fb44d57f1bbc6662a2bdb186c0b12d0f1e748a35a69554625f1295adb.bin","./payload/scoreGuitarReader.07f3918b4299761a790e795be4b34130abcbd7704520bc53ed2a086146c4ef4d.bin","./payload/scoreImport.4fb9ab2c5b4e03e833236bd4ea73a3e5dc16477851ce9bad6318176fbe51f412.bin","./payload/scoreModel.67e57e116a52ec4d249e2638d86bb8d404a178b2bfe423fdd9937fb9830db35f.bin","./payload/scoreOral.1e8dcf8da3e5ce036c7682e3758d53fdf31e5456897ab31ab87024efbb64617e.bin","./payload/scorePlayer.e4e2a16b6926ac9efab5e1e0a5f9db399bdf5825221bae6a7b41ac7c9143f060.bin","./payload/scoreView.8219357ce84fd4048ac047f7f867a56f83df0f942ea1a8737d48df482a4c306a.bin","./payload/sectionPerformance.0469fdd29c60e6e6598b1df6b13d9a223a744fed10db8b1e91974d7bb1335a51.bin","./payload/singing.faba2bea765ef283a3cc325a108487d9545c9e78511de48e205f68a0fe77c351.bin","./payload/singingCapture.d87a1cdc1df9b38f9163634e071a15b62a7770bd10a61bdf42599f52be315641.bin","./payload/singingView.a71ec7f9fca67ce149c0696d679a4760ac68595575190f527db25a04c6f5dacc.bin","./payload/storage.e3c508f01a12c9d3e05ad057f6c3bb6f9ba8d3afcbca9daa6f92e5e25e8465a6.bin","./payload/stylePerformance.f34921dfdf2753b49a4f065c6cf7fae105c89202d1d32f7172033e9a3f6b5f70.bin","./payload/sustain.b5c1a3e81bce50e8048c5d7dc894ea4af26d7dedcefaa5c3ba4af01ef7e3be22.bin","./payload/timeline.d256d761526b61c7a52ca84c7955d2b1f4c12b1206b08e1009fa6db64e2ea1c5.bin","./payload/vocal.6ac8d5721c9a19c206036baf8cd5fca8d7c072adec76f549de7a43ac325dbda4.bin","./payload/vocalPerformance.244af49077357f576d1f0da5d2e2cb1c83f5eb330ee54870a390b01450a85c49.bin","./release.json","./score-guitar-LICENSE.txt","./score-guitar-reader.mjs","./score-guitar-worker.js","./singing-clock.mjs","./styles.css"];
const INTEGRITY={"./.nojekyll":"sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=","./LICENSE":"sha256-d8P7jpNBgVJpEVNkl7qHtPhhZ2JtPY2HEynR8siV2fw=","./README.md":"sha256-bBNIph7uh0CUcj2CegvDogkwcbnJ5XW+nBVNfiOAcTs=","./apple-touch-icon.png":"sha256-aIKVFOZCbLSEY2nMbQMpCKn30YI03knNBrcJqVdNkUA=","./icon-192.png":"sha256-sBHWHXr53aCSja5vF/uGulnLEY0HAkv0kcv1/+K5pH4=","./icon-512.png":"sha256-hVti6s91QOjBhbREyLpzTqoKX6V+sD4Dchc6ZCS3wSI=","./index.html":"sha256-ipWeDaIhwfNuxaoDYxNsAbbte74imG6fzczF/XPhJVk=","./loader.js":"sha256-EbE3PPnOpVep38E9r36l+DcIow3I7RgyJBoxxngzpSE=","./manifest.webmanifest":"sha256-DUe9O6buZUIyPtSG8trjWRF10Xm6HBq87Jcxh5s0kXs=","./maskable-512.png":"sha256-PAKPtJ81onelrHlDai1T/E6OczmcUv6eRHU2iOZnx8s=","./mp3-LICENSE.txt":"sha256-xX10d8z5zK1GpGOMln3QYUyCLskGBpOosNPViW0Jk4Y=","./mp3-capture.mjs":"sha256-AxjwU+4iHJPfqlDJ7w9qgKQhuKkLUEHdGcXQzIL/z7c=","./mp3-compatible.bin":"sha256-ExeYjaKkwzdjzT5WXMcmcfFuaZEqL27AXqk3R0AKXrw=","./mp3-compatible.mjs":"sha256-VTUNwTK84mmO1tVXt+txU0wxu3w4li/oRmuLJKk2E98=","./mp3-encoder.wasm":"sha256-hegXGSULmmZ7ElgUP2id2nDj5Xp+fCmrC0zvZcj265o=","./mp3-worker.mjs":"sha256-M3uWJpr1NftK3JQjbZAN5V+fZtK/ObfrvMXDg3sLloQ=","./release.json":"sha256-XktZT5gJKazSz4bRkJ6epLntZ15iglb2nWyEmMnEPVU=","./score-guitar-LICENSE.txt":"sha256-rCnW21nZD4GA6FgmK6UqfVU93xNKkF9H8TnCrj5hWOA=","./score-guitar-reader.mjs":"sha256-la1iARxvg7bcca7TTqyr6YWZJhipLbztjtQ0BfE00To=","./score-guitar-worker.js":"sha256-nPAePsP31AVY81lQWUJiQEftflNdQCgPwJ27HxFHQj0=","./singing-clock.mjs":"sha256-EGqfV1PTtHzRZQREV9KPOPEp2yP56F/l5kNTRXaY4mA=","./styles.css":"sha256-lzF15s5zZp9XUCvDwOnDPpzSBsVC/4XvBM5A+L5Mkng="};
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
