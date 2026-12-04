import {learnerName,exerciseName} from './learner_names.mjs';
export {reviewedScaleExtents} from "../core/practice/portable/piano_runtime.mjs";

const FACTOR={quarter:1,eighth_straight:2,eighth_triplet:3,sixteenth:4};
export function slotParameters(slot,template={}){
  if(slot.kind==='ORAL')return 'Réponse orale selon la consigne, sans tempo de jeu imposé.';
  const foundation=slot.foundation??template.foundation;
  if(foundation)return foundation.label+'. '+foundation.action+' Critère : '+foundation.criterion;
  const spec=slot.generation_spec??template.generation_spec;
  const parts=spec?[exerciseName(spec)]:[Number.isFinite(slot.tempo_bpm)&&slot.tempo_bpm>0?slot.tempo_bpm+' battements de noire par minute':'Tempo non précisé'];
  if(spec){
    const direction={up_down:'montée et descente',ascending:'montée',descending:'descente'}[spec.direction];
    if(direction)parts.push(direction);
    const articulation={legato:'lié',staccato:'piqué',detached:'détaché',held:'tenu',rearticulated:'réarticulé'}[spec.articulation];
    if(articulation)parts.push('jeu '+articulation);
    const pitch=midi=>{const names=['do','do dièse','ré','mi bémol','mi','fa','fa dièse','sol','la bémol','la','si bémol','si'];return names[midi%12]+' '+(Math.floor(midi/12)-1);};
    for(const hand of spec.hand==='HT'?['RH','LH']:[spec.hand]){const midi=spec.start_midi?.[hand];if(Number.isInteger(midi))parts.push('départ '+(hand==='RH'?'main droite':'main gauche')+' '+pitch(midi));}
    if(Number.isInteger(spec.cycles)&&spec.cycles>0)parts.push(spec.cycles+' cycle'+(spec.cycles>1?'s':''));
  }
  if(Number.isFinite(slot.musical_task_seconds)&&slot.musical_task_seconds>0)parts.push(Number(slot.musical_task_seconds.toFixed(2))+' secondes de jeu');
  return parts.join(' ; ')+'.';
}
export function formValuesForGraph(graph){
  const entry=graph.entry.exercise,goals=graph.goals;
  return {'entry-route':graph.entry.entry_route??'declared',mode:entry.mode_id,key:String(entry.tonic_pc),hand:entry.hand,octaves:String(entry.octaves),bpm:String(entry.bpm),subdivision:entry.subdivision,
    'goal-octaves':String(goals.primary_octaves),'goal-bpm':String(goals.maximum_attack_rate_per_hand/FACTOR[goals.target_subdivision]),'goal-subdivision':goals.target_subdivision};
}

const PHASE={R1:'premier contrôle différé',R2:'deuxième contrôle différé',MAINTENANCE:'rappel de maintien',DELAYED_RECHECK:'vérification différée',RESPONSE_MAINTENANCE:'maintien de la réponse',RECOVERY_CHECK:'contrôle de reprise'};
const REASON={
  MINIMUM_TIME_NOT_ELAPSED:'Le délai minimal depuis la dernière exposition pertinente reste à respecter.',
  NEW_APPOINTMENT_REQUIRED:'Ce contrôle doit avoir lieu dans une nouvelle séance distincte.',
  OTHER_APPOINTMENTS_MISSING:'D’autres séances doivent être enregistrées pour remplir la condition de ce passage.',
  PARTIAL_MOTOR_REEXPOSURE_REQUIRES_QUALIFIED_RECALL:'Une réexposition partielle du geste demande un rappel qualifié avant la validation.',
  NO_PREVIOUS_SCOPE_ANCHOR:'Le point de départ du délai manque ; une reprise locale doit être vérifiée.',
  REAL_PREREQUISITE_NOT_YET_READY:'Un préalable mesurable reste à satisfaire.',
  RECURRING_UPKEEP_WOULD_POSTPONE_FIRST_REQUIRED_RETENTION:'Ce rappel courant attend pour préserver le prochain premier contrôle différé.',
  NEW_DEVELOPMENT_LIMIT_FOR_THIS_APPOINTMENT:'La quantité de nouveaux paliers admise dans cette séance est atteinte.',
  NEEDS_LEGACY_RESOURCES:'Une ressource nécessaire à cet objectif reste indisponible.'
};

export function selectionStatusMessage(choice,{graph,now=Date.now(),formatDate=value=>new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeStyle:'short'}).format(new Date(value))}={}){
  const mastery=choice?.view?.bounded_mastery??choice?.bounded_mastery;
  if(choice?.status==='COMPLETE'&&mastery?.achieved===true)return {
    title:'Buts du parcours atteints',
    detail:'Tous les buts définis dans ce parcours sont actuellement couverts par leurs contrôles de rétention. Cette validation porte sur les gammes, mains, étendues, débits et contextes effectivement vérifiés. Les prochains besoins dépendront de vos résultats et des rappels recevables.',items:[],complete:true
  };
  const deferred=choice?.deferred??[];
  if(deferred.some(d=>d.reason==='LEARNER_READINESS_REQUIRES_PAUSE_OR_REVIEW'))return {title:'Pause demandée par votre disponibilité',detail:'Votre disponibilité déclarée demande une pause ou une revue. Déclarez votre disponibilité actuelle quand vous souhaitez reprendre.',items:[],complete:false};
  if(deferred.some(d=>d.reason==='FOUNDATION_REPAIR_LIMIT_REQUIRES_LOCAL_REVIEW'))return {title:'Faire le point sur cette fondation',detail:'Trois contrôles de cette étape ont demandé une reprise dans cette séance. Arrêtez la séance, revoyez le geste et la consigne, puis reprenez cette même étape lors d’une nouvelle séance. Aucune étape suivante n’a été validée.',items:[],complete:false};
  if(choice?.status==='NEEDS_BUDGET')return {title:'Le prochain passage demande plus de temps',detail:'Le temps disponible ne contient pas le prochain passage complet. Prolongez explicitement la séance ou revenez plus tard.',items:[],complete:false};
  if(choice?.status!=='WAITING')return {title:'État du parcours à revoir',detail:'Aucun nouveau passage ne peut être proposé dans cet état. Consultez le parcours et les préalables restants.',items:[],complete:false};
  const rows=[...deferred].sort((a,b)=>(Number.isFinite(a.earliest_at_utc_ms)?a.earliest_at_utc_ms:Infinity)-(Number.isFinite(b.earliest_at_utc_ms)?b.earliest_at_utc_ms:Infinity)),seen=new Set(),items=[];
  for(const row of rows){
    const id=row.node_id??row.target_id??row.task_id??row.parent_target_id,signature=[id,row.phase,row.reason,row.earliest_at_utc_ms].join('|');if(seen.has(signature))continue;seen.add(signature);
    const node=graph?.nodes?.find(n=>(row.node_id&&n.node_id===row.node_id)||(row.target_id&&n.legacy_target_id===row.target_id)||(row.parent_target_id&&n.legacy_target_id===row.parent_target_id));
    const target=node?learnerName(node):id?learnerName({target_id:row.target_id??row.task_id??row.parent_target_id}):'Objectif en attente';
    let text=target+(PHASE[row.phase]?' ; '+PHASE[row.phase]:'')+' : '+(REASON[row.reason]??'Une condition nécessaire à ce passage reste à vérifier.');
    if(Number.isFinite(row.earliest_at_utc_ms))text+=' '+(row.earliest_at_utc_ms>now?'Délai temporel satisfait au plus tôt le ':'Délai temporel déjà écoulé depuis le ')+formatDate(row.earliest_at_utc_ms)+'.';
    if(Number.isInteger(row.earliest_appointment_index)&&row.reason!=='NEW_APPOINTMENT_REQUIRED'&&row.reason!=='OTHER_APPOINTMENTS_MISSING')text+=' La condition de séance requise sera aussi vérifiée à la reprise.';
    items.push(text);if(items.length===3)break;
  }
  return {title:'Prochains contrôles en attente',detail:items.length?'Les conditions ci-dessous expliquent l’attente. Une date ne suffit pas à autoriser le passage : les préalables, la condition de séance et les expositions pertinentes seront revérifiés à la reprise.':'Aucun contrôle n’est recevable pour le moment. Consultez les préalables et les objectifs du parcours ; aucune échéance précise n’est disponible.',items,complete:false};
}
