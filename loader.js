'use strict';
(async()=>{
try{
const RELEASE_SHA='f0fb7a7da41fdc49cf9101fef379d29eabdcbccbb334aef0876e019b74a26ab2';
const modules={"catalog":{"file":"payload/catalog.36bf6e1e8271f6ccda25515af2342fcca20a64e1410a5ae6853483336ebe299a.bin","sha256":"36bf6e1e8271f6ccda25515af2342fcca20a64e1410a5ae6853483336ebe299a","bytes":38746,"sourceSha256":"ba45437ea7e2c3baccd19efd1be985a8bce08dea4480e0fd164234e301f44623","sourceBytes":165280},"learning":{"file":"payload/learning.2c5ec2c9bf926b35d39d90d7c136dde993ac7cafb19f3c2be2701b301277922d.bin","sha256":"2c5ec2c9bf926b35d39d90d7c136dde993ac7cafb19f3c2be2701b301277922d","bytes":52285,"sourceSha256":"d6077a804403b8abbef74af5961ea22bcb3e3af1d22410b0b1c639de4a76ab24","sourceBytes":185182},"questions":{"file":"payload/questions.f71efd56255b5230157a7f34103481c696e30acf70775cc3a1bbb83040319d58.bin","sha256":"f71efd56255b5230157a7f34103481c696e30acf70775cc3a1bbb83040319d58","bytes":116138,"sourceSha256":"ca820ee4a69bce38ee727f7146aa8c75fd1e674f176dc9acb9d7c7d2aba650b3","sourceBytes":404188},"audioProduction":{"file":"payload/audioProduction.d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b.bin","sha256":"d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b","bytes":1918,"sourceSha256":"112736d4efefc49c33281f2b941fb5ba664a193143f63c7e5f1e1e2b574cd2a9","sourceBytes":4685},"audio":{"file":"payload/audio.45e47177d49acd7d0a57b0b2add77528f5fe18153ea1030a9394505e31535e79.bin","sha256":"45e47177d49acd7d0a57b0b2add77528f5fe18153ea1030a9394505e31535e79","bytes":19589,"sourceSha256":"8b1841ef4a9747b985c817847462b7d683438f2145359e984295bf8874c77e44","sourceBytes":77483},"app":{"file":"payload/app.b7fbec8d124a1a7ecc1c943141523a19674727b78af4e615938cac154655583b.bin","sha256":"b7fbec8d124a1a7ecc1c943141523a19674727b78af4e615938cac154655583b","bytes":102416,"sourceSha256":"627cc509471c8f4f381ba575a1210f58627371c9abe03ba7f8bb8264022988be","sourceBytes":354509},"push":{"file":"payload/push.b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4.bin","sha256":"b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4","bytes":4250,"sourceSha256":"7c959b9195d1b090933c167ef7e21cf88de4393aad71d32e9da849b70b9a3c5b","sourceBytes":15211},"rhythmSession":{"file":"payload/rhythmSession.08a48de01e9215a229cc2e2067dc7e40f8e96a541f91fc2bd1995bbdc6a9c348.bin","sha256":"08a48de01e9215a229cc2e2067dc7e40f8e96a541f91fc2bd1995bbdc6a9c348","bytes":7000,"sourceSha256":"a290e8a884bfd710cb8087b74cf2e46aaca4695a9de5f2ca88016ab7c1f34eb9","sourceBytes":24763},"accompanimentView":{"file":"payload/accompanimentView.86142aefacd5d3f2058dac7802b8d6d263752e4e1af9fa3b173c28bc0a602ab5.bin","sha256":"86142aefacd5d3f2058dac7802b8d6d263752e4e1af9fa3b173c28bc0a602ab5","bytes":12046,"sourceSha256":"a376b3e322ce5d7aca279d60ee710506409fe72879e2c157237454b977ee28fe","sourceBytes":37720},"vocal":{"file":"payload/vocal.3ede4f10a47ecc61369f02f925d2ac99611c2c1ae3b41894725526ae79534d07.bin","sha256":"3ede4f10a47ecc61369f02f925d2ac99611c2c1ae3b41894725526ae79534d07","bytes":3493,"sourceSha256":"3ed3dcac53365763d8692c0062c48e7615e8ff7642b0b054a3586637970aad31","sourceBytes":12468},"reminders":{"file":"payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","sha256":"af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56","bytes":2010,"sourceSha256":"bc24f2739723b473574cc7e33d0f67bdd7dc1b609b270f76c609131f154e933f","sourceBytes":4316},"singing":{"file":"payload/singing.fb2f0dbfa4100e7f89816e986dc6fa93b7557f03af0df37ac60e90f1c7513ed1.bin","sha256":"fb2f0dbfa4100e7f89816e986dc6fa93b7557f03af0df37ac60e90f1c7513ed1","bytes":6758,"sourceSha256":"11a9b24ba544a6425de6d7346e061a358057104b55b328886b2980305f624cab","sourceBytes":20377},"singingCapture":{"file":"payload/singingCapture.8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3.bin","sha256":"8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3","bytes":2150,"sourceSha256":"f40e88df870ae7e9d6fa18a63056dce42716575f698e67ca362d2718afa0aef0","sourceBytes":6598},"singingView":{"file":"payload/singingView.232693d9a26466abf4b7f467725f0fd216369418a67a40b7010c563654df3b8f.bin","sha256":"232693d9a26466abf4b7f467725f0fd216369418a67a40b7010c563654df3b8f","bytes":4660,"sourceSha256":"89c273b1d0811ee3128d6927523637c884df273984733eb2105980ddc7c3d7fc","sourceBytes":13936},"sustain":{"file":"payload/sustain.28b677e8378c723e688fce7df8f48b92271657d9ab80fc480fe08a0754f283e5.bin","sha256":"28b677e8378c723e688fce7df8f48b92271657d9ab80fc480fe08a0754f283e5","bytes":4172,"sourceSha256":"22506b19db1eb74562cb2e2178a59357536d38848247d6d102043468e13d88ab","sourceBytes":10525},"events":{"file":"payload/events.15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe.bin","sha256":"15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe","bytes":5035,"sourceSha256":"1a49c38f078c6ecdc62de9712871f692c045bc0cca1a1d8828f9af102885389f","sourceBytes":15440},"instruments":{"file":"payload/instruments.7d52b411df3c531ffe17ce5393f1e41c465c44702eeee7710e59856e23321ff7.bin","sha256":"7d52b411df3c531ffe17ce5393f1e41c465c44702eeee7710e59856e23321ff7","bytes":3484,"sourceSha256":"04f1ae6d0de59c6043d50048ff93fe033dbb09902ca358567743559d19ba7f3c","sourceBytes":9585},"presentation":{"file":"payload/presentation.0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984.bin","sha256":"0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984","bytes":2393,"sourceSha256":"012108713be1ce3a362de8440cce58641313d733cbfe540c92cf31bcdde6a9ca","sourceBytes":6447},"production":{"file":"payload/production.0b381392e0d739bdb15768df0fe9ac0b28a163d5ba4f9755dcf49b81f66d2c24.bin","sha256":"0b381392e0d739bdb15768df0fe9ac0b28a163d5ba4f9755dcf49b81f66d2c24","bytes":5734,"sourceSha256":"1f14980a7535583b154d0de422383e9b1665e9db16a9373891355823a1c032c9","sourceBytes":16864},"productionView":{"file":"payload/productionView.ea388c5ade1415183ff1c315ca47f1ac20e542df52bff86ce62b238a091a8689.bin","sha256":"ea388c5ade1415183ff1c315ca47f1ac20e542df52bff86ce62b238a091a8689","bytes":9528,"sourceSha256":"c2ed3a2098d195a3351ff48809555fc966e6352038fabfe86639c9e01e16dec1","sourceBytes":30216},"midiOutput":{"file":"payload/midiOutput.4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531.bin","sha256":"4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531","bytes":2189,"sourceSha256":"de6a14304b51a294f27fb00721b5a4690cbc984c0d57a9a6d5aecffdf4fc1f26","sourceBytes":5837},"timeline":{"file":"payload/timeline.0c53747047a3e0984727e3d3a82615e40f1eca8dfee4f2d146f6722f56501037.bin","sha256":"0c53747047a3e0984727e3d3a82615e40f1eca8dfee4f2d146f6722f56501037","bytes":7195,"sourceSha256":"54b1870728ddaedc2b95689b7f2b5ce062f592878557c64efc6c5978550147a9","sourceBytes":23870},"frontiers":{"file":"payload/frontiers.c7dcef75e77ec6426eb3a17073b41a9f931fb1a85a289536e07a9209ce682170.bin","sha256":"c7dcef75e77ec6426eb3a17073b41a9f931fb1a85a289536e07a9209ce682170","bytes":29618,"sourceSha256":"3109953e54b7733820ffeaa30f81a33610db13a74edc95f4a66dca9eb337defc","sourceBytes":103046},"storage":{"file":"payload/storage.308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff.bin","sha256":"308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff","bytes":12540,"sourceSha256":"4c3351c63bb84d42dc3562a7baba45d8c9691b5d826160036464cf9a2cdf5a39","sourceBytes":44213},"audioKernel":{"file":"payload/audioKernel.289b64e54d84cb3074716e7717d9f843562ba8db64fb97de407911db2bc93cec.bin","sha256":"289b64e54d84cb3074716e7717d9f843562ba8db64fb97de407911db2bc93cec","bytes":15912,"sourceSha256":"b59065dcb3e1e6e79bfc58421216ce33b3d00f8cb216fa44f2ad245a2eaa72f5","sourceBytes":48303},"labs":{"file":"payload/labs.a79b58bab7ded2bbd694d45c32352af21c0da48f11b8135fd56e2b607e9966a4.bin","sha256":"a79b58bab7ded2bbd694d45c32352af21c0da48f11b8135fd56e2b607e9966a4","bytes":19713,"sourceSha256":"ba9f3be706b451718febb6fb3d3d9d695ed870c16faec8ed78802bbd20c19fb8","sourceBytes":64433},"probeRenderers":{"file":"payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","sha256":"4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6","bytes":4155,"sourceSha256":"975566b9feaef7fe5afab2974f5992bc2675042c5e0a0b97fbfbdfb1f801967b","sourceBytes":11045},"scoreModel":{"file":"payload/scoreModel.fc2e35b45b2e55cc17141fc57104c234235c0f7cff27fbd2989c544dd1be608d.bin","sha256":"fc2e35b45b2e55cc17141fc57104c234235c0f7cff27fbd2989c544dd1be608d","bytes":11032,"sourceSha256":"153283d1e6173838ad07f5fce1951929b880b384efc864d03fd2ce8dcdf22d2d","sourceBytes":34241},"scoreFormats":{"file":"payload/scoreFormats.683366b659d4539682b1dbd30dcfa239d32aa6df65419b1676868e51901d7cb7.bin","sha256":"683366b659d4539682b1dbd30dcfa239d32aa6df65419b1676868e51901d7cb7","bytes":7442,"sourceSha256":"58a1ce1ddfd23ebc4964ad876cf8769f8b37e0c05d25fadf5d1dd504ceeb3fb9","sourceBytes":20961},"scoreImport":{"file":"payload/scoreImport.5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380.bin","sha256":"5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380","bytes":3347,"sourceSha256":"9e7690dfca23f6e007a8e95a7cbb8dc981988eb4d5ab56571a4b21e1ef7e8707","sourceBytes":7867},"scoreOral":{"file":"payload/scoreOral.5ea91ac4f92e88dd5a1686c06384948ae06e79e8673b5585b51afd364bd8113f.bin","sha256":"5ea91ac4f92e88dd5a1686c06384948ae06e79e8673b5585b51afd364bd8113f","bytes":14494,"sourceSha256":"f8144dda52e1aff3c6027d9f1cb1ad3a2b214a5f98cf9801edc211d231a45a2a","sourceBytes":45273},"scorePlayer":{"file":"payload/scorePlayer.78b7478a3a3e39c02468b84faa484411eefa2a6e1d2cd6d37ae691cfb54775d0.bin","sha256":"78b7478a3a3e39c02468b84faa484411eefa2a6e1d2cd6d37ae691cfb54775d0","bytes":14140,"sourceSha256":"800f51f9202b183a57dd30f8b616994673d40f4b413d7afcb74026b1140e289e","sourceBytes":43380},"scoreView":{"file":"payload/scoreView.db7b48883e12cafe30f3c0ae215d11e4a2da349b92ef8c82335c1cc438754093.bin","sha256":"db7b48883e12cafe30f3c0ae215d11e4a2da349b92ef8c82335c1cc438754093","bytes":13130,"sourceSha256":"65b852359eef0487d7a74a53eaf6b641e46fa0a5e0387cab22b6aad403eb50d9","sourceBytes":43090}};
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
