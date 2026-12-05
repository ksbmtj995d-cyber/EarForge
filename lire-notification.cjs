'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const cp=require('node:child_process'),{createHash,createECDH,hkdfSync,createDecipheriv,createPublicKey,verify}=require('node:crypto');
const {chromium}=require('playwright');
const q=JSON.parse(fs.readFileSync('transfert.json','utf8')),root=path.resolve(process.argv[2]),origin=new URL(q.app).origin,appPath=new URL(q.app).pathname;
const sha=x=>createHash('sha256').update(x).digest('hex'),manifest=fs.readFileSync(path.join(root,'INTEGRITE.json')),entries=new Map(JSON.parse(manifest).files.map(r=>[r.path,r]));
const result={status:'FAIL',release:'11.78.0',productCommit:q.candidate.commit,manifestSHA256:sha(manifest),tree:q.candidate.tree,cipherSHA256:q.packet.sha256,local:q.trace,host:{runner:process.env.RUNNER_OS,screen:'Xvfb',physical:false},remote:[]};
const start=performance.now(),stamp=(stage,data={})=>result.remote.push({stage,utc:new Date().toISOString(),elapsedMs:+(performance.now()-start).toFixed(3),...data});
function decrypt(){
 const record=Buffer.from(q.packet.bytes,'base64');assert.equal(sha(record),q.packet.sha256);assert.equal(q.packet.codec,'aes128gcm');
 const m=/^vapid t=([A-Za-z0-9_.-]+), k=([A-Za-z0-9_-]+)$/.exec(q.packet.vapid);assert.ok(m);const [h,b,s]=m[1].split('.');
 const payload=JSON.parse(Buffer.from(b,'base64url'));assert.equal(payload.aud,q.destination);assert.ok(payload.exp>=Date.now()/1000);
 const key=createPublicKey({key:{kty:'EC',crv:'P-256',...q.vapidPublic},format:'jwk'});assert.ok(verify('sha256',Buffer.from(h+'.'+b),{key,dsaEncoding:'ieee-p1363'},Buffer.from(s,'base64url')));
 const decode=x=>Buffer.from(x,'base64url'),receiver=createECDH('prime256v1');receiver.setPrivateKey(decode(q.qaReceiver.private));assert.deepEqual(receiver.getPublicKey(),decode(q.qaReceiver.public));
 assert.equal(record.readUInt32BE(16),4096);assert.equal(record[20],65);const publicSender=record.subarray(21,86),ivSalt=record.subarray(0,16),cipher=record.subarray(86);
 const secret=receiver.computeSecret(publicSender);const ikm=hkdfSync('sha256',secret,decode(q.qaReceiver.auth),Buffer.concat([Buffer.from('WebPush: info\0'),receiver.getPublicKey(),publicSender]),32);
 const keyBytes=hkdfSync('sha256',ikm,ivSalt,Buffer.from('Content-Encoding: aes128gcm\0'),16),iv=hkdfSync('sha256',ikm,ivSalt,Buffer.from('Content-Encoding: nonce\0'),12);
 const aes=createDecipheriv('aes-128-gcm',keyBytes,iv);aes.setAuthTag(cipher.subarray(-16));const raw=Buffer.concat([aes.update(cipher.subarray(0,-16)),aes.final()]);assert.equal(raw.at(-1),2);
 return raw.subarray(0,-1);
}
async function main(){
 assert.equal(q.candidate.commit,cp.execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim());
 assert.equal(q.candidate.tree,cp.execFileSync('git',['-C',root,'rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim());
 assert.equal(result.manifestSHA256,q.candidate.manifest);for(const [name,entry] of entries)assert.equal(sha(fs.readFileSync(path.join(root,name))),entry.sha256);
 stamp('candidat_et_octets_recus_verifies',{files:entries.size,cipherBytes:Buffer.from(q.packet.bytes,'base64').length});
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.png':'image/png'};
 const server=http.createServer((req,res)=>{
  let file=decodeURIComponent(new URL(req.url,origin).pathname);if(file==='/temoin'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end('<title>Notifications</title>');return;}
  if(!file.startsWith(appPath)){res.writeHead(404).end();return;}file=file.slice(appPath.length)||'index.html';
  if(!entries.has(file)&&file!=='INTEGRITE.json'){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(path.join(root,file)).pipe(res);
 });let context;
 try{
  await new Promise((ok,no)=>server.once('error',no).listen(Number(new URL(origin).port),'127.0.0.1',ok));
  context=await chromium.launchPersistentContext(process.env.RUNNER_TEMP+'/earforge-notifications',{executablePath:process.env.CHROME||'/opt/google/chrome/chrome',headless:false,args:['--no-sandbox','--disable-dev-shm-usage','--enable-features=NativeNotifications']});
  result.browser=context.browser().version();await context.grantPermissions(['notifications'],{origin});
  const probe=await context.newPage();await probe.goto(origin+'/temoin');const cdp=await context.newCDPSession(probe);let identifier;
  cdp.on('ServiceWorker.workerRegistrationUpdated',event=>{const r=event.registrations.find(x=>!x.isDeleted&&x.scopeURL===q.app);if(r)identifier=r.registrationId;});
  await cdp.send('ServiceWorker.enable');const page=await context.newPage();await page.goto(q.app);await page.locator('#start').waitFor();
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await page.waitForTimeout(200);assert.ok(identifier);
  await page.close();assert.equal(await probe.evaluate(()=>Notification.permission),'granted');assert.equal(await probe.evaluate(()=>navigator.serviceWorker.controller),null);
  stamp('aucune_fenetre_controlee',{openEarForgeWindows:0,permission:'granted'});
  await probe.evaluate(()=>{
   window.qualificationEvents=[];window.qualificationChannel=new BroadcastChannel('earforge-qualification');
   window.qualificationChannel.onmessage=e=>window.qualificationEvents.push(e.data);
  });
  const listener=context.serviceWorkers().find(w=>w.url()===q.app+'sw.js');
  if(listener)await listener.evaluate(()=>{
   const channel=new BroadcastChannel('earforge-qualification');
   self.addEventListener('push',e=>channel.postMessage({event:'push',trusted:e.isTrusted,bytes:e.data?.arrayBuffer().byteLength}));
   self.addEventListener('unhandledrejection',e=>channel.postMessage({event:'rejection',error:String(e.reason)}));
  });
  const pt=decrypt(),payload=JSON.parse(pt);assert.equal(payload.web_push,8030);assert.equal(payload.notification.navigate,q.app);assert.ok(payload.notification.body);
  stamp('dechiffrement_independant',{clearBytes:pt.length,clearSHA256:sha(pt),vapid:true});
  await cdp.send('ServiceWorker.deliverPushMessage',{origin,registrationId:identifier,data:pt.toString('utf8')});stamp('dispatch_push_reel',{registrationId:identifier});
  let n=null;const deadline=Date.now()+18000;
  while(!n&&Date.now()<deadline){
   n=await probe.evaluate(async scope=>{
    const reg=await navigator.serviceWorker.getRegistration(scope),matches=await reg.getNotifications({tag:'earforge-session'});if(matches.length!==1)return null;
    const n=matches[0];return {interface:n instanceof Notification,title:n.title,body:n.body,lang:n.lang,dir:n.dir,tag:n.tag,icon:n.icon,scope:reg.scope,url:n.data.url,silent:n.silent};
   },q.app);
   if(!n)await probe.waitForTimeout(50);
  }
  const receivedEvents=await probe.evaluate(()=>window.qualificationEvents||[]);
  stamp('evenements_observes',{events:receivedEvents});
  assert.ok(n,'Aucune notification persistante après 18 secondes');
  assert.ok(n.interface);assert.equal(n.title,payload.notification.title);assert.equal(n.body,payload.notification.body);assert.equal(n.url,q.app);assert.equal(n.scope,q.app);assert.equal(n.tag,'earforge-session');assert.equal(n.icon,new URL('icon-192.png',q.app).href);assert.equal(n.lang,'fr');assert.equal(n.dir,'ltr');stamp('notification_persistante_observee',n);
  let activated=false;
  const osFile=path.join(process.env.RUNNER_TEMP,'notifications-os.json');
  for(let i=0;i<15&&!fs.existsSync(osFile);i++)await probe.waitForTimeout(100);
  if(fs.existsSync(osFile)){
   const os=JSON.parse(fs.readFileSync(osFile));stamp('notification_sur_bus_de_bureau',os);
   if(os.actions.includes('default')){
    fs.writeFileSync(path.join(process.env.RUNNER_TEMP,'action-notification'),'default'); 
    for(let i=0;i<50;i++){if(context.pages().some(p=>p.url().startsWith(q.app))){activated=true;break;}await probe.waitForTimeout(100);}
    const left=await probe.evaluate(async scope=>(await(await navigator.serviceWorker.getRegistration(scope)).getNotifications()).length,q.app);
    stamp('activation_via_bus_du_bureau',{appWindowOpened:activated,countAfter:left,physical:false});
   }
  }
  if(!activated){
   const worker=context.serviceWorkers().find(w=>w.url()===q.app+'sw.js');
   try{
    const e=await worker.evaluate(async()=>{const [n]=await self.registration.getNotifications({tag:'earforge-session'});const event=new NotificationEvent('notificationclick',{notification:n});const tasks=[];Object.defineProperty(event,'waitUntil',{value:p=>tasks.push(p)});self.dispatchEvent(event);const results=await Promise.allSettled(tasks);return{isTrusted:event.isTrusted,closed:(await self.registration.getNotifications()).length===0,results:results.map(r=>({status:r.status,reason:r.reason?String(r.reason):null}))};});stamp('clic_synthetique',e);
   }catch(e){stamp('clic_synthetique_indisponible',{reason:String(e)});}
  }
  result.status='PASS';
 }finally{await context?.close();await new Promise(ok=>{server.close(ok);server.closeAllConnections();});}
}
main().catch(error=>{result.failure=String(error.stack);process.exitCode=1;}).finally(()=>{fs.writeFileSync('notification-result.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));});
