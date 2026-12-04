import {createCourseProgram} from "../core/practice/module/course_program.mjs";
import {IndexedP7Store} from "../core/practice/module/persistent_store.mjs";
import {createResourceLoader} from "../core/foundation/module/resource_pack.mjs";
import {feedbackFromAnswers} from "../core/practice/pilot/feedback_form.mjs";
import {createEarForgeHost,createLocalReader,shaBytes} from './earforge_host.mjs';
import {MODES,TONICS,HANDS,SUBDIVISIONS,FACTORS,exerciseName,learnerName} from './learner_names.mjs';
import {formValuesForGraph,selectionStatusMessage,reviewedScaleExtents,slotParameters} from './view_state.mjs';

const parse=b=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
const options=(rows,selected)=>rows.map(([v,t])=>`<option value="${v}"${String(v)===String(selected)?' selected':''}>${t}</option>`).join('');
const octaveOptions=(n,allowed=[1,2,3,4])=>options([[1,'Une octave'],[2,'Deux octaves'],[3,'Trois octaves'],[4,'Quatre octaves']].filter(([v])=>allowed.includes(v)),n);
const ERRORS={
  INVALID_SESSION_MINUTES:'Indiquez une durée d’au moins une minute, ou laissez ce champ vide.',
  CHOOSE_PARAMETERS_STATUS:'Précisez si les paramètres et la consigne ont été respectés.',
  CONTRADICTORY_ATTEMPT_DECLARATION:'Un résultat évalué suppose que vous avez réalisé l’exercice. Corrigez les réponses qui se contredisent.',
  NO_COMPLETE_TRIAL:'Aucun essai complet ne permet de déclarer un résultat. Choisissez un bilan non évalué.',
  CHOOSE_JOURNAL_FILE:'Choisissez une sauvegarde Piano à importer.',
  ARCHIVE_BYTES_LIMIT:'Ce fichier dépasse la taille maximale de 32 Mo.',
  MODULE_ASSET_PIN_MISMATCH:'Une ressource Piano est incomplète. Rouvrez l’application après sa mise à jour.',
  OPEN_ABORTED:'Ouverture annulée.',PIANO_VIEW_DISPOSED:'La page Piano a été fermée.',
  CHOOSE_ASSESSMENT_STATUS:'Choisissez si vous pouvez évaluer ce passage.',EVERY_ASSESSED_TRIAL_NEEDS_EXPLICIT_RESULT:'Renseignez chaque essai avant d’enregistrer.',
  GOAL_EXTENT_MUST_INCLUDE_ENTRY_AND_BE_1_TO_4:'Choisissez une étendue de but valide entre une et quatre octaves.',
  PRIMARY_EXTENT_OUTSIDE_SELECTED_GOAL:'L’étendue visée doit être comprise entre une et quatre octaves et appartenir aux buts choisis.',
  DECLARED_EXTENT_NOT_AVAILABLE_FOR_MODE_KEY_AND_HAND:'Ce départ demande une étendue absente des parcours documentés pour cette gamme et ces mains. La gamme blues est disponible sur une ou deux octaves ; les cinq autres gammes proposées vont jusqu’à quatre.',
  GOAL_EXTENT_NOT_AVAILABLE_FOR_MODE_KEY_AND_HAND:'Ce but demande une étendue absente des parcours documentés pour cette gamme et ces mains. Choisissez une ou deux octaves pour la gamme blues ; les cinq autres gammes proposées vont jusqu’à quatre.',
  GOAL_RATE_OUTSIDE_SUPPORTED_44_TO_640:'Le débit visé doit être compris entre 44 et 640 notes par minute et par main.',
  EXPLICIT_BPM_20_TO_240_REQUIRED:'Choisissez un tempo entre 20 et 240 battements de noire par minute.',
  GOAL_RATE_AND_SUBDIVISION_REQUIRE_PULSE_BPM_OUTSIDE_20_TO_240:'Ce débit et cette subdivision demandent un tempo qui n’est pas proposé. Modifiez le tempo ou la subdivision visée.',
  FINISH_OR_RECOVER_ACTIVE_WORK_BEFORE_SCHEDULING:'Un passage est encore ouvert. Reprenez-le ou fermez-le avant de demander la suite.',
  SELECTION_STATE_CHANGED_REPLAN_REQUIRED:'Le journal ou le budget a changé. Demandez une nouvelle proposition.',
  UNSAVED_EVENT_BLOCKS_NEXT_ACTION:'Une écriture reste en attente. Réessayez cette écriture avant de poursuivre.',
  CONCURRENT_WRITER_OR_IMPORTED_GENERATION:'Un autre onglet ou un import a changé le journal. Fermez les autres onglets puis reprenez le journal.',
  PROGRAM_REOPEN_REQUIRED_AFTER_IMPORT:'Reprenez le journal pour ouvrir les données importées.',
  P7_STORED_POLICY_MISMATCH:'Ce journal appartient à une autre version du programme. Son contenu est conservé.',
  P8_STORED_POLICY_MISMATCH:'Ce journal appartient à une autre version du programme. Son contenu est conservé.',
  P8_IMPORTED_POLICY_MISMATCH:'Ce fichier appartient à une autre version du programme. L’import est refusé et le journal actuel est conservé.',
  P7_IMPORTED_POLICY_MISMATCH:'Cette sauvegarde n’est pas compatible avec cette version du parcours Piano. Choisissez une sauvegarde compatible ; le journal actuel est conservé.',
  ARCHIVE_VERSION_OR_IDENTITY_MISMATCH:'Ce fichier ne correspond pas à ce parcours Piano. Choisissez une sauvegarde de ce parcours ; l’import est refusé et le journal actuel est conservé.',
  INDEXED_DB_UNAVAILABLE:'Le stockage local nécessaire est indisponible dans ce navigateur.',
  PIANO_RESOURCE_UNAVAILABLE:'Le contenu nécessaire au Piano n’a pas pu être chargé. Vérifiez votre connexion, puis réessayez d’ouvrir le parcours ou de commencer la suite. Hors connexion, seul le contenu déjà chargé et conservé par le navigateur est disponible.',
  EARFORGE_AUDIO_GRAPH_BUDGET:'Ce passage demande trop de ressources audio pour être lu. Choisissez « Retour à Plus », puis rouvrez « Piano technique » pour réessayer.',
  EARFORGE_AUDIO_MEMORY_BUDGET:'Ce passage demande trop de sons tenus simultanés pour être lu. Choisissez « Retour à Plus », puis rouvrez « Piano technique » pour réessayer.',
  EARFORGE_SCHEDULE_LATE:'Le son n’a pas pu être joué à temps. Choisissez « Retour à Plus », puis rouvrez « Piano technique » pour relancer le passage.',
  AUDIO_CONTEXT_USER_ACTIVATION_REQUIRED:'Activez le son puis relancez le passage.',
  OPEN_PROGRAM_FIRST:'Ouvrez un parcours ou reprenez le journal enregistré.',
  FOUNDATION_PREREQUISITE_REQUIRED:'Le prochain préalable des fondations doit être terminé avant cette vérification.',
  CHOOSE_CURRENT_READINESS:'Choisissez votre disponibilité actuelle avant de l’enregistrer.'
};

export function mountPiano({container,audio,speaker,onBack,announce,voice=()=>null,rate=()=>1}){
  let disposed=false,program=null,store=null,manifest=null,policyManifest=null,loader=null,loaded=false;
  let selected=null,visitId=null,running=false,paused=false,opening=null,operation=null,reading=null,resultContext=null,lastProgress='',showTask=false;
  const listeners=[],readBytes=createLocalReader(),root=document.createElement('div');
  root.className='screen piano-screen';container.replaceChildren(root);
  const $=id=>root.querySelector('#piano-'+id);
  const setText=(id,text)=>{if(!disposed)$(id).textContent=text;};
  const tell=text=>{if(!disposed){setText('status',text);announce?.(text);}};
  const focus=id=>{if(!disposed)$(id)?.focus();};
  const alive=owner=>{if(disposed||owner?.cancelled)throw Error('ACTION_CANCELLED');};
  const host=createEarForgeHost({audio,speaker,voice,rate,instructionMode:()=>$('instruction-mode').value,presentInstruction,cancelInstruction,onPhase:({label})=>setText('position',label)});
  root.innerHTML=`<div class="topline"><button id="piano-back" class="back" type="button">Retour à Plus</button></div>
    <header class="page-intro"><h1 id="piano-title" tabindex="-1">Piano technique</h1><p class="lead">Du repérage du clavier aux gammes, avancez à partir de vos essais et de vos réponses.</p></header>
    <p id="piano-status">Préparation du parcours Piano…</p><p id="piano-error" role="alert" tabindex="-1" hidden></p><p id="piano-progress" hidden></p>
    <section id="piano-setup" class="card" aria-labelledby="piano-entry-title"><h2 id="piano-entry-title" tabindex="-1">Préparer mon parcours</h2>
      <button id="piano-resume" type="button" disabled>Reprendre mon parcours</button>
      <form id="piano-entry-form"><h3>Mon point de départ</h3><div class="field"><label for="piano-entry-route">Entrée dans le parcours</label><select id="piano-entry-route"><option value="foundations">Depuis les premières fondations du clavier</option><option value="declared">Je pratique déjà : vérifier mon réglage</option></select></div>
        <p id="piano-route-detail">Sept étapes : repérer une note, l’émettre et la relâcher, jouer cinq doigts de chaque main, alterner, coordonner, puis préparer le passage du pouce. Les gammes viennent ensuite.</p>
        <h3 id="piano-scale-settings-title">Réglage des gammes après les fondations</h3><div class="form-grid">
        <div class="field"><label for="piano-mode">Gamme</label><select id="piano-mode">${options(MODES,'major')}</select></div>
        <div class="field"><label for="piano-key">Tonique</label><select id="piano-key">${options(TONICS.map((t,i)=>[i,t]),0)}</select></div>
        <div class="field"><label for="piano-hand">Mains</label><select id="piano-hand">${options(HANDS,'RH')}</select></div>
        <div class="field"><label for="piano-octaves">Étendue de départ</label><select id="piano-octaves">${octaveOptions(1)}</select></div>
        <div class="field"><label for="piano-bpm">Tempo de départ, en battements de noire par minute</label><input id="piano-bpm" type="number" min="20" max="240" step="any" value="60" required></div>
        <div class="field"><label for="piano-subdivision">Notes par battement</label><select id="piano-subdivision">${options(SUBDIVISIONS,'quarter')}</select></div>
      </div><details><summary>Mon objectif</summary><div class="form-grid">
        <div class="field"><label for="piano-goal-octaves">Étendue visée</label><select id="piano-goal-octaves">${octaveOptions(2)}</select></div>
        <div class="field"><label for="piano-goal-bpm">Tempo visé, en battements de noire par minute</label><input id="piano-goal-bpm" type="number" min="20" max="240" step="any" value="120" required></div>
        <div class="field"><label for="piano-goal-subdivision">Groupement visé</label><select id="piano-goal-subdivision">${options(SUBDIVISIONS,'sixteenth')}</select></div>
      </div><p id="piano-extent-availability"></p><p id="piano-rate-summary"></p></details><p>Le départ sera vérifié. Choisir un objectif ne le valide pas.</p>
      <div class="primary-actions"><button type="submit" id="piano-open" disabled>Commencer ce parcours</button><button id="piano-cancel-setup" type="button" hidden>Revenir au passage</button></div></form>
    </section><button type="button" id="piano-cancel-open" hidden>Annuler l’ouverture</button>
    <section id="piano-workspace" hidden>
      <section id="piano-preparation" class="card" aria-labelledby="piano-preparation-title"><h2 id="piano-preparation-title" tabindex="-1">Ma séance</h2>
        <p id="piano-goals"></p><p id="piano-readiness-state"></p><p id="piano-budget"></p>
        <div class="field"><label for="piano-instruction-mode">Consignes</label><select id="piano-instruction-mode"><option value="speech">Voix du téléphone</option><option value="text">Texte à lire</option></select></div><p>Après chaque consigne en texte, un bouton vous laisse choisir quand commencer.</p>
        <div class="primary-actions"><button id="piano-next" type="button">Commencer la suite</button><button id="piano-resume-visit" type="button" hidden>Reprendre le passage</button></div>
        <details id="piano-session-options"><summary>Régler la séance</summary><div class="field"><label for="piano-session-readiness">Ma disponibilité actuelle</label><select id="piano-session-readiness"><option value="">Choisir</option><option value="ready">Prêt à poursuivre</option><option value="fatigued">Fatigué : faire une pause</option><option value="tension">Tension ou gêne : arrêter</option></select></div>
          <button id="piano-record-readiness" type="button">Enregistrer ma disponibilité</button>
          <div class="field"><label for="piano-minutes">Durée totale disponible, en minutes, facultative</label><input id="piano-minutes" type="number" min="1" step="any" inputmode="decimal"></div><p>Cette durée comprend les consignes, le jeu, les repos et les bilans. Laissez vide pour ne pas fixer de limite.</p>
          <button id="piano-extend" type="button">Prévoir encore dix minutes</button><button id="piano-unlock" type="button">Activer le son</button><button id="piano-edit" type="button">Modifier mon parcours</button><button id="piano-close-session" type="button">Terminer la séance</button>
        </details>
      </section>
      <section id="piano-task" class="card" hidden aria-labelledby="piano-task-title"><h2 id="piano-task-title" tabindex="-1">Mon passage</h2><p id="piano-objective"></p><p id="piano-task-detail"></p><ul id="piano-waiting-conditions" hidden></ul><p id="piano-task-duration"></p>
        <div class="primary-actions"><button id="piano-start" type="button" hidden>Lancer le passage</button><button id="piano-stop" type="button" hidden>Interrompre le passage</button></div><p id="piano-position" aria-live="off"></p>
        <section id="piano-reading" hidden aria-labelledby="piano-reading-title"><h3 id="piano-reading-title" tabindex="-1">Consigne à lire</h3><p id="piano-reading-reason"></p><div id="piano-reading-text"></div><button id="piano-reading-done" type="button" disabled>J’ai fini de lire : continuer</button></section>
        <div id="piano-recovery-actions" hidden><button id="piano-help" type="button">Relire la consigne complète</button><button id="piano-close-visit" type="button">Fermer le passage sans nouveau résultat</button><button id="piano-restart-stale" type="button" hidden>Recommencer un passage complet</button></div>
      </section>
      <section id="piano-results" class="card" hidden aria-labelledby="piano-results-title"><h2 id="piano-results-title" tabindex="-1">Mon bilan</h2><p id="piano-results-scope"></p><form id="piano-results-form">
        <div class="field"><label for="piano-assessment">Puis-je évaluer ce passage ?</label><select id="piano-assessment" required><option value="">Choisir</option><option value="assessed">Oui, je peux déclarer mes résultats</option><option value="uncertain">Je ne sais pas l’évaluer</option><option value="not_performed">Je n’ai pas réalisé l’exercice</option><option value="instruction_issue">La consigne m’a posé problème</option><option value="technical_issue">Un problème technique a empêché le bilan</option></select></div>
        <div class="field"><label for="piano-parameters">Ai-je respecté les paramètres et la consigne annoncés ?</label><select id="piano-parameters" required><option value="">Choisir</option><option value="yes">Oui</option><option value="no">Non, j’ai fait autrement</option><option value="unknown">Je ne sais pas</option></select></div>
        <p id="piano-parameter-note" hidden>Ce passage sera conservé sans réussite ni échec. Vous pourrez préparer un autre réglage pour la suite.</p><div id="piano-trial-fields"></div>
        <div class="form-grid"><div class="field"><label for="piano-effort">Effort</label><select id="piano-effort"><option value="">Non précisé</option><option value="comfortable">À l’aise</option><option value="difficult">Difficile</option></select></div>
        <div class="field"><label for="piano-readiness">Ma disponibilité maintenant</label><select id="piano-readiness"><option value="">Non précisée</option><option value="ready">Prêt à poursuivre</option><option value="fatigued">Fatigué</option><option value="tension">Tension ou gêne</option></select></div></div>
        <details><summary>Préciser une difficulté</summary><div class="field"><label for="piano-attempted">Ai-je essayé de réaliser l’exercice ?</label><select id="piano-attempted"><option value="">Non précisé</option><option value="yes">Oui</option><option value="no">Non</option></select></div>
        <fieldset id="piano-rubrics"><legend>Critères non réussis, facultatif</legend><div id="piano-rubric-fields"></div></fieldset>
        <label for="piano-failure-location">Moment de la difficulté, facultatif</label><select id="piano-failure-location"><option value="">Non précisé</option><option value="crossing">Passage de doigt ou de pouce</option><option value="turnaround">Retournement</option><option value="ascending">Montée</option><option value="descending">Descente</option><option value="start">Départ</option><option value="ending">Fin</option></select></details>
        <div class="primary-actions"><button id="piano-save-results" type="submit">Enregistrer mon bilan</button><button id="piano-later" type="button">Renseigner le bilan plus tard</button></div>
        <div id="piano-result-recovery" hidden><p>Un enregistrement reste en attente. Vos réponses sont conservées dans ce formulaire.</p><button id="piano-results-retry" type="button">Réessayer l’écriture en attente</button><button id="piano-results-recovery" type="button">Sauvegarder l’écriture en attente</button></div>
      </form></section>
      <details id="piano-course-options" class="card"><summary>Mon parcours et mes sauvegardes</summary><h2>Mes étapes</h2><div id="piano-goal-details"></div>
        <details><summary>Vérifier directement un objectif</summary><p>Cette vérification conserve les préalables et les rappels nécessaires.</p><div class="field"><label for="piano-direct-node">Objectif</label><select id="piano-direct-node"></select></div><div class="field"><label for="piano-direct-bpm">Tempo, en battements de noire par minute</label><input id="piano-direct-bpm" type="number" min="20" max="240" step="any"></div><p id="piano-direct-unit"></p><button id="piano-direct" type="button">Préparer cette vérification</button></details>
        <p id="piano-costs"></p><button id="piano-review" type="button">Afficher mes acquis</button><div id="piano-course"></div><h2>Mes sauvegardes Piano</h2><div class="primary-actions"><button id="piano-export" type="button">Exporter mon parcours Piano</button><button id="piano-recovery" type="button">Sauvegarder l’écriture en attente</button><button id="piano-retry" type="button">Réessayer l’enregistrement</button><button id="piano-original" type="button" hidden>Télécharger le journal d’origine</button></div>
        <label for="piano-import-file">Sauvegarde Piano à importer</label><input id="piano-import-file" type="file" accept="application/json,.json"><p>L’import remplace le parcours Piano actuel après vérification. Exportez-le d’abord si vous souhaitez le conserver.</p>
        <button id="piano-import" type="button">Vérifier et remplacer mon parcours Piano</button><details><summary>Reprendre un journal précédent</summary><p>L’original sera conservé. Seul un journal compatible avec ce parcours peut être repris.</p><button id="piano-import-previous" type="button">Importer un journal Piano précédent</button></details>
      </details>
    </section>`;
  function problem(e){
    if(disposed||e?.message==='ACTION_CANCELLED')return;
    const code=e?.code??e?.message,wrapped=new Map([['Cette lecture demande trop de ressources audio. Réduisez sa densité ou sa vitesse de répétition.','EARFORGE_AUDIO_GRAPH_BUDGET'],['Cette lecture demande trop de sons tenus simultanés. Réduisez le nombre de voix ou choisissez un autre instrument.','EARFORGE_AUDIO_MEMORY_BUDGET'],['L’horloge audio a décroché. Relancez la lecture ou réduisez la densité.','EARFORGE_SCHEDULE_LATE']]),message=Object.hasOwn(ERRORS,code)?ERRORS[code]:wrapped.has(e?.message)?ERRORS[wrapped.get(e.message)]:'L’action n’a pas abouti. Vos résultats enregistrés sont conservés. Réessayez ou rouvrez le parcours.';
    $('error').hidden=false;setText('error',message);focus('error');
  }
  async function action(name,fn){
    if(disposed||operation)return;
    const owner={name,cancelled:false,promise:null};operation=owner;$('error').hidden=true;buttons();
    const pending=(async()=>{try{return await fn(owner);}catch(e){if(!owner.cancelled)problem(e);}
      finally{if(operation===owner)operation=null;if(!disposed){try{report();buttons();}catch(error){problem(error);}}}})();
    owner.promise=pending;return pending;
  }
  function bind(id,event,fn,{exclusive=true}={}){
    $(id).addEventListener(event,e=>{
      e?.preventDefault?.();if(disposed||$(id).disabled)return;
      if(exclusive)return action(id,owner=>fn(e,owner));
      try{const pending=fn(e);Promise.resolve(pending).catch(problem);return pending;}catch(error){problem(error);}
    });
  }
  const budget=()=>{const text=$('minutes').value;if(text==='')return null;const n=Number(text);if(!Number.isFinite(n)||n<1)throw Error('INVALID_SESSION_MINUTES');return n*60;};
  const remaining=()=>program?.remainingBudget?.()??budget();
  const declaration=()=>{const tonic=Number($('key').value),octaves=Number($('octaves').value),entry_route=$('entry-route').value,base=entry_route==='foundations'?60:48;return {entry_route,exercise:{mode_id:$('mode').value,tonic_pc:tonic,hand:$('hand').value,octaves,bpm:Number($('bpm').value),subdivision:$('subdivision').value,start_midi:{RH:Math.min(base+tonic,108-12*octaves),LH:base-12+tonic},beat_unit:'quarter',pulse_quarters:1,variant:'full',direction:'up_down',articulation:'legato',seed:'piano-declared-entry'},declared_at_utc_ms:Date.now(),available_seconds:budget()};};
  function routeDetails(){const foundation=$('entry-route').value==='foundations';setText('scale-settings-title',foundation?'Réglage des gammes après les fondations':'Réglage de mon premier positionnement');setText('route-detail',foundation?'Sept étapes : repérer une note, l’émettre et la relâcher, jouer cinq doigts de chaque main, alterner, coordonner, puis préparer le passage du pouce. Les gammes viennent ensuite.':'Le parcours commence par une gamme complète à votre réglage déclaré. Ce choix conserve vos résultats et ne leur ajoute aucune réussite.');}
  const selectedGoals=()=>({primary_octaves:Number($('goal-octaves').value),maximum_octaves:Number($('goal-octaves').value),maximum_attack_rate_per_hand:Number($('goal-bpm').value)*FACTORS[$('goal-subdivision').value],target_subdivision:$('goal-subdivision').value});
  function updateExtents(announceAdjustment=false){
    const allowed=reviewedScaleExtents({mode_id:$('mode').value,tonic_pc:Number($('key').value),hand:$('hand').value}),changes=[];
    for(const [id,label]of [['octaves','Étendue de départ'],['goal-octaves','Étendue du but']]){
      const prior=Number($(id).value),chosen=allowed.includes(prior)?prior:allowed.filter(n=>n<=prior).at(-1)??allowed[0];
      $(id).innerHTML=octaveOptions(chosen,allowed);if(chosen!==prior)changes.push(label+' ajustée à '+chosen+' octave'+(chosen>1?'s':''));
    }
    setText('extent-availability',allowed.length===2?'Cette gamme blues est disponible sur une ou deux octaves.':'Cette gamme est disponible sur une à quatre octaves.');
    if(announceAdjustment&&changes.length)tell(changes.join('. ')+'.');
  }
  function showRates(){
    const factor=FACTORS[$('goal-subdivision').value],a=Number($('bpm').value)*FACTORS[$('subdivision').value],b=Number($('goal-bpm').value)*factor,min=Math.max(20,44/factor),max=Math.min(240,640/factor);$('goal-bpm').min=min;$('goal-bpm').max=max;
    setText('rate-summary',`Départ : ${a} notes par minute et par main. But : ${b} notes par minute et par main, sur ${$('goal-octaves').value} octave(s). Tempo final possible avec ce groupement : ${min} à ${max} battements de noire par minute.`);
  }
  const pinned=async ref=>{const bytes=await readBytes(ref.path);if(bytes.byteLength!==ref.bytes||await shaBytes(bytes)!==ref.sha256)throw Error('MODULE_ASSET_PIN_MISMATCH');return parse(bytes);};
  function progress(p){
    if(disposed||opening?.signal.aborted)return;
    const labels={POLICY_SOURCE_VERIFICATION:'Préparation du parcours',RESOURCE_LOADING:'Chargement des exercices',CONSISTENT_SNAPSHOT:'Lecture du parcours',DEFINITIONS:'Reprise des exercices',JOURNAL_REPLAY:'Reprise des résultats',CHECKPOINT:'Reprise du parcours',READY:'Parcours ouvert'};
    const title=labels[p.stage]??'Ouverture du parcours';$('progress').hidden=false;setText('progress',title+(Number.isFinite(p.total)?` : ${p.completed} sur ${p.total}`:''));
    if(lastProgress!==p.stage){tell(title);lastProgress=p.stage;}
  }
  function buttons(){
    if(disposed)return;
    const open=program?.openVisits()??[];visitId=open.includes(visitId)?visitId:open[0]??null;
    const busy=!!operation,hasVisit=!!visitId,results=!!resultContext;
    for(const id of ['open','resume','edit','cancel-setup','next','start','resume-visit','help','close-visit','restart-stale','close-session','record-readiness','extend','unlock','direct','review','export','recovery','retry','import','import-previous','original'])$(id).disabled=busy||!loaded;
    $('entry-form').querySelectorAll('input,select').forEach(e=>{e.disabled=busy||hasVisit;});$('open').disabled=busy||!loaded||hasVisit;
    for(const id of ['instruction-mode','session-readiness','minutes','direct-node','direct-bpm','import-file'])$(id).disabled=busy;
    $('next').disabled=busy||!program||hasVisit;$('start').hidden=!selected||hasVisit||running||results;
    $('next').hidden=hasVisit||running||results;$('resume-visit').hidden=!hasVisit||running||results;
    $('start').disabled=busy||!selected||hasVisit;$('direct').disabled=busy||!program||hasVisit;$('edit').disabled=busy||hasVisit;$('close-session').disabled=busy||hasVisit;
    $('stop').hidden=!running&&!reading;$('recovery-actions').hidden=!hasVisit||running||results;
    $('restart-stale').hidden=!hasVisit||running||program.resumeStatus(visitId).status!=='RESTART_WHOLE_CONTROL_REQUIRED';
    $('session-options').hidden=running||results;$('course-options').hidden=running||results;$('preparation').hidden=running||results;
    $('task').hidden=(!showTask&&!hasVisit&&!reading)||results;$('cancel-setup').hidden=!program;
    $('results-form').querySelectorAll('input,select').forEach(element=>{element.disabled=!!resultContext?.submitting||!!resultContext?.snapshot;});
    resultContext?.assess?.();
    $('save-results').disabled=!!resultContext?.submitting||!!program?.journal.pending;$('later').disabled=!!resultContext?.submitting;
    $('result-recovery').hidden=!resultContext||!program?.journal.pending;
    $('results-retry').disabled=!!resultContext?.submitting;$('results-recovery').disabled=!!resultContext?.submitting;
    $('original').hidden=!program?.hasOriginalImport?.();
  }
  function report(){
    if(!program||disposed)return;
    const r=program.currentReadiness(),rem=program.remainingBudget();
    setText('readiness-state',r?'Disponibilité déclarée : '+({ready:'prêt à poursuivre',fatigued:'fatigué',tension:'tension ou gêne'}[r.value]??'non précisée')+'.':'');
    setText('budget',rem===null?'':`Temps encore disponible : ${Math.max(0,Math.ceil(rem/60))} minute(s).`);
    setText('costs',`${program.journal.state.completed_appointments} séance(s) avec un bilan enregistré.`);
  }
  function goalsView(){
    const graph=program.curriculum.graph,primary=graph.nodes.find(n=>n.node_id===graph.primary_joint_goal.node_id);setText('goals','Objectif principal : '+exerciseName(primary.spec)+'.');
    const box=$('goal-details');box.replaceChildren();const byId=new Map(graph.nodes.map(n=>[n.node_id,n])),needed=new Set();
    const collect=id=>{if(needed.has(id))return;const n=byId.get(id);if(!n)throw Error('GOAL_PREREQUISITE_NODE_MISSING');needed.add(id);for(const r of n.requires??[])collect(r.node_id);};
    collect(graph.primary_joint_goal.node_id);
    const path=graph.nodes.filter(n=>needed.has(n.node_id)),numbers=new Map(path.map((n,i)=>[n.node_id,i+1])),list=document.createElement('ol');
    for(const node of path){
      const item=document.createElement('li'),title=document.createElement('strong'),requires=document.createElement('p');title.textContent=learnerName(node);
      requires.textContent=node.requires?.length?'Après '+node.requires.map(r=>'l’étape '+numbers.get(r.node_id)).join(', ')+'.':'Vérification du point de départ.';item.append(title,requires);list.append(item);
    }
    box.append(list);const others=graph.nodes.filter(n=>graph.bounded_mastery_node_ids?.includes(n.node_id)&&!needed.has(n.node_id));
    if(others.length){const heading=document.createElement('h3'),more=document.createElement('ul');heading.textContent='Autres objectifs';for(const node of others){const li=document.createElement('li');li.textContent=learnerName(node);more.append(li);}box.append(heading,more);}
    const note=document.createElement('p');note.textContent='Vos résultats, les aides reçues, les rappels différés et votre disponibilité déterminent la suite. Un résultat incertain reste sans réussite ni échec.';box.append(note);
    const select=$('direct-node');select.replaceChildren();for(const node of graph.nodes.filter(n=>n.spec&&!['POSITION','DEVELOPMENT','DIAGNOSTIC'].includes(n.role))){const option=document.createElement('option');option.value=node.node_id;option.textContent=learnerName(node);select.append(option);}directUnits();
  }
  function directUnits(){
    const node=program?.curriculum.graph.nodes.find(n=>n.node_id===$('direct-node').value);if(!node)return;$('direct-bpm').value=node.spec.bpm;setText('direct-unit',`${FACTORS[node.spec.subdivision]} notes par battement, par main. Les autres paramètres de cet objectif seront conservés.`);
  }
  async function open(owner,profile=null,{record=false}={}){
    if(program?.openVisits().length&&record)throw Error('FINISH_OR_RECOVER_ACTIVE_WORK_BEFORE_SCHEDULING');
    const controller=new AbortController();opening=controller;$('cancel-open').hidden=false;lastProgress='';
    try{
      await ready;alive(owner);if(controller.signal.aborted)throw Error('OPEN_ABORTED');
      store??=new IndexedP7Store({name:'earforge.piano.1'});const goals=profile?selectedGoals():null;
      const make=async(d=null,g=null)=>{const made=await createCourseProgram({loader,manifest,policyManifest,readPolicyBytes:path=>readBytes('core/'+path),store,host,digest:shaBytes,declaration:d,goals:g,signal:controller.signal,onProgress:progress});alive(owner);if(controller.signal.aborted)throw Error('OPEN_ABORTED');return made;};
      let next=await make(profile,goals);
      if(profile===null&&next.journal.state.sequence===0){tell('Aucun parcours enregistré. Choisissez votre point de départ.');focus('entry-title');return false;}
      if(record){
        const changed=await next.recordDeclaration(profile);alive(owner);if(changed.reopen_program_required)next=await make(null,goals);
        const change=await next.recordGoals(goals);alive(owner);if(change.reopen_program_required)next=await make();
      }
      await next.player.recoverAfterProcessLoss();alive(owner);program=next;selected=null;visitId=null;showTask=false;
      const fields=formValuesForGraph(program.curriculum.graph);for(const id of ['mode','key','hand'])$(id).value=fields[id];updateExtents();for(const [id,value]of Object.entries(fields))$(id).value=value;showRates();routeDetails();
      if(!profile){const previous=program.sessionIntent();if(previous)$('minutes').value=previous.budget_seconds===null?'':previous.budget_seconds/60;}
      $('setup').hidden=true;$('workspace').hidden=false;goalsView();report();tell('Parcours ouvert.');focus('preparation-title');return true;
    }finally{if(opening===controller)opening=null;if(!disposed){$('cancel-open').hidden=true;$('progress').hidden=true;}}
  }
  async function session(owner){
    alive(owner);if(!program)throw Error('OPEN_PROGRAM_FIRST');
    if(!program.journal.state.active_session_id){await program.player.openSession(host.ids('session'));alive(owner);await program.recordSessionIntent({budget_seconds:budget()});alive(owner);}
  }
  async function launch(owner,{openProfile=undefined,record=false}={}){
    paused=false;$('cancel-open').hidden=false;
    try{
      await host.unlock();alive(owner);
      if(openProfile!==undefined&&!await open(owner,openProfile,{record}))return;alive(owner);
      await session(owner);alive(owner);
      const unfinished=program.openVisits()[0];
      if(unfinished){
        selected=null;visitId=unfinished;showTask=true;
        const t=program.journal.state.visits[unfinished].template,node=program.curriculum.graph.nodes.find(n=>n.node_id===t.curriculum_node_id);
        setText('task-title',t.foundation?.label??learnerName(node??{spec:t.generation_spec}));setText('objective','Reprise du passage conservé.');setText('task-detail','Si un essai reste à jouer, sa consigne sera rappelée avant le décompte.');
        const seconds=t.materialized_clocks?.transport_and_authored_wait_seconds;
        setText('task-duration',(Number.isFinite(seconds)?`Durée du passage complet hors consignes et bilan : ${Math.ceil(seconds)} secondes. `:'')+'Les essais terminés restent conservés et ne sont pas rejoués.');
        await start(owner,true,{unlocked:true});
      }else{
        const choice=await program.selectNext({available_seconds:remaining()});alive(owner);present(choice);
        if(selected)await start(owner,false,{unlocked:true});
      }
    }finally{if(!disposed&&!opening)$('cancel-open').hidden=true;}
  }
  function present(choice){
    if(disposed)return;selected=['READY','BLOCK'].includes(choice?.status)?choice:null;showTask=true;
    $('waiting-conditions').replaceChildren();$('waiting-conditions').hidden=true;$('task').hidden=false;
    if(!selected){
      const message=selectionStatusMessage(choice,{graph:program.curriculum.graph});setText('task-title',message.title);setText('task-detail',message.detail);setText('objective','');setText('task-duration','');
      for(const text of message.items){const li=document.createElement('li');li.textContent=text;$('waiting-conditions').append(li);}$('waiting-conditions').hidden=!message.items.length;tell(message.title+'. '+message.detail);focus('task-title');return;
    }
    const {block,template}=selected,node=program.curriculum.graph.nodes.find(n=>n.node_id===choice.node_id||n.node_id===block.curriculum_node_id||n.node_id===template.delivery?.node_id);
    setText('task-title',learnerName(node??block.source_object??{spec:block.generation_spec}));setText('objective',template.foundation?.criterion??(template.generation_spec?exerciseName(template.generation_spec):''));
    setText('task-detail','La consigne sera présentée après le départ. Le décompte précède chaque passage musical.');
    const seconds=block.clocks?.non_speech_seconds??template.materialized_clocks?.transport_and_authored_wait_seconds;
    setText('task-duration',Number.isFinite(seconds)?`Durée prévue hors consignes et bilan : ${Math.ceil(seconds)} secondes.`:'La durée comprend le jeu, les pauses, les consignes et votre bilan.');tell('Passage préparé.');focus('task-title');
  }
  function cancelInstruction(reason='USER_INTERRUPTION'){
    const current=reading;if(!current)return;reading=null;current.closed=true;if(!disposed){$('reading').hidden=true;$('reading-text').replaceChildren();$('reading-done').disabled=true;}current.resolve({confirmed:false,reason});
  }
  function presentInstruction({chunks,onDisplay,reason}){
    if(disposed||paused)return Promise.resolve({confirmed:false,reason:'USER_INTERRUPTION'});cancelInstruction('REPLACED_INSTRUCTION');
    return new Promise((resolve,reject)=>{
      const current={resolve,reject,closed:false,ready:false};reading=current;$('reading-text').replaceChildren();
      for(const chunk of chunks){const p=document.createElement('p');p.textContent=String(chunk);$('reading-text').append(p);}
      setText('reading-reason',reason?'La voix n’a pas terminé. Lisez la consigne puis continuez.':'');$('reading').hidden=false;$('task').hidden=false;$('reading-done').disabled=true;focus('reading-title');
      Promise.resolve().then(()=>{if(disposed||reading!==current||current.closed)return;return onDisplay();}).then(()=>{
        if(disposed||reading!==current||current.closed)return;current.ready=true;$('reading-done').disabled=false;
      },error=>{if(reading!==current||current.closed)return;reading=null;current.closed=true;if(!disposed)$('reading').hidden=true;reject(error);});
    });
  }
  function finishResults(context,value){
    if(context.closed)return;context.closed=true;if(resultContext===context)resultContext=null;
    if(!disposed){$('results').hidden=true;$('results-form').onsubmit=null;$('assessment').onchange=null;$('parameters').onchange=null;}context.resolve(value);
  }
  function collectResults({visit_id,template,player,journal}){
    if(journal.state.learner_feedback[visit_id])return Promise.resolve({already_recorded:true});if(disposed||paused)return Promise.resolve({defer:true});
    for(const id of ['assessment','parameters','effort','readiness','attempted','failure-location'])$(id).value='';$('trial-fields').replaceChildren();$('rubric-fields').replaceChildren();
    const rows=[],rubrics=[],required=template.slots.filter(s=>['CONTROL','HOLD','ORAL'].includes(s.kind)),slots=required.length?required:template.slots.filter(s=>s.kind==='WARMUP');let completed=0;
    for(const [index,slot]of slots.entries()){
      const trial=journal.state.visits[visit_id].trials.find(id=>{const t=journal.state.trials[id];return t.slot.slot_id===slot.slot_id&&t.status==='COMPLETE'&&t.covered_seconds+1e-7>=slot.transport_seconds&&!t.assistance_during_trial;});if(!trial)continue;completed++;
      const caption=slot.kind==='HOLD'?'Maintien continu':slot.kind==='ORAL'?'Réponse orale '+(index+1):'Essai '+(index+1),parameters=slotParameters(slot,template);
      if(journal.state.reports[trial]){const p=document.createElement('p');p.textContent=caption+' : résultat déjà conservé. '+parameters;$('trial-fields').append(p);continue;}
      const field=document.createElement('div'),label=document.createElement('label'),select=document.createElement('select'),detail=document.createElement('p');field.className='field';
      select.id='piano-outcome-'+index;label.setAttribute('for',select.id);label.textContent=caption+(index===0?' — premier essai':'');select.innerHTML=options([['','Choisir le résultat'],['SUCCESS','Réussi entièrement'],['PARTIAL','Partiel'],['FAILURE','Non réussi']],'');detail.textContent=parameters;
      field.append(label,select,detail);$('trial-fields').append(field);rows.push({trial,select});
    }
    setText('results-scope',completed?'Les réglages ci-dessous sont ceux du passage présenté. Ils ne mesurent pas automatiquement votre jeu.':'Aucun essai complet à évaluer. Précisez ce qui a empêché la réalisation.');
    const rubricNames={notes_registre_doigte_exacts:'Notes, registre et doigtés',pulsation_et_durees:'Pulsation et durées',aucun_arret_ni_reprise:'Continuité sans arrêt ni reprise',geste_sans_crispation_ajoutee:'Geste sans crispation ajoutée'};
    for(const [index,id]of template.rubric_ids.entries()){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=id;label.append(input,document.createTextNode(rubricNames[id]??'Critère '+(index+1)+' de la consigne'));$('rubric-fields').append(label);rubrics.push(input);}
    let context;const promise=new Promise(resolve=>{context={resolve,closed:false,submitting:false};});resultContext=context;
    const assess=()=>{const evaluable=$('assessment').value==='assessed'&&$('parameters').value==='yes';for(const row of rows){row.select.disabled=!evaluable||context.submitting||!!context.snapshot;row.select.required=evaluable;}$('rubrics').disabled=!evaluable||context.submitting||!!context.snapshot;$('parameter-note').hidden=!['no','unknown'].includes($('parameters').value);};
    context.assess=assess;
    $('assessment').onchange=assess;$('parameters').onchange=assess;assess();
    $('results-form').onsubmit=async event=>{
      event?.preventDefault?.();if(disposed||context.closed||context.submitting||journal.pending)return;let feedback,outcomes;
      try{
        if(context.snapshot){({feedback,outcomes}=context.snapshot);}else{
        const parameters=$('parameters').value;if(!parameters)throw Error('CHOOSE_PARAMETERS_STATUS');let assessment=$('assessment').value,attempted=$('attempted').value;if(!assessment)throw Error('CHOOSE_ASSESSMENT_STATUS');
        if(assessment==='assessed'&&parameters!=='yes'){assessment='uncertain';if(parameters==='no')attempted='yes';}
        if(assessment==='assessed'){if(attempted==='no')throw Error('CONTRADICTORY_ATTEMPT_DECLARATION');attempted='yes';if(!completed)throw Error('NO_COMPLETE_TRIAL');if(rows.some(row=>!row.select.value))throw Error('EVERY_ASSESSED_TRIAL_NEEDS_EXPLICIT_RESULT');}
        feedback=feedbackFromAnswers({assessment,attempted,effort:$('effort').value,readiness:$('readiness').value,failure_location:$('failure-location').value,failed_rubric_ids:rubrics.filter(x=>x.checked).map(x=>x.value)},template);outcomes=rows.map(row=>({trial:row.trial,result:row.select.value}));context.snapshot={feedback,outcomes};}
      }catch(error){problem(error);return;}
      $('error').hidden=true;context.submitting=true;buttons();assess();
      context.commit=(async()=>{
        try{
          if(feedback.assessment==='assessed')for(const row of outcomes){if(disposed||context.closed)return;if(!journal.state.reports[row.trial])await player.reportSingle(row.trial,row.result);}
          if(disposed||context.closed)return;if(!journal.state.learner_feedback[visit_id])await program.recordLearnerFeedback(visit_id,feedback);if(disposed||context.closed)return;finishResults(context,{recorded:true,assessment:feedback.assessment});
        }catch(error){if(!disposed&&!context.closed)problem(error);}
        finally{context.submitting=false;if(!disposed&&!context.closed){buttons();assess();}}
      })();return context.commit;
    };
    $('results').hidden=false;buttons();focus('results-title');return promise;
  }
  async function start(owner,resume=false,{unlocked=false}={}){
    if(!program||running||(!resume&&!selected)||(!visitId&&resume))return;
    running=true;paused=false;showTask=true;const choice=selected,id=resume?visitId:host.ids('visit');buttons();focus('stop');
    try{
      if(!unlocked)await host.unlock();alive(owner);
      if(!program.journal.state.active_session_id)throw Error('SELECTION_STATE_CHANGED_REPLAN_REQUIRED');
      const settings={visit_id:id,onResults:collectResults,onStep:({step,template,visit_id})=>{
        if(disposed||paused||owner.cancelled)return{proceed:false,reason:'USER_PAUSE'};visitId=visit_id;
        const duration=step.kind==='TRIAL'?template.slots.find(s=>s.slot_id===step.slot_id).transport_seconds:step.kind==='WAIT'?template.waits.find(w=>w.step_id===step.step_id).duration_seconds:0,rem=remaining();
        if(rem!==null&&step.kind!=='RESULTS'&&(rem<=0||duration>rem))return{proceed:false,reason:'ACTUAL_REMAINING_BUDGET_BEFORE_WHOLE_PHASE'};return{proceed:true};
      }};
      const result=resume?await program.resume(id,settings):await program.run(choice,settings);alive(owner);
      if(result.status==='CLOSED'){selected=null;visitId=null;showTask=false;tell('Bilan enregistré. Vous pouvez commencer la suite.');}
      else if(result.status==='AWAITING_EXPLICIT_LEARNER_REPORT')tell('Le bilan reste à renseigner. Reprenez ce passage pour le compléter.');
      else if(result.status==='RESTART_WHOLE_CONTROL_REQUIRED')tell('Cette interruption est trop ancienne pour assembler les essais en un même contrôle. Vos essais restent conservés. Choisissez Recommencer un passage complet.');
      else if(['ACTUAL_REMAINING_BUDGET_BEFORE_WHOLE_PHASE','PERSISTED_SESSION_BUDGET_AT_BOUNDARY','ACTUAL_BUDGET_REQUIRES_REPLAN'].includes(result.reason))tell('Le temps disponible ne suffit plus pour le passage entier. Prolongez la séance ou reprenez plus tard.');
      else tell('Passage arrêté. Les essais achevés restent conservés. Reprenez-le quand vous êtes prêt.');
    }finally{running=false;if(!disposed){report();buttons();if(!reading&&!resultContext)focus('preparation-title');}}
  }
  function stop(reason='USER_INTERRUPTION'){
    paused=true;if(operation)operation.cancelled=true;opening?.abort();cancelInstruction(reason);if(resultContext&&!resultContext.submitting)finishResults(resultContext,{defer:true});host.stopAll(reason);
    const pending=program?.player.interrupt(reason)??Promise.resolve();pending.catch(problem);if(!disposed){setText('position','Passage arrêté.');buttons();}return pending;
  }
  function download(name,content){
    if(disposed)return;const url=URL.createObjectURL(new Blob([content],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const save=(name,value)=>download(name,JSON.stringify(value)+'\n');
  const ready=(async()=>{
    const config=parse(await readBytes('module.json'));alive();manifest=await pinned(config.program_manifest);alive();policyManifest=await pinned(config.policy_manifest);alive();const resources=await pinned(config.resource_manifest);alive();
    loader=createResourceLoader({manifest:resources,readBytes:p=>readBytes('bank/'+p),digest:shaBytes,maxResourceBytes:16*1024*1024,maxCachedBytes:4*1024*1024});loaded=true;buttons();tell('Reprenez votre parcours ou choisissez votre point de départ.');
  })();ready.catch(problem);
  bind('back','click',()=>{dispose();onBack();},{exclusive:false});
  bind('entry-form','submit',(_,owner)=>launch(owner,{openProfile:declaration(),record:true}));bind('resume','click',(_,owner)=>launch(owner,{openProfile:null}));
  bind('cancel-open','click',()=>{opening?.abort();if(operation)operation.cancelled=true;tell('Ouverture annulée.');},{exclusive:false});
  bind('edit','click',()=>{$('setup').hidden=false;$('workspace').hidden=true;focus('entry-title');});
  bind('cancel-setup','click',()=>{$('setup').hidden=true;$('workspace').hidden=false;focus('preparation-title');});
  for(const id of ['bpm','subdivision','goal-bpm','goal-subdivision','goal-octaves'])bind(id,'change',showRates);
  for(const id of ['mode','key','hand'])bind(id,'change',()=>{updateExtents(true);showRates();});updateExtents();showRates();
  bind('entry-route','change',routeDetails);routeDetails();
  bind('unlock','click',async(_,owner)=>{await host.unlock();alive(owner);tell('Le son est activé.');});
  bind('next','click',(_,owner)=>launch(owner));
  bind('start','click',(_,owner)=>start(owner));bind('resume-visit','click',(_,owner)=>start(owner,true));
  bind('stop','click',()=>{stop();tell('Interruption demandée. Les essais complets restent conservés.');},{exclusive:false});
  bind('reading-done','click',()=>{const current=reading;if(!current?.ready||current.closed)return;reading=null;current.closed=true;$('reading').hidden=true;$('reading-text').replaceChildren();$('reading-done').disabled=true;focus('stop');current.resolve({confirmed:true});},{exclusive:false});
  bind('later','click',()=>{const context=resultContext;if(context&&!context.submitting){finishResults(context,{defer:true});tell('Bilan reporté. Reprenez ce passage pour le renseigner.');}},{exclusive:false});
  async function resultRecovery(exportOnly=false){
    const context=resultContext;if(!context||context.closed||context.submitting)return;
    context.submitting=true;buttons();let recovered=false;
    const pending=(async()=>{try{
      if(exportOnly){const archive=await program.recoveryExport();if(!disposed&&!context.closed)save('piano-reprise-en-attente.json',archive);}
      else {await program.journal.retry();if(!disposed&&!context.closed){recovered=true;$('error').hidden=true;tell('Écriture conservée. Vous pouvez poursuivre le bilan.');}}
    }catch(error){if(!context.closed)problem(error);}finally{context.submitting=false;if(!disposed&&!context.closed){buttons();$('parameters').onchange?.();if(recovered)focus('save-results');}}})();
    context.commit=pending;return pending;
  }
  bind('results-retry','click',()=>resultRecovery(),{exclusive:false});
  bind('results-recovery','click',()=>resultRecovery(true),{exclusive:false});
  bind('help','click',async(_,owner)=>{paused=false;await host.unlock();alive(owner);running=true;buttons();try{await program.repeatInstruction(visitId,{full:true});alive(owner);tell('Consigne complète terminée. Cette aide sera prise en compte pour la suite.');}finally{running=false;if(!disposed){buttons();focus('preparation-title');}}});
  bind('close-visit','click',async(_,owner)=>{await program.player.closeVisit(visitId,'learner-closed-without-complete-result');alive(owner);selected=null;visitId=null;showTask=false;tell('Passage fermé. Aucun résultat manquant n’a été ajouté.');focus('preparation-title');});
  bind('restart-stale','click',async(_,owner)=>{await program.restartStaleVisit(visitId);alive(owner);visitId=null;selected=null;await session(owner);const choice=await program.selectNext({available_seconds:remaining()});alive(owner);present(choice);});
  bind('close-session','click',async(_,owner)=>{if(program.openVisits().length)throw Error('FINISH_OR_RECOVER_ACTIVE_WORK_BEFORE_SCHEDULING');const id=program.journal.state.active_session_id;if(id)await program.player.closeSession(id,'learner-ended-session');alive(owner);await program.checkpoint?.();alive(owner);selected=null;showTask=false;tell('Séance terminée. Vos résultats prépareront la reprise.');focus('preparation-title');});
  bind('record-readiness','click',async(_,owner)=>{const value=$('session-readiness').value;if(!value)throw Error('CHOOSE_CURRENT_READINESS');await session(owner);await program.recordSessionIntent({budget_seconds:budget(),preferred_node_id:program.sessionIntent()?.preferred_node_id??null,learner_readiness:value});alive(owner);$('session-readiness').value='';selected=null;tell('Disponibilité enregistrée.');});
  bind('minutes','change',async(_,owner)=>{const seconds=budget();if(program?.journal.state.active_session_id){await program.recordSessionIntent({budget_seconds:seconds,preferred_node_id:program.sessionIntent()?.preferred_node_id??null});alive(owner);selected=null;}});
  bind('extend','click',async(_,owner)=>{await session(owner);const s=program.journal.state.sessions[program.journal.state.active_session_id],total=Math.max(0,(Date.now()-s.opened_at_utc_ms)/1000)+600;await program.recordSessionIntent({budget_seconds:total,preferred_node_id:program.sessionIntent()?.preferred_node_id??null});alive(owner);$('minutes').value=total/60;selected=null;tell('Dix minutes disponibles à partir de maintenant.');});
  bind('direct-node','change',directUnits);bind('direct','click',async(_,owner)=>{await session(owner);const n=program.curriculum.graph.nodes.find(x=>x.node_id===$('direct-node').value),bpm=Number($('direct-bpm').value);if(!n||!Number.isFinite(bpm)||bpm<20||bpm>240)throw Error('EXPLICIT_BPM_20_TO_240_REQUIRED');const choice=await program.selectNext({available_seconds:remaining(),preferred_node_id:n.node_id,direct_positioning:true,requested_attack_rate_per_hand:bpm*FACTORS[n.spec.subdivision]});alive(owner);present(choice);});
  bind('review','click',()=>{const view=program.project();$('course').replaceChildren();const list=document.createElement('ul');for(const n of view.nodes){const source=program.curriculum.graph.nodes.find(x=>x.node_id===n.node_id),li=document.createElement('li');li.textContent=learnerName(source)+' : '+(n.retained_coverage?.usable_for_entry?'retenu':n.work?.ready?source?.role==='FOUNDATION'?'fondation accomplie, sans crédit de rétention':'réussi en pratique ; rappel à vérifier':'à vérifier ou à travailler');list.append(li);}$('course').append(list);tell('Acquis actualisés.');});
  bind('export','click',async(_,owner)=>{const data=await program.export();alive(owner);save('piano-parcours.json',data);tell('Sauvegarde Piano préparée.');});
  bind('recovery','click',async(_,owner)=>{const data=await program.recoveryExport();alive(owner);save('piano-reprise-en-attente.json',data);tell('Sauvegarde de l’écriture en attente préparée.');});
  bind('retry','click',async(_,owner)=>{await program.journal.retry();alive(owner);await program.player.recoverAfterProcessLoss();alive(owner);tell('Enregistrement réessayé.');});
  async function importFile(owner,previous=false){
    if(program.openVisits().length)throw Error('FINISH_OR_RECOVER_ACTIVE_WORK_BEFORE_SCHEDULING');const file=$('import-file').files?.[0];if(!file)throw Error('CHOOSE_JOURNAL_FILE');if(file.size>32*1024*1024)throw Error('ARCHIVE_BYTES_LIMIT');
    const bytes=new Uint8Array(await file.arrayBuffer());alive(owner);const data=parse(bytes);await program.importArchive(data,previous?{migration:'P8_TO_EARFORGE_PIANO1_SAME_BANK',sourceArchiveBytes:bytes}:undefined);alive(owner);await open(owner);alive(owner);tell('Sauvegarde vérifiée et parcours remplacé.');
  }
  bind('import','click',(_,owner)=>importFile(owner));bind('import-previous','click',(_,owner)=>importFile(owner,true));
  bind('original','click',async(_,owner)=>{const data=await program.exportOriginalImport();alive(owner);if(data?.bytes)download('piano-journal-origine.json',data.bytes);});
  const key=event=>{if(event.key==='Escape'&&!disposed){event.preventDefault();stop('ESCAPE_KEY');tell('Passage interrompu.');}},hide=()=>{if(document.visibilityState==='hidden'&&!disposed)stop('PAGE_HIDDEN');},pagehide=()=>{if(!disposed)stop('PAGE_HIDDEN');};
  document.addEventListener('keydown',key);document.addEventListener('visibilitychange',hide);globalThis.addEventListener?.('pagehide',pagehide);
  listeners.push(()=>document.removeEventListener('keydown',key),()=>document.removeEventListener('visibilitychange',hide),()=>globalThis.removeEventListener?.('pagehide',pagehide));
  function dispose(){
    if(disposed)return;disposed=true;paused=true;const pending=operation?.promise,commit=resultContext?.commit;if(operation)operation.cancelled=true;opening?.abort();cancelInstruction('PIANO_VIEW_DISPOSED');if(resultContext)finishResults(resultContext,{defer:true});
    host.dispose();const interruption=program?.player.interrupt('PIANO_VIEW_DISPOSED');interruption?.catch(()=>{});listeners.forEach(fn=>fn());Promise.allSettled([pending,commit,interruption,ready]).then(()=>store?.close?.()).catch(()=>{});
  }
  return {ready,dispose,getProgram:()=>program};
}
