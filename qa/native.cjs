'use strict';
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), crypto = require('node:crypto');
const {chromium} = require('playwright');
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function serve(publicPath){
const pub = path.resolve(publicPath);
const types = {'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const server = http.createServer((request,response)=>{
 const name=decodeURIComponent(new URL(request.url,'http://local').pathname).replace(/^\/+/, '') || 'index.html';
 const target=path.resolve(pub,name);
 if(!target.startsWith(pub+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile())return response.writeHead(404).end();
 response.setHeader('content-type',types[path.extname(target)] || 'application/octet-stream');
 fs.createReadStream(target).pipe(response);
});
return server;
}
async function inspect(page){
 return page.evaluate(()=>({
  heading:document.querySelector('main h1')?.textContent||'',
  buttons:[...document.querySelectorAll('main button,main [role=button],main summary,main input,main select,main textarea,main a[href]')].filter(e=>e.checkVisibility()).map(e=>({id:e.id,label:e.getAttribute('aria-label')||[...(e.labels||[])].map(l=>l.textContent).join(' ')||e.textContent.trim().replace(/\s+/g,' ').slice(0,135),tag:e.tagName,type:e.type||null,disabled:e.disabled||e.getAttribute('aria-disabled')==='true',data:{...e.dataset}})),
  statuses:[...document.querySelectorAll('main [role=status],main .notice,main .lead')].filter(e=>e.checkVisibility()).map(e=>e.textContent.trim().slice(0,280))
 }));
}

async function open(publicPath){
 const server=serve(publicPath);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-compositing']});
 const context=await browser.newContext({acceptDownloads:true}),page=await context.newPage();page.setDefaultTimeout(8000);
 const base='http://127.0.0.1:'+server.address().port+'/';const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const home=async()=>{await page.goto(base);await page.locator('#start').waitFor();};
 const plus=async()=>{await home();await page.locator('#plus').click();};
 const labs=async()=>{await plus();await page.locator('#plus-labs').click();await page.locator('[data-tool-id]').first().waitFor();};
 const close=async()=>{await browser.close();await new Promise(resolve=>server.close(resolve))};
 return {browser,context,page,home,plus,labs,errors,close,base};
}
module.exports={open,inspect,sha};
