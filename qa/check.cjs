'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),expected=require('./scenarios.json'),candidate=require('./candidate.json');
const root=process.env.EARFORGE_PUBLIC,out=process.env.RESULTS;
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function run(name,args,env={}){
 const child=spawnSync(process.execPath,args,{env:{...process.env,...env},encoding:'utf8',maxBuffer:8000000});
 fs.writeFileSync(path.join(out,name+'.log'),child.stdout+child.stderr);if(child.status!==0)throw Error(name+' failed: '+child.stderr.slice(-800));return child.stdout;
}
fs.mkdirSync(out,{recursive:true});assert.equal(sha(path.join(root,'INTEGRITE.json')),candidate.manifest);
for(const f of ['original_melody.gp','original_melody.mid']){const p=path.join(__dirname,'fixtures/formats71',f);fs.writeFileSync(p,Buffer.from(fs.readFileSync(p+'.b64','utf8'),'base64'));}
const kind=process.argv[2];
if(kind==='cache'){
 const result=JSON.parse(run('cache',['qa/cache.cjs']));assert.equal(result.manifestSHA256,candidate.manifest);assert.equal(result.status,'PASS');assert.equal(result.extraOriginRequests,0);
 fs.writeFileSync(path.join(out,'cache.json'),JSON.stringify(result,null,2)+'\n');
}else{
 const selected=expected[kind],batches=kind==='routes'?Array.from({length:Math.ceil(selected.length/6)},(_,i)=>selected.slice(i*6,i*6+6)):[selected],rows=[],errors=[];let browser,extra={};
 for(const [i,batch] of batches.entries()){
  const dest=path.join(out,kind+'-page-'+(i+1)+'.json'),file=kind==='routes'?'explore':kind;
  run(kind+'-page-'+(i+1),['qa/'+file+'.cjs',root,dest],{EARFORGE_QA_SELECTION:JSON.stringify(batch)});
  const r=JSON.parse(fs.readFileSync(dest));assert.equal(r.manifestSha256,candidate.manifest);assert.equal(r.version,candidate.version);
  if(r.discovered)assert.deepEqual(r.discovered,selected);assert.deepEqual(r.rows.map(x=>x.name),batch);
  rows.push(...r.rows);errors.push(...r.errors);browser=r.browser;if(r.labIds)extra.labIds=r.labIds;if(r.shortcuts)extra.shortcuts=r.shortcuts;
  console.log(kind,i+1,'/',batches.length,r.rows.filter(x=>x.ok).length,'/',r.rows.length);
 }
 const report={status:rows.every(x=>x.ok)&&!errors.length?'PASS':'FAIL',candidate,version:candidate.version,manifestSha256:candidate.manifest,browser,rows,errors,...extra};
 fs.writeFileSync(path.join(out,kind+'.json'),JSON.stringify(report,null,2)+'\n');assert.equal(report.status,'PASS');
}
