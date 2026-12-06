'use strict';
(async()=>{
try{
const RELEASE_SHA='c99b7cf9ea59994db6b2a9f9e6a9a9bdfbeaed0aebbb901f19dee3d2c45785e8';
const modules={"catalog":{"file":"payload/catalog.02bd1ef0dd56deff9523425a7f917f2721c9cb2a30cfcb70ac922a90c458c743.bin","sha256":"02bd1ef0dd56deff9523425a7f917f2721c9cb2a30cfcb70ac922a90c458c743","bytes":38600,"sourceSha256":"4cd236f448e83b5505b973cc3dbe26dfcf18576cb49a605055531d3630bb7425","sourceBytes":164953},"learning":{"file":"payload/learning.299891f0e0a267757829d1fce8593f662ce4212508274feae0e9f71f3e44514c.bin","sha256":"299891f0e0a267757829d1fce8593f662ce4212508274feae0e9f71f3e44514c","bytes":50618,"sourceSha256":"37be28ca39e6e3c32ce610211d51fd5666cfc75841bd656442d4570385263267","sourceBytes":179529},"questions":{"file":"payload/questions.8dba4d9f7e4053b169bc1ed838034a8fbb95d84e382daae40c0ace3687f7aaa9.bin","sha256":"8dba4d9f7e4053b169bc1ed838034a8fbb95d84e382daae40c0ace3687f7aaa9","bytes":97229,"sourceSha256":"95fec9b7278ebc39176ebd8ac80dd2477a6ce31452b140a1d414501dee93a08d","sourceBytes":340850},"audioProduction":{"file":"payload/audioProduction.d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b.bin","sha256":"d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b","bytes":1918,"sourceSha256":"112736d4efefc49c33281f2b941fb5ba664a193143f63c7e5f1e1e2b574cd2a9","sourceBytes":4685},"audio":{"file":"payload/audio.96c9e397ef3be1fd74308bbbd6f38c11f14e152dde7acb29039db30d3e4197a4.bin","sha256":"96c9e397ef3be1fd74308bbbd6f38c11f14e152dde7acb29039db30d3e4197a4","bytes":17894,"sourceSha256":"d63b3376a6d91b9dce8980eb86064b528c0756edcfd3d55150efd1e62ed2e3e6","sourceBytes":72267},"app":{"file":"payload/app.85b605fdf0f4343c6a885dcaec5716fc1cf099ec4afd7bbda697e6ed556b2117.bin","sha256":"85b605fdf0f4343c6a885dcaec5716fc1cf099ec4afd7bbda697e6ed556b2117","bytes":97311,"sourceSha256":"8963e0850654ac3ca3e164ceaf4471ed80c863ca139c147dde93a5988cd2ea29","sourceBytes":337694},"push":{"file":"payload/push.b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4.bin","sha256":"b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4","bytes":4250,"sourceSha256":"7c959b9195d1b090933c167ef7e21cf88de4393aad71d32e9da849b70b9a3c5b","sourceBytes":15211},"rhythmSession":{"file":"payload/rhythmSession.374a17a261731c3ac8722d6ef4d5f2e74b5d36c519aea98574e8a16b2d74b5f8.bin","sha256":"374a17a261731c3ac8722d6ef4d5f2e74b5d36c519aea98574e8a16b2d74b5f8","bytes":6822,"sourceSha256":"e47a4b638f443339fdc186d7a770ce04de10b3bdced8d54dba1a491273714e92","sourceBytes":24010},"accompanimentView":{"file":"payload/accompanimentView.36c9e0239b4df937fd67c775701b8c391516da817049098bea98dbc42154a032.bin","sha256":"36c9e0239b4df937fd67c775701b8c391516da817049098bea98dbc42154a032","bytes":11074,"sourceSha256":"8131b90d9f6eb546299386707b02599f9fbd583077ffefc116e84e4121fa9f42","sourceBytes":34288},"vocal":{"file":"payload/vocal.cb427a748889714e67def3f3cb491632e1fc0a0c0ca494978126eddd18276ee9.bin","sha256":"cb427a748889714e67def3f3cb491632e1fc0a0c0ca494978126eddd18276ee9","bytes":3421,"sourceSha256":"532ada8126308a974d0070e75f776238466a4568279a50afbbccddefca7677e8","sourceBytes":12181},"reminders":{"file":"payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","sha256":"af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56","bytes":2010,"sourceSha256":"bc24f2739723b473574cc7e33d0f67bdd7dc1b609b270f76c609131f154e933f","sourceBytes":4316},"singing":{"file":"payload/singing.e265510517e45b743bc3b1e695def68ec47eac2938842bebaee26e1a5ca062be.bin","sha256":"e265510517e45b743bc3b1e695def68ec47eac2938842bebaee26e1a5ca062be","bytes":5232,"sourceSha256":"7729dc58ea803cb53b339625eb0a80ba9cd1fad187981a8faae2a26fddea77a3","sourceBytes":14912},"singingCapture":{"file":"payload/singingCapture.8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3.bin","sha256":"8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3","bytes":2150,"sourceSha256":"f40e88df870ae7e9d6fa18a63056dce42716575f698e67ca362d2718afa0aef0","sourceBytes":6598},"singingView":{"file":"payload/singingView.062039dc1632eb310999b0ce082967c60d0e8b6ad262a0e741b21acd9b7e5616.bin","sha256":"062039dc1632eb310999b0ce082967c60d0e8b6ad262a0e741b21acd9b7e5616","bytes":4019,"sourceSha256":"fec7a1ef72a8e84a5b5426ad404f3e22073e740e3afa1c5103c1028fed8a2692","sourceBytes":11681},"sustain":{"file":"payload/sustain.d60c9a2c0bf1e6cdb0c801d769ade828e0114be50d9b803b79bf046974518407.bin","sha256":"d60c9a2c0bf1e6cdb0c801d769ade828e0114be50d9b803b79bf046974518407","bytes":2816,"sourceSha256":"d425b0d08dadd488a79e5a7fa4ff17696848f729ab1fba9657ffa7f4a3c2affc","sourceBytes":6800},"events":{"file":"payload/events.15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe.bin","sha256":"15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe","bytes":5035,"sourceSha256":"1a49c38f078c6ecdc62de9712871f692c045bc0cca1a1d8828f9af102885389f","sourceBytes":15440},"instruments":{"file":"payload/instruments.63570f3cbd15d05855cdd9921cede619ea4b8c3aec2c62255e6317274ce0c362.bin","sha256":"63570f3cbd15d05855cdd9921cede619ea4b8c3aec2c62255e6317274ce0c362","bytes":3366,"sourceSha256":"cd24f56d2b99a4d85b722044c0f79feea00627680520835980165b8e5063858b","sourceBytes":9377},"presentation":{"file":"payload/presentation.0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984.bin","sha256":"0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984","bytes":2393,"sourceSha256":"012108713be1ce3a362de8440cce58641313d733cbfe540c92cf31bcdde6a9ca","sourceBytes":6447},"production":{"file":"payload/production.0b381392e0d739bdb15768df0fe9ac0b28a163d5ba4f9755dcf49b81f66d2c24.bin","sha256":"0b381392e0d739bdb15768df0fe9ac0b28a163d5ba4f9755dcf49b81f66d2c24","bytes":5734,"sourceSha256":"1f14980a7535583b154d0de422383e9b1665e9db16a9373891355823a1c032c9","sourceBytes":16864},"productionView":{"file":"payload/productionView.ea388c5ade1415183ff1c315ca47f1ac20e542df52bff86ce62b238a091a8689.bin","sha256":"ea388c5ade1415183ff1c315ca47f1ac20e542df52bff86ce62b238a091a8689","bytes":9528,"sourceSha256":"c2ed3a2098d195a3351ff48809555fc966e6352038fabfe86639c9e01e16dec1","sourceBytes":30216},"midiOutput":{"file":"payload/midiOutput.4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531.bin","sha256":"4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531","bytes":2189,"sourceSha256":"de6a14304b51a294f27fb00721b5a4690cbc984c0d57a9a6d5aecffdf4fc1f26","sourceBytes":5837},"timeline":{"file":"payload/timeline.f53effdeb6d7e52bf2dcc6188caf916767954771d412822aa0ac65f7d0f0b168.bin","sha256":"f53effdeb6d7e52bf2dcc6188caf916767954771d412822aa0ac65f7d0f0b168","bytes":6522,"sourceSha256":"b8f2eb9f86ed3a2ea164875699e6537e7465053c38758b1623bb5e4c228a8bfd","sourceBytes":21473},"frontiers":{"file":"payload/frontiers.6cf8ee4fe6305590e6dee0fe44d88c5890b06293299816e142f60fd5a9158817.bin","sha256":"6cf8ee4fe6305590e6dee0fe44d88c5890b06293299816e142f60fd5a9158817","bytes":29605,"sourceSha256":"855453320ab66baf5fd9473a8814b25dfe7598398b603ea09ea4369b861c2fd4","sourceBytes":103010},"storage":{"file":"payload/storage.308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff.bin","sha256":"308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff","bytes":12540,"sourceSha256":"4c3351c63bb84d42dc3562a7baba45d8c9691b5d826160036464cf9a2cdf5a39","sourceBytes":44213},"audioKernel":{"file":"payload/audioKernel.f3dd8507dbecaa27ee82a95d535f16f78ffd41bdbe676b922bce17aa68242c06.bin","sha256":"f3dd8507dbecaa27ee82a95d535f16f78ffd41bdbe676b922bce17aa68242c06","bytes":12018,"sourceSha256":"92b15b0f4e28267f3d610f99b380601d2297b635c6699ea972e8d79909ed8e2e","sourceBytes":36774},"labs":{"file":"payload/labs.a79b58bab7ded2bbd694d45c32352af21c0da48f11b8135fd56e2b607e9966a4.bin","sha256":"a79b58bab7ded2bbd694d45c32352af21c0da48f11b8135fd56e2b607e9966a4","bytes":19713,"sourceSha256":"ba9f3be706b451718febb6fb3d3d9d695ed870c16faec8ed78802bbd20c19fb8","sourceBytes":64433},"probeRenderers":{"file":"payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","sha256":"4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6","bytes":4155,"sourceSha256":"975566b9feaef7fe5afab2974f5992bc2675042c5e0a0b97fbfbdfb1f801967b","sourceBytes":11045},"scoreModel":{"file":"payload/scoreModel.1a857a6538193acc57a3242a5aeca5387869b705dd14c7ba9249119f97a3966a.bin","sha256":"1a857a6538193acc57a3242a5aeca5387869b705dd14c7ba9249119f97a3966a","bytes":10957,"sourceSha256":"796a298a874f862fbf8589dbfde08e0e20ab7e02f6365d7160a7b7bedbd97ba1","sourceBytes":33982},"scoreFormats":{"file":"payload/scoreFormats.683366b659d4539682b1dbd30dcfa239d32aa6df65419b1676868e51901d7cb7.bin","sha256":"683366b659d4539682b1dbd30dcfa239d32aa6df65419b1676868e51901d7cb7","bytes":7442,"sourceSha256":"58a1ce1ddfd23ebc4964ad876cf8769f8b37e0c05d25fadf5d1dd504ceeb3fb9","sourceBytes":20961},"scoreImport":{"file":"payload/scoreImport.5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380.bin","sha256":"5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380","bytes":3347,"sourceSha256":"9e7690dfca23f6e007a8e95a7cbb8dc981988eb4d5ab56571a4b21e1ef7e8707","sourceBytes":7867},"scoreOral":{"file":"payload/scoreOral.5ea91ac4f92e88dd5a1686c06384948ae06e79e8673b5585b51afd364bd8113f.bin","sha256":"5ea91ac4f92e88dd5a1686c06384948ae06e79e8673b5585b51afd364bd8113f","bytes":14494,"sourceSha256":"f8144dda52e1aff3c6027d9f1cb1ad3a2b214a5f98cf9801edc211d231a45a2a","sourceBytes":45273},"scorePlayer":{"file":"payload/scorePlayer.dd5d507b0a0f4045b8b448d6a2a8f9f4467ae04d6f21376842ceb0c70577b6e2.bin","sha256":"dd5d507b0a0f4045b8b448d6a2a8f9f4467ae04d6f21376842ceb0c70577b6e2","bytes":12696,"sourceSha256":"c329ef97703863596d8eb98fa8d4e60973fbc3791bf695ffa7331e1bcbb8bae0","sourceBytes":38583},"scoreView":{"file":"payload/scoreView.db7b48883e12cafe30f3c0ae215d11e4a2da349b92ef8c82335c1cc438754093.bin","sha256":"db7b48883e12cafe30f3c0ae215d11e4a2da349b92ef8c82335c1cc438754093","bytes":13130,"sourceSha256":"65b852359eef0487d7a74a53eaf6b641e46fa0a5e0387cab22b6aad403eb50d9","sourceBytes":43090}};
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
