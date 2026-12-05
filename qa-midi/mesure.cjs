'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),readline=require('node:readline'),crypto=require('node:crypto'),http=require('node:http');
const {spawn,execFileSync}=require('node:child_process'),{chromium}=require('playwright-core');
const root=path.resolve('product'),report={status:'RUNNING',release:null,platform:execFileSync('sw_vers',['-productVersion'],{encoding:'utf8'}).trim(),run:process.env.GITHUB_RUN_ID,qaCommit:process.env.GITHUB_SHA,productCommit:execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),tree:execFileSync('git',['-C',root,'rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim()};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),manifest=fs.readFileSync(path.join(root,'INTEGRITE.json'));
const known=new Set(['INTEGRITE.json',...JSON.parse(manifest).files.map(f=>f.path)]),mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.webmanifest':'application/manifest+json','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{const n=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!known.has(n))return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(n)]||'application/octet-stream'});fs.createReadStream(path.join(root,n)).pipe(res);});
let browser,ports;
(async()=>{
 report.manifestSha256=sha(manifest);assert.equal(report.manifestSha256,process.env.MANIFEST);assert.equal(report.productCommit,process.env.PRODUCT);assert.equal(report.tree,process.env.TREE);
 for(const f of JSON.parse(manifest).files){const b=fs.readFileSync(path.join(root,f.path));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);}
 ports=spawn(process.env.NATIVE_PORTS,[],{stdio:['pipe','pipe','inherit']});const replies=readline.createInterface({input:ports.stdout})[Symbol.asyncIterator]();
 const expect=async name=>assert.equal((await replies.next()).value,name);await expect('READY');
 await new Promise(done=>server.listen(0,'127.0.0.1',done));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});report.browser=browser.version();
 const context=await browser.newContext();await context.grantPermissions(['midi','midi-sysex'],{origin});const page=await context.newPage();await page.goto(origin);await page.locator('#settings').waitFor({timeout:50000});
 report.release=await page.evaluate(()=>EarForgeRelease.version);assert.equal(report.release,'11.78.0');
 await page.evaluate(async()=>{if(!globalThis.EarForgeMidiOutput)await EarForgeLoadVerifiedDirect('midiOutput');const access=await navigator.requestMIDIAccess();const input=[...access.inputs.values()].find(p=>p.name.includes('EarForge QA Keyboard')),output=[...access.outputs.values()].find(p=>p.name.includes('EarForge QA Echo'));if(!input||!output)throw Error('Ports virtuels manquants');await input.open();await output.open();const records=[];input.onmidimessage=e=>records.push({bytes:[...e.data],stamp:e.timeStamp,received:performance.now(),native:e.isTrusted,interface:e.constructor.name});window.loopMeasurement={records,input,output};});
 report.measurements=[];
 for(const tempo of [60,120])for(const transpose of [0,7]){
  const settings=await page.evaluate(async({tempo,transpose})=>{
   const {records,output,input}=window.loopMeasurement,clock=new AudioContext();await clock.resume();const osc=clock.createOscillator(),gain=clock.createGain();gain.gain.value=0;osc.connect(gain).connect(clock.destination);osc.start();await new Promise(r=>setTimeout(r,180));
   const pitches=[48,55,60,67].map(x=>x+transpose),beat=60/tempo,events=pitches.map((pitch,i)=>({kind:'note',instrument:'piano',role:'target',time:i*beat/2,duration:beat/4,pitch,velocity:[.25,.5,.75,1][i]}));
   const render=new EarForgeMidiOutput.Renderer(output),anchor=clock.currentTime+.20,mode=render.prepare({duration:2*beat,events},anchor,clock);
   const start=records.length;const targets=[];for(const e of events){render.render(e,anchor+e.time);targets.push({pitch:e.pitch,velocity:Math.round(e.velocity*127),on:render.performanceAnchor+1000*e.time,off:render.performanceAnchor+1000*(e.time+e.duration)});}
   const timeout=performance.now()+5000;
   while(records.slice(start).filter(r=>[8,9].includes(r.bytes[0]>>4)).length<8&&performance.now()<timeout)await new Promise(r=>setTimeout(r,10));
   render.finish();await new Promise(r=>setTimeout(r,45));osc.stop();await clock.close();
   return{tempo,transpose,method:mode.clockMapping,schedulingMethod:mode.schedulingMethod,nativeClear:typeof output.clear,targets,from:output.name,to:input.name,received:records.slice(start)};
  },{tempo,transpose});
  const notes=settings.received.filter(r=>[8,9].includes(r.bytes[0]>>4));assert.equal(notes.length,8);const measurements=[];
  for(const [i,t] of settings.targets.entries()){
   const on=notes[2*i],off=notes[2*i+1];assert.deepEqual(on.bytes,[144,t.pitch,t.velocity]);assert.deepEqual(off.bytes,[128,t.pitch,0]);assert.ok(on.native&&off.native&&on.interface==='MIDIMessageEvent'&&off.interface==='MIDIMessageEvent');measurements.push({note:t.pitch,requestedMs:t.off-t.on,stampedDurationMs:off.stamp-on.stamp,observedDurationMs:off.received-on.received,stampedOnMinusTargetMs:on.stamp-t.on,observedOnMinusTargetMs:on.received-t.on,stampedOffMinusTargetMs:off.stamp-t.off,observedOffMinusTargetMs:off.received-t.off});
  }
  assert.ok(settings.received.some(r=>r.bytes[0]===176&&r.bytes[1]===120),'Coupure finale absente');report.measurements.push({...settings,measurements});
 }
 report.cancellation=await page.evaluate(async()=>{
  const {records,output}=window.loopMeasurement,ctx=new AudioContext();await ctx.resume();
  const r=new EarForgeMidiOutput.Renderer(output),e={kind:'note',instrument:'piano',role:'target',time:0,duration:.09,pitch:81,velocity:.64},p={duration:.5,events:[e]},before=records.length;
  const play=()=>{const anchor=ctx.currentTime+.3;const mode=r.prepare(p,anchor,ctx);r.render(e,anchor);return mode.schedulingMethod;};
  const method=play();r.finish();await new Promise(resolve=>setTimeout(resolve,550));const afterStop=records.slice(before).filter(x=>x.bytes[0]>>4===9);
  const count=records.length;play();await new Promise(resolve=>setTimeout(resolve,650));r.finish();await ctx.close();
  return{method,soundedAfterCancel:afterStop,afterReplay:records.slice(count).filter(x=>[8,9].includes(x.bytes[0]>>4))};
 });assert.deepEqual(report.cancellation.soundedAfterCancel,[]);assert.deepEqual(report.cancellation.afterReplay.map(r=>r.bytes),[[144,81,81],[128,81,0]]);
 report.scope='Sortie Web MIDI du moteur public vers une destination virtuelle CoreMIDI native sur macOS. Retour sur une source virtuelle CoreMIDI, MIDIMessageEvent de confiance dans Chrome. Les horodatages cibles, les horodatages MIDI et l’arrivée des rappels sont distincts. Aucun synthétiseur ni câble physique.';
 report.status='PASS';
})().catch(e=>{report.status='FAIL';report.error=String(e.stack||e);process.exitCode=1;}).finally(async()=>{fs.writeFileSync('coremidi.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,error:report.error,cas:report.measurements?.length}));await browser?.close();ports?.stdin.end('quit\n');server.close();});
