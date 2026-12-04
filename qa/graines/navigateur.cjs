'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.join(__dirname,'../../work72');
const web=path.resolve(process.env.EARFORGE_PUBLIC||path.join(__dirname,'public'));
const browser=require(path.join(root,'node_modules/playwright')).chromium;const launch=()=>browser.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--disable-dev-shm-usage','--no-sandbox']});
const types={'.js':'application/javascript','.mjs':'application/javascript','.html':'text/html','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.png':'image/png'};
const manifest=fs.readFileSync(path.join(web,'INTEGRITE.json'));
const files=new Set(['INTEGRITE.json',...JSON.parse(manifest).files.map(r=>r.path)]);
const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!files.has(name)){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':types[path.extname(name)]||'application/octet-stream'});fs.createReadStream(path.join(web,name)).pipe(res);});
const classes=notes=>[...new Set(notes.map(n=>n%12))].sort((a,b)=>a-b).join(',');
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/';const browser=await launch();
 try{
  const page=await browser.newPage({locale:'fr-FR'});page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base);await page.locator('#settings').click();const guidance=page.locator('#session-guidance-setting'),group=guidance.locator('xpath=ancestor::details');
  if(await group.count()&&!await group.evaluate(n=>n.open))await group.locator('summary').click();if(await guidance.isChecked())await guidance.uncheck();await page.locator('#back').click();
  await page.evaluate(()=>{
   window.witness={plans:[],starts:0,seeds:[]};for(const cls of [AudioBufferSourceNode,OscillatorNode]){const start=cls.prototype.start;cls.prototype.start=function(...args){window.witness.starts++;return start.apply(this,args);};}
   const proto=EarForgeAudio.AudioEngine.prototype,play=proto.playTimeline;proto.playTimeline=function(plan,...rest){window.witness.plans.push(plan.events.filter(e=>e.kind==='note').map(e=>[e.pitch,e.time,e.duration,e.role]));return play.call(this,plan,...rest);};
  });
  await page.locator('#plus').click();await page.locator('#plus-labs').click();await page.locator('#harmony-lab').waitFor();
  const selected=await page.evaluate(()=>{const seen=new Map();for(let i=0;i<500&&seen.size<4;i++){const seed='real-harmony72:'+i,t=EarForgeLabs.harmonicTrial(seed);seen.set(t.type,seed);}const newSeed=EarForgeLabs.newLabSeed;window.harmonyInputs=[...seen.values()];EarForgeLabs.newLabSeed=function(scope){if(scope==='harmony'){const s=window.harmonyInputs.shift();witness.seeds.push(s);return s;}return newSeed(scope);};return [...seen.keys()];});assert.equal(selected.length,4);
  const rows=[];
  for(let i=0;i<4;i++){
   await page.locator('#harmony-lab').click();await page.locator('#lab-start').click();const prompt=await page.locator('#lab-instructions').innerText();await page.locator('#lab-listen').click();const choices=page.locator('[data-harm]');await choices.first().waitFor();
   const [plan,starts]=await page.evaluate(()=>[witness.plans.at(-1),witness.starts]);assert(starts>0);
   const byTime=new Map();for(const [n,t]of plan){if(!byTime.has(t))byTime.set(t,[]);byTime.get(t).push(n);}const pitches=[...byTime.values()].map(classes);
   let answer;if(pitches.length===3)answer={'2,5,7,11':'Septième de dominante du ton principal','1,5,8,11':'Substitution tritonique'}[pitches.at(-2)];else answer={'0,4,7':'Tonicisation','2,7,11':'Modulation'}[pitches.at(-1)];assert(answer);
   await page.getByRole('button',{name:answer,exact:true}).click();await page.locator('#lab-done').waitFor();assert.equal(await page.locator('#lab-instructions').innerText(),'Fonction reconnue.');rows.push({answer,prompt,chords:pitches.length,nativeStarts:starts,correct:true});await page.locator('#lab-done').click();
  }
  await page.locator('#back').click();await page.locator('#plus-production').click();await page.locator('#production-count').selectOption('3');
  async function hear(){await page.locator('#production-play').click();await page.waitForFunction(()=>document.querySelector('#production-submit').getAttribute('aria-disabled')==='false'&&document.querySelector('#production-stop').getAttribute('aria-disabled')==='true');return await page.evaluate(()=>witness.plans.at(-1));}
  const first=await hear(),replay=await hear();assert.deepEqual(first,replay);await page.locator('#production-new').click();const second=await hear();
  const rel=events=>{const voices=new Map();for(const [n,,,role]of events){if(!voices.has(role))voices.set(role,[]);voices.get(role).push(n);}return [...voices.values()].map(notes=>notes.map(n=>n-notes[0]));};assert.notDeepEqual(rel(first),rel(second));assert.equal(rel(first).length,3);
  await page.evaluate(()=>{const make=EarForgeProduction.create;EarForgeProduction.create=function(){EarForgeProduction.create=make;throw new Error('Échec contrôlé de préparation');};});
  await page.locator('#production-new').click();const recovery=page.locator('#production-status');const recoveryText=await recovery.innerText();assert.equal(await recovery.getAttribute('role'),'status');assert.match(recoveryText,/Nouvelle phrase/);assert.match(recoveryText,/précédente/);const held=await hear();assert.deepEqual(held,second);
  const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('earforge.state.12')).performance);const legacy=await page.evaluate(()=>{const s=EarForgeLearning.sanitizeState(JSON.parse(localStorage.getItem('earforge.state.12')),EarForgeCatalog);return s.performance.filter(r=>r.kind==='harmonyFunction').map(r=>({revision:r.metrics.assessmentRevision,score:r.score,plannerEligible:r.plannerEligible}));});assert.equal(persisted.length,4);assert.equal(legacy.length,4);assert(legacy.every(x=>x.revision===2&&x.score===1&&x.plannerEligible));assert.deepEqual(errors,[]);
  const result={status:'PASS',browser:browser.version(),manifest:crypto.createHash('sha256').update(manifest).digest('hex'),rows,adaptiveRows:legacy,reconstruction:{voices:3,firstNotes:first.length,secondNotes:second.length,replayIdentical:true,newRelativeAnswersDiffer:true,recoveryText,failedNewRequestKeptPrevious:true},nativeStarts:await page.evaluate(()=>witness.starts),errors};fs.writeFileSync(process.env.EARFORGE_REPORT||path.join(__dirname,'navigateur.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 }finally{await browser.close();server.close();}
}
run().catch(e=>{console.error(e);server.close();process.exitCode=1;});
