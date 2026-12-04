'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const {launch} = require('../tools/browser_runtime65.cjs');
const root = path.resolve(__dirname, '..');
const site = path.resolve(process.env.EARFORGE_PUBLIC || path.join(root, 'public'));
const output = process.env.EARFORGE_REPORT || path.join(root, 'audit', 'vocal_controls72.json');

// Generate a reference signal as a native MediaStream. EarForge still builds
// its own capture graph, detects the pitch from samples and releases the track.
function attachSineMicrophone() {
  Object.defineProperty(window, 'speechSynthesis', {value:{getVoices:() => [], cancel() {}, addEventListener() {}}});
  let token = 0;
  Object.defineProperty(crypto, 'randomUUID', {value:() => '00000000-0000-4000-8000-' + (++token).toString(16).padStart(12, '0')});
  let context, gain;
  window.vocalInputTracks = [];
  Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {value: async () => {
    if (!context) {
      context = new AudioContext();
      const oscillator = context.createOscillator();
      oscillator.frequency.value = 440;
      gain = context.createGain();
      oscillator.connect(gain);
      oscillator.start();
    }
    await context.resume();
    gain.disconnect();
    gain.gain.value = window.vocalInputLevel ?? 0.18;
    const destination = context.createMediaStreamDestination();
    gain.connect(destination);
    window.vocalInputTracks.push(destination.stream.getAudioTracks()[0]);
    return destination.stream;
  }});
}

async function main() {
  const server = http.createServer((request, response) => {
    const relative = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html';
    const filename = path.resolve(site, relative);
    if (!filename.startsWith(site + path.sep) || !fs.statSync(filename, {throwIfNoEntry:false})?.isFile()) {
      response.writeHead(404).end();
      return;
    }
    const types = {'.html':'text/html', '.js':'application/javascript', '.mjs':'application/javascript', '.json':'application/json', '.css':'text/css', '.webmanifest':'application/manifest+json'};
    response.setHeader('Content-Type', types[path.extname(filename)] || 'application/octet-stream');
    fs.createReadStream(filename).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  const rows = [];
  async function check(name, exercise) {
    try { rows.push({name, ok:true, detail:await exercise()}); }
    catch (error) { rows.push({name, ok:false, error:String(error.stack || error)}); }
    console.log(JSON.stringify(rows.at(-1)));
  }
  try {
    browser = await launch();
    const page = await browser.newPage({locale:'fr-FR'});
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(attachSineMicrophone);
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.locator('#plus').click();
    await page.locator('#plus-vocal').click();
    await page.locator('#vocal-style').selectOption('acoustic');
    await page.locator('#vocal-minutes').selectOption('5');
    await page.locator('#vocal-start').click();
    const play = page.locator('#vocal-play-pause');
    await play.click();
    await page.waitForFunction(() => document.querySelector('#vocal-play-pause')?.textContent === 'Mettre en pause');
    await page.getByText('Phrases, boucle et tempo', {exact:true}).click();
    await check('Le tempo saisi demeure applicable après une navigation au clavier pendant la lecture', async () => {
      const tempo = page.locator('#vocal-tempo');
      const original = await tempo.inputValue();
      const requested = original === '96' ? '108' : '96';
      await tempo.fill(requested);
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'vocal-tempo-apply');
      const position = await page.locator('#vocal-position').innerText();
      await page.waitForFunction(old => document.querySelector('#vocal-position').textContent !== old, position);
      const retained = await tempo.inputValue();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('#vocal-play-pause')?.textContent === 'Mettre en pause');
      const detail = await page.locator('#vocal-detail').innerText();
      assert.equal(retained, requested, 'Le lecteur a remplacé la valeur saisie, ' + detail);
      assert(detail.includes(requested + ' pulsations par minute'), detail);
      return {original, requested, retained, detail};
    });
    await check('Le microphone suspend le guide, analyse un la 440 Hz et libère la piste avant la reprise', async () => {
      const microphone = page.locator('#vocal-mic-start');
      await microphone.click();
      await page.waitForFunction(() => document.querySelector('#vocal-mic-status')?.textContent === 'Microphone prêt.');
      assert.equal(await play.getAttribute('aria-disabled'), 'true');
      const position = await page.locator('#vocal-position').innerText();
      await page.waitForTimeout(1150);
      assert.equal(await page.locator('#vocal-position').innerText(), position);
      await microphone.click();
      const observed = await page.locator('#vocal-mic-status').innerText();
      assert.match(observed, /1 note stable : La 4/);
      assert.equal(await page.evaluate(() => vocalInputTracks.at(-1).readyState), 'ended');
      assert.equal(await play.innerText(), 'Reprendre la lecture');
      await play.click();
      await page.waitForFunction(old => document.querySelector('#vocal-position').textContent !== old, position);
      return {observed, heldPosition:position, resumed:await page.locator('#vocal-position').innerText()};
    });
    await page.locator('#vocal-stop-bottom').click();
    await page.locator('#vocal-reference').click();
    await page.locator('#singing-reference').selectOption('69');
    await check('La comparaison de référence distingue la note chantée de la note demandée', async () => {
      const results = [];
      for (const midi of ['69', '71']) {
        await page.locator('#singing-reference').selectOption(midi);
        await page.locator('#singing-start').click();
        await page.waitForFunction(() => document.querySelector('#singing-status')?.textContent === 'Microphone prêt.');
        await page.waitForTimeout(850);
        await page.locator('#singing-start').click();
        results.push(await page.locator('#singing-status').innerText());
      }
      assert.match(results[0], /Reproduction correcte : 1 note/);
      assert.match(results[1], /trop basse d’environ 200 cents/);
      assert(await page.evaluate(() => vocalInputTracks.every(t => t.readyState === 'ended')));
      return results;
    });
    await check('Un arrêt pendant la préparation est distingué d’une note instable', async () => {
      await page.locator('#singing-start').click();
      await page.waitForFunction(() => document.querySelector('#singing-status')?.textContent === 'Microphone ouvert. Préparation.');
      await page.locator('#singing-start').click();
      const observed = await page.locator('#singing-status').innerText();
      assert.match(observed, /avant le début de l’écoute/, observed);
      assert.equal(await page.evaluate(() => vocalInputTracks.at(-1).readyState), 'ended');
      return observed;
    });
    await check('La référence refuse un signal saturé sans le présenter comme une note instable', async () => {
      await page.evaluate(() => { window.vocalInputLevel = 1.7; });
      await page.locator('#singing-start').click();
      await page.waitForFunction(() => document.querySelector('#singing-status')?.textContent === 'Microphone prêt.');
      await page.waitForTimeout(850);
      await page.locator('#singing-start').click();
      const observed = await page.locator('#singing-status').innerText();
      assert.match(observed, /son ne permet pas une mesure fiable/, observed);
      assert.equal(await page.evaluate(() => vocalInputTracks.at(-1).readyState), 'ended');
      return observed;
    });
    assert.deepEqual(errors, []);
    const status = rows.every(row => row.ok) ? 'PASS' : 'FAIL';
    const report = {status, version:await page.evaluate(() => EarForgeRelease.version), browser:browser.version(), manifestSHA256:crypto.createHash('sha256').update(fs.readFileSync(path.join(site,'INTEGRITE.json'))).digest('hex'), rows};
    fs.mkdirSync(path.dirname(output), {recursive:true});
    fs.writeFileSync(output, JSON.stringify(report, null, 2)+'\n');
    console.log(JSON.stringify(report));
    process.exitCode = status === 'PASS' ? 0 : 1;
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => {console.error(error); process.exitCode=1;});
