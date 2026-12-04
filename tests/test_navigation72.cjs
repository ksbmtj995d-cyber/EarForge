'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {launch} = require('../tools/browser_runtime65.cjs');
const site = path.resolve(process.env.EARFORGE_PUBLIC || path.join(__dirname, '../public'));
const manifest = JSON.parse(fs.readFileSync(path.join(site, 'INTEGRITE.json')));
const files = new Set([...manifest.files.map(row => row.path), 'INTEGRITE.json']);
const mime = {'.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json'};
const server = http.createServer((request, response) => {
  const name = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!files.has(name)) return response.writeHead(404).end();
  response.setHeader('Content-Type', mime[path.extname(name)] || 'application/octet-stream');
  fs.createReadStream(path.join(site, name)).pipe(response);
});
async function run(){
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await launch();
  const rows = [];
  try {
    const page = await browser.newPage({locale:'fr-FR'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const origin = 'http://127.0.0.1:' + server.address().port;
    const heading = page.locator('h1');
    async function press(locator) {
      await locator.focus();
      await page.keyboard.press('Enter');
    }
    async function focused() {
      return page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
    }
    await page.goto(origin);
    await press(page.locator('#plus'));
    for (const [button, title] of [
      ['plus-vocal','Entraînement vocal'], ['plus-dictation','Dictée rythmique'],
      ['plus-accompaniment','Accompagnement'], ['plus-production','Reconstruire plusieurs mélodies'],
      ['plus-score','Ouvrir une partition'], ['plus-guide','EarForge, chapitre par chapitre'],
      ['plus-labs','Laboratoire musical']
    ]) {
      await press(page.locator('#' + button));
      await page.getByRole('heading', {name:title, exact:true, level:1}).waitFor();
      await press(page.getByRole('button', {name:/^Retour(?: au menu Plus)?$/}).first());
      await page.locator('#plus-labs').waitFor();
      const after = await focused();
      rows.push({button, after, ok:after===button});
    }
    await press(page.locator('#plus-labs'));
    const midi = page.locator('#midi-lab');
    const group = midi.locator('xpath=ancestor::details');
    if (!(await group.evaluate(node => node.open))) await press(group.locator('summary'));
    await press(midi);
    await press(page.locator('#lab-start'));
    await press(page.locator('#lab-settings'));
    await page.getByRole('heading',{name:'Réglages',level:1}).waitFor();
    const input = page.locator('#midi-input');
    const open = await input.isVisible(), after = await focused();
    rows.push({step:'MIDI setting exposed with keyboard focus', open, after, ok:open && after==='midi-input'});
    if (!open) await press(input.locator('xpath=ancestor::details').locator('summary'));
    await input.focus();
    await page.keyboard.press('Space');
    assert(await input.isChecked());
    await press(page.locator('#back'));
    await page.waitForFunction(() => document.querySelector('h1')?.textContent!=='Réglages');
    const returned = await heading.innerText();
    rows.push({step:'MIDI workshop restored before asking permission', returned, ok:returned==='Performance MIDI' && await page.locator('#lab-start').count()===1});
    await page.reload();
    await press(page.locator('#settings'));
    await press(page.locator('#back'));
    rows.push({step:'Independent settings visit returns home',ok:(await heading.innerText())==='EarForge'});
    const result = {release:JSON.parse(fs.readFileSync(path.join(site,'release.json'))).version, rows, errors, status:rows.every(row=>row.ok)&&!errors.length?'PASS':'FAIL'};
    if(process.env.EARFORGE_REPORT)fs.writeFileSync(process.env.EARFORGE_REPORT,JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result));
    assert.equal(result.status,'PASS');
  } finally {
    await browser.close();
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
