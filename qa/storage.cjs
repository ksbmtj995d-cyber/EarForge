'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),crypto=require('node:crypto');
const {chromium}=require('playwright'),zlib=require('node:zlib');
const product=path.resolve(process.env.EARFORGE_PUBLIC);
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const candidate='6545c490eb8a8a93ace75a3560f2ca175e837570',manifestSHA='13f9bb0189d86df6220b94baf1d5ff5023c1194e592403279aa83ca27430d4a3';
const commit=require('node:child_process').execFileSync('git',['-C',product,'rev-parse','HEAD'],{encoding:'utf8'}).trim();assert.equal(commit,candidate);
const rawManifest=fs.readFileSync(path.join(product,'INTEGRITE.json'));assert.equal(sha(rawManifest),manifestSHA);
const entries=JSON.parse(rawManifest).files,loader=fs.readFileSync(path.join(product,'loader.js'));assert.equal(sha(loader),entries.find(r=>r.path==='loader.js').sha256);
const modules=JSON.parse(loader.toString('utf8').match(/^  const modules=(.+);$/m)[1]),storage=modules.storage;
const entry=entries.find(r=>r.path===storage.file);assert(entry);assert.equal(storage.sha256,entry.sha256);
const compressed=fs.readFileSync(path.join(product,entry.path));assert.equal(sha(compressed),entry.sha256);assert.equal(compressed.length,entry.bytes);assert.equal(compressed.length,storage.bytes);
const script=zlib.gunzipSync(compressed);assert.equal(sha(script),storage.sourceSha256);assert.equal(script.length,storage.sourceBytes);
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'earforge-history-'));
const server=http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.url==='/storage.js'){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(script);}
 else if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><html lang="fr"><script src="/storage.js"></script></html>');}
 else{res.statusCode=404;res.end();}
});
function filenameKey(f){return path.basename(f);}
function idbSpace(){
 const base=path.join(profile,'Default','IndexedDB'),acc={logicalFileBytes:0,allocatedFileBytes:0,files:0,fileSizes:{}};
 function visit(dir){for(const d of fs.readdirSync(dir,{withFileTypes:true})){
  const f=path.join(dir,d.name);if(d.isDirectory()){visit(f);continue;}
  const st=fs.statSync(f);acc.files++;acc.logicalFileBytes+=st.size;acc.allocatedFileBytes+=st.blocks*512;acc.fileSizes[filenameKey(f)]=st.size;
 }}
 if(fs.existsSync(base))visit(base);
 return acc;
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/',phases=[],batch=2500,retries=5;
 let browser;
 // Keep the same profile and origin. Measure LevelDB files again after every process closure.
 for (const phase of ['empty','first','second','retries','cold_read']){
  const context=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=1']});
  let metrics;
  try{
    const page=context.pages()[0];await page.goto(base);browser=context.browser().version();
    metrics=await page.evaluate(async({phase,batch,retries})=>{
      const bytes=await (await fetch('/storage.js')).arrayBuffer();
      const moduleSHA=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
      const S=EarForgeStorage,db=S.createHistoryStore(window);
      await db.open();
      function row(i){
        const time=1800000000000+i*1000;
        if(i%4!==0)return S.record('attempt',{time,unit:'interval:P8:asc',correct:i%3!==0,questionId:'q:disk69:'+i,operation:'IDENTIFY',choices:4,mode:'practice',context:['timbre:piano']});
        const trace=Array.from({length:128},(_,j)=>({note:55+(i+j)%12,time:Math.round(j*125),velocity:58+j%19}));
        return S.record('performance',{time,kind:'midiMelodyRecall',score:.875,metrics:{fixtureId:i,trace}});
      }
      const data=Array.from({length:batch*2},(_,i)=>row(i));
      const started=performance.now(),expected=phase==='empty'?0:phase==='first'?batch:2*batch;
      if(phase==='first')await db.putMany(data.slice(0,batch));
      if(phase==='second')await db.putMany(data.slice(batch));
      if(phase==='retries')for(let i=0;i<retries;i++)await db.putMany(data);
      const operationMs=performance.now()-started;
      const actual=await db.exportAll();
      if(JSON.stringify(actual)!==JSON.stringify(S.normalizeRecords(data.slice(0,expected))))throw Error('restored archive differs from known raw observations');
      const status=await db.status(),estimate=await navigator.storage.estimate();
      // Inspect stored records read-only using the same active-store routing as the application.
      const encoded=await db.transaction('readonly',store=>{const r=store.getAll();return()=>r.result;});
      const sizes=await db.transaction('readonly',s=>{const indexes=[...s.indexNames];return()=>({keyPath:s.keyPath,indexes});});
      const encoder=new TextEncoder(),gzip=encoded.filter(row=>row.codec==='gzip-json-v1');
      return {phase,expected,events:actual.length,uniqueIdentities:new Set(actual.map(row=>row.id)).size,moduleSHA,storeShape:sizes,primaryKeyUtf8Bytes:actual.reduce((n,row)=>n+encoder.encode(row.id).length,0),rawDataBytes:actual.reduce((n,row)=>n+encoder.encode(JSON.stringify(row.data)).length,0),
       storedDataPayloadBytes:encoded.reduce((n,row)=>n+(row.codec?row.payload.byteLength:encoder.encode(JSON.stringify(row.data)).length),0),
       compressedRows:gzip.length,allDataAndIdentitiesVerified:true,operationMs:Math.round(operationMs),
       estimateTotal:estimate.usage,estimateIndexedDB:estimate.usageDetails?.indexedDB??null,quota:estimate.quota,
       backend:status.backend,persistenceGranted:status.persisted,pending:status.pendingOperations,unsaved:status.unsavedRecords};
    },{phase,batch,retries});
  } finally{await context.close();}
  assert.equal(metrics.moduleSHA,storage.sourceSha256);assert.equal(metrics.uniqueIdentities,metrics.expected);assert.equal(metrics.events,metrics.expected);assert.equal(metrics.unsaved,0);assert.equal(metrics.backend,'indexeddb');
  phases.push({...metrics,closedProfileIndexedDB:idbSpace()});
 }
 const r=phase=>phases.find(x=>x.phase===phase),dups=r('retries'),before=r('second'),cold=r('cold_read');
 assert.equal(dups.storedDataPayloadBytes,before.storedDataPayloadBytes);assert.equal(cold.events,batch*2);
 console.log(JSON.stringify({schema:'earforge.chromium.history-storage72.v1',status:'PASS',browser,candidate:{commit,manifest:manifestSHA,compressedModule:entry.path,compressedSha256:storage.sha256,compressedBytes:compressed.length,moduleBytes:script.length},sourceSha256:sha(script),
  batchSize:batch,retries,phases,
  repeatDiskAllocationDelta:dups.closedProfileIndexedDB.allocatedFileBytes-before.closedProfileIndexedDB.allocatedFileBytes,
  scope:'Same localhost origin and dedicated persistent Chromium Linux profile. Real IndexedDB transactions from the release source. Three simple listening attempts per one synthetic MIDI trace; sizes depend on row content and LevelDB compaction. The estimates come from Chromium; disk allocation counts regular files in the profile IndexedDB directory after each process exit. Operating-system quotas and iOS eviction differ.'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.close();fs.rmSync(profile,{recursive:true,force:true})});
