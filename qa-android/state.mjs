// Read the visible Android Chrome target. Installation and launch use native Android input.
const targetURL = process.argv[2];
const stage = process.argv[3];
const tabs = await (await fetch('http://127.0.0.1:19222/json/list')).json();
const candidates = tabs.filter(tab => tab.type === 'page' && tab.url.startsWith(targetURL));
const expression = `(async () => {
  if (document.visibilityState !== 'visible') return null;
  const registration = await navigator.serviceWorker.getRegistration();
  const status = {
    url: location.href,
    version: window.EarForgeRelease?.version,
    heading: document.querySelector('main h1')?.innerText,
    ready: !!document.querySelector('#start')?.getClientRects().length,
    visible: document.visibilityState,
    secure: isSecureContext,
    online: navigator.onLine,
    standalone: matchMedia('(display-mode: standalone)').matches,
    controller: navigator.serviceWorker.controller?.scriptURL,
    registration: registration?.active?.state,
    cacheNames: await caches.keys()
  };
  if (${JSON.stringify(stage)} === 'cold') {
    status.cachedFiles = [];
    for (const name of status.cacheNames.filter(name => name.startsWith('earforge:' + new URL(registration.scope).pathname + ':'))) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        const response = await cache.match(request), bytes = await response.arrayBuffer();
        const hash = await crypto.subtle.digest('SHA-256', bytes);
        status.cachedFiles.push({url:request.url, bytes:bytes.byteLength, sha256:[...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('')});
      }
    }
    try {
      await fetch('/outside-worker-probe-' + crypto.randomUUID(), {cache: 'no-store', signal: AbortSignal.timeout(4500)});
      status.originReachable = true;
    } catch { status.originReachable = false; }
  }
  if (${JSON.stringify(stage)} === 'accompaniment') {
    const waitFor=async selector=>{for(let i=0;i<100;i++){const x=document.querySelector(selector);if(x)return x;await new Promise(r=>setTimeout(r,40));}throw Error('Missing control '+selector);};
    document.querySelector('#plus').click();
    (await waitFor('#plus-accompaniment')).click();
    const tonic=await waitFor('#accompaniment-tonic');
    const mode=document.querySelector('#accompaniment-mode');
    mode.value='minor';mode.dispatchEvent(new Event('change',{bubbles:true}));
    tonic.value='61';tonic.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#accompaniment-generate').click();
    status.accompaniment={count:tonic.options.length,label:tonic.selectedOptions[0].textContent,summary:document.querySelector('#accompaniment-summary').textContent};
    document.querySelector('#accompaniment-back').click();
    (await waitFor('#back')).click();
    await waitFor('#plus');
  }
  if (${JSON.stringify(stage)} === 'score') {
    const waitFor=async selector=>{for(let i=0;i<100;i++){const x=document.querySelector(selector);if(x)return x;await new Promise(r=>setTimeout(r,40));}throw Error('Missing control '+selector);};
    document.querySelector('#plus').click();
    (await waitFor('#plus-score')).click();
    const input=await waitFor('#score-fichier-musicxml');
    const data=new DataTransfer();
    const bytes=Uint8Array.from(atob('TVRoZAAAAAYAAAABABhNVHJrAAAAXwDADACQPEYAkEBGAJBDRgCZKkYDiSoACZkqRgOJKgAJgDwAAIBAAACAQwAAmSpGA4kqAAmZKkYDiSoACZkqRgOJKgAJmSpGA4kqAAmZKkYDiSoACZkqRgOJKgAJ/y8A'),ch=>ch.charCodeAt(0));
    data.items.add(new File([bytes],'Etude de timbres.mid',{type:'audio/midi'}));
    input.files=data.files;await input.onchange();
    status.dictation=document.querySelector('#score-transcript').innerText;
  }
  return status;
})()`;
async function invoke(ws, id, method, params) {
  return new Promise((resolve, reject) => {
    const clock = setTimeout(() => reject(Error('Android Chrome timeout')), 10500);
    ws.onmessage = event => {
      const message = JSON.parse(event.data);
      if (message.id !== id) return;
      clearTimeout(clock);
      if (message.error || message.result?.exceptionDetails) reject(Error(JSON.stringify(message)));
      else resolve(message.result);
    };
    ws.send(JSON.stringify({id, method, params}));
  });
}
for (const tab of candidates) {
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  try {
    const answer = await invoke(ws, 1, 'Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (answer.result.value) {
      if (stage === 'refresh') await invoke(ws, 2, 'Page.reload', {});
      console.log(JSON.stringify(answer.result.value));
      break;
    }
  } finally { ws.close(); }
}
