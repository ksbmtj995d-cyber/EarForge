'use strict';
(async()=>{
try{
const RELEASE_SHA='78ec282727402eab7d490940c9f8336fd1b0ff795eaa8dc2db032213cca566a8';
const modules={"catalog":{"file":"payload/catalog.baa8681a24c19dc4cc0555cdb0837e40b6448add32d756f31fd636b17fb287b4.bin","sha256":"baa8681a24c19dc4cc0555cdb0837e40b6448add32d756f31fd636b17fb287b4","bytes":38254,"sourceSha256":"1ccf7133e258fd62895cc8f3db1b624f2c80b4c817c2bc35f44312e4a081c0f9","sourceBytes":163803},"learning":{"file":"payload/learning.a8606e10c40f82cbf5ae4e0c78dfeb1b9d497584940960b25afbe5ae156f421c.bin","sha256":"a8606e10c40f82cbf5ae4e0c78dfeb1b9d497584940960b25afbe5ae156f421c","bytes":50159,"sourceSha256":"40a34abd668dc8c513eeb66a3168a3ea27e645840579f432cf556df53e1e5e45","sourceBytes":177908},"questions":{"file":"payload/questions.851a2a7b36c1cf8500ad70a9064c2d7d03c0297c1a3331adf64ee0a941f4fc48.bin","sha256":"851a2a7b36c1cf8500ad70a9064c2d7d03c0297c1a3331adf64ee0a941f4fc48","bytes":75771,"sourceSha256":"b7ba65822e99c1b5155043517c562abbdab3e90a506614ff36df0d977f85d122","sourceBytes":268712},"audioProduction":{"file":"payload/audioProduction.d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b.bin","sha256":"d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b","bytes":1918,"sourceSha256":"112736d4efefc49c33281f2b941fb5ba664a193143f63c7e5f1e1e2b574cd2a9","sourceBytes":4685},"audio":{"file":"payload/audio.1d30aa8f9e9fd9109adad211162e4bade3237829e57137b2f82a3936e6b27682.bin","sha256":"1d30aa8f9e9fd9109adad211162e4bade3237829e57137b2f82a3936e6b27682","bytes":17875,"sourceSha256":"2bcd0e165cc0e72afebb10c74a3c5f682d0374ddb5929e1c466040d3de80cb6b","sourceBytes":72171},"app":{"file":"payload/app.f48a47e5d42dfd0e541367f4ce8ce780964de4436d391a1145f1aec1fb35993e.bin","sha256":"f48a47e5d42dfd0e541367f4ce8ce780964de4436d391a1145f1aec1fb35993e","bytes":95084,"sourceSha256":"6b532237401a88f71793fb3e30e8943288b499fdda1003b81efa0f249cb2c9de","sourceBytes":330431},"push":{"file":"payload/push.b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4.bin","sha256":"b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4","bytes":4250,"sourceSha256":"7c959b9195d1b090933c167ef7e21cf88de4393aad71d32e9da849b70b9a3c5b","sourceBytes":15211},"rhythmSession":{"file":"payload/rhythmSession.996ea677f06ccb08cfc5e3a9eb20d7de026ba2b38e120514f07193221195720d.bin","sha256":"996ea677f06ccb08cfc5e3a9eb20d7de026ba2b38e120514f07193221195720d","bytes":6592,"sourceSha256":"cf5cf5c16094b67f0e43e933bd49f7a5712ad6c6085d6dc6c6d9543c80407255","sourceBytes":23109},"accompanimentView":{"file":"payload/accompanimentView.d0ee28f1a65d0e4365f0c1988c47cb44665a296aff507fdaf1cdb3bcbcc5b77f.bin","sha256":"d0ee28f1a65d0e4365f0c1988c47cb44665a296aff507fdaf1cdb3bcbcc5b77f","bytes":6509,"sourceSha256":"65b3a1fa1c68bd41032e453fa4de11f3ab65a850b0ff2aadf0e024b1d6e2dfe8","sourceBytes":17790},"vocal":{"file":"payload/vocal.cb427a748889714e67def3f3cb491632e1fc0a0c0ca494978126eddd18276ee9.bin","sha256":"cb427a748889714e67def3f3cb491632e1fc0a0c0ca494978126eddd18276ee9","bytes":3421,"sourceSha256":"532ada8126308a974d0070e75f776238466a4568279a50afbbccddefca7677e8","sourceBytes":12181},"reminders":{"file":"payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","sha256":"af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56","bytes":2010,"sourceSha256":"bc24f2739723b473574cc7e33d0f67bdd7dc1b609b270f76c609131f154e933f","sourceBytes":4316},"singing":{"file":"payload/singing.e265510517e45b743bc3b1e695def68ec47eac2938842bebaee26e1a5ca062be.bin","sha256":"e265510517e45b743bc3b1e695def68ec47eac2938842bebaee26e1a5ca062be","bytes":5232,"sourceSha256":"7729dc58ea803cb53b339625eb0a80ba9cd1fad187981a8faae2a26fddea77a3","sourceBytes":14912},"singingCapture":{"file":"payload/singingCapture.8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3.bin","sha256":"8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3","bytes":2150,"sourceSha256":"f40e88df870ae7e9d6fa18a63056dce42716575f698e67ca362d2718afa0aef0","sourceBytes":6598},"singingView":{"file":"payload/singingView.062039dc1632eb310999b0ce082967c60d0e8b6ad262a0e741b21acd9b7e5616.bin","sha256":"062039dc1632eb310999b0ce082967c60d0e8b6ad262a0e741b21acd9b7e5616","bytes":4019,"sourceSha256":"fec7a1ef72a8e84a5b5426ad404f3e22073e740e3afa1c5103c1028fed8a2692","sourceBytes":11681},"sustain":{"file":"payload/sustain.434943fd382199df82e1e8cc351da0452258b2aecd624a6e275ab026cd0ec334.bin","sha256":"434943fd382199df82e1e8cc351da0452258b2aecd624a6e275ab026cd0ec334","bytes":2663,"sourceSha256":"f0e54c42d4862fc91e8e9f2f48d0c2382ab510a1e9b21356f9ea34bcceeac4ef","sourceBytes":6428},"events":{"file":"payload/events.15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe.bin","sha256":"15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe","bytes":5035,"sourceSha256":"1a49c38f078c6ecdc62de9712871f692c045bc0cca1a1d8828f9af102885389f","sourceBytes":15440},"instruments":{"file":"payload/instruments.63570f3cbd15d05855cdd9921cede619ea4b8c3aec2c62255e6317274ce0c362.bin","sha256":"63570f3cbd15d05855cdd9921cede619ea4b8c3aec2c62255e6317274ce0c362","bytes":3366,"sourceSha256":"cd24f56d2b99a4d85b722044c0f79feea00627680520835980165b8e5063858b","sourceBytes":9377},"presentation":{"file":"payload/presentation.0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984.bin","sha256":"0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984","bytes":2393,"sourceSha256":"012108713be1ce3a362de8440cce58641313d733cbfe540c92cf31bcdde6a9ca","sourceBytes":6447},"production":{"file":"payload/production.0b381392e0d739bdb15768df0fe9ac0b28a163d5ba4f9755dcf49b81f66d2c24.bin","sha256":"0b381392e0d739bdb15768df0fe9ac0b28a163d5ba4f9755dcf49b81f66d2c24","bytes":5734,"sourceSha256":"1f14980a7535583b154d0de422383e9b1665e9db16a9373891355823a1c032c9","sourceBytes":16864},"productionView":{"file":"payload/productionView.ea388c5ade1415183ff1c315ca47f1ac20e542df52bff86ce62b238a091a8689.bin","sha256":"ea388c5ade1415183ff1c315ca47f1ac20e542df52bff86ce62b238a091a8689","bytes":9528,"sourceSha256":"c2ed3a2098d195a3351ff48809555fc966e6352038fabfe86639c9e01e16dec1","sourceBytes":30216},"midiOutput":{"file":"payload/midiOutput.4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531.bin","sha256":"4ee58b1d18e560c2f5a478664496a5842603c5b1c86e99491283d0bea1130531","bytes":2189,"sourceSha256":"de6a14304b51a294f27fb00721b5a4690cbc984c0d57a9a6d5aecffdf4fc1f26","sourceBytes":5837},"timeline":{"file":"payload/timeline.da941fc4511a8e1cd4f578fab32a9e83dc4a6a882fba39d16270cd125f5968a1.bin","sha256":"da941fc4511a8e1cd4f578fab32a9e83dc4a6a882fba39d16270cd125f5968a1","bytes":6438,"sourceSha256":"7591055a7a0ae7688e68cecc367fb1ff306008aa46e89d525dbe0bc00b23be41","sourceBytes":21203},"frontiers":{"file":"payload/frontiers.013b8b1b06e222c367a791cea0b03ff67b17b54fd9b655343367b09fb6f9fda3.bin","sha256":"013b8b1b06e222c367a791cea0b03ff67b17b54fd9b655343367b09fb6f9fda3","bytes":29452,"sourceSha256":"a509276161f6cf07f755908d8052e2022cd7cf813797f97e817840c8544eacd5","sourceBytes":102498},"storage":{"file":"payload/storage.308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff.bin","sha256":"308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff","bytes":12540,"sourceSha256":"4c3351c63bb84d42dc3562a7baba45d8c9691b5d826160036464cf9a2cdf5a39","sourceBytes":44213},"audioKernel":{"file":"payload/audioKernel.536281400076f67a83ac02d65c1c54e14e3a437639a71034f770136b2f66c8cd.bin","sha256":"536281400076f67a83ac02d65c1c54e14e3a437639a71034f770136b2f66c8cd","bytes":11518,"sourceSha256":"5f78728c9d4f41433ccc6f5e6e4bcc39eae3bb7006a1f8203b87ae7612b69199","sourceBytes":35625},"labs":{"file":"payload/labs.a79b58bab7ded2bbd694d45c32352af21c0da48f11b8135fd56e2b607e9966a4.bin","sha256":"a79b58bab7ded2bbd694d45c32352af21c0da48f11b8135fd56e2b607e9966a4","bytes":19713,"sourceSha256":"ba9f3be706b451718febb6fb3d3d9d695ed870c16faec8ed78802bbd20c19fb8","sourceBytes":64433},"probeRenderers":{"file":"payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","sha256":"4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6","bytes":4155,"sourceSha256":"975566b9feaef7fe5afab2974f5992bc2675042c5e0a0b97fbfbdfb1f801967b","sourceBytes":11045},"scoreModel":{"file":"payload/scoreModel.59c47b3e2c84763eacc85baed9b307649f77d1df02532b8ca43f6b3e68921a73.bin","sha256":"59c47b3e2c84763eacc85baed9b307649f77d1df02532b8ca43f6b3e68921a73","bytes":10942,"sourceSha256":"0238e1bd5dfcb198385044de330192fb9ac789db4d0367e708af6ca77082de68","sourceBytes":33927},"scoreFormats":{"file":"payload/scoreFormats.0b3404f3de32d525ff65cf287ef535d05264a012322f6e05181de9c77b6738ab.bin","sha256":"0b3404f3de32d525ff65cf287ef535d05264a012322f6e05181de9c77b6738ab","bytes":6956,"sourceSha256":"5a07120de53b3f98f946f6257c09d55a111e11eca3fbc970dcc0519024a21381","sourceBytes":19667},"scoreImport":{"file":"payload/scoreImport.5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380.bin","sha256":"5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380","bytes":3347,"sourceSha256":"9e7690dfca23f6e007a8e95a7cbb8dc981988eb4d5ab56571a4b21e1ef7e8707","sourceBytes":7867},"scoreOral":{"file":"payload/scoreOral.71d3bfe33f65ff14285a0a7c3562268e7175053f0067422ac5263fafb369b9e9.bin","sha256":"71d3bfe33f65ff14285a0a7c3562268e7175053f0067422ac5263fafb369b9e9","bytes":13419,"sourceSha256":"ecb325611f2dff953f3cf96e8bf8a929be4fd73ea75f6354d6d59e88208a1bb8","sourceBytes":41272},"scorePlayer":{"file":"payload/scorePlayer.99d890c463499edc8d7c0953a7d77c4e7132d494f674d45233de288ac5ca8b21.bin","sha256":"99d890c463499edc8d7c0953a7d77c4e7132d494f674d45233de288ac5ca8b21","bytes":10020,"sourceSha256":"108fd8cbacadd72785466a1df72777b1a8f1112c5e942fea8a457e79c651e003","sourceBytes":30521},"scoreView":{"file":"payload/scoreView.fd97e7a7519941362b1321c03dbb45212ac87b2c7a7a9b49112f4341055e6f1d.bin","sha256":"fd97e7a7519941362b1321c03dbb45212ac87b2c7a7a9b49112f4341055e6f1d","bytes":12789,"sourceSha256":"cab39e66dca991ce0c8b2b1ca76fbbf0f02b3ba888c39a156d3b9e863265f78f","sourceBytes":41826}};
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
