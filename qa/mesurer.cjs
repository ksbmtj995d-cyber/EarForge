'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),os=require('node:os');
const {createRequire}=require('node:module'),{pathToFileURL}=require('node:url');
const root=path.resolve(process.env.EARFORGE_PROJECT_ROOT||path.join(__dirname,'../../..')),runtime=createRequire(path.join(root,'package.json')),publicDir=path.resolve(process.env.EARFORGE_PUBLIC||path.join(root,'public')),out=path.resolve(process.env.EARFORGE_AUDIO_OUT||__dirname);
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const manifest=fs.readFileSync(path.join(publicDir,'INTEGRITE.json')),manifestSha256=sha(manifest);
const cases=[
 ['piano',48],['piano',60],['piano',72],['clarinet',55],['clarinet',69],['flute',60],['flute',76],['cello',44],['cello',60],
 ['organ',48],['organ',69],['violin',60],['violin',79],['synthLead',48],['synthLead',69],['vibraphone',57],['vibraphone',72]
].flatMap(([instrument,pitch])=>[.16,.50].map(level=>({instrument,pitch,level})));
const loopNotes=[{instrument:'organ',pitch:57,level:.5},{instrument:'clarinet',pitch:64,level:.5},{instrument:'flute',pitch:69,level:.5},{instrument:'piano',pitch:60,level:.5}];
async function browserAt(flags=[]){
 const {chromium}=runtime('playwright-core'),binary=process.env.CHROMIUM_EXECUTABLE||(await (await import(pathToFileURL(runtime.resolve('@sparticuz/chromium')))).default.executablePath());
 return chromium.launch({headless:true,executablePath:binary,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required',...flags]});
}
async function openVocal(browser,origin){
 const page=await browser.newPage();
 await page.goto(origin);await page.locator('#plus').click({timeout:50000});await page.locator('#plus-vocal').click();await page.locator('#vocal-start').waitFor();await page.evaluate(async()=>{if(!globalThis.EarForgeSingingCapture)await EarForgeLoadVerifiedDirect('singingCapture');});return page;
}
async function render({rate,notes,wav}){
 const secondsPerNote=2.25,noteSeconds=.85,lead=2,seconds=lead+secondsPerNote*notes.length+1;
 const context=new OfflineAudioContext(1,Math.ceil(rate*seconds),rate),RealContext=window.AudioContext;
 let engine;try{
  window.AudioContext=function(){return context;};
  engine=new EarForgeAudio.AudioEngine({volume:.64});engine.contextState=async()=>true;engine.afterAudioTime=()=>0;
  await engine.ensure();engine.beginPlaybackBus(null,[]);engine.applyRoomScene({roomWet:0,effectScene:'clean'},0);
 }finally{window.AudioContext=RealContext;}
 const rows=[];
 for(const [index,n] of notes.entries()){
  const onset=lead+index*secondsPerNote;
  const event=EarForgeMusicEvents.event({kind:'note',role:'target',...n,time:0,duration:noteSeconds,velocity:.76,seed:'earforge-78:'+n.instrument});
  const end=engine.renderEvent(event,onset);rows.push({...n,onset,end:typeof end==='number'?end:end.end});
 }
 const buffer=await context.startRendering(),pcm=buffer.getChannelData(0);
 if(wav){
  const bytes=new Uint8Array(2*pcm.length);const view=new DataView(bytes.buffer);
  for(let i=0;i<pcm.length;i++)view.setInt16(2*i,Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767),true);
  const chunks=[];for(let i=0;i<bytes.length;i+=8192)chunks.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
  return{samples:pcm.length,bytes:btoa(chunks.join('')),rows};
 }
 const median=a=>{const x=a.slice().sort((a,b)=>a-b),m=x.length>>1;return x.length%2?x[m]:(x[m-1]+x[m])/2;};
 const detector=new EarForgeSinging.Detector(4096);
 function measure(from,to){
  let energy=0,peak=0,first=null,last=null,clip=0;const start=Math.floor(from*rate),end=Math.min(pcm.length,Math.floor(to*rate));
  for(let i=start;i<end;i++){const val=pcm[i],x=Math.abs(val);if(!Number.isFinite(val))throw Error('PCM invalide');energy+=x*x;peak=Math.max(peak,x);if(x>=1)clip++;if(x>=.0001){if(first===null)first=i/rate;last=i/rate;}}
  return{peak,rms:Math.sqrt(energy/(end-start)),first,last,clip};
 }
 const silence=measure(0,lead-.05);const noiseFrame=detector.detect(pcm.slice(0,4096),rate);
 for(const r of rows){
  const trace=[],expected=440*2**((r.pitch-69)/12);
  for(let ms=160;ms<=800;ms+=40){
   const start=Math.round((r.onset+ms/1000)*rate)-4096;
   const f=detector.detect(pcm.subarray(start,start+4096),rate);
   trace.push({ms,reason:f.reason,rms:f.rms,cents:f.frequency?1200*Math.log2(f.frequency/expected):null});
  }
  const voiced=trace.filter(x=>x.cents!==null),errors=voiced.map(x=>x.cents);
  Object.assign(r,{expectedHz:expected,trace,frames:trace.length,voiced:voiced.length,medianCents:voiced.length?median(errors):null,within50:errors.filter(e=>Math.abs(e)<=50).length,signal:measure(r.onset,r.onset+secondsPerNote-.05)});
 }
 return{rate,generatedSamples:pcm.length,notes:rows,silence:{...silence,pitchDetector:noiseFrame.reason},noteSeconds,spacingSeconds:secondsPerNote};
}
function wav(data,rate){const pcm=Buffer.from(data.bytes,'base64'),hdr=Buffer.alloc(44);hdr.write('RIFF');hdr.writeUInt32LE(pcm.length+36,4);hdr.write('WAVEfmt ',8);hdr.writeUInt32LE(16,16);hdr.writeUInt16LE(1,20);hdr.writeUInt16LE(1,22);hdr.writeUInt32LE(rate,24);hdr.writeUInt32LE(rate*2,28);hdr.writeUInt16LE(2,32);hdr.writeUInt16LE(16,34);hdr.write('data',36);hdr.writeUInt32LE(pcm.length,40);return Buffer.concat([hdr,pcm]);}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const manifestJson=JSON.parse(manifest);
 for(const file of manifestJson.files){const bytes=fs.readFileSync(path.join(publicDir,file.path));if(bytes.length!==file.bytes||sha(bytes)!==file.sha256)throw Error(file.path);}
 if(process.env.EARFORGE_EXPECTED_MANIFEST&&manifestSha256!==process.env.EARFORGE_EXPECTED_MANIFEST)throw Error('Manifeste public inattendu');
 const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const name=path.join(publicDir,pathname==='/'?'index.html':pathname);if(!name.startsWith(publicDir+'/')||!fs.existsSync(name))return res.writeHead(404).end();const type={'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.mjs':'text/javascript','.webmanifest':'application/manifest+json'}[path.extname(name)];if(type)res.setHeader('Content-Type',type);fs.createReadStream(name).pipe(res);});
 await new Promise(done=>server.listen(0,'127.0.0.1',done));const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await browserAt();const page=await openVocal(browser,origin);
  const inventory=await page.evaluate(()=>({release:EarForgeRelease.version,engine:typeof EarForgeAudio.AudioEngine,detector:typeof EarForgeSinging.Detector,capture:typeof EarForgeSingingCapture.Capture}));
  const offline=[];for(const rate of [44100,48000])offline.push(await page.evaluate(render,{rate,notes:cases,wav:false}));
  const stimulus=await page.evaluate(render,{rate:48000,notes:loopNotes,wav:true}),file=path.join(out,'stimulus.wav'),bytes=wav(stimulus,48000);fs.writeFileSync(file,bytes);
  const pre={schema:'earforge.mesures-audio78.v1',manifestSha256,inventory,browser:browser.version(),platform:os.platform(),arch:os.arch(),offline,stimulus:{rate:48000,samples:stimulus.samples,sha256:sha(bytes),notes:stimulus.rows}};
  fs.writeFileSync(path.join(out,'mesures.json'),JSON.stringify(pre,null,2)+'\n');
  await browser.close();browser=await browserAt(['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+file+'%noloop']);
  const live=await openVocal(browser,origin);const capture=await live.evaluate(async({length})=>{
   const t0=performance.now(),states=[],frames=[];
   const cap=new EarForgeSingingCapture.Capture({onState:s=>states.push({...s,wallMs:performance.now()-t0}),onResult:()=>{}});
   const started=await cap.start();if(!started)throw Error('Microphone indisponible '+JSON.stringify(states));
   const tracks=cap.stream.getAudioTracks(),settings=tracks[0].getSettings(),trackLabel=tracks[0].label,deviceRate=cap.context.sampleRate;
   const segment=cap.segmenter,append=segment.push.bind(segment);
   segment.push=(frame,time)=>{frames.push({time,frequency:frame.frequency,reason:frame.reason,clarity:frame.clarity});return append(frame,time);};
   const timeAfterStart=cap.context.currentTime;
   await new Promise(done=>setTimeout(done,(length-.16)*1000));
   const endTime=cap.context?.currentTime,observedState=cap.state,obs=cap.stop();
   const summary={stateBeforeStop:observedState,states,settings:{sampleRate:settings.sampleRate,channelCount:settings.channelCount,echoCancellation:settings.echoCancellation,noiseSuppression:settings.noiseSuppression,autoGainControl:settings.autoGainControl,latency:settings.latency},trackLabel,sampleRate:deviceRate,timeAfterStart,endTime,observation:obs,frames,trackReleased:tracks.every(t=>t.readyState==='ended')};
   cap.dispose();return summary;
  },{length:stimulus.samples/48000});
  pre.capture=capture;
  pre.devices={audioDeviceLinux:fs.existsSync('/dev/snd'),alsaCards:fs.existsSync('/proc/asound/cards'),scope:'Chromium: PCM Web Audio, fichier WAV PCM16 en entrée de capture, API MediaDevices et détecteur de la version publique. Aucun haut-parleur/microphone matériel dans la boucle.'};
  fs.writeFileSync(path.join(out,'mesures.json'),JSON.stringify(pre,null,2)+'\n');
  if(!capture.observation||!capture.trackReleased)throw Error('Capture indisponible '+JSON.stringify(capture.states));
  console.log(JSON.stringify({release:inventory.release,offline:offline.map(o=>o.notes.length),captured:capture.observation.notes,stimulus:sha(bytes),manifestSha256}));
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
