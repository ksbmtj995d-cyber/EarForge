'use strict';
(async()=>{
try{
const RELEASE_SHA='0fa92ec50c0b160a4733cb72fbabc893e5343be427e58676eea3d3b57f174749';
const modules={"catalog":{"file":"payload/catalog.14732c0dc9c72b37e6d94a45ca4585a98029d33bad6a8f8e5ec5887fac96abaa.bin","sha256":"14732c0dc9c72b37e6d94a45ca4585a98029d33bad6a8f8e5ec5887fac96abaa","bytes":36515,"sourceSha256":"8511e6c6c65fd8c87a3b9b32520b206a4ebef5774403beefe38d50c865b1a099","sourceBytes":157222},"learning":{"file":"payload/learning.4f12b95b6327aa407e6f16713f27ad5c4a8359442e67e19c53a4343136a1edab.bin","sha256":"4f12b95b6327aa407e6f16713f27ad5c4a8359442e67e19c53a4343136a1edab","bytes":43386,"sourceSha256":"540fc6283eb8620fc21727990f11c6f95ead8b0234f4a825a37d5611ef82966e","sourceBytes":155442},"questions":{"file":"payload/questions.f691ef8f6f2513a6df6649fafaa229986409346a0f28d625337c022baaed92ec.bin","sha256":"f691ef8f6f2513a6df6649fafaa229986409346a0f28d625337c022baaed92ec","bytes":68932,"sourceSha256":"b2faea1c32bc1742a500eb7267fbd147dfd00335ac62e0e85ca57a4f84e3ae8b","sourceBytes":246975},"audioProduction":{"file":"payload/audioProduction.d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b.bin","sha256":"d32ec5cf7df46f3db2d4214ad05b14bef547e72f81babba21ae754e24360a47b","bytes":1918,"sourceSha256":"112736d4efefc49c33281f2b941fb5ba664a193143f63c7e5f1e1e2b574cd2a9","sourceBytes":4685},"audio":{"file":"payload/audio.1d30aa8f9e9fd9109adad211162e4bade3237829e57137b2f82a3936e6b27682.bin","sha256":"1d30aa8f9e9fd9109adad211162e4bade3237829e57137b2f82a3936e6b27682","bytes":17875,"sourceSha256":"2bcd0e165cc0e72afebb10c74a3c5f682d0374ddb5929e1c466040d3de80cb6b","sourceBytes":72171},"app":{"file":"payload/app.16e41d7f1b02e782adf6f928247b3a4a4cd497cc53296fc584aea139ab1abe75.bin","sha256":"16e41d7f1b02e782adf6f928247b3a4a4cd497cc53296fc584aea139ab1abe75","bytes":81430,"sourceSha256":"f52acb201fca76f99bbca7b338de8b4090c26ea80e4838b34509fb6c3c80f768","sourceBytes":283056},"push":{"file":"payload/push.b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4.bin","sha256":"b256f9f40ed903d61dd7c1870e921b89d609a87678043840348c4dbef741d7b4","bytes":4250,"sourceSha256":"7c959b9195d1b090933c167ef7e21cf88de4393aad71d32e9da849b70b9a3c5b","sourceBytes":15211},"rhythmSession":{"file":"payload/rhythmSession.23ea48d7596b08dddf9ec676902f4ceb4de84424ee64dc56afea92e4c63e70e0.bin","sha256":"23ea48d7596b08dddf9ec676902f4ceb4de84424ee64dc56afea92e4c63e70e0","bytes":3917,"sourceSha256":"23f7ab52bd284bc60f8566998154d74a5969586048e955c4f86b55e8af2a0d84","sourceBytes":13517},"accompanimentView":{"file":"payload/accompanimentView.f13e26e5bcf8ef2ab95326173e96738a4ae23bbcc4ff4bf7e721ef495fcc0f4a.bin","sha256":"f13e26e5bcf8ef2ab95326173e96738a4ae23bbcc4ff4bf7e721ef495fcc0f4a","bytes":6191,"sourceSha256":"527e9d078f160852f40d6e0044dea3a9a922a7bab2923d73c67ff450528764f8","sourceBytes":16902},"vocal":{"file":"payload/vocal.cb427a748889714e67def3f3cb491632e1fc0a0c0ca494978126eddd18276ee9.bin","sha256":"cb427a748889714e67def3f3cb491632e1fc0a0c0ca494978126eddd18276ee9","bytes":3421,"sourceSha256":"532ada8126308a974d0070e75f776238466a4568279a50afbbccddefca7677e8","sourceBytes":12181},"reminders":{"file":"payload/reminders.af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56.bin","sha256":"af44b703127dd341ede26d74673f43be1bdbfc61d7faab8c5fd3bb8e15022e56","bytes":2010,"sourceSha256":"bc24f2739723b473574cc7e33d0f67bdd7dc1b609b270f76c609131f154e933f","sourceBytes":4316},"singing":{"file":"payload/singing.58c0233d09e4a8d8bd41b58712bb8ab7f34fb51ed008a8452dc28c9db7e457bc.bin","sha256":"58c0233d09e4a8d8bd41b58712bb8ab7f34fb51ed008a8452dc28c9db7e457bc","bytes":3947,"sourceSha256":"a3c254cf1a01acc64e70dcbf320de0f8f210500fbc23af0e6597ecd5c3c6137a","sourceBytes":10851},"singingCapture":{"file":"payload/singingCapture.8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3.bin","sha256":"8ee2575b747c7dd30177d93aafabd0f62d9653dcbdf8ca8c99d79f9c6b6015e3","bytes":2150,"sourceSha256":"f40e88df870ae7e9d6fa18a63056dce42716575f698e67ca362d2718afa0aef0","sourceBytes":6598},"singingView":{"file":"payload/singingView.ab8ac973adf3e769728e66374ba947cf94ad1800a54bf6f7e3998e9899fbead6.bin","sha256":"ab8ac973adf3e769728e66374ba947cf94ad1800a54bf6f7e3998e9899fbead6","bytes":3731,"sourceSha256":"9fd3801a1daa57f001c583473ce2caeeb3c09317365a6621837e1d1d999bcc3d","sourceBytes":10910},"sustain":{"file":"payload/sustain.434943fd382199df82e1e8cc351da0452258b2aecd624a6e275ab026cd0ec334.bin","sha256":"434943fd382199df82e1e8cc351da0452258b2aecd624a6e275ab026cd0ec334","bytes":2663,"sourceSha256":"f0e54c42d4862fc91e8e9f2f48d0c2382ab510a1e9b21356f9ea34bcceeac4ef","sourceBytes":6428},"events":{"file":"payload/events.15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe.bin","sha256":"15fddfc82ca4dedf822e4bcfff34c5d4e8ad798314b858989aa31df2552a1ffe","bytes":5035,"sourceSha256":"1a49c38f078c6ecdc62de9712871f692c045bc0cca1a1d8828f9af102885389f","sourceBytes":15440},"instruments":{"file":"payload/instruments.63570f3cbd15d05855cdd9921cede619ea4b8c3aec2c62255e6317274ce0c362.bin","sha256":"63570f3cbd15d05855cdd9921cede619ea4b8c3aec2c62255e6317274ce0c362","bytes":3366,"sourceSha256":"cd24f56d2b99a4d85b722044c0f79feea00627680520835980165b8e5063858b","sourceBytes":9377},"presentation":{"file":"payload/presentation.0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984.bin","sha256":"0ad6bed3259f35ae28ecb5eb9cff7a7503387a7108f3f09ea065c23b5dbfb984","bytes":2393,"sourceSha256":"012108713be1ce3a362de8440cce58641313d733cbfe540c92cf31bcdde6a9ca","sourceBytes":6447},"production":{"file":"payload/production.98441604c1b706ddaa79bc77d422f1ee5d28676899a2a6fb3c45ef01cfb296bb.bin","sha256":"98441604c1b706ddaa79bc77d422f1ee5d28676899a2a6fb3c45ef01cfb296bb","bytes":3395,"sourceSha256":"8617eca668a54336bafeb2712fe6e78dfd6963af068f1f02fd65b212fe9c425c","sourceBytes":8383},"productionView":{"file":"payload/productionView.2d1b2ffdf585572340f23a91873a8102f4f7663ba26f32c408a29189389404ed.bin","sha256":"2d1b2ffdf585572340f23a91873a8102f4f7663ba26f32c408a29189389404ed","bytes":7208,"sourceSha256":"86232a6f1ee0c9f49871083ede629f0f1abb8c3377497aea405194b94a74bab4","sourceBytes":21858},"midiOutput":{"file":"payload/midiOutput.fd4b64154745e44c2dca03e584285376d2dec867295c04a76f9bc6baeb82cd48.bin","sha256":"fd4b64154745e44c2dca03e584285376d2dec867295c04a76f9bc6baeb82cd48","bytes":2246,"sourceSha256":"120cc8385855144a84ed7d77fbea1afeaac3b79989bb07d5621efe012398ffe4","sourceBytes":6065},"timeline":{"file":"payload/timeline.9b75a19d887bcb0251d6b0787144f38a27f8fd0e20a09c1baea6d71332f4aee9.bin","sha256":"9b75a19d887bcb0251d6b0787144f38a27f8fd0e20a09c1baea6d71332f4aee9","bytes":6453,"sourceSha256":"a69d95820797651b955df528d9d1ad7c3476b249556e6bc536a809067a2ffeaa","sourceBytes":21369},"frontiers":{"file":"payload/frontiers.ac7cbfe4cbe2116608adac9914ffb20c7f159eaac745985e0c9bbba40bb5c649.bin","sha256":"ac7cbfe4cbe2116608adac9914ffb20c7f159eaac745985e0c9bbba40bb5c649","bytes":21140,"sourceSha256":"c4112c082d52d749fb53c6334b807175f559ba26e80e3638ccf7b494b5300efa","sourceBytes":78448},"storage":{"file":"payload/storage.308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff.bin","sha256":"308fcd335e2b0594b6796bcad27b63836eb77ab3d1e5f2f34ecc515bc1c771ff","bytes":12540,"sourceSha256":"4c3351c63bb84d42dc3562a7baba45d8c9691b5d826160036464cf9a2cdf5a39","sourceBytes":44213},"audioKernel":{"file":"payload/audioKernel.536281400076f67a83ac02d65c1c54e14e3a437639a71034f770136b2f66c8cd.bin","sha256":"536281400076f67a83ac02d65c1c54e14e3a437639a71034f770136b2f66c8cd","bytes":11518,"sourceSha256":"5f78728c9d4f41433ccc6f5e6e4bcc39eae3bb7006a1f8203b87ae7612b69199","sourceBytes":35625},"labs":{"file":"payload/labs.59eaedf3922725cac6f70ed31de4b3bd90f0f220c5edc553043f0cf69a7878fd.bin","sha256":"59eaedf3922725cac6f70ed31de4b3bd90f0f220c5edc553043f0cf69a7878fd","bytes":15157,"sourceSha256":"2d08142b75a43b640cf69986b82e131e26d6e8fc699c31b08d0d4c679a104003","sourceBytes":50638},"probeRenderers":{"file":"payload/probeRenderers.4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6.bin","sha256":"4ab650d4a8a020fad00deb9082ac175014690d07e060791cd56b67154065e6a6","bytes":4155,"sourceSha256":"975566b9feaef7fe5afab2974f5992bc2675042c5e0a0b97fbfbdfb1f801967b","sourceBytes":11045},"scoreModel":{"file":"payload/scoreModel.59c47b3e2c84763eacc85baed9b307649f77d1df02532b8ca43f6b3e68921a73.bin","sha256":"59c47b3e2c84763eacc85baed9b307649f77d1df02532b8ca43f6b3e68921a73","bytes":10942,"sourceSha256":"0238e1bd5dfcb198385044de330192fb9ac789db4d0367e708af6ca77082de68","sourceBytes":33927},"scoreFormats":{"file":"payload/scoreFormats.0b3404f3de32d525ff65cf287ef535d05264a012322f6e05181de9c77b6738ab.bin","sha256":"0b3404f3de32d525ff65cf287ef535d05264a012322f6e05181de9c77b6738ab","bytes":6956,"sourceSha256":"5a07120de53b3f98f946f6257c09d55a111e11eca3fbc970dcc0519024a21381","sourceBytes":19667},"scoreImport":{"file":"payload/scoreImport.5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380.bin","sha256":"5b921f55fb019d168eb685d705b386daaa62d7acb74591919eae59209f3cf380","bytes":3347,"sourceSha256":"9e7690dfca23f6e007a8e95a7cbb8dc981988eb4d5ab56571a4b21e1ef7e8707","sourceBytes":7867},"scoreOral":{"file":"payload/scoreOral.71d3bfe33f65ff14285a0a7c3562268e7175053f0067422ac5263fafb369b9e9.bin","sha256":"71d3bfe33f65ff14285a0a7c3562268e7175053f0067422ac5263fafb369b9e9","bytes":13419,"sourceSha256":"ecb325611f2dff953f3cf96e8bf8a929be4fd73ea75f6354d6d59e88208a1bb8","sourceBytes":41272},"scorePlayer":{"file":"payload/scorePlayer.37061c469fb6b6ded711177ed2ad9816fce873996cbb82362fe26a4f37e9e723.bin","sha256":"37061c469fb6b6ded711177ed2ad9816fce873996cbb82362fe26a4f37e9e723","bytes":9164,"sourceSha256":"fa73dd197d1fdf5498cd48d7d3f4de4e24c327666ce03ecc4bd474a9451c0d6f","sourceBytes":27880},"scoreView":{"file":"payload/scoreView.c6415ab124c4c8eec8f324890bc9d163f2860c6fe440b5c832aa3cea1bba510b.bin","sha256":"c6415ab124c4c8eec8f324890bc9d163f2860c6fe440b5c832aa3cea1bba510b","bytes":10988,"sourceSha256":"a79f3c7ee264c3f71456c79bf4485d27fb6437b3ffdbed65c15c8d2332c82ced","sourceBytes":34901}};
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
