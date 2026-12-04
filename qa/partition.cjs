'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const product=path.resolve(process.env.EARFORGE_PUBLIC),manifestFile=fs.readFileSync(path.join(product,'INTEGRITE.json'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=hash(manifestFile),expected=process.env.EARFORGE_EXPECTED_MANIFEST;
const fixtures=require('./fixtures.json'),report={schema:'earforge.native-score73.v1',commit:process.env.EARFORGE_COMMIT,manifest,cases:[],errors:[]};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
const clean=s=>s.replace(/\s+/g,' ').trim();
async function main(){
 assert.equal(manifest,expected);const rows=JSON.parse(manifestFile).files;
 const allowed=new Set(['INTEGRITE.json',...rows.map(r=>r.path)]);
 for(const r of rows){const data=fs.readFileSync(path.join(product,r.path));assert.equal(hash(data),r.sha256,r.path);}
 const types={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png'};
 const server=http.createServer((req,res)=>{const key=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!allowed.has(key)){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':types[path.extname(key)]||'application/octet-stream'});fs.createReadStream(path.join(product,key)).pipe(res);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:process.env.EARFORGE_HEADLESS==='1',args:['--autoplay-policy=no-user-gesture-required','--no-sandbox','--disable-dev-shm-usage']});
  report.browser=browser.version();const context=await browser.newContext({locale:'fr-FR'}),page=await context.newPage();page.setDefaultTimeout(20000);
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.locator('#plus').waitFor();
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  // The browser will import and play both local files from its installed offline cache.
  await context.setOffline(true);server.closeAllConnections();await new Promise(r=>server.close(r));await page.reload();
  await page.locator('#settings').click();const guidance=page.locator('#session-guidance-setting'),details=guidance.locator('xpath=ancestor::details');
  if(await details.count()&&!await details.evaluate(n=>n.open))await details.locator('summary').click();
  if(await guidance.isChecked())await guidance.uncheck();await page.locator('#back').click();
  await page.locator('#plus').click();await page.locator('#plus-score').click();await page.locator('#score-fichier-musicxml').waitFor();
  await page.evaluate(()=>{
    const w=window.witness={texts:[],utterances:[],plans:[]};
    const speaker=EarForgePresentation.Speaker.prototype,read=speaker.read;
    speaker.read=function(s,...args){w.texts.push(s);return read.call(this,s,...args);};
    const synth=Object.getPrototypeOf(window.speechSynthesis),speak=synth.speak;
    synth.speak=function(u){const row={text:u.text,lang:u.lang,start:false,end:false,error:null};w.utterances.push(row);
      u.addEventListener('start',()=>{row.start=true;});u.addEventListener('end',()=>{row.end=true;});u.addEventListener('error',e=>{row.error=e.error;});return speak.call(this,u);};
    const audio=EarForgeAudio.AudioEngine.prototype,play=audio.playTimeline;
    audio.playTimeline=async function(plan,...options){
      const row={duration:plan.duration,events:plan.events.map(e=>[e.pitch,e.time,e.duration]),markers:plan.markers.map(x=>x.index),
        silent:plan.writtenSilence===true,peak:0,samples:0};
      w.plans.push(row);const handle=await play.call(this,plan,...options),analyser=this.context.createAnalyser();
      analyser.fftSize=2048;this.master.connect(analyser);const samples=new Float32Array(analyser.fftSize),started=performance.now();
      const sample=()=>{analyser.getFloatTimeDomainData(samples);for(const v of samples)row.peak=Math.max(row.peak,Math.abs(v));row.samples++;};
      w.audioClock=()=>({now:this.context.currentTime,state:this.context.state});const timer=setInterval(sample,8);handle.done.then(result=>{sample();clearInterval(timer);this.master.disconnect(analyser);row.elapsedMs=performance.now()-started;row.completion=result.status;});
      return handle;
    };
  });
  for(const [file,measure,pattern] of [['silence.mid',1,/Silence pendant quatre noires/],['levee.musicxml',0,/Pulsation deux, décalage de deux sur trois/],['tempo-retour.mid',1,/Temps trois.*soixante par minute/],['tempo-retour.mid',2,/cent vingt par minute/]]){
   const data=Buffer.from(fixtures[file].base64,'base64');assert.equal(hash(data),fixtures[file].sha256);
   if(report.cases.at(-1)?.file!==file){
     if(report.cases.length)await page.locator('#score-change').click();
     await page.locator('#score-fichier-musicxml').setInputFiles({name:file,mimeType:file.endsWith('mid')?'audio/midi':'application/xml',buffer:data});
     await page.locator('#score-reader-page').waitFor({state:'visible'});await page.locator('#score-measure-select').selectOption(String(measure));
   }else{
     await page.locator('#score-unit-next').click();assert.equal(await page.locator('#score-measure-select').inputValue(),String(measure));
   }
   const transcript=clean(await page.locator('#score-transcript').innerText());assert.match(transcript,pattern);
   const before=await page.evaluate(()=>({texts:witness.texts.length,utterances:witness.utterances.length,plans:witness.plans.length}));
   await page.locator('#score-speak').click();
   await page.waitForFunction(()=>/terminée|interrompue|indisponible/.test(document.querySelector('#score-status').textContent),null,{timeout:68000});
   const speechStatus=await page.locator('#score-status').innerText();
   const speech=await page.evaluate(b=>({text:witness.texts.slice(b.texts),native:witness.utterances.slice(b.utterances),
     voices:speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang)).map(v=>v.name)}),before);
   assert.equal(speech.text.length,1);assert.equal(clean(speech.text[0]),transcript);assert(speech.native.length>0);
   const nativeComplete=speech.native.every(u=>u.start&&u.end&&!u.error);
   if(nativeComplete)assert.equal(clean(speech.native.map(u=>u.text).join(' ')),transcript);
   await page.locator('#score-unit-slow').click();let pause=null;
   if(file==='tempo-retour.mid'&&measure===1){
     await page.waitForFunction(()=>document.querySelector('#score-status').textContent.startsWith('Lecture en cours.'));
     await page.locator('#score-pause').click();await page.waitForFunction(()=>document.querySelector('#score-status').textContent.startsWith('Lecture en pause.'));
     pause=await page.evaluate(async()=>{const before=witness.audioClock(),wall=performance.now();await new Promise(r=>setTimeout(r,225));const after=witness.audioClock();return {before,after,waitMs:performance.now()-wall};});
     assert.equal(pause.after.state,'suspended');near(pause.before.now,pause.after.now);assert(pause.waitMs>=200);
     await page.locator('#score-pause').click();
   }
   await page.waitForFunction(n=>witness.plans[n]?.completion==='ended',before.plans,{timeout:16000});
   await page.waitForFunction(()=>document.querySelector('#score-status').textContent==='Lecture terminée.');
   const plan=await page.evaluate(n=>witness.plans[n],before.plans);
   assert.deepEqual(plan.markers,[measure]);assert(plan.samples>5);assert(plan.elapsedMs>=plan.duration*1000-100);
   if(file==='tempo-retour.mid'&&measure===2){near(plan.duration,8/3);assert.deepEqual(plan.events.map(e=>e.slice(0,2)),[[62,0]]);near(plan.events[0][2],2/3);assert(plan.peak>.0001);}
   else if(file.endsWith('.mid')){near(plan.duration,file==='tempo-retour.mid'?4:8/3);assert.equal(plan.silent,true);assert.deepEqual(plan.events,[]);assert.equal(plan.peak,0);}
   else{near(plan.duration,1/3);assert.equal(plan.events.length,1);assert.equal(plan.events[0][0],60);near(plan.events[0][1],0);near(plan.events[0][2],1/3);assert(plan.peak>.0001,JSON.stringify(plan));}
   report.cases.push({file,sha256:hash(data),measureIndex:measure,transcript,nativeComplete,speechStatus,speech,plan,pause});
  }
  assert.deepEqual(report.errors,[]);report.offline=true;report.cachedReleaseFiles=rows.length;report.status='PASS';
 }finally{await browser?.close();if(server.listening){server.closeAllConnections();await new Promise(r=>server.close(r));}}
}
main().catch(e=>{report.status='FAIL';report.error=String(e.stack);process.exitCode=1;}).finally(()=>{const out=process.env.EARFORGE_REPORT;fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(report.status);if(report.error)console.error(report.error);});
