const { voiceOverTest: test } = require('@guidepup/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const origin='http://127.0.0.1:8765/';
const routes={
 home:{enter:[],control:'#start',match:/séance du jour|commencer|reprendre la séance/i},
 chant:{enter:['#plus','#plus-vocal'],control:'#vocal-start',match:/démarrer l.entraînement/i,result:'#vocal-read-instruction',next:/lire la consigne/i},
 partition:{enter:['#plus','#plus-score'],control:'#score-open-complete',match:/ouvrir un morceau complet/i,result:'#score-unit-guided'},
 laboratory:{enter:['#plus','#plus-labs'],control:'[data-tool-id]:visible',match:/.+/,result:'#lab-back',primary:'#lab-start'}
};
for (const [name,route] of Object.entries(routes)){
 test(name, async({page,voiceOver,browser})=>{
   const dir=path.join(__dirname,'results');fs.mkdirSync(dir,{recursive:true});
   const file=path.join(dir,name+'.json'), state={name,status:'RUNNING',version:browser.version(),reader:'Apple VoiceOver',steps:[]};
   const write=()=>fs.writeFileSync(file,JSON.stringify(state,null,2));
   const step=(action,data={})=>{state.steps.push({at:new Date().toISOString(),action,...data});write();console.log(action,JSON.stringify(data).slice(0,350));};
   const capture=async (action,fn)=>{
     const previous=(await voiceOver.spokenPhraseLog()).length;
     await fn();
     const phrase=await voiceOver.lastSpokenPhrase();
     const history=(await voiceOver.spokenPhraseLog()).slice(previous);
     const item=await voiceOver.itemText();
     step(action,{source:'VoiceOver',phrase,history,item});
     return phrase;
   };
   const describe=async(selector,pattern)=>{
     const loc=page.locator(selector).first();await loc.waitFor();
     await loc.focus();await page.waitForTimeout(280);
     let phrase=await capture('Describe the browser-focused control '+selector,()=>voiceOver.perform(voiceOver.keyboardCommands.describeItem));
     if(!pattern.test(phrase)) {
       // Ask VoiceOver to move its cursor to the keyboard focus explicitly.
       if(voiceOver.keyboardCommands.moveCursorToKeyboardFocus){
         await voiceOver.perform(voiceOver.keyboardCommands.moveCursorToKeyboardFocus,{capture:false});
         phrase=await capture('Describe the current keyboard focus',()=>voiceOver.perform(voiceOver.keyboardCommands.describeItem));
       }
     }
     assert.match(phrase,pattern);return phrase;
   };
   try{
     await page.goto(origin);await page.locator('#start').waitFor({timeout:50000});
     state.app=await page.evaluate(()=>EarForgeRelease.version);assert.equal(state.app,'11.78.0');
     try{state.macOS=execFileSync('sw_vers',{encoding:'utf8'}).trim();state.readerVersion=voiceOver.version;}catch{}
     step('Application loaded');
     for(const selector of route.enter){await page.locator(selector).click();step('Open route using the native page control',{selector});}
     await page.locator(route.control).first().waitFor();
     const title=await page.locator('main h1').first().innerText();
     step('Visible browser heading',{title});
     await voiceOver.navigateToWebContent();
     step('VoiceOver entered the web content');
     const label=await page.locator(route.control).first().getAttribute('aria-label');
     const buttonText=await page.locator(route.control).first().innerText();
     let target=route.match;
     if(name==='laboratory'){const name=(await page.locator(route.control).first().locator('strong').innerText()).trim(); assert(name.length>2);target=new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');}
     step('Native browser control for cross-check',{label,buttonText});
     await describe(route.control,target);
     if(route.result){
       await capture('Activate using VoiceOver',()=>voiceOver.act());
       await page.locator(route.result).waitFor({state:'visible',timeout:18000});
       step('Browser reached destination after VoiceOver activation',{result:route.result});
     }
     if(route.next){
       await describe(route.result,route.next);
       const written=await page.locator('#vocal-instruction').innerText();
       assert(written.length>10);
       const leader=written.slice(0,18).toLocaleLowerCase('fr');
       const phrase=await capture('VO previous item from the instruction button',()=>voiceOver.previous());
       assert(phrase.toLocaleLowerCase('fr').includes(leader),'The reader reaches the written musical instruction');
       step('Written instruction compared with the reader output',{written});
     }
     if(route.primary&&await page.locator(route.primary).count()){
       await describe(route.primary,/démarrer|commencer/i);
       await capture('Start the laboratory with VoiceOver',()=>voiceOver.act());
       const listen=page.locator('#lab-listen');if(await listen.count()){await describe('#lab-listen',/écouter/i);}
     }
     state.status='PASS';
   }catch(e){state.status='FAIL';state.error=String(e.stack||e);throw e;}
   finally{write();}
 });
}

// This journey traverses controls with VoiceOver itself, from the home screen.
// The browser is used only to load the page and observe navigation results.
test('reader-only singing journey', async ({page,voiceOver,browser})=>{
  const file=path.join(__dirname,'results','voiceover-navigation.json');
  const proof={browser:browser.version(),reader:'Apple VoiceOver',readerAsset:voiceOver.version,status:'RUNNING',steps:[]};
  const record=(action,phrase,items={})=>{
    proof.steps.push({action,phrase,...items});
    fs.writeFileSync(file,JSON.stringify(proof,null,2));
  };
  async function findControl(pattern){
    const current=await voiceOver.lastSpokenPhrase();
    if(pattern.test(current))return current;
    for(let n=0;n<28;n++){
      await voiceOver.perform(voiceOver.keyboardCommands.findNextControl);
      const spoken=await voiceOver.lastSpokenPhrase();
      record('VO next control',spoken);
      if(pattern.test(spoken))return spoken;
    }
    throw Error('VoiceOver did not find '+String(pattern));
  }
  async function activate(pattern,selector){
    await findControl(pattern);
    await voiceOver.act();
    record('VO activate',await voiceOver.lastSpokenPhrase());
    await page.locator(selector).first().waitFor({state:'visible'});
  }
  try{
    await page.goto(origin);await page.locator('#start').waitFor({timeout:50000});
    assert.equal(await page.evaluate(()=>EarForgeRelease.version),'11.78.0');
    await voiceOver.navigateToWebContent();
    record('VO entered web content',await voiceOver.lastSpokenPhrase());
    await activate(/^Plus\b.*(?:button|bouton)/i,'#plus-vocal');
    await activate(/(?:vocal|chant).*(?:button|bouton)/i,'#vocal-start');
    await activate(/démarrer l.entraînement/i,'#vocal-read-instruction');
    await findControl(/lire la consigne/i);
    const instruction=await page.locator('#vocal-instruction').innerText();
    assert(instruction.length>10);
    record('Browser confirms the active instruction',null,{instruction});
    proof.status='PASS';
  }catch(e){proof.status='FAIL';proof.error=String(e.stack||e);throw e;}
  finally{fs.writeFileSync(file,JSON.stringify(proof,null,2));}
});

test('VoiceOver identifies the MIDI transcription export',async({page,voiceOver,browser})=>{
  const file=path.join(__dirname,'results','midi-transcription.json');
  const proof={status:'FAIL',browser:browser.version(),reader:'Apple VoiceOver'};
  try{
    await page.goto(origin);
    await page.locator('#start').waitFor({timeout:50000});
    proof.route=[];
    await page.evaluate(()=>{
      window.scoreJourney=[];
      for(const kind of ['keydown','click','focusin']) document.addEventListener(kind,event=>{
        const control=event.target.closest?.('button,input,main');
        if(control)window.scoreJourney.push({kind,id:control.id,key:event.key||null,trusted:event.isTrusted});
      },true);
    });
    await page.locator('#plus').click({timeout:50000});
    const scoreControl=page.getByRole('button',{name:/^Partition accessible/});
    await scoreControl.focus();
    await scoreControl.press('Enter');
    try{
      await page.locator('#score-open-complete').waitFor({state:'visible',timeout:20000});
    }finally{
      proof.route=await page.evaluate(()=>({actions:window.scoreJourney,heading:document.querySelector('main h1')?.textContent||null,active:document.activeElement?.id||null}));
    }
    const track=Buffer.from([0,255,89,2,255,0,0,176,64,127,0,144,70,96,96,176,123,0,96,176,64,0,0,255,47,0]);
    const chunk=Buffer.alloc(8);chunk.write('MTrk');chunk.writeUInt32BE(track.length,4);
    const buffer=Buffer.concat([Buffer.from('4d54686400000006000000010060','hex'),chunk,track]);
    await page.locator('#score-fichier-musicxml').setInputFiles({name:'si-bemol.mid',mimeType:'audio/midi',buffer});
    await page.locator('#score-reader-page').waitFor({state:'visible'});
    const summary=page.locator('#score-status');
    proof.scoreAnnouncement={text:await summary.innerText(),live:await summary.getAttribute('aria-live'),atomic:await summary.getAttribute('aria-atomic')};
    assert.match(proof.scoreAnnouncement.text,/^si-bemol\.mid\./);assert.equal(proof.scoreAnnouncement.live,'polite');assert.equal(proof.scoreAnnouncement.atomic,'true');
    proof.transcription=await page.locator('#score-transcript').innerText();
    assert.match(proof.transcription,/si bémol/i);assert.match(proof.transcription,/fa majeur/i);
    await page.locator('#score-settings summary').click();
    const button=page.locator('#score-export-xml');
    await voiceOver.navigateToWebContent();await button.focus();
    if(voiceOver.keyboardCommands.moveCursorToKeyboardFocus)await voiceOver.perform(voiceOver.keyboardCommands.moveCursorToKeyboardFocus,{capture:false});
    await voiceOver.perform(voiceOver.keyboardCommands.describeItem);proof.spoken=await voiceOver.lastSpokenPhrase();
    assert.match(proof.spoken,/exporter la transcription MIDI en MusicXML/i);
    proof.status='PASS';
  }catch(error){proof.error=String(error.stack||error);throw error;}
  finally{fs.writeFileSync(file,JSON.stringify(proof,null,2));}
});
