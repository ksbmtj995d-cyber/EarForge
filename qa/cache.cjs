'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http'), crypto=require('node:crypto');
const {launch}=require('./runtime.cjs');
const project=__dirname,site=path.resolve(process.env.EARFORGE_PUBLIC||path.join(project,'public'));
const fixtures=path.join(project,'fixtures/formats71'),sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
(async()=>{
  const requests=[];
  const server=http.createServer((req,res)=>{
    const relative=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname.slice(1))||'index.html';
    const target=path.resolve(site,relative);
    if(!target.startsWith(site+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404).end();return;}
    requests.push(relative);
    const mime={'.mjs':'application/javascript','.js':'application/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.webmanifest':'application/manifest+json'};
    res.setHeader('Content-Type',mime[path.extname(target)]||'application/octet-stream');fs.createReadStream(target).pipe(res);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await launch();const engineVersion=browser.version();let context;
  try{
    context=await browser.newContext({locale:'fr-FR'});let page=await context.newPage();
    console.error('opening local product'); await page.goto(url);await page.locator('#plus').waitFor();await page.evaluate(()=>Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise((_,reject)=>setTimeout(()=>reject(new Error('service worker registration did not become ready')),45000))]));console.error('service worker ready');
    await page.reload();await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    const cache=await page.evaluate(async()=>{const name=(await caches.keys()).find(x=>x.startsWith('earforge:'));const cache=await caches.open(name),keys=await cache.keys(),rows=[];
      for(const req of keys){const response=await cache.match(req),bytes=await response.arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');rows.push({path:new URL(req.url).pathname.slice(1),bytes:bytes.byteLength,sha256:hash});}
      const manifest=await (await fetch('INTEGRITE.json',{cache:'no-store'})).arrayBuffer(),manifestHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',manifest)),n=>n.toString(16).padStart(2,'0')).join('');
      return{name,rows,paths:rows.map(x=>x.path),manifestHash};});
    for(const file of ['score-guitar-worker.js','score-guitar-reader.mjs'])assert(cache.paths.includes(file),file+' cached before opening a partition');
    const pub=JSON.parse(fs.readFileSync(path.join(site,'INTEGRITE.json'))),by=new Map(pub.files.map(x=>[x.path,x]));
    assert.equal(cache.manifestHash,sha(fs.readFileSync(path.join(site,'INTEGRITE.json'))));
    for(const row of cache.rows){const original=by.get(row.path);assert(original,row.path);assert.equal(row.bytes,original.bytes);assert.equal(row.sha256,original.sha256);}
    const gp=cache.rows.filter(x=>/score-guitar|scoreGuitar/.test(x.path));assert.equal(gp.length,4);
    const cacheEvidence={storedBodyBytes:cache.rows.reduce((total,row)=>total+row.bytes,0),allBodyHashesMatchManifest:true,guitarBodyBytes:gp.reduce((n,r)=>n+r.bytes,0),guitar:gp};
    fs.writeFileSync(path.join(process.env.RESULTS,'cache-before-offline.json'),JSON.stringify({manifestSHA256:cache.manifestHash,cacheName:cache.name,cacheKeys:cache.paths.length,...cacheEvidence},null,2)+'\n');
    console.error('verified cache keys',cache.paths.length);
    server.closeAllConnections();await new Promise(r=>server.close(r));
    let refused=false;try{await fetch(url+'release.json?verify-socket-closed');}catch(error){refused=error.cause?.code==='ECONNREFUSED';}
    assert(refused,'The product origin socket must actually refuse connections.');
    const was=requests.length;
    const fresh=await context.newPage();let freshOfflinePage=false,freshNavigationError=null;
    try{await fresh.goto(url,{waitUntil:'domcontentloaded',timeout:10000});await fresh.locator('#plus').waitFor({timeout:10000});freshOfflinePage=true;page=fresh;}catch(error){freshNavigationError=error.message.slice(0,700);await fresh.close();}
    console.error('fresh offline page',freshOfflinePage,freshNavigationError);
    await page.locator('#plus').click();await page.locator('#plus-score').click();
    const proofs=[];
    for(const [index,name] of ['original_melody.mid','original_melody.gp'].entries()){
      if(index)await page.getByRole('button',{name:/changer de fichier|changer de partition|ouvrir un autre fichier/i}).click();
      console.error('opening local file',name);const file=path.join(fixtures,name);await page.locator('#score-fichier-musicxml').setInputFiles(file);
      const ready=await page.locator('#score-reader-page').waitFor({state:'visible',timeout:20000}).then(()=>true).catch(()=>false);
      const status=await page.locator('#score-status').innerText();assert(ready,status);
      assert.equal(await page.locator('#score-measure-select option').count(),8);
      const heading=await page.locator('#score-heading').innerText();assert(/original.*melody/i.test(heading),heading);
      assert(await page.locator('#score-export-xml').isDisabled());
      await page.locator('#score-play-measure').click();
      await page.waitForFunction(()=>document.querySelector('#score-stop')?.getAttribute('aria-disabled')==='false',{},{timeout:12000});
      await page.locator('#score-stop').click();proofs.push({file:name,sha256:sha(fs.readFileSync(file)),heading,measures:8,playButtonStartedTransport:true,originalXMLExportDisabled:true});
    }
    assert.equal(requests.length,was);
    console.log(JSON.stringify({status:'PASS',engine:'WebKit',engineVersion,forcedBrowserNetworkEmulation:false,originSocketRefused:refused,freshOfflinePage,freshNavigationError,manifestSHA256:sha(fs.readFileSync(path.join(site,'INTEGRITE.json'))),release:JSON.parse(fs.readFileSync(path.join(site,'release.json'))).version,cache:cache.name,cacheKeys:cache.paths.length,cacheEvidence,originClosed:true,extraOriginRequests:0,proofs},null,2));
  }finally{await context?.close();await browser.close();if(server.listening)server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
