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
const payload={"singing":{"file":"payload/singing.faba2bea765ef283a3cc325a108487d9545c9e78511de48e205f68a0fe77c351.bin","sha256":"faba2bea765ef283a3cc325a108487d9545c9e78511de48e205f68a0fe77c351","bytes":8664,"sourceSha256":"0e9f4df76c30a7f19a580a62b6a6f660475a5fe0b734316828ff5a63c4a206c0","sourceBytes":26625},"frontiers":{"file":"payload/frontiers.12695dd94cf6667af37ca6d83c6f9ca0b52a0343c9e565782f9ef126898466ef.bin","sha256":"12695dd94cf6667af37ca6d83c6f9ca0b52a0343c9e565782f9ef126898466ef","bytes":29616,"sourceSha256":"ce9b1a05e31d1206e8ac85e3f13eb66f2547cd950338219c1cb401b40404fd5d","sourceBytes":103354},"catalog":{"file":"payload/catalog.b34f779fdf45848e1deaa9a36ce2fb3ae673c72a5fc5cdec19530b805a047651.bin","sha256":"b34f779fdf45848e1deaa9a36ce2fb3ae673c72a5fc5cdec19530b805a047651","bytes":49755,"sourceSha256":"feb7013b9d2a93fc695f2ff93f02147d8d19df61c860b9110178f2a5b34cd778","sourceBytes":225295},"learning":{"file":"payload/learning.8dc91ea54d5a31c8d2acc7d336c589b62662044f9217f1b34ea5afb56464da6a.bin","sha256":"8dc91ea54d5a31c8d2acc7d336c589b62662044f9217f1b34ea5afb56464da6a","bytes":52484,"sourceSha256":"7f19d8a792e07c6a7ee8e75a580ee50b861fa5bb0ce8c1f847df090c33d5c1f8","sourceBytes":186962},"storage":{"file":"payload/storage.d873f3d98875ccea763fa2bd9ada26b829103b9bf69e24c7452b45266d832096.bin","sha256":"d873f3d98875ccea763fa2bd9ada26b829103b9bf69e24c7452b45266d832096","bytes":12479,"sourceSha256":"c42a2b84ee2f7e1d7300bd50f5889d62dc3ee96403fe5e3f7b1169e88c7e5f02","sourceBytes":44503},"instruments":{"file":"payload/instruments.18d7bfe1a8d903952a720c94ba0f67c0b24ee72b982ee8f54cd7124ea8d1118f.bin","sha256":"18d7bfe1a8d903952a720c94ba0f67c0b24ee72b982ee8f54cd7124ea8d1118f","bytes":19060,"sourceSha256":"cfb6d2308f2454001c25a26486daa75dcb8d35c9d0792ca7ad67b0cb15058b84","sourceBytes":107434},"instrumentExpressionData":{"file":"payload/instrumentExpressionData.82c5f15cc5387e70108e29ee452cc019d0421ef72f61a728771f4258b9980dc5.bin","sha256":"82c5f15cc5387e70108e29ee452cc019d0421ef72f61a728771f4258b9980dc5","bytes":3473,"sourceSha256":"999f22579059e5836c060817fe042658c7637b40a17c94c2c9622a805f4038eb","sourceBytes":21472},"instrumentExpression":{"file":"payload/instrumentExpression.71a218c207980ef73ccf00aa79e02c972305a0104427d97222a96d83e4c1fb46.bin","sha256":"71a218c207980ef73ccf00aa79e02c972305a0104427d97222a96d83e4c1fb46","bytes":27527,"sourceSha256":"189ca629ebca65c495f2ffc956b4b8c5156409e50ff608a1677a4e4174028bde","sourceBytes":127955},"compositionGraph":{"file":"payload/compositionGraph.8693c84f4217bc8af591df1dc82186e9b63b4a7d353a463bb0c8e1c569990c45.bin","sha256":"8693c84f4217bc8af591df1dc82186e9b63b4a7d353a463bb0c8e1c569990c45","bytes":1072,"sourceSha256":"06a9c55bdf84de766a17d482631ef8d363eb7b53119f38d0753ed668c1438dab","sourceBytes":2614},"percussionGraphData":{"file":"payload/percussionGraphData.b1f96b6e4644bcec658990e6392d885a3cfc6fda17285fe1a8d6dc68c1d95123.bin","sha256":"b1f96b6e4644bcec658990e6392d885a3cfc6fda17285fe1a8d6dc68c1d95123","bytes":1629,"sourceSha256":"87b0a23105c32b87033371e0218bf510de904663d1cfd56ec80d689a79153fce","sourceBytes":3915},"percussionGraph":{"file":"payload/percussionGraph.1599620f92a35d4c425dbc7bd76dcc74f2752f69967e61aeee5a8e598b87afc8.bin","sha256":"1599620f92a35d4c425dbc7bd76dcc74f2752f69967e61aeee5a8e598b87afc8","bytes":1950,"sourceSha256":"d8e002c133633c71c2a45bb750ed1ab07708c71d536a93ecd97644fc3617296b","sourceBytes":5101},"audioProduction":{"file":"payload/audioProduction.6a1fc471373aec574f57881a7077542702c34de0d6318026b558cf416ee463be.bin","sha256":"6a1fc471373aec574f57881a7077542702c34de0d6318026b558cf416ee463be","bytes":18381,"sourceSha256":"0467a4cead23586012a79359dcdb4fd126fe1a0dc42fa9543bd2a983a1739ac5","sourceBytes":69460},"vocalPerformance":{"file":"payload/vocalPerformance.244af49077357f576d1f0da5d2e2cb1c83f5eb330ee54870a390b01450a85c49.bin","sha256":"244af49077357f576d1f0da5d2e2cb1c83f5eb330ee54870a390b01450a85c49","bytes":446,"sourceSha256":"7c91ab50d7e98a8a5c34fae4e6696c52711af2067846e236b4ee82138e6ec6b2","sourceBytes":788},"sectionPerformance":{"file":"payload/sectionPerformance.0469fdd29c60e6e6598b1df6b13d9a223a744fed10db8b1e91974d7bb1335a51.bin","sha256":"0469fdd29c60e6e6598b1df6b13d9a223a744fed10db8b1e91974d7bb1335a51","bytes":1024,"sourceSha256":"1d8a46d27ecbd37ffafa370af6a115351625a0325dc849c553f2b262196b2a06","sourceBytes":3299},"stylePerformance":{"file":"payload/stylePerformance.24c2b7ae68db85f46302f74eb268cb70ce6dc0e66752f02298d4561813cb95e1.bin","sha256":"24c2b7ae68db85f46302f74eb268cb70ce6dc0e66752f02298d4561813cb95e1","bytes":16198,"sourceSha256":"09c53bb61a3adc66feaa48bc5993f04bee3209569b6c357c820e33f3cf7d7047","sourceBytes":57023},"harmonyStatistics":{"file":"payload/harmonyStatistics.ae07e9787a97c99d6cc58d1b3edcec8ff3a60f57795fa1020dd74f574de842b5.bin","sha256":"ae07e9787a97c99d6cc58d1b3edcec8ff3a60f57795fa1020dd74f574de842b5","bytes":10026,"sourceSha256":"800dc97e9756c22700e9b51942fa6630dd4ed982852f95b6bf5312ce2834bc09","sourceBytes":30602},"questions":{"file":"payload/questions.5bd03d0f20540e1cc86510f5d566a724ec563f098dd4ae554f8ab401ecc0d8dd.bin","sha256":"5bd03d0f20540e1cc86510f5d566a724ec563f098dd4ae554f8ab401ecc0d8dd","bytes":185532,"sourceSha256":"9ff2d2cb623b8a3391b98d5a26d2e9157e8066d0de3d676cee15bd2a2fd068a9","sourceBytes":645231},"events":{"file":"payload/events.e686e433a652a6b2df1f1cc9c08de1fbd9ad59cd947fd0e4016fe3df732a8317.bin","sha256":"e686e433a652a6b2df1f1cc9c08de1fbd9ad59cd947fd0e4016fe3df732a8317","bytes":32160,"sourceSha256":"0cc882e882f617dc93c7aa9e7f878f534a28b987aeaaeb7dfb0f2b5f35b7e054","sourceBytes":114119},"presentation":{"file":"payload/presentation.d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd.bin","sha256":"d5d974df73106295876088d7a8265162fa4c85fb0bd9b3a7dc1b95d2b7c582fd","bytes":2476,"sourceSha256":"1aaa5b4e9814a7bcd2526cf191c08eb49772c7af0e59b8278cb14f7391b3e794","sourceBytes":6704},"audioKernel":{"file":"payload/audioKernel.0d8c1572b1d15214b20195bab4ba966752ad0c3750a92ec175b7d31ed3c17f65.bin","sha256":"0d8c1572b1d15214b20195bab4ba966752ad0c3750a92ec175b7d31ed3c17f65","bytes":55131,"sourceSha256":"02fae4988b4598c3d8cbf662a3ae5bee44112df4831c8d7371dae569ef4ca6a6","sourceBytes":178257},"timeline":{"file":"payload/timeline.79eab12bd82fa69c1105e23c0e7674f5c51e118744cf6e0f774da61ea837e33b.bin","sha256":"79eab12bd82fa69c1105e23c0e7674f5c51e118744cf6e0f774da61ea837e33b","bytes":16883,"sourceSha256":"41236e0d4b26ee45f57fb8614c5683ef4498ff472300b6e1f3ab26bb8e280ec3","sourceBytes":62754},"controlCoordinates":{"file":"payload/controlCoordinates.266dc6bac0308809afc0ed965f2c04d4e539a143d9d6088af47a9eede3f05401.bin","sha256":"266dc6bac0308809afc0ed965f2c04d4e539a143d9d6088af47a9eede3f05401","bytes":1236,"sourceSha256":"3971f125a9a78cf071c3cdec5568b1d1ba099e6379bd8dd2a94f0ace35c2ef2f","sourceBytes":3079},"canonicalControl":{"file":"payload/canonicalControl.5640bd72a91a050e8f8b8d8e2d4aa7ecaf418489ea4c65587d9c3c8939e6b1a7.bin","sha256":"5640bd72a91a050e8f8b8d8e2d4aa7ecaf418489ea4c65587d9c3c8939e6b1a7","bytes":6026,"sourceSha256":"0ad9ed200914c10065be16808d271c027cfb905e797cc4497c7649b4745bd440","sourceBytes":20576},"sustain":{"file":"payload/sustain.101a6b4799408201acf2c027a881e32fa945092beea2f1760db72adaadff0537.bin","sha256":"101a6b4799408201acf2c027a881e32fa945092beea2f1760db72adaadff0537","bytes":25895,"sourceSha256":"3549730bca535f7ba19d5f44635ca5195fcdd6fd9b9aa263b9badec12871a025","sourceBytes":89948},"audio":{"file":"payload/audio.2933d98a9dd83740c6252558b2ab1e204619e9eb3af64c4a6875e09a21f382d2.bin","sha256":"2933d98a9dd83740c6252558b2ab1e204619e9eb3af64c4a6875e09a21f382d2","bytes":56627,"sourceSha256":"5df38fe2ec8308065aa49ded7f32a046ac8469232fa6ac9e127007ba6a1c5968","sourceBytes":225801},"scoreModel":{"file":"payload/scoreModel.26ff2466feffa20e8bc9375078d702ffb02e504404942fc31bc2aac47372b4e3.bin","sha256":"26ff2466feffa20e8bc9375078d702ffb02e504404942fc31bc2aac47372b4e3","bytes":47935,"sourceSha256":"069526298cd73a315db435f19c6dd51866d3de99d61e620f9afb1fc918a1e5ff","sourceBytes":178683},"scoreFormats":{"file":"payload/scoreFormats.d1afdd1ab096389e46cc6fca7041ffb57cfadd45eff79a63e4e2d076aacbe31c.bin","sha256":"d1afdd1ab096389e46cc6fca7041ffb57cfadd45eff79a63e4e2d076aacbe31c","bytes":13287,"sourceSha256":"b0955564400faf0b3a3296b7f590eed4ea043ac68b86b817048d4a1d5d55f83d","sourceBytes":41742},"scorePlayer":{"file":"payload/scorePlayer.9875606a3112c0d1d6dcfe9efca3ccda558f850ac0ec280ef429598ab87d6d18.bin","sha256":"9875606a3112c0d1d6dcfe9efca3ccda558f850ac0ec280ef429598ab87d6d18","bytes":120954,"sourceSha256":"3546c6465cd4d59bdc4ffa9abb2a5ed1a0f72ee351761a448ffdbd9e57690eaa","sourceBytes":453582}};
function prepareVocalSessionPrelude(input,settings){
const Learning=globalThis.EarForgeLearning,Questions=globalThis.EarForgeQuestions,state=input.planningState;
function* prepareVocalSessionSteps(settings,rotation=0,sessionSeed=`vocal:${rotation}`,previous=new Map()){
const v={...settings},candidates=new Map(),timeline=globalThis.EarForgeTimeline;
const keyFor=(block,index)=>JSON.stringify([index,block.id,block.difficulty,block.transposePlan]);
const plan=yield* Learning.vocalSessionPlanSteps({
minutes:v.minutes,focus:v.focus,range:[v.low,v.high],archetypes:Questions.VOCAL_WORKOUT_ARCHETYPES,rotation,state,
orderBody:ids=>Questions.vocalBlockOrder(ids,sessionSeed)
},function*(block,index){
const key=keyFor(block,index);let candidate=candidates.get(key);
if(!candidate){
const last=previous.get(block.id);let exercise;
for(let attempt=0;attempt<12;attempt++){
const seed=`${sessionSeed}:${index}`+(attempt?':'+attempt:'');
yield 'vocal-session:generate-block';
const workout=Questions.vocalWorkoutSpec({generationVersion:Questions.ARRANGEMENT_GENERATION,responseBar:v.responseBar===true,seed,archetype:block.id,range:[v.low,v.high],style:v.style,transposePlan:block.transposePlan,difficulty:block.difficulty},'steps');
let delegated=false;
try{
yield 'vocal-session:delegate-block';
delegated=true;
exercise=yield* workout;
}finally{
if(!delegated)workout.return?.();
}
yield 'vocal-session:check-block';
if(!last)break;
const music=Questions.vocalPhraseIdentity(exercise);
if(music.guide!==last.guide&&music.backing!==last.backing)break;
}
const {duration}=yield* timeline.compileSteps(exercise,{production:false});
candidate={exercise,duration};candidates.set(key,candidate);
}
return candidate.duration;
});
const exercises=new Map(plan.blocks.map((block,index)=>{
const exercise=candidates.get(keyFor(block,index))?.exercise;
if(!exercise)throw new Error('Bloc vocal non préparé');
return[index,exercise];
}));
return{settings:v,rotation,plan,exercises};
}
const steps=prepareVocalSessionSteps(input.settings,input.rotation,input.sessionSeed,input.previous);
return globalThis.EarForgeMusicEvents.Preparation.run(steps,settings,step=>globalThis.EarForgeAudioProduction.deferCompositionMix(step));
}
function musicWire(){
const codec=globalThis.EarForgeMusicEvents?.Preparation?.pressureWire;
if(typeof codec!=='function')throw Error('Codec de préparation indisponible.');
return codec();
}
const audioActions=new Set(['prepareAudioPCM','projectAudioGraph']);
let receive,send,operation,opened,openedProfile,phase='idle';
async function openPreparation(){
openedProfile=audioActions.has(operation)?'audio':'music';
const modules=openedProfile==='audio'
?Object.entries(payload).filter(([name])=>["instruments","audioProduction","events","audioKernel","timeline","controlCoordinates","canonicalControl","sustain","audio"].includes(name))
:Object.entries(payload);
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
if(openedProfile==='audio'){
if(typeof globalThis.EarForgeAudio?.preparePCMFrame!=='function'||typeof globalThis.EarForgeAudio?.projectAudioGraph!=='function'||
typeof globalThis.EarForgeMusicEvents?.Preparation?.pressureWire!=='function')throw Error('Calculateur PCM incomplet.');
}else if(typeof globalThis.EarForgeScorePlayer?.prepareScoreDesksAsync!=='function'||
typeof globalThis.EarForgeAudioProduction?.restoreCompositionMixAsync!=='function'||
typeof globalThis.EarForgeTimeline?.compileAsync!=='function')throw Error('Calculateur musical incomplet.');
}
async function calculate({args,settings}){
const Production=globalThis.EarForgeAudioProduction;
const Score=globalThis.EarForgeScorePlayer;
const Timeline=globalThis.EarForgeTimeline;
switch(operation){
case 'prepareAudioPCM':return globalThis.EarForgeAudio.preparePCMFrame(args[0]);
case 'projectAudioGraph':return globalThis.EarForgeAudio.projectAudioGraph(args[0],settings);
case 'prepareVocalSession':return prepareVocalSessionPrelude(args[0],settings);
case 'prepareSingingModel':return globalThis.EarForgeQuestions.accompanySingingTarget(args[0],args[1],steps=>globalThis.EarForgeMusicEvents.Preparation.run(steps,settings,step=>Production.deferCompositionMix(step)));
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
if(openedProfile==='audio'&&!audioActions.has(operation)||
operation==='prepareAudioPCM'&&typeof globalThis.EarForgeAudio?.preparePCMFrame!=='function'||
operation==='projectAudioGraph'&&typeof globalThis.EarForgeAudio?.projectAudioGraph!=='function'){
phase='closed';postMessage({type:'unavailable'});return;
}
receive=musicWire().receiver();phase='receiving';postMessage({type:'ready'});return;
}
if(phase==='receiving'&&data.type==='data'){
const input=receive(data);
if(!data.done){postMessage({type:'next'});return;}
receive=null;phase='working';
const value=await calculate(input),same=!!input.args[0]&&value===input.args[0];
if(operation==='prepareAudioPCM'){
if(value?.version!==1||!(value.pcm instanceof Float32Array)||!(value.pcm.buffer instanceof ArrayBuffer))throw Error('Résultat PCM de préparation invalide.');
const buffer=value.pcm.buffer;receive=musicWire().receiver();phase='receiving';
postMessage({type:'pcm',...value},[buffer]);
if(buffer.byteLength!==0)throw Error('Transfert PCM non détaché.');
return;
}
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
