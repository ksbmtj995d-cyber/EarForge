const {voiceOverTest:test}=require('@guidepup/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve(__dirname,'../evidence'),candidate=require('../candidate.json'),origin='http://127.0.0.1:8765/';
const routes=[
 ['accueil',[],'#start','Séance du jour'],
 ['plus',['#plus'],'#plus-score','Partition accessible'],
 ['reglages',['#settings'],'#duration','Temps maximal souhaité'],
 ['progression',['#progress'],'#back','Retour'],
 ['vocal',['#plus','#plus-vocal'],'#vocal-start','entraînement'],
 ['dictee',['#plus','#plus-dictation'],'#rd-start','Démarrer'],
 ['guide',['#plus','#plus-guide'],'#back','Retour'],
 ['laboratoire',['#plus','#plus-labs'],'#free-recall-lab','Rappel libre'],
 ['partition',['#plus','#plus-score','#score-open-complete'],'#score-unit-guided','Dicter puis jouer'],
 ['saisie',['#plus','#plus-labs','#free-recall-lab','#lab-start'],'#free-recall-input','Votre réponse']
];
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
test('Énoncés VoiceOver réels dans les parcours',async({page,voiceOver,browser})=>{
 const report={reader:'VoiceOver macOS',engine:browser.version(),readerVersion:voiceOver.version,candidate,rows:[]};
 const save=()=>fs.writeFileSync(path.join(out,'vo.json'),JSON.stringify(report,null,2));
 for(const [name,steps,selector,word]of routes){
  const row={name,steps,word,observations:[]};report.rows.push(row);
  const observe=async(label,act)=>{
   const start=(await voiceOver.spokenPhraseLog()).length;
   await act();await page.waitForTimeout(300);
   const all=await voiceOver.spokenPhraseLog(),phrase=await voiceOver.lastSpokenPhrase();
   const item={label,history:all.slice(start),last:phrase};row.observations.push(item);save();return item;
  };
  try{
   await page.goto(origin);await page.locator('#start').waitFor({timeout:45000});
   if(name==='accueil'){
    row.initialFocus=await page.evaluate(()=>document.activeElement?.id);
    await observe('premier Tab',()=>page.keyboard.press('Tab'));
    row.firstTab=await page.evaluate(()=>({id:document.activeElement.id,label:document.activeElement.textContent}));
    await page.goto(origin);await page.locator('#start').waitFor();
   }
   for(const id of steps){
    const t=page.locator(id);
    for(const summary of await t.locator('xpath=ancestor::details[not(@open)]/summary').all())await summary.press('Enter');
    await t.press('Enter');
   }
   if(name==='saisie'){
    await page.locator('#free-recall-input').waitFor({timeout:15000});
    if(!await page.locator('#free-recall-input').isEnabled()&&await page.locator('#lab-listen').count())await page.locator('#lab-listen').press('Enter');
    await page.waitForFunction(()=>!document.getElementById('free-recall-input').disabled,null,{timeout:50000});
   }
   await page.locator(selector).waitFor({state:'attached',timeout:20000});
   row.title=await page.locator('h1').first().innerText();row.selector=selector;
   await observe('entrée dans le contenu web',()=>voiceOver.navigateToWebContent());
   for(let i=0;i<10;i++)await observe('élément suivant '+(i+1),()=>voiceOver.next());
   for(const summary of await page.locator(selector).locator('xpath=ancestor::details[not(@open)]/summary').all()) await summary.press('Enter');
   await page.locator(selector).focus();
   if(voiceOver.keyboardCommands.moveCursorToKeyboardFocus)await voiceOver.perform(voiceOver.keyboardCommands.moveCursorToKeyboardFocus,{capture:false});
   const positive=await observe('nom du contrôle au focus',()=>voiceOver.perform(voiceOver.keyboardCommands.describeItem));row.positive=norm(positive.last+' '+positive.history.join(' ')).includes(norm(word));
   if(name==='partition'){
    await page.locator('#score-next').press('Enter');row.selectedMeasure=await page.locator('#score-measure-select').inputValue();
    const source=page.locator('#score-transcript');row.visibleTranscript=await source.innerText();await source.focus();
    if(voiceOver.keyboardCommands.moveCursorToKeyboardFocus)await voiceOver.perform(voiceOver.keyboardCommands.moveCursorToKeyboardFocus,{capture:false});
    await observe('lecture de la dictée visible',()=>voiceOver.perform(voiceOver.keyboardCommands.describeItem));
    for(let n=0;n<3;n++)await observe('lecture successive de la dictée '+n,()=>voiceOver.next());
    row.retours=[];for(let n=0;n<3;n++){
     const back=page.getByRole('button',{name:'Retour',exact:true}).first();if(!await back.isVisible())break;
     await observe('retour '+(n+1),()=>back.press('Enter'));row.retours.push(await page.evaluate(()=>({id:document.activeElement.id,titre:document.querySelector('h1')?.textContent})));
    }
   }
   if(name==='saisie'){await page.locator(selector).focus();await observe('saisie par touches',()=>page.keyboard.type('do'));row.typed=await page.locator(selector).inputValue();assert.equal(row.typed,'do');}
   row.status='MESURÉ';
  }catch(error){row.status='INCOMPLET';row.error=String(error.stack||error).slice(0,1700)}
  save();
 }
 assert(report.rows.some(x=>x.positive));assert(report.rows.filter(x=>x.status==='MESURÉ').length>=7);
});
test('premier geste de lancement',async({page,voiceOver})=>{
 const script=fs.readFileSync(path.resolve(__dirname,'../audio.js'),'utf8');
 const rows=[];
 for(const [name,route,id]of [['quotidien',[],'#start'],['vocal',['#plus','#plus-vocal'],'#vocal-start'],['dictee',['#plus','#plus-dictation'],'#rd-start'],['accompagnement',['#plus','#plus-accompaniment'],'#accompaniment-play']]){
  const r={name,route,id};rows.push(r);
  try{
   await page.goto(origin);await page.locator('#start').waitFor();
   for(const s of route)await page.locator(s).press('Enter');
   await page.locator(id).waitFor({timeout:5000});r.initiallyDisabled=await page.locator(id).isDisabled();if(name==='accompagnement'&&r.initiallyDisabled){await page.locator('#accompaniment-generate').press('Enter');await page.waitForFunction(()=>!document.getElementById('accompaniment-play').disabled);r.preparation='Générer avant de mesurer Écouter'}
   await page.evaluate('('+script.trim()+')()');
   const from=(await voiceOver.spokenPhraseLog()).length;
   await page.locator(id).press('Enter');await page.waitForTimeout(6500);
   Object.assign(r,await page.evaluate(()=>({audio:window.qaAudio,heading:document.querySelector('h1')?.textContent,active:document.activeElement.id})));
   r.reader=(await voiceOver.spokenPhraseLog()).slice(from);r.status='MESURÉ';
  }catch(e){r.error=String(e).slice(0,500)}
 }
 fs.writeFileSync(path.join(out,'audio-un-geste.json'),JSON.stringify({candidate,rows},null,2));
});
