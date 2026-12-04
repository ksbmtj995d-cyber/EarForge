import fs from 'node:fs';
const dir='qa-ios/results';
const stage=process.argv[2]||'before-stop';
const log={targets:[],transactions:[],status:'UNAVAILABLE'};
const checkpoint=()=>fs.writeFileSync(dir+'/standalone-'+stage+'.json',JSON.stringify(log,null,2));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket,sequence=0;
const observers=new Map();
async function connect(target){
  const ws=new WebSocket(target.webSocketDebuggerUrl);socket=ws;
  await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('WebSocket timeout')),4500);ws.addEventListener('open',()=>{clearTimeout(t);resolve()},{once:true});ws.addEventListener('error',()=>{clearTimeout(t);reject(Error('WebSocket connection failed'))},{once:true});});
  ws.addEventListener('message',e=>{const msg=JSON.parse(e.data);if(msg.id&&observers.has(msg.id)){observers.get(msg.id)(msg);observers.delete(msg.id);}});
}
async function evalInWebApp(expression){const id=++sequence;const result=new Promise((resolve,reject)=>{const t=setTimeout(()=>{observers.delete(id);reject(Error('Inspector evaluation timeout'))},5000);observers.set(id,r=>{clearTimeout(t);resolve(r)});});socket.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true}}));const r=await result;if(r.error||r.result?.exceptionDetails)throw Error(JSON.stringify(r));return r.result?.result?.value;}
const snapshot=`(async()=>{
  const api=navigator.serviceWorker;
  const r=await api.getRegistration();const ready=await Promise.race([api.ready.then(x=>x.active?.state||'none'),new Promise(r=>setTimeout(()=>r('timeout'),2500))]);
  const cacheNames=await caches.keys();const cacheContents={};for(const name of cacheNames){const cache=await caches.open(name);const requests=await cache.keys();cacheContents[name]=requests.map(x=>({url:x.url,cache:x.cache,mode:x.mode}));}
  return {url:location.href,standalone:navigator.standalone===true||matchMedia('(display-mode: standalone)').matches,ready,registration:r?.scope||null,active:r?.active?.state||null,workerScript:r?.active?.scriptURL||null,controller:api.controller?.scriptURL||null,cacheContents,versionText:document.querySelector('.version')?.textContent||null,home:!!document.querySelector('#plus'),release:globalThis.EarForgeRelease||null};
})().then(v=>globalThis.__earforgeInspectorReceipt=JSON.stringify(v),e=>globalThis.__earforgeInspectorReceipt=JSON.stringify({error:String(e)}));true`;
try{
 const until=Date.now()+Number(process.env.QA_INSPECT_MS||35000);
 while(Date.now()<until && log.status!=='READY'){
  const targets=await fetch('http://127.0.0.1:9222/json/list',{signal:AbortSignal.timeout(4000)}).then(r=>r.json());log.targets=targets.map(t=>({id:t.id,type:t.type,title:t.title,url:t.url}));
  checkpoint();
  for(const target of targets.filter(t=>t.url?.startsWith('https://127.0.0.1:8765/EarForge/'))){
   try{
    await connect(target);
    const standalone=await evalInWebApp(`navigator.standalone===true || matchMedia('(display-mode: standalone)').matches`);
    if(!standalone){socket.close();continue;}
    await evalInWebApp(`globalThis.__earforgeInspectorReceipt=null;${snapshot}`);
    let data;for(let i=0;i<9&&!data;i++){await sleep(400);data=await evalInWebApp('globalThis.__earforgeInspectorReceipt');}
    if(data){const receipt=JSON.parse(data);log.transactions.push({time:Date.now(),target:target.id,receipt});const cache=Object.entries(receipt.cacheContents||{}).find(([name])=>name.startsWith('earforge:/EarForge/:11.69.0-'));checkpoint();if(receipt.ready==='activated'&&receipt.controller?.endsWith('/EarForge/sw.js')&&cache?.[1].length===45){log.status='READY';break;}}
   }catch(e){log.lastError=String(e)}finally{socket?.close();}
  }
  if(log.status!=='READY')await sleep(900);
 }
}catch(e){log.error=String(e)}finally{checkpoint();socket?.close();}
