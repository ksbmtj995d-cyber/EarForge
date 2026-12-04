'use strict';
// Verification dependency only; excluded from the public application.
async function launch(){
 const {chromium}=process.env.PLAYWRIGHT_MODULE?require(process.env.PLAYWRIGHT_MODULE):require('playwright');
 const binary=process.env.CHROMIUM_EXECUTABLE?null:(await import(process.env.SPARTICUZ_CHROMIUM_MODULE||'@sparticuz/chromium')).default;
 return chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||await binary.executablePath(),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
}
module.exports={launch};
