import {capability as cap,reviewedScaleExtents} from '../portable/piano_runtime.mjs';
import {foundationNodes} from './foundation_path.mjs';

export const COURSE_VERSION='piano.p7.curriculum.v1';
export const REVIEW_HORIZONS=Object.freeze([7,10,30,120]);
export const DEFAULT_ENTRY=Object.freeze({mode_id:'natural_minor',tonic_pc:9,hand:'RH',octaves:1,bpm:60,subdivision:'quarter',beat_unit:'quarter',pulse_quarters:1,variant:'full',direction:'up_down',articulation:'legato',start_midi:{RH:57,LH:45},seed:'p6-entry',sustain_seconds:30,intent:'capacity'});
export const PHASES=Object.freeze([
  {id:'POSITION',label_fr:'Positionnement du pianiste pratiquant',exit:'Un essai entier déclaré réussi au réglage exact ; aucune rétention attribuée.'},
  {id:'LOCAL',label_fr:'Contrôle local',exit:'Quatre parcours entiers sur cinq et maintien continu prévu par le contrat ; témoin réel requis.'},
  {id:'DEVELOP',label_fr:'Développement par un axe',exit:'Deux essais locaux successifs au même réglage intermédiaire, encore utilisables et sans échec intercalé ; la sonde initiale ou choisie directement reste un positionnement à un essai. Retour au contrat complet aux points de contrôle.'},
  {id:'APPLY',label_fr:'Réemploi musical',exit:'Contrat réel de rythme, harmonie, accompagnement ou réponse musicale ; une gamme rapide ne le remplace pas.'},
  {id:'RETAIN',label_fr:'Rétention et révision',exit:'R1 puis R2 lorsqu’ils appartiennent au contrat, après temps et rendez-vous réels sans exposition pertinente.'},
  {id:'TRANSFER',label_fr:'Transfert borné',exit:'Réponse dans le contexte réservé et contrôle différé propres à la cible ; aucune généralisation universelle.'}
]);

const copy=x=>JSON.parse(JSON.stringify(x));
const idFor=(role,spec,suffix='')=>'P6:NODE:'+role+':'+cap.hash({spec,suffix});
const edge=(node_id,kind='WORK')=>({node_id,kind});
const rate=spec=>cap.tempoMetrics(spec).attacks_per_minute_per_hand;

export function normalizeDeclaration(declaration=null){
  if(declaration!==null&&(typeof declaration!=='object'||Array.isArray(declaration)))throw Error('DECLARATION_OBJECT_REQUIRED');
  const route=declaration?.entry_route;
  if(route!==undefined&&!['foundations','declared'].includes(route))throw Error('UNKNOWN_PIANO_ENTRY_ROUTE');
  if(declaration?.exercise?.entry_route!==undefined)throw Error('ENTRY_ROUTE_MUST_BE_OUTSIDE_EXERCISE');
  const bare=route===undefined?declaration:Object.fromEntries(Object.entries(declaration).filter(([key])=>key!=='entry_route'));
  const supplied=declaration?.exercise||(route!==undefined&&Object.keys(bare).length===0?null:bare);
  const input=supplied?{...DEFAULT_ENTRY,...supplied,start_midi:{...DEFAULT_ENTRY.start_midi,...supplied.start_midi}}:copy(DEFAULT_ENTRY);

  if(supplied)input.start_midi={RH:48+input.tonic_pc,LH:36+input.tonic_pc,...supplied.start_midi};
  input.variant='full';input.intent='capacity';input.sustain_seconds=30;input.cycles=1;
  const spec=cap.normalizedSpec(input);
  if(!reviewedScaleExtents(spec).includes(spec.octaves))throw Error('DECLARED_EXTENT_NOT_AVAILABLE_FOR_MODE_KEY_AND_HAND');
  if(spec.beat_unit!=='quarter'||spec.pulse_quarters!==1)throw Error('P6_SCALE_GENERATOR_REQUIRES_QUARTER_PULSE_USE_RHYTHM_BRANCH_FOR_OTHER_METERS');
  if(!['quarter','eighth_straight','sixteenth','eighth_triplet'].includes(spec.subdivision))throw Error('UNSUPPORTED_SCALE_SUBDIVISION');
  return {schema:'PIANO_P6_DECLARATION_V1',source:supplied?'LEARNER_DECLARATION':'REVERSIBLE_FALLBACK_PROBE',experience:route==='foundations'?'FOUNDATIONS_REQUESTED':'ALREADY_PLAYS_PIANO',exercise:spec,declared_at_utc_ms:declaration?.declared_at_utc_ms??null,performance_credit:false,retention_credit:false,available_seconds:declaration?.available_seconds??null,frequency:declaration?.frequency??null,...(route===undefined?{}:{entry_route:route})};
}

function validGoals(raw,entry){
  const primary_octaves=Math.max(2,entry.octaves);
  const goals={maximum_attack_rate_per_hand:480,target_subdivision:'sixteenth',primary_octaves,maximum_octaves:primary_octaves,comfortable_extent_rate_per_hand:120,include_other_hand:true,include_coordination:true,include_articulation:true,styles:['blues','jazz','pop'],additional_scales:[{mode_id:'major',tonic_pc:0},{mode_id:'harmonic_minor',tonic_pc:entry.tonic_pc},{mode_id:'melodic_minor_jazz',tonic_pc:entry.tonic_pc},{mode_id:'dorian',tonic_pc:2},{mode_id:'mixolydian',tonic_pc:7},{mode_id:'minor_blues',tonic_pc:entry.tonic_pc}],...raw};
  if(!Number.isFinite(goals.maximum_attack_rate_per_hand)||goals.maximum_attack_rate_per_hand<44||goals.maximum_attack_rate_per_hand>640)throw Error('GOAL_RATE_OUTSIDE_SUPPORTED_44_TO_640');
  const targetFactor={quarter:1,eighth_straight:2,eighth_triplet:3,sixteenth:4}[goals.target_subdivision];
  if(!targetFactor)throw Error('EXPLICIT_SUPPORTED_TARGET_SUBDIVISION_REQUIRED');
  const targetBpm=goals.maximum_attack_rate_per_hand/targetFactor;
  if(targetBpm<20||targetBpm>240)throw Error('GOAL_RATE_AND_SUBDIVISION_REQUIRE_PULSE_BPM_OUTSIDE_20_TO_240');
  if(!Number.isInteger(goals.maximum_octaves)||goals.maximum_octaves<1||goals.maximum_octaves>4)throw Error('GOAL_EXTENT_MUST_INCLUDE_ENTRY_AND_BE_1_TO_4');
  if(!Number.isInteger(goals.primary_octaves)||goals.primary_octaves<1||goals.primary_octaves>goals.maximum_octaves)throw Error('PRIMARY_EXTENT_OUTSIDE_SELECTED_GOAL');
  if(![goals.primary_octaves,goals.maximum_octaves].every(o=>reviewedScaleExtents(entry).includes(o)))throw Error('GOAL_EXTENT_NOT_AVAILABLE_FOR_MODE_KEY_AND_HAND');
  if(!Number.isFinite(goals.comfortable_extent_rate_per_hand)||goals.comfortable_extent_rate_per_hand<30||goals.comfortable_extent_rate_per_hand>480)throw Error('INVALID_EXTENT_PREPARATION_RATE');
  if(!Array.isArray(goals.styles)||goals.styles.some(s=>!['blues','jazz','pop'].includes(s)))throw Error('STYLE_GOALS_MUST_BE_EXPLICIT');
  if(!Array.isArray(goals.additional_scales)||goals.additional_scales.length>12)throw Error('BOUNDED_ADDITIONAL_SCALE_PORTFOLIO_REQUIRED');
  if(goals.include_coordination&&!goals.include_other_hand&&entry.hand!=='HT')throw Error('COORDINATION_REQUIRES_OTHER_HAND_PREREQUISITE_OR_HT_ENTRY');
  return goals;
}

function chooseLegacy(targets,predicate,preferredKey){
  return targets.filter(predicate).sort((a,b)=>Number(b.tonic_pc===preferredKey)-Number(a.tonic_pc===preferredKey)||(a.bpm||0)-(b.bpm||0)||a.target_id.localeCompare(b.target_id))[0]||null;
}

export function buildCourseGraph({declaration=null,goals:rawGoals={},legacyTargets=[],legacyEntries=[]}={}){
  const entry=normalizeDeclaration(declaration),s=entry.exercise,goals=validGoals(rawGoals,s),nodes=[],edges=[];
  const foundations=entry.entry_route==='foundations'?foundationNodes():[];
  nodes.push(...foundations);for(const n of foundations)for(const r of n.requires)edges.push({from:r.node_id,to:n.node_id,gate:r.kind});
  function add(role,spec,requires,meta={}){
    const node_id=idFor(role,spec,meta.key||'');
    const n={node_id,role,phase:role==='POSITION'?'POSITION':role==='DEVELOPMENT'?'DEVELOP':role==='LEGACY'?'APPLY':'LOCAL',spec:copy(spec),requires:requires||[],strand:'technique',work_successes:role==='DEVELOPMENT'?2:1,
      local_phase:['POSITION','DEVELOPMENT','DIAGNOSTIC'].includes(role)?'POSITIONING':'A',retention_required:!['POSITION','DEVELOPMENT','DIAGNOSTIC'].includes(role),
      purpose_fr:'Exécuter ce geste exact avec ses paramètres.',omit_when:'EXACT_COMPATIBLE_CURRENT_EVIDENCE',reinvest_in:[],...meta};
    if(nodes.some(x=>x.node_id===node_id))return nodes.find(x=>x.node_id===node_id);
    nodes.push(n);for(const r of n.requires)edges.push({from:r.node_id,to:node_id,gate:r.kind});return n;
  }
  const probe=add('POSITION',{...s,intent:'positioning',sustain_seconds:0},foundations.length?[edge(foundations.at(-1).node_id)]:[],{key:'declared-entry',label_fr:entry.source==='LEARNER_DECLARATION'?'Vérifier le réglage déclaré':'Sonde de recours : la mineur naturel, main droite, une octave, noire à 60',purpose_fr:'Situer le travail à partir du pianiste déjà pratiquant ; le recours ne présume pas un niveau débutant.',review_horizon:7});
  const first=add('CAPACITY',s,[edge(probe.node_id,'POSITION')],{key:'first-local',label_fr:'Contrôle local du réglage d’entrée',purpose_fr:'Vérifier le parcours, le retournement et une continuité d’au moins trente secondes.',review_horizon:7});
  let checkpoints=[first],development=[];

  let ext=first,comfortable={...s};
  if(s.octaves<goals.primary_octaves&&rate(s)>goals.comfortable_extent_rate_per_hand){
    const factor=cap.tempoMetrics(s).notes_per_pulse;
    if(goals.comfortable_extent_rate_per_hand/factor<20){
      if(comfortable.bpm>20){
        comfortable={...comfortable,bpm:20};
        ext=add('CAPACITY',comfortable,[edge(ext.node_id)],{key:'comfortable-extent-supported-rate',axis:'rate-reduction',label_fr:'Ralentir avant le changement de groupement',review_horizon:10});
      }
      comfortable={...comfortable,bpm:rate(comfortable),subdivision:'quarter'};
      ext=add('RHYTHM_BRIDGE',comfortable,[edge(ext.node_id)],{key:'comfortable-extent-grouping',axis:'grouping',strand:'rhythm',label_fr:'Même débit en noires avant l’extension',motor_rate_increase:0,review_horizon:10});
    }
    comfortable={...comfortable,bpm:comfortable.bpm*goals.comfortable_extent_rate_per_hand/rate(comfortable)};
    ext=add('CAPACITY',comfortable,[edge(ext.node_id)],{key:'comfortable-extent-preparation',axis:'rate-reduction',label_fr:'Préparer une étendue au débit confortable',purpose_fr:'Réduire séparément le débit avant de changer l’étendue ; omettre ce travail si une preuve compatible actuelle suffit.',review_horizon:10});
  }
  let primaryExtent=ext;

  if(goals.primary_octaves<s.octaves)primaryExtent=add('CAPACITY',{...s,octaves:goals.primary_octaves},[edge(first.node_id)],{
    key:'selected-narrower-primary',axis:'extent',label_fr:'Vérifier l’étendue choisie pour le but principal',
    purpose_fr:'Situer le contrat choisi sans attribuer de réussite à partir de la seule déclaration d’une étendue plus large.'});
  for(let octaves=s.octaves+1;octaves<=goals.maximum_octaves;octaves++){
    let start={...comfortable.start_midi};for(const hand of ['RH','LH'])while(start[hand]+12*octaves>108)start[hand]-=12;
    if(start.RH!==ext.spec.start_midi.RH||start.LH!==ext.spec.start_midi.LH)ext=add('CAPACITY',{...ext.spec,start_midi:start},[edge(ext.node_id)],{key:'register-before-extent-'+octaves,axis:'register',label_fr:'Préparer le registre avant l’étendue',purpose_fr:'Changer le registre séparément du nombre d’octaves.',review_horizon:30});
    ext=add('CAPACITY',{...comfortable,octaves,start_midi:start},[edge(ext.node_id)],{key:'extent-'+octaves,axis:'extent',label_fr:octaves+' octaves au débit confortable',purpose_fr:'Ajouter les passages intérieurs et les fins propres à cette étendue sans accélérer en même temps.',review_horizon:octaves===2?10:120,optional_extension:octaves>goals.primary_octaves});checkpoints.push(ext);
    if(octaves===goals.primary_octaves)primaryExtent=ext;
  }
  if(goals.maximum_octaves<s.octaves)ext=primaryExtent;
  let previous=primaryExtent,current={...primaryExtent.spec};
  const goalRate=goals.maximum_attack_rate_per_hand;
  function alignGoalRate(){
    if(rate(current)<=goalRate)return;
    const requested=current.bpm*goalRate/rate(current),bpm=Math.max(20,requested);
    if(bpm===current.bpm)return;
    current={...current,bpm};
    previous=add('CAPACITY',current,[edge(previous.node_id)],{key:requested<20?'supported-grouping-rate':'requested-goal-rate-alignment',axis:'rate-reduction',label_fr:requested<20?'Préparer le changement de groupement':'Débit demandé pour le but explicite',purpose_fr:'Respecter le débit du but choisi. Une capacité plus élevée réellement compatible peut couvrir le besoin moteur ; le groupement demandé reste distinct.',review_horizon:30});checkpoints.push(previous);
  }

  alignGoalRate();

  const startSubdivision=current.subdivision,destination=goals.target_subdivision;
  const targetFactor={quarter:1,eighth_straight:2,eighth_triplet:3,sixteenth:4}[destination];
  if(goalRate/targetFactor>240)throw Error('DECLARED_RATE_EXCEEDS_SELECTED_DESTINATION_PULSE_RANGE');
  let stages;
  if(destination==='sixteenth'&&startSubdivision==='quarter')stages=[{subdivision:'quarter',limit:Math.min(120,goalRate)},{subdivision:'eighth_straight',limit:Math.min(240,goalRate)},{subdivision:destination,limit:goalRate}];
  else if(destination==='sixteenth'&&startSubdivision==='eighth_straight')stages=[{subdivision:'eighth_straight',limit:Math.min(240,goalRate)},{subdivision:destination,limit:goalRate}];
  else if(destination!==startSubdivision){

    const bridgeFloor=20*targetFactor;
    stages=[{subdivision:startSubdivision,limit:Math.max(rate(current),Math.min(goalRate,Math.max(bridgeFloor,120)))},{subdivision:destination,limit:goalRate}];
  }else stages=[{subdivision:destination,limit:goalRate}];
  for(const stage of stages){
    if(stage.subdivision!==current.subdivision){
      const r=rate(current),den=cap.tempoMetrics({...current,bpm:60,subdivision:stage.subdivision}).notes_per_pulse;
      current={...current,bpm:r/den,subdivision:stage.subdivision,intent:'capacity',sustain_seconds:30};
      previous=add('RHYTHM_BRIDGE',current,[edge(previous.node_id)],{key:'grouping-'+stage.subdivision,strand:'rhythm',label_fr:'Même débit, nouveau groupement : '+stage.subdivision,purpose_fr:'Maintenir le débit tout en changeant subdivision et repères de pulsation ; le contrôle porte sur le nouveau groupement.',motor_rate_increase:0,review_horizon:30});checkpoints.push(previous);
    }
    const stop=Math.max(rate(current),stage.limit),factor=cap.tempoMetrics(current).notes_per_pulse;
    if(rate(current)<stop-1e-7){
      current={...current,bpm:stop/factor,intent:'capacity',sustain_seconds:30};
      previous=add('CAPACITY',current,[edge(previous.node_id)],{key:'rate-'+stop,label_fr:stop+' attaques par minute et par main sur '+current.octaves+' octaves',purpose_fr:'Vérifier ce débit complet avec maintien. Les sondes intermédiaires se dimensionnent selon les observations ; un positionnement direct reste possible.',axis:'rate',adaptive_approach:true,review_horizon:stop===goalRate?120:30});checkpoints.push(previous);
    }
  }
  if(rate(current)>goalRate+1e-7)alignGoalRate();
  const speedGoal=previous;
  let other=null,coord=null;
  if(goals.include_other_hand&&s.hand!=='HT'){
    const hand=s.hand==='RH'?'LH':'RH';
    const p=add('POSITION',{...s,hand,intent:'positioning',sustain_seconds:0},[edge(first.node_id)],{key:'other-hand-probe',axis:'hand',label_fr:'Situer séparément l’autre main',review_horizon:7});
    other=add('CAPACITY',{...s,hand},[edge(p.node_id,'POSITION')],{key:'other-hand-local',axis:'hand',label_fr:'Contrôle local de l’autre main',purpose_fr:'L’autre main possède son doigté et ses preuves propres.',review_horizon:10});checkpoints.push(other);
    if(goals.include_coordination){
      coord=add('CAPACITY',{...s,hand:'HT'},[edge(first.node_id),edge(other.node_id)],{key:'parallel-coordination',axis:'coordination',label_fr:'Deux mains parallèles',purpose_fr:'Vérifier ensemble les attaques, les fins et la coordination ; les réussites séparées ne certifient pas les deux mains.',review_horizon:30});checkpoints.push(coord);
    }
  }
  if(goals.include_articulation){
    const art=add('CAPACITY',{...s,articulation:s.articulation==='legato'?'staccato':'legato'},[edge(first.node_id)],{key:'articulation',axis:'articulation',label_fr:'Contraster l’articulation au même débit',purpose_fr:'Contrôler la durée et la séparation des sons sans utiliser une vitesse différente comme substitut.',review_horizon:30});checkpoints.push(art);
  }
  for(const x of goals.additional_scales){
    if(x.mode_id===s.mode_id&&x.tonic_pc===s.tonic_pc)continue;
    const ns=cap.normalizedSpec({...s,...x,octaves:1,start_midi:{RH:48+x.tonic_pc,LH:36+x.tonic_pc},bpm:60,subdivision:'quarter'});
    const p=add('POSITION',{...ns,intent:'positioning',sustain_seconds:0},[edge(first.node_id)],{key:'new-context-probe',axis:'tonal-context',strand:'tonality',label_fr:'Situer '+x.mode_id+' sur tonique '+x.tonic_pc,purpose_fr:'Vérifier les notes et doigts réellement nouveaux ; une gamme voisine peut alléger la préparation, jamais fournir la maîtrise.',review_horizon:30});
    const n=add('CAPACITY',ns,[edge(p.node_id,'POSITION')],{key:'new-context-local',axis:'tonal-context',strand:'tonality',label_fr:'Contrôle de '+x.mode_id+' sur tonique '+x.tonic_pc,review_horizon:120});checkpoints.push(n);
  }
  const definitions=[
    {key:'rhythm-simple',strand:'rhythm',horizon:10,pick:t=>t.family==='RHYTHM'&&t.tonic_pc===9&&t.target_id.includes(':sixteenth:')&&t.sequence.includes('A'),label:'Rythme binaire et changements de cellule'},
    {key:'rhythm-compound',strand:'rhythm',horizon:30,pick:t=>t.family==='RHYTHM'&&t.tonic_pc===9&&t.target_id.includes(':compound_eighth:'),label:'Pulsation composée : unité pointée explicite'},
    {key:'harmony-major',strand:'harmony',horizon:30,pick:t=>t.family==='HARMONY'&&t.tonic_pc===0&&t.form_id==='major_ii_V_I',label:'Cadence majeure ii–V–I et conduite des voix'},
    {key:'harmony-minor',strand:'harmony',horizon:120,pick:t=>t.family==='HARMONY'&&t.tonic_pc===9&&t.form_id==='minor_ii_halfdim_V_i',label:'Cadence mineure ii demi-diminué–V–i'},
    {key:'voice-leading',strand:'harmony',horizon:30,pick:t=>t.family==='TRIAD_VL'&&t.tonic_pc===0,label:'Positions et conduite réelle des triades'},
    ...goals.styles.flatMap(style=>{
      const prefix=style==='blues'?'STYLE:BLUES12:':style==='pop'?'STYLE:POP8:':'STYLE:JAZZ_MINOR8:';
      return ['LH','HT'].map(hand=>({key:style+'-'+hand,strand:'music',horizon:hand==='LH'?10:30,pick:t=>t.family==='STYLE'&&t.target_id.startsWith(prefix)&&t.hand===hand&&t.sequence.includes('A'),label:(hand==='LH'?'Accompagnement ':'Réemploi à deux mains ')+style}));
    }),
    {key:'modal-response',strand:'improvisation',horizon:30,pick:t=>t.family==='MODAL'&&t.tonic_pc===2&&t.target_id.includes(':DORIAN4:'),label:'Réponse modale dorienne dans un cadre musical'},
    {key:'reserved-response',strand:'improvisation',horizon:120,pick:t=>t.family==='STYLE'&&t.target_id.startsWith('STYLE:BLUES12:')&&t.hand==='HT'&&t.sequence.includes('X'),label:'Réponse musicale réservée dans une autre tonalité'}
  ];
  const portfolio=[];
  for(const d of definitions){
    const t=chooseLegacy(legacyTargets,d.pick,s.tonic_pc),n=add('LEGACY',null,[],{key:d.key,phase:d.key==='reserved-response'?'TRANSFER':'APPLY',strand:d.strand,label_fr:d.label,purpose_fr:'Réemployer les ressources dans le vrai contrat musical existant, avec ses entrées locales et ses propres rubriques ; aucune gamme arbitraire n’est ajoutée en préalable.',review_horizon:d.horizon,legacy_target_id:t?.target_id||null,legacy_tonic_pc:t?.tonic_pc??null,tonality_selection:t?{preferred:s.tonic_pc,actual:t.tonic_pc,reason:t.tonic_pc===s.tonic_pc?'GOAL_KEY_AVAILABLE':'AUTHORED_ACQUISITION_AT_OTHER_KEY_NOT_TRANSPOSED_OR_PASSED_BY_INFERENCE'}:null,external_prerequisites:copy(t?.admission||{}),resource_status:t?'BOUND_LEGACY_TARGET':'NEEDS_LEGACY_RESOURCES',retention_required:true,local_phase:null,observable_exit:'OWNED_LEGACY_CONTRACT_AND_ITS_ACTUAL_PREREQUISITES',omit_when:'EXACT_LEGACY_COVERAGE_OR_UNSELECTED_STYLE'});portfolio.push(n);
  }
  for(const n of checkpoints){
    n.reinvest_in=portfolio.filter(p=>p.legacy_tonic_pc===n.spec.tonic_pc&&((n.spec.mode_id==='minor_blues'&&p.key?.startsWith('blues'))||(['natural_minor','harmonic_minor','melodic_minor_jazz'].includes(n.spec.mode_id)&&/minor|jazz/.test(p.key))||(n.spec.mode_id==='major'&&/major|pop|voice-leading/.test(p.key))||(n.spec.mode_id==='dorian'&&p.key==='modal-response'))).map(p=>({node_id:p.node_id,relationship:'SAME_TONAL_MATERIAL_NEW_MUSICAL_CONTRACT',mastery_credit:false}));
    if(!n.reinvest_in.length)n.reinvest_in=[{node_id:speedGoal.node_id,relationship:n.spec.mode_id===speedGoal.spec.mode_id&&n.spec.tonic_pc===speedGoal.spec.tonic_pc?'RELATED_GESTURE_WITH_DISTINCT_EXTENT_OR_CONTEXT':'ANALOGY_ONLY_NO_SHARED_COMPETENCY_CREDIT',mastery_credit:false}].filter(x=>x.node_id!==n.node_id);
  }
  first.reinvest_in=nodes.filter(n=>n.requires.some(r=>r.node_id===first.node_id)).map(n=>n.node_id);
  const required=Array.from(new Set([speedGoal.node_id,...(ext.spec.octaves>goals.primary_octaves?[ext.node_id]:[]),...checkpoints.filter(n=>n.axis==='hand'||n.axis==='coordination'||n.axis==='articulation'||n.axis==='tonal-context').map(n=>n.node_id),...portfolio.map(n=>n.node_id)]));
  const external_nodes=[],external_edges=[],externalMap=new Map([...legacyTargets.map(t=>[t.target_id,t]),...legacyEntries.map(t=>[t.task_id,t])]),visitedExternal=new Set();
  function external(id,parent){
    external_edges.push({from:id,to:parent,gate:'OWNED_LEGACY_PREREQUISITE'});if(visitedExternal.has(id))return;visitedExternal.add(id);
    const t=externalMap.get(id);external_nodes.push({id,available:!!t,kind:t?.task_id?'ENTRY':'TARGET',signature:t?.signature||null});if(!t)return;
    const stack=[t.admission?.all||[],Object.values(t.admission?.by_phase||{})];while(stack.length){const r=stack.pop();if(Array.isArray(r)){stack.push(...r);continue;}if(!r||typeof r!=='object')continue;if(r.items)stack.push(r.items);const dependency=r.task_id||r.target_id;if(dependency&&dependency!==id)external(dependency,id);}
  }
  for(const p of portfolio)if(p.legacy_target_id)external(p.legacy_target_id,p.node_id);
  const graph={schema:'PIANO_P6_COURSE_GRAPH_V1',version:COURSE_VERSION,entry,goals,nodes,edges,external_nodes,external_edges,phases:foundations.length?[{id:'FOUNDATION',label_fr:'Premières fondations du clavier',exit:'Deux essais complets déclarés réussis pour chaque motif propre ; préalable local, sans crédit de rétention.'},...PHASES]:PHASES,entry_node_id:probe.node_id,local_entry_node_id:first.node_id,speed_goal_node_id:speedGoal.node_id,extent_goal_node_id:ext.node_id,portfolio_node_ids:portfolio.map(n=>n.node_id),bounded_mastery_node_ids:required,
    mastery_definition:'All named terminal contracts currently retained, all required musical response/transfer contracts observed; only this finite portfolio, at its stated rate, hand, extent, context and assistance. Not general pianistic mastery.',
    horizon_definitions:REVIEW_HORIZONS.map(h=>({appointment:h,kind:'CONDITIONAL_REVIEW_NOT_DEADLINE',node_ids:nodes.filter(n=>n.review_horizon<=h&&n.role!=='DEVELOPMENT').map(n=>n.node_id),promotes_learning:false})),
    primary_joint_goal:{node_id:speedGoal.node_id,octaves:speedGoal.spec.octaves,attack_rate_per_hand:rate(speedGoal.spec),subdivision:speedGoal.spec.subdivision,bpm:speedGoal.spec.bpm,requires_four_octaves:false},
    policy_choices:{approach_fraction_by_reported_difficulty:{difficult:.05,unreported:.15,comfortable:.25},minimum_probe_increment_per_hand:4,maximum_probe_increment_per_hand:48,direct_positioning_allowed:true,development_successes_required:2,initial_positioning_successes_required:1,maximum_new_development_nodes_per_appointment:2,development_cap_source:'PERSISTED_ACCEPTED_OBSERVATIONS_AND_EXACT_DEFINITIONS',repair_counter_scope:'SINCE_LAST_SUCCESSFUL_WHOLE_LOCAL_CONTRACT',local_freshness_days:14,source:'VISIBLE_CONFIGURABLE_AUTHORING_HEURISTICS_NOT_HUMAN_LEARNING_LAW'},
    learner_performance_inferred:false,...(foundations.length?{foundation_node_ids:foundations.map(n=>n.node_id),initial_node_id:foundations[0].node_id}: {})};
  validateGraph(graph);return graph;
}

export function validateGraph(graph){
  const map=new Map(graph.nodes.map(n=>[n.node_id,n]));if(map.size!==graph.nodes.length)throw Error('DUPLICATE_CURRICULUM_NODE');
  const visiting=new Set(),seen=new Set();
  function walk(id){if(visiting.has(id))throw Error('CURRICULUM_PREREQUISITE_CYCLE');if(seen.has(id))return;const n=map.get(id);if(!n)throw Error('MISSING_PREREQUISITE_NODE:'+id);visiting.add(id);for(const r of n.requires)walk(r.node_id);visiting.delete(id);seen.add(id);}
  for(const id of map.keys())walk(id);
  for(const n of graph.nodes)if(!n.purpose_fr||!n.omit_when||!n.observable_exit&&n.role==='LEGACY')throw Error('NODE_WITHOUT_OBSERVABLE_CONTRACT');
  const roots=graph.nodes.filter(n=>!n.requires.length).map(n=>n.node_id),reachable=new Set(roots),queue=[...roots];while(queue.length){const from=queue.shift();for(const e of graph.edges.filter(e=>e.from===from))if(!reachable.has(e.to)){reachable.add(e.to);queue.push(e.to);}}
  const missing=(graph.external_nodes||[]).filter(n=>!n.available).map(n=>n.id);
  return {nodes:graph.nodes.length,edges:graph.edges.length,acyclic:true,root_nodes:roots,reachable_nodes:reachable.size,unreachable_nodes:graph.nodes.filter(n=>!reachable.has(n.node_id)).map(n=>n.node_id),external_nodes:(graph.external_nodes||[]).length,external_edges:(graph.external_edges||[]).length,missing_external_dependencies:missing,external_gate_status:missing.length?'MISSING_SOURCE_OBJECTS':'SOURCE_REFERENCES_PRESENT_NOT_LEARNER_READINESS'};
}
