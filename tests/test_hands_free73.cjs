'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {launch} = require('../tools/browser_runtime65.cjs');
const publicDir = path.resolve(process.env.EARFORGE_PUBLIC || path.join(__dirname, '../public'));
const manifestBytes = fs.readFileSync(path.join(publicDir, 'INTEGRITE.json'));
const files = new Set(['INTEGRITE.json', ...JSON.parse(manifestBytes).files.map(f => f.path)]);
const mime = {'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.webmanifest':'application/manifest+json','.css':'text/css','.json':'application/json'};
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!files.has(name)) return res.writeHead(404).end();
  res.setHeader('Content-Type', mime[path.extname(name)] || 'application/octet-stream');
  fs.createReadStream(path.join(publicDir, name)).pipe(res);
});

// The voice callbacks and the screen wake-lock request are externally
// controlled. The release's music engine, native source nodes and store run.
function observePlayback({holdLock}) {
  let resolveLock;
  const proof = window.handsProof = {spoken:[], starts:0, locks:0, releases:0};
  const requests = [];
  Object.defineProperty(window, 'speechSynthesis', {value:{
    getVoices:() => [], addEventListener(){}, resume(){}, cancel(){},
    speak(utterance) {
      const {onend, onerror} = utterance;
      requests.push({onend, onerror});
      proof.spoken.push(utterance.text);
      utterance.onstart?.();
    }
  }});
  proof.settle = (index, failed) => {
    const pending = requests[index];
    if (failed) pending.onerror?.({error:'synthesis-failed'});
    else pending.onend?.();
  };
  Object.defineProperty(navigator, 'wakeLock', {value:{
    request() {
      proof.locks++;
      const lock = {release:async () => {proof.releases++;}};
      if (!holdLock) return Promise.resolve(lock);
      return new Promise(resolve => { resolveLock = () => resolve(lock); });
    }
  }});
  proof.allowLock = () => resolveLock?.();
  for (const Type of [window.AudioBufferSourceNode, window.OscillatorNode]) {
    const original = Type.prototype.start;
    Type.prototype.start = function(...args) {
      const result = original.apply(this, args);
      if (this.context instanceof AudioContext) proof.starts++;
      return result;
    };
  }
}

async function statistics(page) {
  return page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('earforge.state.12'));
    const s = EarForgeLearning.sanitizeState(raw, EarForgeCatalog);
    return {counts:s.counters, sessions:s.sessions.filter(x => x.mode==='hands'), attempts:s.attempts.length,
      exposures:Object.values(s.units).reduce((n, unit) => n+unit.exposures, 0)};
  });
}
async function main() {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  let browser;
  const rows = [];
  try {
    browser = await launch();
    async function check(name, holdLock, journey) {
      const context = await browser.newContext({locale:'fr-FR'});
      try {
        const page = await context.newPage();
        page.setDefaultTimeout(12000);
        const errors = [];
        page.on('pageerror',e => errors.push(e.message));
        await page.addInitScript(observePlayback, {holdLock});
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.locator('#hands').click();
        await page.locator('#hf').selectOption('direction');
        await page.locator('#hs').focus();
        await page.keyboard.press('Home');
        await page.locator('#go').click();
        await page.waitForFunction(() => handsProof.spoken.length===1 && handsProof.locks===1);
        const detail = await journey(page);
        assert.deepEqual(errors, []);
        rows.push({name,ok:true,detail});
      } catch(e) {
        rows.push({name,ok:false,error:e.message});
      } finally {
        await context.close();
      }
    }
    await check('Arrêter pendant la première annonce ne crée pas de séance et invalide les réponses tardives',true,async page => {
      const old = await page.locator('#stop').innerText();
      assert.equal(old,'Arrêter');
      await page.locator('#stop').focus();
      await page.keyboard.press('Enter');
      await page.locator('#hands').waitFor();
      await page.evaluate(() => {handsProof.settle(0,false);handsProof.allowLock();});
      await page.waitForFunction(() => handsProof.releases===1);
      const status = await statistics(page);
      const callbacks=await page.evaluate(() => ({starts:handsProof.starts, spoken:handsProof.spoken.length, releases:handsProof.releases, focus:document.activeElement.tagName}));
      assert.deepEqual(callbacks,{starts:0,spoken:1,releases:1,focus:'H1'});
      assert.equal(status.sessions.length,0,JSON.stringify(status));
      assert.equal(status.counts.sessions,0);assert.equal(status.counts.hands,0);assert.equal(status.exposures,0);
      return {status, callbacks};
    });
    await check('La fin de l’annonce lance la musique même si le verrou d’écran reste en attente',true,async page => {
      assert.equal(await page.evaluate(() => handsProof.starts),0);
      await page.evaluate(() => handsProof.settle(0,false));
      const started=await page.waitForFunction(() => handsProof.starts>0,null,{timeout:3500}).then(()=>true,()=>false);
      await page.locator('#stop').click();
      await page.evaluate(() => handsProof.allowLock());
      await page.waitForFunction(() => handsProof.releases===1);
      assert(started,'La première phrase musicale reste bloquée derrière la demande de maintien de l’écran.');
      const s=await statistics(page);assert.equal(s.sessions.length,0);assert.equal(s.exposures,0);
      return {nativeSoundBeforeLockResolution:started, lateLockReleased:true};
    });
    for (const outcome of ['nextPrompt','nextAnswer','stop']) {
      const names={nextPrompt:'Conserver une écoute achevée si l’annonce suivante échoue',nextAnswer:'Une réponse interrompue reste exclue du bilan des écoutes achevées',stop:'Arrêter au clavier après une écoute complète conserve un seul bilan'};
      await check(names[outcome],false,async page => {
        await page.evaluate(() => handsProof.settle(0,false));
        await page.waitForFunction(() => handsProof.starts>0);
        await page.waitForFunction(() => handsProof.spoken.length===2);
        const before=await statistics(page);assert.equal(before.counts.hands,0);
        await page.evaluate(() => handsProof.settle(1,false));
        await page.waitForFunction(() => handsProof.spoken.length===3);
        if (outcome==='nextAnswer') {
          await page.evaluate(() => handsProof.settle(2,false));
          await page.waitForFunction(() => handsProof.spoken.length===4);
        }
        if(outcome==='stop') {
          await page.locator('#stop').focus();
          await page.keyboard.press('Enter');
          await page.locator('#hands').waitFor();
          await page.evaluate(() => handsProof.settle(2,false));
        } else {
          await page.evaluate(() => handsProof.settle(handsProof.spoken.length-1,true));
          await page.locator('#go').waitFor();
        }
        const s=await statistics(page);
        assert.equal(s.counts.hands,1);assert.equal(s.exposures,1);assert.equal(s.attempts,0);
        assert.equal(s.counts.sessions,1,JSON.stringify(s));assert.equal(s.sessions.length,1);
        const [session]=s.sessions;
        assert.equal(session.count,1);assert.equal(session.fatigue,0);assert.equal(session.load.active,0);assert(session.load.passive>0);
        assert.equal(await page.evaluate(() => document.activeElement.tagName),'H1');
        return {beforeAnswer:before.counts.hands, completed:s.counts.hands, sessions:s.sessions.length, attempts:s.attempts,
          sessionCount:session.count, activeLoad:session.load.active, passiveLoad:session.load.passive, focus:'H1'};
      });
    }
    const result={status:rows.every(x=>x.ok)?'PASS':'FAIL',version:JSON.parse(fs.readFileSync(path.join(publicDir,'release.json'))).version,
      browser:browser.version(),manifestSHA256:crypto.createHash('sha256').update(manifestBytes).digest('hex'),rows};
    if(process.env.EARFORGE_REPORT)fs.writeFileSync(process.env.EARFORGE_REPORT,JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result));
    process.exitCode=result.status==='PASS'?0:1;
  } finally {
    if(browser)await browser.close();
    server.closeAllConnections();await new Promise(resolve => server.close(resolve));
  }
}
main().catch(e => { console.error(e);process.exitCode=1; });
