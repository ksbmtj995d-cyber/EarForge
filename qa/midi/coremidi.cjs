'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http');
const {spawn,execFileSync}=require('node:child_process'),readline=require('node:readline');
const {chromium}=require('playwright-core');
const [product,outfile]=process.argv.slice(2),permissionOrigin='http://127.0.0.1';
const manifest=fs.readFileSync(path.join(product,'INTEGRITE.json'));
const report={schema:'earforge.coremidi.v1',status:'RUNNING',productSha:process.env.PRODUCT_SHA,manifestSha256:crypto.createHash('sha256').update(manifest).digest('hex'),release:JSON.parse(fs.readFileSync(path.join(product,'release.json'))).version,os:execFileSync('sw_vers',['-productVersion'],{encoding:'utf8'}).trim(),cases:[],pageErrors:[]};
const inventory=new Set(['INTEGRITE.json',...JSON.parse(manifest).files.map(r=>r.path)]);
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.bin':'application/octet-stream','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{const n=new URL(req.url,permissionOrigin).pathname.slice(1)||'index.html';if(!inventory.has(n)){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(n)]||'application/octet-stream'});fs.createReadStream(path.join(product,n)).pipe(res)});
let browser,ports;
async function main(){
  assert.equal(report.manifestSha256,'e67c08451772ba9eb975fc219980f328551bc31ace56f857056adc02b2a5666b');assert.equal(report.release,'11.68.0');
  ports=spawn(process.env.NATIVE_PORTS,[],{stdio:['pipe','pipe','inherit']});
  const replies=readline.createInterface({input:ports.stdout})[Symbol.asyncIterator]();
  const reply=async expected=>{const msg=await replies.next();assert.equal(msg.value,expected,'CoreMIDI bridge reply');};
  const command=async cmd=>{ports.stdin.write(cmd+'\n');await reply('OK');};
  await reply('READY');
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin=permissionOrigin+':'+server.address().port;
  const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  browser=await chromium.launch({executablePath:chrome,headless:true,args:['--autoplay-policy=no-user-gesture-required']});
  report.browser=await browser.version();
  const context=await browser.newContext({locale:'fr-FR'}),page=await context.newPage();
  page.setDefaultTimeout(25000);page.on('pageerror',e=>report.pageErrors.push(String(e)));
  await context.grantPermissions(['midi','midi-sysex'],{origin});
  await page.goto(origin);await page.locator('#settings').waitFor();
  await page.evaluate(async()=>{
    const access=await navigator.requestMIDIAccess({sysex:false});
    const observed=new WeakSet(),w={access,messages:[],states:[],references:[],native:Function.prototype.toString.call(Navigator.prototype.requestMIDIAccess)};
    function attach() {
      for(const port of access.inputs.values()){
        if(observed.has(port)||port.state==='disconnected'||!(port.name||'').includes('EarForge QA'))continue;
        observed.add(port);port.addEventListener('midimessage',event=>{
          w.messages.push({port:port.name,bytes:[...event.data],timestamp:event.timeStamp,interface:event.constructor.name,trusted:event.isTrusted});
        });
      }
    }
    access.addEventListener('statechange',event=>{w.states.push({name:event.port.name,state:event.port.state,connection:event.port.connection});attach()});
    attach();window.midiObserver=w;
    const proto=globalThis.EarForgeAudio.AudioEngine.prototype,old=proto.play;
    proto.play=function(spec,...args){if(spec.kind==='melody')w.references.push({notes:[...spec.values],beat:spec.duration+spec.gap});return old.call(this,spec,...args);};
  });
  await page.waitForFunction(()=>[...midiObserver.access.inputs.values()].filter(p=>p.name.includes('EarForge QA')).length===2);
  report.native=await page.evaluate(()=>({webMidi:midiObserver.native,ports:[...midiObserver.access.inputs.values()].map(p=>({name:p.name,manufacturer:p.manufacturer,state:p.state})),secure:isSecureContext}));
  assert.match(report.native.webMidi,/\[native code\]/);assert(report.native.secure);
  await page.locator('#settings').click();
  async function expand(sel){const group=page.locator(sel).locator('xpath=ancestor::details');if(!await group.evaluate(n=>n.open))await group.locator('summary').click();}
  await expand('#session-guidance-setting');await page.locator('#session-guidance-setting').uncheck();
  const tempoSlider=page.locator('#sd');await tempoSlider.focus();await tempoSlider.press('Home');
  for(let step=0;step<12;step++)await tempoSlider.press('ArrowRight');
  assert.equal(await tempoSlider.inputValue(),'60');
  await expand('#midi-input');await page.locator('#midi-input').check();await page.locator('#back').click();
  await page.locator('#plus').click();await page.locator('#plus-labs').click();await expand('#midi-lab');await page.locator('#midi-lab').click();
  async function capture(){
    if(await page.locator('#lab-start').count())await page.locator('#lab-start').click();
    await page.locator('#lab-listen').click();await page.locator('#midi-begin').waitFor();await page.locator('#midi-begin').click();
    await page.waitForFunction(()=>document.activeElement.id==='midi-stop');
    const ref=await page.evaluate(()=>midiObserver.references.at(-1));
    assert.equal(ref.notes.length,8);assert.equal(Math.round(60/ref.beat),60);return ref;
  }
  const counts=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('earforge.state.12')).performance.filter(p=>p.kind==='midiMelodyRecall').length);
  const records=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('earforge.state.12')).performance.filter(p=>p.kind==='midiMelodyRecall').at(-1));
  const inputMessageCount=async()=>page.evaluate(()=>midiObserver.messages.length);
  for(const tempo of [60,120]){
    const ref=await capture(),before=await inputMessageCount(),beforeStore=await counts();
    await command('play 3 '+tempo+' '+ref.notes.join(','));
    await page.waitForFunction(n=>midiObserver.messages.length>=n+32,before);
    const raw=await page.evaluate(n=>midiObserver.messages.slice(n),before);
    assert(raw.every(e=>e.trusted&&e.interface==='MIDIMessageEvent'));assert.equal(new Set(raw.map(e=>e.port)).size,2);
    await page.locator('#midi-stop').click();await page.locator('#midi-retry').waitFor();
    const record=await records(),summary=await page.locator('main').innerText();
    assert.equal(await counts(),beforeStore+1);assert.equal(record.metrics.performance.noteOns,8);assert.equal(record.metrics.performance.chordCount,0);assert.equal(Math.round(record.score*100),100);
    const measured=60000/record.metrics.performance.timing.observedIntervalMs;
    assert(Math.abs(measured-tempo)<2,'Observed tempo '+measured+' vs '+tempo);assert.match(summary,new RegExp('Tempo moyen joué : '+Math.round(measured)+' battements par minute. Tempo demandé : 60.'));
    report.cases.push({tempo,measured,shouldPlay:ref.notes,heardFromDevices:raw,record,summary});
    await page.locator('#midi-retry').click();
  }
  const ref=await capture(),beforeStore=await counts();
  await command('play 1 120 '+ref.notes.slice(0,3).join(','));
  await page.waitForFunction(()=>document.querySelector('#midi-note-count')?.textContent.startsWith('3 notes'));
  await command('unplug 0');await page.waitForFunction(()=>document.activeElement?.tagName==='H1'&&document.activeElement.textContent.includes('déconnecté'));
  const after=await counts();assert.equal(after,beforeStore);assert.match(await page.locator('main').innerText(),/Aucune mesure enregistrée/);
  report.interrupted={status:'PASS',priorRecords:beforeStore,afterRecords:after,focus:await page.locator('h1').innerText()};
  await command('plug 0');await page.waitForFunction(()=>[...midiObserver.access.inputs.values()].filter(p=>p.state==='connected'&&p.name.includes('EarForge QA')).length===2);
  await page.locator('#midi-retry').click();const retry=await capture();await command('play 1 120 '+retry.notes.join(','));
  await page.waitForFunction(()=>document.querySelector('#midi-note-count')?.textContent.startsWith('8 notes'));await page.locator('#midi-stop').click();await page.locator('#lab-done').waitFor();assert.equal(await counts(),beforeStore+1);
  report.recovered={notes:(await records()).metrics.performance.noteOns,score:(await records()).score,records:await counts()};
  assert.equal(report.recovered.notes,8);assert.equal(Math.round(report.recovered.score*100),100);
  await page.locator('#lab-done').click();await page.waitForFunction(()=>document.activeElement.id==='midi-lab');
  report.states=await page.evaluate(()=>midiObserver.states);assert(report.states.some(e=>e.name.includes('Keyboard')&&e.state==='disconnected'));assert.deepEqual(report.pageErrors,[]);
  report.scope='Unmodified Web MIDI API in Chrome. Two native CoreMIDI virtual sources. Audio plans, memory result, timing, physical source disappearance and recovery. Clock latency of an actual external instrument was not measured.';report.status='PASS';
}
main().catch(e=>{report.status='FAIL';report.error=e.stack;process.exitCode=1;}).finally(async()=>{
 fs.writeFileSync(outfile,JSON.stringify(report,null,2)+'\n');console.log('EARFORGE_NATIVE_REPORT='+JSON.stringify(report));
 await browser?.close();ports?.stdin.end('quit\n');server.close();
});
