'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const {open,sha}=require('./native.cjs');
const [pub,out]=process.argv.slice(2);
const xml='<?xml version="1.0"?><score-partwise version="3.1"><work><work-title>Épreuve transversale</work-title></work><part-list><score-part id="P1"><part-name>Flûte</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type></note></measure></part></score-partwise>';
(async()=>{
 const {browser,page,home,plus,labs,errors,close}=await open(pub);const rows=[],shortcuts=[];
 const click=s=>page.locator(s).first().click();
 async function openTool(id){await labs();const b=page.locator('[data-tool-id="'+id+'"]');for(const x of await b.locator('xpath=ancestor::details').all())if(!await x.evaluate(n=>n.open))await x.locator('summary').click();await b.click();}
 async function branch(name,fn){try{rows.push({name,ok:true,result:await fn()})}catch(e){rows.push({name,ok:false,error:e.message.slice(0,700),screen:(await page.locator('main').innerText().catch(()=>'' )).slice(-620)})}console.log(name,rows.at(-1).ok,rows.at(-1).error||'')}
 try{
  await home();const version=await page.evaluate(()=>EarForgeRelease.version);
  await branch('local-calendar-reminder',async()=>{
   await click('#settings');const b=page.locator('#reminder-calendar');await b.waitFor({state:'attached'});const sections=await b.locator('xpath=ancestor::details').all();
   for(const d of sections)if(!await d.evaluate(x=>x.open))await d.locator(':scope > summary').click();
   await b.click();const guidance=await page.locator('#reminder-status').innerText();A.match(guidance,/heure choisie/);
   await page.locator('[name=reminder-mode][value=fixed]').check();await page.locator('[name=reminder-day]').first().check();
   const link=page.waitForEvent('download',{timeout:10000});await b.click();const file=await link;const body=fs.readFileSync(await file.path(),'utf8');
   A.match(body,/BEGIN:VCALENDAR/);A.match(body,/BEGIN:VEVENT/);A.match(body,/DTSTART/);return {file:file.suggestedFilename(),calendar:true,event:true,guidance};
  });
  await branch('score-import-invalid-recovery',async()=>{
   await plus();await click('#plus-score');const input=page.locator('#score-fichier-musicxml');
   await input.setInputFiles({name:'essai.musicxml',mimeType:'application/xml',buffer:Buffer.from(xml)});
   await page.waitForFunction(()=>document.querySelector('main')?.innerText.includes('Épreuve transversale'));
   const loaded=await page.locator('#score-status').innerText();
   await input.setInputFiles({name:'invalide.musicxml',mimeType:'application/xml',buffer:Buffer.from('<wrong/>')});
   await page.waitForFunction(()=>document.querySelector('#score-status')?.innerText.includes('Import refusé'));
   const rejected=await page.locator('#score-status').innerText();A.match(rejected,/précédente reste ouverte/);
   return {loaded,rejected};
  });
  await branch('vocal-reference-microphone-unavailable',async()=>{
   await plus();await click('#plus-vocal');await click('#vocal-reference');const b=page.getByRole('button',{name:'Démarrer le microphone'});
   await b.click();await page.waitForFunction(()=>/refusée|Aucun microphone|indisponible|pas pu démarrer/.test(document.querySelector('#vocal-reference-panel')?.innerText),null,{timeout:20000});
   const status=await page.locator('#vocal-reference-panel [role=status]').allInnerTexts();await click('#vocal-reference-back');await page.locator('#vocal-start').waitFor();return {status,returned:true,physicalRecording:false};
  });
  await labs();const ids=await page.locator('[data-tool-id]').evaluateAll(a=>a.map(x=>x.dataset.toolId));
  for(const id of ids){
   await openTool(id);const enabled=await page.locator('#lab-course,#lab-reconstruct').evaluateAll(a=>a.filter(b=>b.checkVisibility()).map(x=>x.id));
   for(const kind of enabled){
    shortcuts.push({id,kind});await branch(id+'-'+kind,async()=>{
     await openTool(id);await click('#'+kind);
     if(kind==='lab-course'){
      await page.locator('#lab-practice-start,#lab-settings').first().waitFor();const h=await page.locator('h1').innerText();const next=await page.locator('#lab-practice-start,#lab-settings').first().innerText();return {destination:h,next};
     }
     await page.locator('#production-submit').waitFor();const name=await page.locator('h1').innerText();await page.getByRole('button',{name:'Retour',exact:true}).click();await page.locator('[data-tool-id]').first().waitFor();return {destination:name,returned:true};
    });
   }
  }
  const report={schema:'earforge.transversal.branches70.v1',status:rows.every(r=>r.ok)&&!errors.length?'PASS':'FAIL',version,manifestSha256:sha(path.join(pub,'INTEGRITE.json')),browser:browser.version(),shortcuts,rows,errors};
  fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 }finally{await close()}
})().catch(e=>{console.error(e);process.exitCode=1});
