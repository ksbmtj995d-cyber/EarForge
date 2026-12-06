'use strict';
(async()=>{
try{
const RELEASE_SHA='689cdbaca954c556700b47bf9006a33cc4e4d45b79f4d1916303b14e8b887c2d';
const modules={"catalog":{"file":"payload/catalog.36bf6e1e8271f6ccda25515af2342fcca20a64e1410a5ae6853483336ebe299a.bin","sha256":"36bf6e1e8271f6ccda25515af2342fcca20a64e1410a5ae6853483336ebe299a","bytes":38746,"sourceSha256":"ba45437ea7e2c3baccd19efd1be985a8bce08dea4480e0fd164234e301f44623","sourceBytes":165280},"learning":{"file":"payload/learning.99323095cfcbba8a966cb229f22654d103b12ab7af68322df78cb90d751b64ab.bin","sha256":"99323095cfcbba8a966cb229f22654d103b12ab7af68322df78cb90d751b64ab","bytes":52287,"sourceSha256":"23a7168cb3f8c926f1bedd806e9caaccec84e124505a71322139d9d87ce1d6a5","sourceBytes":185184},"questions":{"file":"payload/questions.fe25e4efb95bcf0e23d7107503fcc5dc11eb4c0f9c7136ccd696aeb3c4ce16f3.bin","sha256":"fe25e4efb95bcf0e23d7107503fcc5dc11eb4c0f9c7136ccd696aeb3c4ce16f3","bytes":125398,"sourceSha256":"72ede8a7e50c8b096b9cdd8674c359a654ed3bbe0b6062009ca459ea2cf277da","sourceBytes":434840},"audioProduction":{"file":"payload/audioProduction.07128bc52c25b54b998624fa0c1ccfdb0d8e56d61ac4276535ea64db81402de0.bin","sha256":"07128bc52c25b54b998624fa0c1ccfdb0d8e56d61ac4276535ea64db81402de0","bytes":2394,"sourceSha256":"a9191b746df6bb823f53fa5f4dac0e62832c65aa8a54ab5a74b77c762cece789","sourceBytes":5792},"audio":{"file":"payload/audio.991afc81ee87bfbd53784a5285a2924c703f243e590ff8c91939f2daf8605d0f.bin","sha256":"991afc81ee87bfbd53784a5285a2924c703f243e590ff8c91939f2daf8605d0f","bytes":20704,"sourceSha256":"15360bc63de9c4ca1cc97063134dc1dd8316d5812d4190224d3b614d4721bdd8","sourceBytes":81441},"app":{"file":"payload/app.abd68cc250e6564735c8de2746fd67fafa8b256c15f2635e3e047ae1ac6a7556.bin","sha256":"abd68cc250e6564735c8de2746fd67fafa8b256c15f2635e3e047ae1ac6a7556","bytes":104444,"sourceSha256":"5b9398e6c5f93b2f78ba558590c160b59730462dda7de38932a70396a50cf4c7","sourceBytes":362001},"push":{"file":"payload/push.b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4.bin","sha256":"b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4","bytes":4250,"sourceSha256":"7c959b9195d1b090933c167ef7e21cf88de4393aad71d32e9da849b70b9a3c5b","sourceBytes":15211},"rhythmSession":{"file":"payload/rhythmSession.08a48de01e9215a229cc2e2067dc7e40f8e96a541f91fc2bd1995bbdc6a9c348.bin","sha256":"08a48de01e9215a229cc2e2067dc7e40f8e96a541f91fc2bd1995bbdc6a9c348","bytes":7000,"sourceSha256":"a290e8a884bfd710cb8087b74cf2e46aaca4695a9de5f2ca88016ab7c1f34eb9","sourceBytes":24763},"accompanimentView":{"file":"payload/accompanimentView.ca423cc283b60d85fa2fb3cfd6842bc862e16c939ba0260b9cd5beed1f9bd6bf.bin","sha256":"ca423cc283b60d85fa2fb3cfd6842bc862e16c939ba0260b9cd5beed1f9bd6bf","bytes":15001,"sourceSha256":"a4c85d300213f01d14aecaf314780258ce44f9e75efe4fb15727b4566c21b058","sourceBytes":48685},"vocal":{"file":"payload/vocal.3ede4f10a47ecc61369f02f925d2ac99611c2c1ae3b41894725526ae79534d07.bin","sha256":"3ede4f10a47ecc61369f02f925d2ac99611c2c1ae3b41894725526ae79534d07","bytes":3493,"sourceSha256":"3ed3dcac53365763d8692c0062c48e7615e8ff7642b0b054a3586637970aad31","sourceBytes":12468},"reminders":{"file":"payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","sha256":"af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56","bytes":2010,"sourceSha256":"bc24f2739723b473574cc7e33d0f67bdd7dc1b609b270f76c609131f154e933f","sourceBytes":4316},"singing":{"file":"payload/singing.cad2b8dbc1ac8705fc256c169b48e94a81c2653470d0b481913f4cf2c4cedfb4.bin","sha256":"cad2b8dbc1ac8705fc256c169b48e94a81c2653470d0b481913f4cf2c4cedfb4","bytes":7294,"sourceSha256":"1705f43f97304412ce579621a8f07035ad20decc9a3f89c4b4c910f028868677","sourceBytes":22083},"singingCapture":{"file":"payload/singingCapture.8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3.bin","sha256":"8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3","bytes":2150,"sourceSha256":"f40e88df870ae7e9d6fa18a63056dce42716575f698e67ca362d2718afa0aef0","sourceBytes":6598},"singingView":{"file":"payload/singingView.232693d9a26466abf4b7f467725f0fd216369418a67a40b7010c563654df3b8f.bin","sha256":"232693d9a26466abf4b7f467725f0fd216369418a67a40b7010c563654df3b8f","bytes":4660,"sourceSha256":"89c273b1d0811ee3128d6927523637c884df273984733eb2105980ddc7c3d7fc","sourceBytes":13936},"sustain":{"file":"payload/sustain.28b677e8378c723e688fce7df8f48b92271657d9ab80fc480fe08a0754f283e5.bin","sha256":"28b677e8378c723e688fce7df8f48b92271657d9ab80fc480fe08a0754f283e5","bytes":4172,"sourceSha256":"22506b19db1eb74562cb2e2178a59357536d38848247d6d102043468e13d88ab","sourceBytes":10525},"events":{"file":"payload/events.15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe.bin","sha256":"15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe","bytes":5035,"sourceSha256":"1a49c38f078c6ecdc62de9712871f692c045bc0cca1a1d8828f9af102885389f","sourceBytes":15440},"instruments":{"file":"payload/instruments.14ae5700810d6ceffc862cf96cab47ae7c174ea7e978bcbaca85e0edb5549a1d.bin","sha256":"14ae5700810d6ceffc862cf96cab47ae7c174ea7e978bcbaca85e0edb5549a1d","bytes":3611,"sourceSha256":"386d955d6045933cf2c99436779f9769174b1bd5ec95e77d914992cb499e7b20","sourceBytes":9923},"presentation":{"file":"payload/presentation.0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984.bin","sha256":"0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984","bytes":2393,"sourceSha256":"012108713be1ce3a362de8440cce58641313d733cbfe540c92cf31bcdde6a9ca","sourceBytes":6447},"production":{"file":"payload/production.8173de0ba29a31b1357455f7f0be513aa997709a6195ffdcc9e1233771ad8cdb.bin","sha256":"8173de0ba29a31b1357455f7f0be513aa997709a6195ffdcc9e1233771ad8cdb","bytes":5743,"sourceSha256":"1da26a9006baef5cd0ba3ebe7f899e52037d8a72b784c6f46ad2ca328f29b8d0","sourceBytes":16899},"productionView":{"file":"payload/productionView.1e20421995dc3497480203cb21fdf223274f599dc0ca740d0f304435bc1a6e36.bin","sha256":"1e20421995dc3497480203cb21fdf223274f599dc0ca740d0f304435bc1a6e36","bytes":9946,"sourceSha256":"54840f2e6860ad5e6746a6c4298efed958746629ba7b9155e1533662f98afab2","sourceBytes":31609},"midiOutput":{"file":"payload/midiOutput.4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531.bin","sha256":"4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531","bytes":2189,"sourceSha256":"de6a14304b51a294f27fb00721b5a4690cbc984c0d57a9a6d5aecffdf4fc1f26","sourceBytes":5837},"timeline":{"file":"payload/timeline.3ad10e70a37cf89960be785f135887cbb480b4e3828bcf5a3ec5e2b17158a17b.bin","sha256":"3ad10e70a37cf89960be785f135887cbb480b4e3828bcf5a3ec5e2b17158a17b","bytes":7229,"sourceSha256":"3427f0e3410df887529049c735b6156ae75950d5c18a67afb5436120cb0f7794","sourceBytes":23988},"frontiers":{"file":"payload/frontiers.c7dcef75e77ec6426eb3a17073b41a9f931fb1a85a289536e07a9209ce682170.bin","sha256":"c7dcef75e77ec6426eb3a17073b41a9f931fb1a85a289536e07a9209ce682170","bytes":29618,"sourceSha256":"3109953e54b7733820ffeaa30f81a33610db13a74edc95f4a66dca9eb337defc","sourceBytes":103046},"storage":{"file":"payload/storage.308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff.bin","sha256":"308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff","bytes":12540,"sourceSha256":"4c3351c63bb84d42dc3562a7baba45d8c9691b5d826160036464cf9a2cdf5a39","sourceBytes":44213},"audioKernel":{"file":"payload/audioKernel.cc77d80d1236612c4a55fe4da2324327fc34ec7646d1a0ac738b37f83271f67d.bin","sha256":"cc77d80d1236612c4a55fe4da2324327fc34ec7646d1a0ac738b37f83271f67d","bytes":16367,"sourceSha256":"845dcb7bf12ba77b97b002eb300a25b225f80613ef5100970f0dab95c5f4c0eb","sourceBytes":49623},"labs":{"file":"payload/labs.a79b58bab7ded2bbd694d45c32352af21c0da48f11b8135fd56e2b607e9966a4.bin","sha256":"a79b58bab7ded2bbd694d45c32352af21c0da48f11b8135fd56e2b607e9966a4","bytes":19713,"sourceSha256":"ba9f3be706b451718febb6fb3d3d9d695ed870c16faec8ed78802bbd20c19fb8","sourceBytes":64433},"probeRenderers":{"file":"payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","sha256":"4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6","bytes":4155,"sourceSha256":"975566b9feaef7fe5afab2974f5992bc2675042c5e0a0b97fbfbdfb1f801967b","sourceBytes":11045},"scoreModel":{"file":"payload/scoreModel.68234eed08c1372699c7a5633ac9299199bca77e7ee26a09203d56078fc5bd16.bin","sha256":"68234eed08c1372699c7a5633ac9299199bca77e7ee26a09203d56078fc5bd16","bytes":12262,"sourceSha256":"df266e6d81a40c531a8f06b63b1f3b5b1589bbee2e76277d1b7a821cacd5ccc4","sourceBytes":38224},"scoreFormats":{"file":"payload/scoreFormats.b873f58d524379c2082b4246dbaa5ee5dc4ae7b52bf5d5e7ed9a3b6dbe25756c.bin","sha256":"b873f58d524379c2082b4246dbaa5ee5dc4ae7b52bf5d5e7ed9a3b6dbe25756c","bytes":8386,"sourceSha256":"bdb06ead4d5bb0af3b8be8d635dc5850969e19f1bf7eddd8cc9c43679e0ac6fd","sourceBytes":23419},"scoreImport":{"file":"payload/scoreImport.cf33b7cbe3bfb63fbe3c03ed39934b0d8a73e206035a9a4b1749623ec569b3ae.bin","sha256":"cf33b7cbe3bfb63fbe3c03ed39934b0d8a73e206035a9a4b1749623ec569b3ae","bytes":3370,"sourceSha256":"7a9d3413b0bfe955adee9934e20da6cdb7444791f6ca5192589b168bb7ab0486","sourceBytes":7954},"scoreOral":{"file":"payload/scoreOral.4d4fe0cb432073aa11c50eb49e39eb661f3b4a30c124c0d38b008fc8a29aa879.bin","sha256":"4d4fe0cb432073aa11c50eb49e39eb661f3b4a30c124c0d38b008fc8a29aa879","bytes":14548,"sourceSha256":"4720d57f06fae1b72d28b71423495ae7ff23b551189026d7b3c0886334febb5f","sourceBytes":45441},"scorePlayer":{"file":"payload/scorePlayer.e8187346776fc0c2ec8ed16c478a99091458fb2d0b139412d67eb0c0d12f1ff8.bin","sha256":"e8187346776fc0c2ec8ed16c478a99091458fb2d0b139412d67eb0c0d12f1ff8","bytes":17300,"sourceSha256":"c3a1d3da4cedcd15961ec2e87ccfb014a5dcec4bc485843962d9957327ec5162","sourceBytes":53776},"scoreView":{"file":"payload/scoreView.5424a208fb722de1a37ec60b5a22c8d8dfc9a0c19b3b29555d5e2b769c87fc34.bin","sha256":"5424a208fb722de1a37ec60b5a22c8d8dfc9a0c19b3b29555d5e2b769c87fc34","bytes":14388,"sourceSha256":"52fa9aa202d266dec88b359973d6a27a8ee2fa1d553593ed1f2fdf06df70b7fd","sourceBytes":48564}};
function createBinaryVerifier(){
const hex=bytes=>[...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('');
async function readBounded(stream,limit){
const reader=stream.getReader(),chunks=[];let length=0;
try{for(;;){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>limit)throw new Error('Ressource trop volumineuse');chunks.push(value);}}
catch(error){try{await reader.cancel();}catch{}throw error;}finally{reader.releaseLock();}
const result=new Uint8Array(length);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.byteLength;}return result;
}
async function fetchBytes(file,limit,cache){
const response=await fetch('./'+file,{cache});if(!response.ok)throw new Error('Ressource indisponible : '+file);
if(response.body)return readBounded(response.body,limit);
const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.byteLength>limit)throw new Error('Ressource trop volumineuse');return bytes;
}
function sha256Fallback(bytes){
const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
const H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],padded=new Uint8Array(Math.ceil((bytes.length+9)/64)*64),w=new Uint32Array(64),rotate=(x,n)=>(x>>>n)|(x<<(32-n));
padded.set(bytes);padded[bytes.length]=128;const view=new DataView(padded.buffer);view.setUint32(padded.length-8,Math.floor(bytes.length/0x20000000));view.setUint32(padded.length-4,(bytes.length*8)>>>0);
for(let offset=0;offset<padded.length;offset+=64){
for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4);
for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2],s0=rotate(x,7)^rotate(x,18)^(x>>>3),s1=rotate(y,17)^rotate(y,19)^(y>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;}
let[a,b,c,d,e,f,g,h]=H;
for(let i=0;i<64;i++){const t1=(h+(rotate(e,6)^rotate(e,11)^rotate(e,25))+((e&f)^(~e&g))+K[i]+w[i])>>>0,t2=((rotate(a,2)^rotate(a,13)^rotate(a,22))+((a&b)^(a&c)^(b&c)))>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
for(const [i,x]of [a,b,c,d,e,f,g,h].entries())H[i]=(H[i]+x)>>>0;
}
return H.map(x=>x.toString(16).padStart(8,'0')).join('');
}
const digest=async bytes=>globalThis.crypto?.subtle?hex(await crypto.subtle.digest('SHA-256',bytes)):sha256Fallback(bytes);
async function verifiedText(item,name){
if(!item||!/^payload\/[A-Za-z][A-Za-z0-9]*\.[a-f0-9]{64}\.bin$/.test(item.file)||!Number.isInteger(item.bytes)||item.bytes<1||item.bytes>1048576||!Number.isInteger(item.sourceBytes)||item.sourceBytes<1||item.sourceBytes>4194304)throw new Error('Module inconnu ou invalide : '+name);
let bytes;
for(let attempt=0;attempt<2;attempt++){
try{bytes=await fetchBytes(item.file,item.bytes,attempt?'reload':'force-cache');if(bytes.byteLength!==item.bytes||await digest(bytes)!==item.sha256)throw new Error('Intégrité compressée invalide : '+name);break;}
catch(error){if(attempt)throw error;}
}
if(typeof DecompressionStream!=='function')throw new Error('Décompression navigateur indisponible');
const source=await readBounded(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),item.sourceBytes);
if(source.byteLength!==item.sourceBytes||await digest(source)!==item.sourceSha256)throw new Error('Intégrité source invalide : '+name);
return new TextDecoder('utf-8',{fatal:true}).decode(source);
}
return {fetchBytes,digest,verifiedText};
}
const {fetchBytes,digest,verifiedText}=createBinaryVerifier();
const loaded=new Map(),executing=new Map(),executed=new Set();
async function verified(name){
if(loaded.has(name))return loaded.get(name);
const task=verifiedText(modules[name],name);
loaded.set(name,task);return task;
}
async function executeCode(code,label){
await new Promise((resolve,reject)=>{
const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'})),script=document.createElement('script');let failure=null;
const onError=event=>{if(event.filename===url)failure=event.error||new Error('Module impossible à exécuter : '+label);};
const finish=error=>{globalThis.removeEventListener('error',onError);URL.revokeObjectURL(url);script.remove();error?reject(error):resolve();};
globalThis.addEventListener('error',onError);script.src=url;script.onload=()=>finish(failure);script.onerror=()=>finish(new Error('Module impossible à exécuter : '+label));document.head.append(script);
});
}
async function execute(name){
if(executed.has(name))return true;if(executing.has(name))return executing.get(name);
const task=(async()=>{await executeCode(await verified(name),name);executed.add(name);return true;})();
executing.set(name,task);try{return await task;}finally{loaded.delete(name);executing.delete(name);}
}
const initial=['singing','frontiers','catalog','learning','storage','instruments','audioProduction','questions','events','presentation','audioKernel','timeline','sustain','audio','reminders','push','rhythmSession','vocal','app'];
const connection=globalThis.navigator?.connection;
const windowSize=connection?.saveData||['slow-2g','2g'].includes(connection?.effectiveType)?2:6;
const releaseRequest=fetchBytes('release.json',4096,'no-cache');
if(windowSize>2)for(const name of initial.slice(0,windowSize-1))void verified(name).catch(()=>{});
const releaseBytes=await releaseRequest;if(await digest(releaseBytes)!==RELEASE_SHA)throw new Error('Version de l’application incohérente');
globalThis.EarForgeRelease=Object.freeze(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(releaseBytes)));
globalThis.EarForgeLoadVerifiedDirect=execute;
for(let i=0;i<initial.length;i++){
if(i===0)for(const name of initial.slice(0,windowSize))void verified(name).catch(()=>{});
await execute(initial[i]);
if(i+windowSize<initial.length)void verified(initial[i+windowSize]).catch(()=>{});
}
}catch(error){delete globalThis.EarForgeLoadVerifiedDirect;const app=document.getElementById('app');if(app){
const recovery=typeof DecompressionStream==='function'?'Vérifiez votre connexion, puis réessayez.':'Ouvrez EarForge dans un navigateur prenant en charge la décompression gzip.';
app.innerHTML='<div class="screen"><div class="card"><h1 tabindex="-1">EarForge n’a pas pu démarrer</h1><p>'+recovery+' Vos données locales ne sont pas supprimées.</p><button type="button">Réessayer le démarrage</button></div></div>';
app.querySelector?.('h1')?.focus();
app.querySelector?.('button')?.addEventListener('click',()=>globalThis.location.reload());
}console.error(error);}
})();
