'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const http=require('node:http'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const project=path.resolve(__dirname,'..'),root=path.resolve(process.env.EARFORGE_PUBLIC||path.join(project,'public'));
const report=path.resolve(process.env.EARFORGE_REPORT||path.join(project,'audit/pwa69.json'));
const fullChrome=process.env.EARFORGE_PWA_CHROME,exhaustive=process.env.EARFORGE_PWA_EXHAUSTIVE==='1';
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const worker=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const optional=JSON.parse(worker.match(/const OPTIONAL=(\{.*?\});/)[1]);
const bankPath=optional.bank.file.slice(2),indexPath=optional.file.slice(2);
const index=JSON.parse(fs.readFileSync(path.join(root,indexPath))).files;
const state={schema:'earforge.pwa.offline69.v1',status:'FAIL',release:JSON.parse(fs.readFileSync(path.join(root,'release.json'))).version,
  manifestSha256:hash(fs.readFileSync(path.join(root,'INTEGRITE.json'))),fullChrome:!!fullChrome,exhaustive,bank:optional.bank,measurements:{}};
const mime={'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png'};
let server,ctx,page,url,online=true,fault='normal',received=[],profileDirectory;
const bytesServed=()=>received.reduce((sum,x)=>sum+x.bytes,0);
function allocated(directory){
  let apparent=0,blocks=0,knownBlocks=true;const seen=new Set();
  function walk(p){if(!fs.existsSync(p))return;let stat;try{stat=fs.lstatSync(p);}catch{return;}if(stat.isSymbolicLink())return;
    if(stat.isDirectory()){for(const entry of fs.readdirSync(p))walk(path.join(p,entry));return;}
    if(stat.isFile()&&!seen.has(stat.ino)){seen.add(stat.ino);apparent+=stat.size;if(Number.isFinite(stat.blocks))blocks+=stat.blocks*512;else knownBlocks=false;}}
  walk(directory);return {files:seen.size,bytes:apparent,allocatedBytes:knownBlocks?blocks:null};
}
async function launch(mobile=false){
  const runtime=fullChrome?null:(await import('@sparticuz/chromium')).default;
  ctx=await chromium.launchPersistentContext(path.join(profileDirectory,'profile'),{headless:!(fullChrome&&process.env.EARFORGE_PWA_HEADED==='1'),executablePath:fullChrome||await runtime.executablePath(),
    args:runtime?runtime.args:['--no-sandbox','--disable-dev-shm-usage'],viewport:fullChrome?null:(mobile?{width:390,height:844}:{width:1280,height:900}),
    locale:'fr-FR',isMobile:mobile,hasTouch:mobile,env:{...process.env,XDG_DATA_HOME:path.join(profileDirectory,'xdg-data'),XDG_CONFIG_HOME:path.join(profileDirectory,'xdg-config')}});
  page=ctx.pages()[0]||await ctx.newPage();page.setDefaultTimeout(65000);
}
async function snapshot(stage){
  const sizes=await page.evaluate(async()=>{
    const cachesByName=[];
    for(const name of await caches.keys()){
      const cache=await caches.open(name),keys=await cache.keys();let bodyBytes=0;
      for(const request of keys){const r=await cache.match(request);const len=r.headers.get('Content-Length');bodyBytes+=len===null?(await r.arrayBuffer()).byteLength:Number(len);}
      cachesByName.push({name,entries:keys.length,bodyBytes});
    }
    const estimate=await navigator.storage.estimate();return {usage:estimate.usage,quota:estimate.quota,caches:cachesByName};
  });
  await ctx.close();ctx=null;
  state.measurements[stage]={...sizes,serverBytes:bytesServed(),profile:allocated(path.join(profileDirectory,'profile')),
    cacheStorage:allocated(path.join(profileDirectory,'profile','Default','Service Worker','CacheStorage'))};
}
async function home(){
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#start').waitFor();
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  if(!await page.evaluate(()=>!!navigator.serviceWorker.controller)){
    await page.reload({waitUntil:'domcontentloaded'});await page.locator('#start').waitFor();
  }
  assert(await page.evaluate(()=>!!navigator.serviceWorker.controller));
}
async function openBank(){
  await page.locator('#plus').click();await page.locator('#plus-piano').click();
  await page.locator('#piano-offline-details summary').click();
  await page.waitForFunction(()=>!document.getElementById('piano-offline-remove')?.disabled,undefined,{timeout:65000});
}
async function waitText(pattern){await page.getByRole('status').filter({hasText:pattern}).first().waitFor({timeout:150000});}
async function run(){
  if(process.env.EARFORGE_EXPECTED_MANIFEST)assert.equal(state.manifestSha256,process.env.EARFORGE_EXPECTED_MANIFEST);
  if(process.env.EARFORGE_EXPECTED_VERSION)assert.equal(state.release,process.env.EARFORGE_EXPECTED_VERSION);
  profileDirectory=fs.mkdtempSync(path.join(os.tmpdir(),'earforge69-pwa-'));
  const publicPrefix='/EarForge/';
  server=http.createServer((req,res)=>{
    const pathname=new URL(req.url,'http://localhost').pathname;
    if(!pathname.startsWith(publicPrefix)){res.writeHead(404).end();return;}
    const name=decodeURIComponent(pathname.slice(publicPrefix.length))||'index.html';
    if(!online){received.push({name,bytes:0,offline:true});req.socket.destroy();return;}
    const resolved=path.resolve(root,name);
    if(!resolved.startsWith(root+path.sep)||!fs.existsSync(resolved)||!fs.statSync(resolved).isFile()){res.writeHead(404).end();return;}
    if(name===bankPath&&fault==='hold'){received.push({name,bytes:0,held:true});return;}
    let bytes=fs.readFileSync(resolved);
    if(name===bankPath&&fault==='corrupt'){bytes=Buffer.from(bytes);bytes[bytes.length-1]^=1;}
    received.push({name,bytes:bytes.length,fault:name===bankPath?fault:null});
    res.writeHead(200,{'Content-Type':mime[path.extname(name)]||'application/octet-stream','Content-Length':bytes.length,'Cache-Control':'no-cache'});res.end(bytes);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port+publicPrefix;
  await launch();state.browser=ctx.browser().version();await ctx.close();ctx=null;
  state.measurements.empty={profile:allocated(path.join(profileDirectory,'profile')),serverBytes:0};
  await launch();await home();const tabCdp=await ctx.newCDPSession(page);
  const manifest=await tabCdp.send('Page.getAppManifest');assert.deepEqual(manifest.errors,[]);
  const installability=await tabCdp.send('Page.getInstallabilityErrors');assert.deepEqual(installability.installabilityErrors,[]);
  const manifestId=manifest.manifest.id;
  assert.equal(new URL(manifestId).origin,new URL(url).origin);
  assert.equal(manifest.manifest.startUrl,url);assert.equal(manifest.manifest.scope,url);
  state.installability={manifestUrl:manifest.url,id:manifestId,startUrl:manifest.manifest.startUrl,scope:manifest.manifest.scope,issues:installability.installabilityErrors};
  if(fullChrome){
    const control=await ctx.browser().newBrowserCDPSession();await tabCdp.send('PWA.install',{manifestId});
    await control.send('PWA.changeAppUserSettings',{manifestId,displayMode:'standalone'});
    state.osInstallation=await control.send('PWA.getOsAppState',{manifestId});await control.detach();
  }
  assert(!received.some(x=>x.name===bankPath));await snapshot('shell');
  await launch();await home();await openBank();await snapshot('partialPiano');
  await launch();await home();await openBank();const label=await page.locator('#piano-offline-status').innerText();
  assert(label.includes(new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(optional.bank.bytes/1000000)));
  const partial=await page.evaluate(()=>caches.keys());
  fault='corrupt';await page.locator('#piano-offline-install').click();await waitText(/pas pu être confirmée/);
  assert.deepEqual(await page.evaluate(()=>caches.keys()),partial);
  fault='hold';await page.locator('#piano-offline-install').click();
  for(let attempt=0;!received.some(x=>x.held)&&attempt<200;attempt++)await new Promise(r=>setTimeout(r,25));
  assert(received.some(x=>x.held));await page.locator('#piano-offline-cancel').click();await waitText(/Téléchargement annulé/);
  fault='normal';const before=bytesServed();await page.locator('#piano-offline-install').click();await waitText(/Tous les exercices de piano sont disponibles/);
  const transfers=received.filter(x=>x.name===bankPath&&x.fault==='normal');assert.equal(transfers.length,1);assert.equal(transfers[0].bytes,optional.bank.bytes);
  state.transfers={confirmedDownload:transfers[0].bytes,additionalServerBytes:bytesServed()-before,corruptionRejected:true,cancellationConfirmed:true};
  await page.evaluate(()=>{localStorage.setItem('earforge-pwa-retention-witness','survit');});
  await snapshot('completePiano');
  online=false;server.closeAllConnections();await new Promise(done=>server.close(done));const beforeOffline=bytesServed();
  await launch(!fullChrome);if(!fullChrome)await ctx.setOffline(true);
  if(fullChrome){
    const control=await ctx.browser().newBrowserCDPSession();
    const installed=await control.send('PWA.getOsAppState',{manifestId});
    const initialPages=new Set(ctx.pages());
    const launchInfo=await control.send('PWA.launch',{manifestId});let window,windowEvidence=null;
    const tabWindow=await control.send('Browser.getWindowForTarget',{targetId:launchInfo.targetId}).catch(()=>null);
    const launch=state.osRelaunch={target:launchInfo.targetId,manifestId,installed,serverClosed:true,tabWindow:tabWindow?.windowId};
    for(let attempt=0;attempt<180&&!window;attempt++){
      for(const candidate of ctx.pages()){
        if(initialPages.has(candidate)||candidate.url()!==url)continue;
        const child=await ctx.newCDPSession(candidate);
        try{
          const {targetInfo}=await child.send('Target.getTargetInfo');
          const actual=await control.send('Browser.getWindowForTarget',{targetId:targetInfo.targetId}).catch(()=>null);
          if(tabWindow&&actual&&actual.windowId!==tabWindow.windowId)continue;
          window=candidate;windowEvidence={pageTarget:targetInfo.targetId,pageWindow:actual?.windowId};
        }finally{await child.detach();}
        if(window)break;
      }
      if(!window)await new Promise(r=>setTimeout(r,250));
    }
    if(!window)launch.availableTargets=(await control.send('Target.getTargets',{filter:[{type:'tab'},{type:'page'}]})).targetInfos.map(t=>({type:t.type,id:t.targetId,url:t.url}));
    launch.playwrightPages=ctx.pages().map(p=>p.url());
    assert(window,'Page opened in the Chrome application window');page=window;
    launch.observedWindow=await page.evaluate(()=>({href:location.href,title:document.title,home:!!document.querySelector('#start'),mode:['browser','standalone','minimal-ui','window-controls-overlay','fullscreen'].filter(mode=>matchMedia('(display-mode: '+mode+')').matches),worker:navigator.serviceWorker?.controller?.scriptURL,preview:document.querySelector('main')?.innerText?.slice(0,180)}));
    Object.assign(launch,windowEvidence);await page.locator('#start').waitFor();
    assert(launch.observedWindow.mode.includes('standalone'),'Chrome installed standalone window');
    assert.equal(await page.evaluate(()=>localStorage.getItem('earforge-pwa-retention-witness')),'survit');
    assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),new URL('sw.js',url).href);
    Object.assign(launch,windowEvidence,{standalone:true,url:page.url(),sameProfileMarker:true});
    await control.detach();
  }else await home();
  await openBank();await waitText(/Tous les exercices de piano sont disponibles/);await page.locator('#piano-open').click();
  await page.locator('#piano-stop').waitFor();const exercise=await page.locator('#piano-task-title').innerText();assert.match(exercise,/do majeur/i);
  await page.locator('#piano-stop').click();
  const selections=exhaustive?index:[index[0],index[Math.floor(index.length/2)],index.at(-2),index.at(-1)];
  const verified=await page.evaluate(async rows=>{
    let total=0;for(let i=0;i<rows.length;i+=24)await Promise.all(rows.slice(i,i+24).map(async r=>{
      const reply=await fetch(r.path);if(!reply.ok)throw Error('HTTP '+reply.status+' '+r.path);
      const bytes=await reply.arrayBuffer(),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
      if(bytes.byteLength!==r.bytes||hash!==r.sha256)throw Error('Octets différents '+r.path);total+=bytes.byteLength;
    }));return {files:rows.length,bytes:total};
  },selections);
  const width=await page.evaluate(()=>({width:innerWidth,content:document.documentElement.scrollWidth}));
  assert(width.content<=width.width+1);assert.equal(bytesServed()-beforeOffline,0);
  state.offline={...verified,exercise,serverBytes:0,width};
  await page.locator('#piano-offline-remove').click();await waitText(/exercices de piano ont été libérés/);
  const retained=await page.evaluate(async()=>({value:localStorage.getItem('earforge-pwa-retention-witness'),names:await caches.keys()}));
  assert.equal(retained.value,'survit');assert(!retained.names.some(n=>n.startsWith('earforge-piano-offline:')));
  assert(retained.names.some(n=>n.startsWith('earforge:')));await snapshot('afterRemoval');assert.equal(bytesServed()-beforeOffline,0);state.status='PASS';
}
run().catch(error=>{state.error=String(error.stack||error);process.exitCode=1;}).finally(async()=>{
  if(ctx)await ctx.close().catch(()=>{});if(server?.listening){server.closeAllConnections();await new Promise(r=>server.close(r));}
  if(profileDirectory)fs.rmSync(profileDirectory,{recursive:true,force:true});
  fs.mkdirSync(path.dirname(report),{recursive:true});fs.writeFileSync(report,JSON.stringify(state,null,2)+'\n');console.log(JSON.stringify({status:state.status,error:state.error,report}));
});
