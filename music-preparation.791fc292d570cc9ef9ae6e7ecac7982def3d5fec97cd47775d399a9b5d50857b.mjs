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
const {verifiedText}=createBinaryVerifier();
const payload={"singing":{"file":"payload/singing.faba2bea765ef283a3cc325a108487d9545c9e78511de48e205f68a0fe77c351.bin","sha256":"faba2bea765ef283a3cc325a108487d9545c9e78511de48e205f68a0fe77c351","bytes":8664,"sourceSha256":"0e9f4df76c30a7f19a580a62b6a6f660475a5fe0b734316828ff5a63c4a206c0","sourceBytes":26625},"frontiers":{"file":"payload/frontiers.12695dd94cf6667af37ca6d83c6f9ca0b52a0343c9e565782f9ef126898466ef.bin","sha256":"12695dd94cf6667af37ca6d83c6f9ca0b52a0343c9e565782f9ef126898466ef","bytes":29616,"sourceSha256":"ce9b1a05e31d1206e8ac85e3f13eb66f2547cd950338219c1cb401b40404fd5d","sourceBytes":103354},"catalog":{"file":"payload/catalog.f9b6cb8a9f3c92811fd07e91a7e3dcba2b5accc872090c67868dbb22a3268972.bin","sha256":"f9b6cb8a9f3c92811fd07e91a7e3dcba2b5accc872090c67868dbb22a3268972","bytes":38766,"sourceSha256":"d632744989675d839adf8b7917340da097b46ae5a7688e76aabff51546c831cc","sourceBytes":165723},"learning":{"file":"payload/learning.8dc91ea54d5a31c8d2acc7d336c589b62662044f9217f1b34ea5afb56464da6a.bin","sha256":"8dc91ea54d5a31c8d2acc7d336c589b62662044f9217f1b34ea5afb56464da6a","bytes":52484,"sourceSha256":"7f19d8a792e07c6a7ee8e75a580ee50b861fa5bb0ce8c1f847df090c33d5c1f8","sourceBytes":186962},"storage":{"file":"payload/storage.d873f3d98875ccea763fa2bd9ada26b829103b9bf69e24c7452b45266d832096.bin","sha256":"d873f3d98875ccea763fa2bd9ada26b829103b9bf69e24c7452b45266d832096","bytes":12479,"sourceSha256":"c42a2b84ee2f7e1d7300bd50f5889d62dc3ee96403fe5e3f7b1169e88c7e5f02","sourceBytes":44503},"instruments":{"file":"payload/instruments.48920b63efe11e84b962bdc3b99bcf8f0d4471b0df2ac38e2d87dd7e48a9f76a.bin","sha256":"48920b63efe11e84b962bdc3b99bcf8f0d4471b0df2ac38e2d87dd7e48a9f76a","bytes":18846,"sourceSha256":"2a49d87872171c0ca4bbbc173fe66652156cdf760eb66459e329bc3db2a568d0","sourceBytes":106460},"instrumentExpressionData":{"file":"payload/instrumentExpressionData.821d57d0c14d84b227fd15567ecf7026e2396166c5912ed7543a5ba90def0f3a.bin","sha256":"821d57d0c14d84b227fd15567ecf7026e2396166c5912ed7543a5ba90def0f3a","bytes":3725,"sourceSha256":"d6897f69de17792d625cbe990d0dbd121d9c148a2f35bf05cd221d1cff784314","sourceBytes":21917},"instrumentExpression":{"file":"payload/instrumentExpression.da54a89e1a9a787cb4a74e80e7bd920d7200cd1c033b8e470466c78cec4374c9.bin","sha256":"da54a89e1a9a787cb4a74e80e7bd920d7200cd1c033b8e470466c78cec4374c9","bytes":27255,"sourceSha256":"a21c023cab87f2f361dc1bf05bff1e2fcb7b351a826e8393067befa2d30bd76b","sourceBytes":126167},"compositionGraph":{"file":"payload/compositionGraph.8693c84f4217bc8af591df1dc82186e9b63b4a7d353a463bb0c8e1c569990c45.bin","sha256":"8693c84f4217bc8af591df1dc82186e9b63b4a7d353a463bb0c8e1c569990c45","bytes":1072,"sourceSha256":"06a9c55bdf84de766a17d482631ef8d363eb7b53119f38d0753ed668c1438dab","sourceBytes":2614},"percussionGraphData":{"file":"payload/percussionGraphData.b1f96b6e4644bcec658990e6392d885a3cfc6fda17285fe1a8d6dc68c1d95123.bin","sha256":"b1f96b6e4644bcec658990e6392d885a3cfc6fda17285fe1a8d6dc68c1d95123","bytes":1629,"sourceSha256":"87b0a23105c32b87033371e0218bf510de904663d1cfd56ec80d689a79153fce","sourceBytes":3915},"percussionGraph":{"file":"payload/percussionGraph.1599620f92a35d4c425dbc7bd76dcc74f2752f69967e61aeee5a8e598b87afc8.bin","sha256":"1599620f92a35d4c425dbc7bd76dcc74f2752f69967e61aeee5a8e598b87afc8","bytes":1950,"sourceSha256":"d8e002c133633c71c2a45bb750ed1ab07708c71d536a93ecd97644fc3617296b","sourceBytes":5101},"audioProduction":{"file":"payload/audioProduction.14bfe7123c8958cf2a936e535a8d7e19d3a6fc9c5cb47e905e3f523e6de6ae56.bin","sha256":"14bfe7123c8958cf2a936e535a8d7e19d3a6fc9c5cb47e905e3f523e6de6ae56","bytes":18337,"sourceSha256":"f07d9a1957723bcbbc380609e3f64cf2b3c78174c12469ac469c1fd3cdb72f11","sourceBytes":69250},"vocalPerformance":{"file":"payload/vocalPerformance.244af49077357f576d1f0da5d2e2cb1c83f5eb330ee54870a390b01450a85c49.bin","sha256":"244af49077357f576d1f0da5d2e2cb1c83f5eb330ee54870a390b01450a85c49","bytes":446,"sourceSha256":"7c91ab50d7e98a8a5c34fae4e6696c52711af2067846e236b4ee82138e6ec6b2","sourceBytes":788},"sectionPerformance":{"file":"payload/sectionPerformance.0469fdd29c60e6e6598b1df6b13d9a223a744fed10db8b1e91974d7bb1335a51.bin","sha256":"0469fdd29c60e6e6598b1df6b13d9a223a744fed10db8b1e91974d7bb1335a51","bytes":1024,"sourceSha256":"1d8a46d27ecbd37ffafa370af6a115351625a0325dc849c553f2b262196b2a06","sourceBytes":3299},"stylePerformance":{"file":"payload/stylePerformance.24c2b7ae68db85f46302f74eb268cb70ce6dc0e66752f02298d4561813cb95e1.bin","sha256":"24c2b7ae68db85f46302f74eb268cb70ce6dc0e66752f02298d4561813cb95e1","bytes":16198,"sourceSha256":"09c53bb61a3adc66feaa48bc5993f04bee3209569b6c357c820e33f3cf7d7047","sourceBytes":57023},"harmonyStatistics":{"file":"payload/harmonyStatistics.ae07e9787a97c99d6cc58d1b3edcec8ff3a60f57795fa1020dd74f574de842b5.bin","sha256":"ae07e9787a97c99d6cc58d1b3edcec8ff3a60f57795fa1020dd74f574de842b5","bytes":10026,"sourceSha256":"800dc97e9756c22700e9b51942fa6630dd4ed982852f95b6bf5312ce2834bc09","sourceBytes":30602},"questions":{"file":"payload/questions.43b6472e4623cb383250e870052b26568a19cae44b5165cea8c32307efaab590.bin","sha256":"43b6472e4623cb383250e870052b26568a19cae44b5165cea8c32307efaab590","bytes":185336,"sourceSha256":"007e250f64283ff2580c157ece92f1c8a76136a9284a89c7e60431befd3a707c","sourceBytes":644046},"events":{"file":"payload/events.94fd876a821ced70c159a8886c0fd8d4e9ef67392b6fcad1aad1844a0f1614eb.bin","sha256":"94fd876a821ced70c159a8886c0fd8d4e9ef67392b6fcad1aad1844a0f1614eb","bytes":30927,"sourceSha256":"73ecb88cd3bdc3616ce709f9e89e0f1548abbce00564bee1f1a92e49069e595b","sourceBytes":108186},"presentation":{"file":"payload/presentation.d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd.bin","sha256":"d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd","bytes":2476,"sourceSha256":"1aaa5b4e9814a7bcd2526cf191c08eb49772c7af0e59b8278cb14f7391b3e794","sourceBytes":6704},"audioKernel":{"file":"payload/audioKernel.e664d022ab5089fcec5deff5d4fee4c3a8cbe5c999536ee1e2bbe51e929b64c6.bin","sha256":"e664d022ab5089fcec5deff5d4fee4c3a8cbe5c999536ee1e2bbe51e929b64c6","bytes":54536,"sourceSha256":"edcf8964527051b25b5850c5c5a31f10e4717c427812b0ff486a049d2f7f0dc1","sourceBytes":175055},"timeline":{"file":"payload/timeline.cac67c8fe83308e9d20c4c66ff891a409a7dbeb193327884c8022c1800d2f483.bin","sha256":"cac67c8fe83308e9d20c4c66ff891a409a7dbeb193327884c8022c1800d2f483","bytes":16707,"sourceSha256":"8d27866563b28ae608f7295f3de78779b9b3394e8dec18b058e005ec8ce34656","sourceBytes":61992},"controlCoordinates":{"file":"payload/controlCoordinates.266dc6bac0308809afc0ed965f2c04d4e539a143d9d6088af47a9eede3f05401.bin","sha256":"266dc6bac0308809afc0ed965f2c04d4e539a143d9d6088af47a9eede3f05401","bytes":1236,"sourceSha256":"3971f125a9a78cf071c3cdec5568b1d1ba099e6379bd8dd2a94f0ace35c2ef2f","sourceBytes":3079},"canonicalControl":{"file":"payload/canonicalControl.2ec47551b7212d1c4ae0ee12e7a706132a2731a0dba616cc4d80355e6a929d5a.bin","sha256":"2ec47551b7212d1c4ae0ee12e7a706132a2731a0dba616cc4d80355e6a929d5a","bytes":5835,"sourceSha256":"253f37cd4699318fd214a062365626d05fd1e4cc085ee62f875390d770761006","sourceBytes":19592},"sustain":{"file":"payload/sustain.0b475dc329d5507ea5a8b8118f30682aca6374e1aa4c963f2821cbc49e67555c.bin","sha256":"0b475dc329d5507ea5a8b8118f30682aca6374e1aa4c963f2821cbc49e67555c","bytes":24900,"sourceSha256":"626bd0d1b92481775905521b4950c7320f406873b7a16f2f480b59b9ba0ef9ce","sourceBytes":85940},"audio":{"file":"payload/audio.6da350663c877c682b7eb047328bd70c36ec4fe9ea8ad3ba2757012f836481c4.bin","sha256":"6da350663c877c682b7eb047328bd70c36ec4fe9ea8ad3ba2757012f836481c4","bytes":46362,"sourceSha256":"4d3baacb272be7ff702799fec8656de9342ffd7e9f13e24d1b6dc4e6aba0d1a1","sourceBytes":182166},"scoreModel":{"file":"payload/scoreModel.b6a730a065cb647a5fce9cfdbb310502424bf0ff0b8641f647bf00df9018307f.bin","sha256":"b6a730a065cb647a5fce9cfdbb310502424bf0ff0b8641f647bf00df9018307f","bytes":47500,"sourceSha256":"bf4a5683139a015b9c257a8bddcaf3723bedd17849cdc08d3a1d7e3c87d9c29d","sourceBytes":176805},"scoreFormats":{"file":"payload/scoreFormats.d1afdd1ab096389e46cc6fca7041ffb57cfadd45eff79a63e4e2d076aacbe31c.bin","sha256":"d1afdd1ab096389e46cc6fca7041ffb57cfadd45eff79a63e4e2d076aacbe31c","bytes":13287,"sourceSha256":"b0955564400faf0b3a3296b7f590eed4ea043ac68b86b817048d4a1d5d55f83d","sourceBytes":41742},"scorePlayer":{"file":"payload/scorePlayer.9c2ef3112da31db637784a47b558fddd9f87ceca9898223cf29408ba9bfa8766.bin","sha256":"9c2ef3112da31db637784a47b558fddd9f87ceca9898223cf29408ba9bfa8766","bytes":118944,"sourceSha256":"f2e9a2bfdf085f93c9e86cff0ad358f1c2112f4058d291aec38ecb19f56250de","sourceBytes":444870}};
function musicWire(){
const codec=globalThis.EarForgeMusicEvents?.Preparation?.pressureWire;
if(typeof codec!=='function')throw Error('Codec de préparation indisponible.');
return codec();
}
let receive,send,operation,opened,phase='idle';
async function openPreparation(){
const modules=Object.entries(payload);
async function verifyBatch(first){
try{
const batch=await Promise.all(modules.slice(first,first+5).map(([name,item])=>verifiedText(item,name)));
return {ok:true,batch};
}catch(error){return {ok:false,error};}
}
let pending=verifyBatch(0);
for(let first=0;first<modules.length;first+=5){
const current=await pending;
if(!current.ok)throw current.error;
pending=first+5<modules.length?verifyBatch(first+5):null;
const batch=current.batch;
for(const code of batch){
const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
try{await import(url);}finally{URL.revokeObjectURL(url);}
}
}
if(typeof globalThis.EarForgeScorePlayer?.prepareScoreDesksAsync!=='function'||
typeof globalThis.EarForgeAudioProduction?.restoreCompositionMixAsync!=='function'||
typeof globalThis.EarForgeTimeline?.compileAsync!=='function')throw Error('Calculateur musical incomplet.');
}
async function calculate({args,settings}){
const Production=globalThis.EarForgeAudioProduction;
const Score=globalThis.EarForgeScorePlayer;
const Timeline=globalThis.EarForgeTimeline;
switch(operation){
case 'prepareComposition':return Production.prepareCompositionAsync(args[0],settings);
case 'recordCompositionMix':return Production.recordCompositionMixAsync(args[0],settings);
case 'restoreCompositionMix':return Production.restoreCompositionMixAsync(args[0],args[1],settings);
case 'prepareMix':return Production.prepareMixAsync(args[0],settings);
case 'recordMix':return Production.recordMixAsync(args[0],settings);
case 'restoreMix':return Production.restoreMixAsync(args[0],args[1],settings);
case 'compileTimeline':return Timeline.compileAsync(args[0],settings);
case 'compileScore':return Score.compileAsync(args[0],settings);
case 'scoreHarmony':return Score.fullScoreHarmony(args[0],{...settings,questions:globalThis.EarForgeQuestions});
case 'projectMix':return Production.recordMixAsync(await Score.compileAsync(args[0],{}),{});
case 'scoreDesks':return Score.prepareScoreDesksAsync(args[0],args[1],settings);
case 'scoreSnapshot':return Score.prepareScoreSnapshotAsync(args[0],settings);
default:throw Error('Opération musicale inconnue.');
}
}
function respond(){
const packet=send();
if(packet.done){phase='idle';send=null;receive=null;operation=null;}
postMessage({type:'answer',...packet});
}
self.onmessage=async({data})=>{
try{
if(phase==='idle'&&data.type==='open'){
operation=data.action;phase='opening';
try{await (opened??=openPreparation());}catch{phase='closed';postMessage({type:'unavailable'});return;}
receive=musicWire().receiver();phase='receiving';postMessage({type:'ready'});return;
}
if(phase==='receiving'&&data.type==='data'){
const input=receive(data);
if(!data.done){postMessage({type:'next'});return;}
receive=null;phase='working';
const value=await calculate(input),same=!!input.args[0]&&value===input.args[0];
send=musicWire().sender({same,value:same?undefined:value});phase='sending';respond();return;
}
if(phase==='sending'&&data.type==='next'){respond();return;}
throw Error('Message de préparation inattendu.');
}catch(error){
phase='closed';const extra={};
for(const name of Object.keys(error))if(typeof error[name]!=='function')extra[name]=error[name];
try{postMessage({type:'failure',error:{name:error.name,message:error.message,extra}});}
catch{postMessage({type:'failure',error:{name:error.name,message:error.message,extra:{code:error.code}}});}
}
};
