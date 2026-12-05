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
    const adaptive=await waitFor('input[name="rd-mode"][value="adaptive"]'),field=adaptive.closest('fieldset');
    const legend=field.querySelector('legend');
    const original=field.outerHTML;
    let group=field;
    if(kind==='radiogroup'){
      group=document.createElement('div');group.className=field.className;group.setAttribute('role','radiogroup');group.setAttribute('aria-labelledby','rd-mode-label');
      const text=document.createElement('span');text.id='rd-mode-label';text.setAttribute('aria-hidden','true');text.textContent=legend.textContent;group.appendChild(text);
      while(legend.nextSibling)group.append(legend.nextSibling);field.replaceWith(group);
    }
    const sample=(phase,event)=>({phase,original,markup:group.outerHTML,selection:[...group.querySelectorAll('input')].map(x=>[x.value,x.checked]),valeurSauvegardée:JSON.parse(localStorage.getItem('earforge.state.12') || 'null')?.settings?.rhythmDictation?.mode ?? null,divisionsVisibles:!(document.querySelector('#rd-divisions')?.hidden ?? true),heading:document.querySelector('h1')?.innerText,trusted:event?.isTrusted ?? null});
    group.addEventListener('change',e=>setTimeout(()=>post(sample('choix',e)),250));
    group.scrollIntoView({block:'center'});await post(sample('prêt'));
  }catch(e){await post({phase:'erreur',message:String(e)});}
})();
