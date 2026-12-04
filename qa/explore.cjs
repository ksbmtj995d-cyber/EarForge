'use strict';
const fs = require('node:fs'), path = require('node:path');
const {open,inspect,sha}=require('./native.cjs');
const [publicPath,output]=process.argv.slice(2),pub=path.resolve(publicPath);
(async()=>{
 const {browser,page,home,plus,labs,errors,close}=await open(pub), rows=[];
 const selected=new Set(JSON.parse(process.env.EARFORGE_QA_SELECTION)),discovered=[];
 const row=async(name,fn)=>{discovered.push(name);if(!selected.has(name))return;try{await fn();rows.push({name,ok:true,...await inspect(page)})}catch(e){rows.push({name,ok:false,error:String(e.message).slice(0,900),...await inspect(page)})}};
 try{
  if(!selected.has('home'))await home(); await row('home',home); const version=await page.evaluate(()=>EarForgeRelease.version);
  for(const route of ['start','hands','progress','settings','plus']){
   await row(route,async()=>{await home();await page.locator('#'+route).click();await page.waitForFunction(()=>!document.querySelector('#start'))});
  }
  await plus();const ids=await page.locator('main button[id^=plus-]').evaluateAll(all=>all.map(x=>x.id).filter(x=>x!=='plus-piano'));
  for(const id of ids){await row(id,async()=>{await plus();await page.locator('#'+id).click();await page.waitForFunction(()=>!document.querySelector('#plus-guide')); if(id==='plus-labs')await page.locator('[data-tool-id]').first().waitFor(); else if(['plus-score','plus-accompaniment','plus-production'].includes(id))await page.waitForFunction(()=>document.querySelectorAll('main button').length>2)})}
  await labs();const labIds=await page.locator('[data-tool-id]').evaluateAll(all=>all.map(x=>x.dataset.toolId));
  for(const id of labIds){
   await row('lab:'+id,async()=>{
    await labs();const target=page.locator('[data-tool-id="'+id+'"]'); const parent=target.locator('xpath=ancestor::details').first();
    if(await parent.count()&&!(await parent.evaluate(x=>x.open)))await parent.locator('summary').click();await target.click();await page.waitForFunction(()=>!document.querySelector('#lab-categories'));
    if(await page.locator('#lab-start').count())await page.locator('#lab-start').click();
    await page.waitForFunction(()=>document.querySelector('#lab-area') && !document.querySelector('#lab-start'));
    await page.waitForFunction(()=>document.querySelector('#lab-listen,#lab-done,#lab-practice-start,#tuning-adaptive,#lab-settings,#midi-retry') || document.querySelector('#lab-area button:not([disabled])'),{},{timeout:1800}).catch(()=>{});
   });
  }
  const result={discovered,version,manifestSha256:sha(path.join(pub,'INTEGRITE.json')),browser:browser.version(),labIds,errors,rows};
  fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(version,rows.length,rows.filter(x=>!x.ok).map(x=>x.name),errors);
 } finally{await close();}
})().catch(e=>{console.error(e);process.exitCode=1});
