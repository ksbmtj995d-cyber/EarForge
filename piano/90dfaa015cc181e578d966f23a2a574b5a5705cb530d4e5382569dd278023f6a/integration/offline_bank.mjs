function askWorker(worker,action){
  return new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    function finish(callback,value){
      clearTimeout(timer);channel.port1.close();callback(value);
    }
    const timer=setTimeout(()=>finish(reject,Error('timeout')),action==='install'?180000:15000);
    channel.port1.onmessage=({data})=>{
      if(data?.ok)finish(resolve,data);
      else finish(reject,Error(data?.error||'unavailable'));
    };
    try{worker.postMessage({type:'piano-offline',action},[channel.port2]);}
    catch(error){finish(reject,error);}
  });
}

export function bindOfflineBank(root){
  const details=root.querySelector('#piano-offline-details');
  if(!details)return ()=>{};
  const get=id=>root.querySelector('#piano-offline-'+id);
  const status=get('status'),install=get('install'),remove=get('remove'),cancel=get('cancel');
  let disposed=false,busy=false,worker=null,sequence=0;
  function show(info){
    const size=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(info.bytes/1000000);
    status.textContent=info.installed?'Tous les exercices de piano sont disponibles hors connexion.':
      'Tous les exercices de piano demandent un téléchargement de '+size+' Mo. Les ressources déjà consultées peuvent aussi être conservées sur cet appareil.';
    install.disabled=info.installed;remove.disabled=false;cancel.hidden=true;
  }
  async function refresh(){
    if(!details.open||busy)return;
    const token=++sequence;
    install.disabled=true;remove.disabled=true;
    try{
      const registration=await globalThis.navigator?.serviceWorker?.getRegistration(document.baseURI);
      worker=registration?.active;
      if(!worker)throw Error('unavailable');
      const info=await askWorker(worker,'status');
      if(!disposed&&token===sequence)show(info);
    }catch{
      if(!disposed&&token===sequence)status.textContent='La préparation hors connexion est indisponible. Ouvrez EarForge en ligne, fermez ses autres fenêtres, puis rouvrez l’application.';
    }
  }
  async function apply(action){
    if(busy||!worker)return;
    busy=true;++sequence;install.disabled=true;remove.disabled=true;cancel.hidden=action!=='install';cancel.disabled=false;
    status.textContent=action==='install'?'Téléchargement et vérification des exercices de piano.':'Libération des exercices de piano en cours.';
    try{
      const info=await askWorker(worker,action);
      if(disposed)return;
      show(info);
      if(action==='remove')status.textContent='Les exercices de piano ont été libérés. Votre progression est conservée.';
    }catch(error){
      if(disposed)return;
      cancel.hidden=true;install.disabled=false;remove.disabled=false;
      status.textContent=error.message==='cancelled'?'Téléchargement annulé. Vous pouvez le reprendre depuis le début.':
        'L’opération n’a pas pu être confirmée. Vérifiez la connexion et l’espace disponible, puis rouvrez cette rubrique.';
    }finally{busy=false;}
  }
  const download=()=>apply('install'),release=()=>apply('remove');
  const abort=()=>{if(worker&&busy){cancel.disabled=true;askWorker(worker,'cancel').catch(()=>{});}};
  details.addEventListener('toggle',refresh);install.addEventListener('click',download);
  remove.addEventListener('click',release);cancel.addEventListener('click',abort);
  return ()=>{disposed=true;details.removeEventListener('toggle',refresh);install.removeEventListener('click',download);
    remove.removeEventListener('click',release);cancel.removeEventListener('click',abort);};
}
