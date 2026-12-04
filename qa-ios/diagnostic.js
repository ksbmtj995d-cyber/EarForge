// Loaded only by separate diagnostic origins. The qualification origin serves exact candidate bytes.
(() => {
  const write = row => navigator.sendBeacon('./qa-observations', JSON.stringify({ms:Math.round(performance.now()),...row}));
  const describe = x => x instanceof Error ? x.name+': '+x.message+' '+(x.stack||'') : String(x);
  const initial = console.error.bind(console);
  console.error = (...args) => { write({kind:'console.error',messages:args.map(describe)}); initial(...args); };
  addEventListener('error', event => write({kind:'error',message:event.message||describe(event.target?.src),file:event.filename}), true);
  addEventListener('unhandledrejection', event => write({kind:'rejection',message:describe(event.reason)}));
  write({kind:'initial',ua:navigator.userAgent,secure:isSecureContext,gzip:typeof DecompressionStream,crypto:typeof crypto.subtle});
  let ending=false;
  function snapshot(){
    const app=document.getElementById('app');const title=app?.querySelector('h1')?.textContent||'';
    const ready=!!document.querySelector('#plus'),failed=!!title.includes('pas pu démarrer');
    if(ending)return;ending=ready||failed;
    const timings=performance.getEntriesByType('resource').map(r=>[r.name.split('/').at(-1),Math.round(r.duration)]);
    write({kind:'snapshot',ready,failed,title,text:app?.textContent?.slice(0,130),timings});
  }
  setInterval(snapshot,3000);addEventListener('load',snapshot);
})();
