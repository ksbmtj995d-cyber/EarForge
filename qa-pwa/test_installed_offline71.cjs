'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const root=path.resolve(process.env.EARFORGE_PUBLIC),report=path.resolve(process.env.EARFORGE_REPORT),browserBinary=process.env.EARFORGE_PWA_CHROME;
const hash=buffer=>crypto.createHash('sha256').update(buffer).digest('hex'),identity=require('./candidate.json');
const manifestBytes=fs.readFileSync(path.join(root,'INTEGRITE.json')),inventory=JSON.parse(manifestBytes);
const worker=fs.readFileSync(path.join(root,'sw.js'),'utf8'),assets=JSON.parse(worker.match(/^const ASSETS=(\[.*\]);$/m)[1]);
const course=path=>/^(?:piano\/|payload\/pianoView\.)/.test(path);
const state={schema:'earforge.pwa.desktop71.v1',status:'FAIL',candidate:identity,manifestSha256:hash(manifestBytes),manifestFiles:inventory.files.length};
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'earforge71-chrome-')),marker=crypto.randomUUID();
let ctx,page,server,url;const served=[];
const mime={'.bin':'application/octet-stream','.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png'};
async function launch(){
 ctx=await chromium.launchPersistentContext(profile,{executablePath:browserBinary,headless:process.env.EARFORGE_PWA_HEADED!=='1',args:['--no-sandbox','--disable-dev-shm-usage'],viewport:null,locale:'fr-FR'});page=ctx.pages()[0]||await ctx.newPage();page.setDefaultTimeout(60000);
}
async function home(){
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#start').waitFor();
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 if(!await page.evaluate(()=>!!navigator.serviceWorker.controller)){await page.reload();await page.locator('#start').waitFor();}
 assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),new URL('sw.js',url).href);
 assert.equal(await page.evaluate(()=>globalThis.EarForgeRelease.version),identity.version);
}
async function readShell(){
 const expected=assets.map(rel=>{const file=rel.slice(2);return{file,hash:hash(fs.readFileSync(path.join(root,file)))};});
 return await page.evaluate(async reqs=>{
   const names=await caches.keys(),shells=names.filter(n=>n.startsWith('earforge:'));if(shells.length!==1)throw Error('Shell cache count '+shells.length);
   const cache=await caches.open(shells[0]),urls=await cache.keys();
   const expectedUrls=reqs.map(({file})=>new URL(file,location).href).sort();
   const cachedUrls=urls.map(request=>request.url).sort();
   if(JSON.stringify(expectedUrls)!==JSON.stringify(cachedUrls))throw Error('Le cache ne contient pas les chemins déclarés par ce worker.');
   for(const {file,hash} of reqs){const r=await cache.match(new URL(file,location));if(!r)throw Error('Missing '+file);
     const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==digest)throw Error('Changed '+file);}
   return{version:globalThis.EarForgeRelease.version,controller:navigator.serviceWorker.controller.scriptURL,names,entries:urls.length,verified:reqs.length,paths:reqs.map(row=>row.file).sort(),legacyCourseCaches:names.filter(n=>n.includes('piano'))};
 },expected);
}
async function menu(){
 await page.locator('#plus').click();await page.locator('#plus-score').waitFor();
 const buttons=await page.getByRole('button').allTextContents();assert.equal(await page.locator('#plus-piano').count(),0);assert(!buttons.some(t=>t.trim()==='Piano'));return buttons;
}
async function run(){
 assert.equal(state.manifestSha256,identity.manifest);assert.equal(inventory.release,identity.version);assert.equal(process.env.EARFORGE_EXPECTED_MANIFEST,identity.manifest);
 assert.equal(process.env.EARFORGE_EXPECTED_VERSION,identity.version);
 assert(!inventory.files.some(r=>course(r.path)));assert(!assets.some(r=>course(r.slice(2))));
 const files=inventory.files.map(row=>row.path).sort();
 assert.equal(files.length,50);assert.equal(new Set(files).size,50);
 assert(files.includes('sw.js'));
 const expectedCache=files.filter(name=>name!=='sw.js');
 assert.deepEqual(assets.slice().sort(),expectedCache.map(name=>'./'+name).sort());
 state.precachePaths=expectedCache;
 for(const row of inventory.files){
   const bytes=fs.readFileSync(path.join(root,row.path));
   assert.equal(bytes.length,row.bytes,row.path);assert.equal(hash(bytes),row.sha256,row.path);
 }
 state.verifiedManifestFiles=files.length;
 server=http.createServer((req,res)=>{const n=new URL(req.url,'http://localhost').pathname;if(!n.startsWith('/EarForge/'))return res.writeHead(404).end();const f=decodeURIComponent(n.slice('/EarForge/'.length))||'index.html',file=path.resolve(root,f);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  const b=fs.readFileSync(file);served.push(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':'no-cache'}).end(b);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port+'/EarForge/';await launch();
 state.browser=ctx.browser().version();await home();state.first=await readShell();state.first.menu=await menu();await page.locator('#back').click();
 const tab=await ctx.newCDPSession(page),m=await tab.send('Page.getAppManifest'),install=await tab.send('Page.getInstallabilityErrors');assert.deepEqual(m.errors,[]);assert.deepEqual(install.installabilityErrors,[]);
 const manifestId=m.manifest.id;assert.equal(m.manifest.startUrl,url);assert.equal(m.manifest.scope,url);assert.equal(new URL(manifestId).origin,new URL(url).origin);
 state.installability={manifestUrl:m.url,id:manifestId,startUrl:m.manifest.startUrl,scope:m.manifest.scope,issues:install.installabilityErrors};
 const control=await ctx.browser().newBrowserCDPSession();
 await tab.send('PWA.install',{manifestId});await control.send('PWA.changeAppUserSettings',{manifestId,displayMode:'standalone'});
 state.installed=await control.send('PWA.getOsAppState',{manifestId});await control.detach();
 await page.evaluate(m=>localStorage.setItem('earforge-pwa-retention-witness',m),marker);
 await ctx.close();ctx=null;const beforeOffline=served.length;server.closeAllConnections();await new Promise(r=>server.close(r));await launch();
 {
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
    assert.equal(await page.evaluate(()=>localStorage.getItem('earforge-pwa-retention-witness')),marker);
    assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),new URL('sw.js',url).href);
    Object.assign(launch,windowEvidence,{standalone:true,url:page.url(),sameProfileMarker:true});
    await control.detach();

 }
 state.offline=await readShell();assert.equal(state.offline.version,identity.version);assert.deepEqual(state.offline.names,state.first.names);assert.equal(state.offline.legacyCourseCaches.length,0);
 state.offline.menu=await menu();await page.locator('#plus-score').click();await page.getByRole('button',{name:'Ouvrir un exemple',exact:true}).click();await page.locator('#score-settings > summary').click();const select=page.getByLabel('Instrument',{exact:true});await select.selectOption('piano');
 await page.evaluate(()=>{
  const methods=EarForgeAudio.AudioEngine.prototype,orig=methods.piano,sourceStart=AudioBufferSourceNode.prototype.start,stats={prepared:0,played:[],nativeStarts:0};
  methods.piano=function(f,...args){if(this.context instanceof BaseAudioContext){if(this.preparing)stats.prepared++;else stats.played.push({hz:f,context:this.context.state});}return orig.call(this,f,...args);};
  AudioBufferSourceNode.prototype.start=function(...args){stats.nativeStarts++;return sourceStart.apply(this,args);};globalThis.earforgeDesktopQA=stats;
 });
 await page.locator('#score-play-measure').click();
 for(let i=0;i<200;i++){const guidance=page.locator('#session-guidance-read');if(await guidance.isVisible())await guidance.click();state.synth=await page.evaluate(()=>globalThis.earforgeDesktopQA);if(state.synth.played.length&&state.synth.nativeStarts)break;await new Promise(r=>setTimeout(r,150));}
 assert(state.synth.played.some(n=>n.context==='running'));assert(state.synth.nativeStarts>0);assert.equal(served.length,beforeOffline);assert(!served.some(course));
 state.offline.successfulOriginTransfersAfterShutdown=served.length-beforeOffline;state.status='PASS';
}
run().catch(error=>{state.error=String(error.stack||error);process.exitCode=1;}).finally(async()=>{
 if(ctx)await ctx.close().catch(()=>{});if(server?.listening){server.closeAllConnections();await new Promise(r=>server.close(r));}
 fs.rmSync(profile,{recursive:true,force:true});fs.mkdirSync(path.dirname(report),{recursive:true});fs.writeFileSync(report,JSON.stringify(state,null,2)+'\n');console.log(JSON.stringify({status:state.status,error:state.error}));
});
