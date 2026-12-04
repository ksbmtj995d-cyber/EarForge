'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {open,inspect,sha}=require('./native.cjs');
const [pub,out,selection='all']=process.argv.slice(2);
(async()=>{
 const {browser,page,home,plus,labs,errors,close}=await open(pub),rows=[];
 const click=selector=>page.locator(selector).first().click({timeout:20000});
 const text=selector=>page.locator(selector).first().innerText();
 const press=selector=>page.locator(selector).first().press('Enter');
 const check=async(name,action)=>{
  if(selection!=='all'&&!selection.split(',').some(s=>name.startsWith(s)))return;
  try{const result=await action();rows.push({name,ok:true,result});}
  catch(e){rows.push({name,ok:false,error:String(e.message).slice(0,650),screen:await inspect(page).catch(error=>({inspectionError:error.message}))});}
  console.log(name,rows.at(-1).ok,rows.at(-1).error||'');
 };
 const jump=async id=>{await plus();await click('#plus-'+id)};
 const show=async loc=>{for (const details of await loc.locator('xpath=ancestor::details').all())if(!await details.evaluate(e=>e.open))await details.locator(':scope > summary').click();};
 const ready=async selector=>{await page.waitForFunction(s=>[...document.querySelectorAll(s)].some(e=>e.checkVisibility()&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'),selector,{timeout:30000});};
 const accept=async locator=>{await locator.click({timeout:30000});};
 const readAfter=async selector=>{await page.locator(selector).first().waitFor({timeout:15000});return (await text(selector)).trim()};
 const lab=async id=>{await labs();const target=page.locator('[data-tool-id="'+id+'"]');await show(target);await target.click();if(await page.locator('#lab-start').count())await click('#lab-start');await page.locator('#lab-area').waitFor({state:'attached'});};
 try {
  await home();const version=await page.evaluate(()=>EarForgeRelease.version);
  await click('#settings');
  const guidance=page.locator('#session-guidance-setting');await show(guidance);await guidance.uncheck();
  await click('#back');await page.locator('#start').waitFor();
  await check('practice-answer-progress',async()=>{
   await home();await click('#start');await ready('[data-choice]');const answer=page.locator('[data-choice]').first();const chosen=await answer.innerText();await answer.click();
   await page.waitForFunction(()=>document.getElementById('practice-count')?.textContent==='1 question');
   return {chosen,questionsCompleted:await text('#practice-count')};
  });
  await check('hands-free',async()=>{
   await home();await click('#hands');await click('#go');
   await page.waitForFunction(()=>{const body=document.querySelector('main').innerText+' '+document.getElementById('announcer')?.textContent;return /voix|synthèse vocale/.test(body)&&document.querySelector('#go')||document.querySelector('#stage, #hands-stop')});
   const result=await inspect(page);return {heading:result.heading,notice:result.statuses,controls:result.buttons.map(x=>x.id)};
  });
  await check('progress',async()=>{
   await home();await click('#progress');const content=await text('main');assert.match(content,/Direction/);assert.match(content,/Rythme/);assert.match(content,/Harmonie/);await click('#back');await page.locator('#start').waitFor();return {trackedGroups:['Direction','Harmonie','Rythme'],return:'home'};
  });
  await check('settings-save-export',async()=>{
   await home();await click('#settings');const vol=page.locator('#vol');await show(vol);
   const value=await vol.inputValue();await vol.focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowRight');const changed=await vol.inputValue();assert.notEqual(changed,value);
   await home();await click('#settings');await show(vol);assert.equal(await vol.inputValue(),changed);
   const download=page.waitForEvent('download');const trigger=page.locator('#export');await show(trigger);await trigger.click();
   const file=await download;const data=fs.readFileSync(await file.path());const compressed=data[0]===0x1f&&data[1]===0x8b;const result=JSON.parse(compressed?require('node:zlib').gunzipSync(data):data);assert(typeof result==='object'&&result);return {before:value,saved:changed,download:file.suggestedFilename(),compressed,fields:Object.keys(result)};
  });
  await check('guide-chapters',async()=>{
   await jump('guide');const chapters=page.locator('main details');const count=await chapters.count();assert(count>=15);const observed=[];
   for(const section of await chapters.all()){const label=await section.locator('summary').innerText();if(!await section.evaluate(el=>el.open))await section.locator('summary').click();const body=await section.innerText();assert(body.length>label.length+15);observed.push(label);await section.locator('summary').click();}
   return {chapters:observed};
  });
  await check('accompaniment-generate-play-stop',async()=>{
   await jump('accompaniment');await page.locator('#accompaniment-style').selectOption('funk');await click('#accompaniment-generate');
   const summary=await text('#accompaniment-summary');assert.match(summary,/funk/i);await click('#accompaniment-play');await ready('#accompaniment-stop');await click('#accompaniment-stop');
   await ready('#accompaniment-play');return {summary,afterStop:await text('#accompaniment-status')};
  });
  await check('score-example-navigation',async()=>{
   await jump('score');await click('#score-open-complete');await ready('#score-next');const names=await page.locator('main h2').allTextContents();await click('#score-next');
   const state=await text('main');assert.match(state,/mesure 2/i);await click('#score-prev');assert.match(await text('main'),/mesure 1/i);
   return {opened:names,measureForward:2,measureBack:1};
  });
  await check('production-real-grade',async()=>{
   await jump('production');await page.locator('#production-count').selectOption('3');await click('#production-play');const fields=page.locator('#production-answers input');assert.equal(await fields.count(),3);
   for(const field of await fields.all())await field.fill('0 +2');await ready('#production-submit');await click('#production-submit');
   const saved=await text('#production-status');assert.match(saved,/conservé/i);const entry=await page.evaluate(()=>JSON.parse(localStorage.getItem('earforge.production.1')).at(-1));
   assert.equal(entry.perVoice.length,3);return {voices:3,score:entry.accuracy,seed:entry.seed,stored:true};
  });
  await check('vocal-start-play-stop',async()=>{
   await jump('vocal');await click('#vocal-start');await page.locator('#vocal-title').waitFor();const exercise=await text('#vocal-title');await ready('#vocal-play-pause');await click('#vocal-play-pause');await ready('#vocal-audio-stop');await click('#vocal-audio-stop');
   const status=await text('#vocal-player-status');await click('#vocal-stop');await page.locator('#vocal-start').waitFor();return {exercise,status,return:'vocalSetup'};
  });
  await check('rhythm-start-stop',async()=>{
   await jump('dictation');await click('#rd-start');await page.locator('#rd-stage').waitFor();const heading=await text('main h1');await click('#rd-state');
   await click('#rd-stop-bottom');await page.waitForFunction(()=>!document.querySelector('#rd-state'));return {heading,result:await text('main h1')};
  });
  await labs();const ids=await page.locator('[data-tool-id]').evaluateAll(all=>all.map(b=>b.dataset.toolId));
  for(const id of ids)await check('lab:'+id,async()=>{
   await lab(id);
   if(['pulse-grid','polyrhythm-grid'].includes(id)){await click('#lab-practice-start');await ready('[data-choice]');const count=await page.locator('[data-choice]').count();assert(count>=2);return {route:'curriculum to ordinary question',choices:count};}
   if(id==='midi-performance'){const message=await text('main');const settings=page.locator('#lab-settings');await settings.click();await page.locator('#midi-input').waitFor({state:'attached'});return {initial:message.slice(0,250),destination:'settings'};}
   if(['access-latency','transfer-profile'].includes(id)){const heading=await text('h1');const report=await text('main');assert(report.length>130);await click('#lab-done');await page.locator('[data-tool-id]').first().waitFor();return {heading,excerpt:report.slice(0,200),returned:true};}
   if(id==='intonation-context')await click('#tuning-adaptive');
   const before=await text('main h1');await click('#lab-listen');
   const selectors='#lab-area > .choices button:not([disabled]), #recall-skip:not([disabled])';
   await ready(selectors);
   const choice=page.locator(selectors).first();const label=await choice.innerText();await accept(choice);
   const next='#lab-next,#frontier-next,#recall-next,#lab-done,#melody-save,#harmony-save';
   await page.waitForFunction(s=>[...document.querySelectorAll(s)].some(e=>e.checkVisibility()&&!e.disabled),next,{timeout:10000});
   const state=await inspect(page);const result=(await text('#lab-area')).trim()||(await text('main')).trim();
   if(await page.locator('#lab-back').count()){await click('#lab-back');await page.locator('[data-tool-id]').first().waitFor();}
   return {heading:before,choice:label,feedback:result.slice(0,310),next:state.buttons.filter(b=>b.id?.includes('next')||b.id==='lab-done').map(b=>b.label)};
  });
  const result={schema:'earforge.transversal.actions70.v1',status:rows.every(r=>r.ok)&&!errors.length?'PASS':'FAIL',version,browser:browser.version(),manifestSha256:sha(path.join(pub,'INTEGRITE.json')),suiteSha256:sha(__filename),selection,errors,rows};
  fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
 }finally{await close()}
})().catch(e=>{console.error(e);process.exitCode=1});
