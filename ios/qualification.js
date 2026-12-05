(async () => {
  const kind = location.port === '8767' ? 'radiogroup' : 'fieldset';
  const post = (data) => fetch('/qa/observation', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,...data})});
  const waitFor = selector => new Promise((ok,no) => {
    const find=()=>document.querySelector(selector);
    if(find())return ok(find());
    const obs=new MutationObserver(()=>{if(find()){obs.disconnect();clearTimeout(timer);ok(find());}});
    const timer=setTimeout(()=>{obs.disconnect();no(Error('Commande absente '+selector));},40000);
    obs.observe(document.documentElement,{subtree:true,childList:true});
  });
  try{
    // Only the preparation opens the real screen. Every radio choice is made through XCTest in Safari.
    (await waitFor('#plus')).click();
    (await waitFor('#plus-dictation')).click();
    const adaptive=await waitFor('input[name="rd-mode"][value="adaptive"]');
    const group=adaptive.closest(kind === 'radiogroup' ? '[role="radiogroup"]' : 'fieldset');
    if (!group) throw Error("Le groupe attendu est absent de la distribution");
    const original=group.outerHTML;
    const sample=(phase,event)=>({phase,original,markup:group.outerHTML,selection:[...group.querySelectorAll('input')].map(x=>[x.value,x.checked]),valeurSauvegardée:JSON.parse(localStorage.getItem('earforge.state.12') || 'null')?.settings?.rhythmDictation?.mode ?? null,divisionsVisibles:!(document.querySelector('#rd-divisions')?.hidden ?? true),heading:document.querySelector('h1')?.innerText,trusted:event?.isTrusted ?? null});
    group.addEventListener('change',e=>setTimeout(()=>post(sample('choix',e)),250));
    group.scrollIntoView({block:'center'});await post(sample('prêt'));
  }catch(e){await post({phase:'erreur',message:String(e)});}
})();
