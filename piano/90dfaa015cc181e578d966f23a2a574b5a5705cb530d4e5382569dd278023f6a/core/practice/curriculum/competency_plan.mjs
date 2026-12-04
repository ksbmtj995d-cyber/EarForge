import {exposureDescriptor,exposureImpact} from './proof_state.mjs';
const COLD=new Set(['R1','R2','MAINTENANCE','RESPONSE_MAINTENANCE','RECOVERY_CHECK','DELAYED_RECHECK','X']);
const copy=x=>JSON.parse(JSON.stringify(x));
function baseNode(graph,id){return graph.nodes.find(n=>n.node_id===id)||graph.nodes.find(n=>id?.startsWith(n.node_id+':'))||null;}
function descendants(graph,id){const seen=new Set(),queue=[id];while(queue.length){const p=queue.pop();for(const e of graph.edges)if(e.from===p&&!seen.has(e.to)){seen.add(e.to);queue.push(e.to);}}return seen;}

export function transferStatus(retained={},reservedContract=false){
  const r=retained,applicable=reservedContract||r.response_delayed_recheck_part_of_contract===true||r.transfer_response_observed===true||r.transfer_response_consumed_by_exposure===true;
  const novel=r.transfer_success_observed===true,learned=r.response_learned_after_transfer_failure===true;
  const historical=r.response_retained===true,currency=r.response_currency||'none',usable=historical&&['current','review_due'].includes(currency);
  let summary=null;
  if(applicable){
    if(novel)summary='Transfert inédit réussi dans le contexte réservé, selon le résultat déclaré.';
    else if(learned)summary='Réponse apprise après correction ou exposition préalable. Aucune réussite de transfert inédit n’est établie.';
    else if(r.transfer_response_consumed_by_exposure)summary='La réponse a été exposée avant un essai réservé admissible ; son apprentissage et sa révision restent possibles.';
    else if(r.transfer_response_observed)summary='Essai réservé observé, sans réussite de transfert inédit établie.';
    else summary='Transfert inédit encore à observer.';
    if(historical)summary+=usable?' La réponse est retenue dans le périmètre vérifié.':' Une confirmation de la réponse existe, mais son usage actuel reste à recontrôler.';
  }
  return {applicable,novel_transfer_success_observed:novel,novel_transfer_witness_id:r.transfer_first_success_observation_id||null,
    reserved_attempt_observed:r.transfer_response_observed===true,reserved_response_consumed_by_exposure:r.transfer_response_consumed_by_exposure===true,
    learned_response_after_correction:learned,response_historically_confirmed:historical,response_currently_usable:usable,response_currency:currency,
    response_witness_ids:copy(r.response_witness_observation_ids||[]),summary_fr:summary,
    source:'OWNED_REPLAY_FLAGS_ONLY',new_performance_inferred:false,bounded_mastery_rule_changed:false};
}

export function competenceBoard(graph,view){
  const map=new Map(view.nodes.map(v=>[v.node_id,v]));
  const domains=graph.nodes.map(n=>{const v=map.get(n.node_id)||{},r=v.retained||{},work=v.work||{};
    let stage='NOT_YET_OBSERVED';
    if(v.status==='NEEDS_LEGACY_RESOURCES')stage='SOURCE_CONTRACT_UNAVAILABLE';
    else if(v.retained_coverage?.usable_for_entry)stage=(v.retained_coverage.currency||r.currency)==='review_due'?'RETAINED_REVIEW_DUE':'RETAINED_WITHIN_EXACT_SCOPE';
    else if(v.status==='NEEDS_REPAIR'||v.current_failure_observation_id)stage='CURRENT_CONTRADICTION_TO_RESOLVE';
    else if(r.next_phase==='R2')stage='FIRST_DELAYED_CHECK_PASSED';
    else if(work.ready)stage=n.role==='FOUNDATION'?'FOUNDATION_COMPLETED_NO_RETENTION_CREDIT':n.role==='POSITION'?'POSITIONED_NO_RETENTION_CREDIT':'LOCAL_CONTROL_RETENTION_SEPARATE';
    else if(r.acquired)stage='ACQUIRED_LOCAL_FRESHNESS_TO_RECHECK';
    else if(v.latest_observation_id)stage='OBSERVED_CONTRACT_INCOMPLETE';
    return {node_id:n.node_id,label_fr:n.label_fr,strand:n.strand,stage,required_terminal:graph.bounded_mastery_node_ids.includes(n.node_id),
      scope:n.spec?copy(n.spec):n.role==='FOUNDATION'?{foundation_id:n.foundation_id,contract:'LOCAL_FOUNDATION_WITHOUT_RETENTION_CREDIT'}:{legacy_target_id:n.legacy_target_id,contract:'UNCHANGED_OWNED_MUSICAL_CONTRACT'},
      prerequisites:copy(v.prerequisites||[]),local_witness_ids:work.witness_observation_ids||[],
      retention_witness_ids:v.retained_coverage?.usable_for_entry?(v.retained_coverage.witness_observation_ids||r.witness_observation_ids||[]):r.witness_observation_ids||[],
      coverage_source_target_id:v.retained_coverage?.source_target_id||null,coverage_is_derived_not_a_new_observation:!!v.retained_coverage?.source_target_id,
      transfer_status:transferStatus(r,n.phase==='TRANSFER'),
      next_owned_phase:r.next_phase||n.local_phase||null,cold_ready:v.cold_readiness?.ready===true,
      earliest_cold_at_utc_ms:v.cold_readiness?.earliest_at_utc_ms||null,earliest_cold_appointment:v.cold_readiness?.earliest_appointment_index||null,
      planning_need:v.planning_need?copy(v.planning_need):null,
      no_global_level_inferred:true};});
  const terminals=domains.filter(d=>d.required_terminal);
  return {schema:'PIANO_P7_COMPETENCE_BOARD_V1',progression_basis:'OWNED_SUCCESS_CONTRACTS_NOT_SESSION_COUNT',domains,
    terminal_contracts:{total:terminals.length,currently_retained:terminals.filter(d=>d.stage.startsWith('RETAINED_')).length,outstanding:terminals.filter(d=>!d.stage.startsWith('RETAINED_')).map(d=>d.node_id)},
    overall_bounded_mastery:view.bounded_mastery,calendar_horizons_are_review_questions:true,observation_count_added:0};
}

export function annotateCandidates(candidates,{graph,view,targetFor}){
  const vm=new Map(view.nodes.map(v=>[v.node_id,v]));
  const reservations=Array.isArray(view.active_recall_obligations)?view.active_recall_obligations.filter(r=>r.active)
    .map(r=>({v:{node_id:r.node_id,target_id:r.target_id},t:targetFor(r.target_id)})).filter(x=>x.t):
    view.nodes.filter(v=>COLD.has(v.retained?.next_phase)&&!v.retained_coverage?.usable_for_entry&&!v.current_failure_observation_id)
      .map(v=>({v,t:targetFor(v.target_id)})).filter(x=>x.t);
  return candidates.map(c=>{
    const n=baseNode(graph,c.curriculum_node_id),nodeId=n?.node_id,d=exposureDescriptor(c,{kind:'MOTOR_ATTEMPT'});
    const conflicts=reservations.filter(({v,t})=>v.target_id!==c.task_id&&(()=>{const effect=exposureImpact(d,{...exposureDescriptor(t,{kind:'MOTOR_ATTEMPT'}),scope_ids:t.cold_scope_ids||[]});return effect.affects_cold||effect.partial_motor_reexposure;})()).map(x=>x.v.node_id);
    const all=n?descendants(graph,nodeId):new Set(),required=[nodeId,...all].filter(id=>graph.bounded_mastery_node_ids.includes(id)&&!vm.get(id)?.retained_coverage?.usable_for_entry);

    const exact=c.curriculum_node_id===nodeId&&c.task_id===vm.get(nodeId)?.target_id;
    const canSupplyWork=exact&&(['A','A_CORRECTIVE'].includes(c.phase)||(c.phase==='POSITIONING'&&(n?.work_successes||1)===1));
    const unlocked=graph.nodes.filter(ch=>canSupplyWork&&ch.requires.some(r=>r.node_id===nodeId&&r.kind!=='RETAINED')&&
      ch.requires.every(r=>{if(r.node_id===nodeId)return r.kind!=='RETAINED';const v=vm.get(r.node_id);return r.kind==='RETAINED'?v?.retained_coverage?.usable_for_entry:v?.work?.ready;})&&
      !vm.get(ch.node_id)?.entry_ready).map(ch=>ch.node_id).filter(id=>required.includes(id));
    return {...c,planning_annotation:{node_id:nodeId,relevant_required_goal_ids:[...new Set(required)],newly_unlocked_required_goal_ids:unlocked,unlock_is_conditional_on_success:true,cold_conflict_node_ids:conflicts,
      first_retention_conflict_node_ids:conflicts.filter(id=>{
        const pending=vm.get(id);
        return graph.bounded_mastery_node_ids.includes(id)&&pending?.retained.acquired===true&&
          !pending.retained.historically_confirmed&&!pending.retained_coverage?.usable_for_entry&&
          !pending.current_failure_observation_id&&['R1','R2'].includes(pending.retained.next_phase);
      }),
      graph_path_is_not_learning_probability:true,reexposure_cost_visible:conflicts.length>0}};
  });
}
const labels={quarter:'noires',eighth_straight:'croches régulières',sixteenth:'doubles croches',eighth_triplet:'triolets de croches'};
const hands={RH:'main droite',LH:'main gauche',HT:'mains ensemble'};
const tonics=['do','do dièse','ré','mi bémol','mi','fa','fa dièse','sol','la bémol','la','si bémol','si'];
const modes={major:'majeur',natural_minor:'mineur naturel',harmonic_minor:'mineur harmonique',melodic_minor_jazz:'mineur mélodique jazz',dorian:'dorien',mixolydian:'mixolydien',minor_blues:'blues mineur'};
const variants={full:'Parcours entier',cell:'Cellule isolée',turnaround:'Retournement au sommet',crossing:'Raccord autour du passage du pouce',accent_shift:'Déplacement des accents',rhythm_pair:'Paires rythmiques inégales',burst:'Rafale avec silence',start_inside:'Entrée au milieu du parcours',articulation_change:'Changement d’articulation'};
const localVariants=new Set(['cell','crossing','turnaround']);
function scaleTaskPresentation(block,t,s){
  const g=t.generated_music,local=localVariants.has(s.variant),counts=g?.signature?.attacks_by_hand||{},primary=s.hand==='LH'?'LH':'RH',notes=counts[primary];
  const extent=local?Number.isInteger(notes)?`fragment local de ${notes} notes par main`:'fragment local ciblé':`${s.octaves} octave${s.octaves>1?'s':''}`;
  const direction=s.variant==='turnaround'?'autour du sommet':s.variant==='start_inside'?'cycle depuis une entrée intérieure':s.direction==='ascending'?'montée seule':s.direction==='descending'?'descente seule':'montée puis descente';
  const rate=block.tempo_semantics?.attacks_per_minute_per_hand??(Number.isFinite(g?.signature?.nominal_notes_per_second_per_hand)?g.signature.nominal_notes_per_second_per_hand*60:null);
  const rateText=Number.isFinite(rate)?` Débit ${s.variant==='rhythm_pair'?'moyen ':''}noté : ${rate} attaques par minute et par main.`:'';
  const prefix=block.phase==='POSITIONING'?block.curriculum_role==='DEVELOPMENT'?'Sonde de progression : ':local?'Sonde ciblée : ':'Sonde de positionnement : ':'';
  return {title_fr:`${prefix}${variants[s.variant]||s.variant}. ${tonics[s.tonic_pc]} ${modes[s.mode_id]||s.mode_id}, ${hands[s.hand]||s.hand}, ${extent}, ${direction}, ${s.bpm} battements par minute, ${labels[s.subdivision]||s.subdivision}.${rateText}`,
    form:{variant:s.variant,direction:s.direction,source_scale_octaves:s.octaves,local_fragment:local,
      canonical_full_scale_path:Array.isArray(g?.coverage_facets)?g.coverage_facets.includes('full_path'):s.variant==='full',
      notated_attacks_by_hand:copy(counts),notated_registers:copy(g?.signature?.registers||{}),notated_attack_rate_per_hand:rate,
      rate_is_observed_human_performance:false}};
}
function oralCompetence(task){
  const id=task.task_id||task.target_id||'';
  if(id.startsWith('ENTRY:RULE:RHYTHM:'))return 'les repères de pulsation et de subdivision';
  if(id.startsWith('ENTRY:RULE:SCALE:'))return 'la construction des gammes';
  if(id.startsWith('ENTRY:RULE:CHORD:'))return 'la construction des accords';
  return 'la notion préalable nécessaire au passage suivant';
}
export function sessionObjective(block,{graph,view,context,budget={},alternatives=[]}){
  const n=baseNode(graph,block.curriculum_node_id),v=view.nodes.find(x=>x.node_id===n?.node_id),t=block.source_object||{},s=t.p5_spec||t.generation_spec;
  const required=block.approach_decision?.required_successes_at_same_setting||(block.phase==='POSITIONING'?1:null),score=t.proof_formats?.[block.phase]||null;
  const oral=t.modality==='ORAL',oralDomain=oral?oralCompetence(t):null,scaleTask=s?scaleTaskPresentation(block,t,s):null;
  const destination=s&&n&&block.curriculum_node_id!==n.node_id?{node_id:n.node_id,label_fr:n.label_fr,scope:copy(n.spec),
    scope_describes:'PARENT_DESTINATION',current_task_parameters_are_separate:true,
    ...(block.phase==='POSITIONING'?{current_probe_does_not_certify_destination:true}: {})}:null;

  const description=oral?'Contrôle oral sur '+oralDomain+'.':scaleTask?.title_fr||(block.curriculum_label||block.reason);
  const measured=budget.measured_total_seconds_by_delivery?.[block.delivery_key||block.task_id+'|'+block.phase],known=Number.isFinite(measured)&&measured>=block.clocks.non_speech_seconds;
  const route=block.selection_route||{},routeReasons={
    INITIAL_FOUNDATIONS:'Établir les premiers repères du clavier, les gestes séparés puis leur coordination, dans leur ordre de prérequis.',
    INITIAL_POSITIONING:'Établir ton point de départ avec une sonde complète, sans présumer de ton niveau.',
    FIRST_WHOLE_LOCAL_CONTROL_AFTER_POSITIONING:'La sonde a situé le réglage. Il faut maintenant établir le premier contrôle complet.',
    ACTUAL_MISSING_PREREQUISITE_ROUTE:'Ce passage établit un préalable encore manquant de ton objectif de séance.',
    REQUESTED_GOAL_ADMISSIBLE:'Le passage demandé est maintenant admissible dans ses prérequis et son budget.',
    OTHER_USEFUL_WORK_WHILE_GOAL_ROUTE_UNAVAILABLE:'La route demandée attend encore une condition. Ce passage permet un autre travail actuellement admissible.',
    OTHER_USEFUL_WORK_WHILE_FIRST_RETENTION_WINDOW_RESERVED:'L’entretien disponible sur la route demandée repousserait une première confirmation requise. Ce passage utile préserve cette fenêtre.'};
  const why=oral&&block.phase==='ENTRY_PROBE'&&block.task_id!==v?.target_id?
    'Établir ce préalable oral de « '+(n?.label_fr||block.curriculum_label)+' » avec une réponse réellement évaluée.':
    routeReasons[route.kind]||(COLD.has(block.phase)?'Le contrôle différé est admissible. Il passe avant un travail qui pourrait réexposer sa réponse.':
    block.curriculum_role==='DEVELOPMENT'?'Tester un seul changement à partir du dernier réglage réellement établi.':
    'Établir le besoin de preuve encore manquant, en tenant compte du travail déjà servi et des fenêtres de rappel.');
  const oralDuration=oral&&Number.isFinite(t.timing?.oral_response_window_seconds)?t.timing.oral_response_window_seconds:
    oral&&Number.isFinite(block.clocks.oral_response_seconds)?block.clocks.oral_response_seconds:null;
  const oralTiming=oralDuration!==null?` Temps de réponse prescrit dans la séquence : ${oralDuration} secondes. Chaque créneau commence après son énoncé.`:'';
  const oralCriterion=oral?((t.criteria||[]).map(c=>c.text_fr).filter(Boolean).join(' ')||'Répondre entièrement à la question, sans écouter la réponse ni demander d’aide avant la fin de la tentative.')+oralTiming+
    (COLD.has(block.phase)?block.phase==='X'?' Le contexte réservé de cette phase reste requis.':' La fenêtre différée propre à cette phase reste requise.':''):null;
  const exit=t.foundation?`Deux essais entiers réussis, après le modèle et l’entraînement. ${t.criterion} Aucun crédit de rétention.`:oral?oralCriterion:block.phase==='POSITIONING'?`${required} essai${required>1?'s':''} entier${required>1?'s':''} ${scaleTask?.form.local_fragment?'du fragment ciblé ':''}successif${required>1?'s':''} au même réglage, sans échec intercalé. Aucun crédit de rétention.`:
    score?`${score.required_successes} parcours complet${score.required_successes>1?'s':''} réussi${score.required_successes>1?'s':''} sur ${score.control_trials}.`+
      (score.hold_minimum_seconds>0?` Ajouter le maintien continu prévu de ${Math.ceil(score.hold_minimum_seconds)} secondes.`:' Aucun maintien supplémentaire ajouté à ce contrat.')+
      (score.cold_or_transfer?' Respecter la fenêtre de rappel ou le contexte réservé de cette phase.':' Les rubriques et l’aide autorisée restent celles de cette visite.'):
      `Réussir le contrat complet de la phase ${block.phase}, avec ses rubriques et sa fenêtre de rappel propres.`;
  return {schema:'PIANO_P7_SESSION_OBJECTIVE_V1',objective_id:block.curriculum_node_id+'|'+block.task_id+'|'+block.phase,
    title_fr:description,purpose_fr:t.foundation?n?.purpose_fr:oral?'Donner une réponse orale complète avant de recevoir sa correction. L’énoncé est donné dans son étape prévue.':
      block.phase==='POSITIONING'?scaleTask?.form.local_fragment?'Évaluer uniquement le fragment ciblé avec son propre contrat de sonde.':
        block.curriculum_role==='DEVELOPMENT'?'Établir cette sonde au réglage annoncé avant de recalculer la progression.':'Situer ce réglage par la sonde annoncée, puis décider de l’étape suivante selon le résultat.':
        n?.purpose_fr||block.reason,why_now_fr:why,reason_code:block.reason,selection_route:copy(route),
    spoken_summary_fr:description+' '+why+' '+exit+(known?' Durée totale mesurée pour cette livraison : '+Math.ceil(measured)+' secondes.':' Minimum hors voix : '+Math.ceil(block.clocks.non_speech_seconds)+' secondes. La durée totale reste à mesurer avec les annonces et les réponses.'),
    exact_task:{node_id:block.curriculum_node_id,target_id:block.task_id,signature:block.signature||t.signature,phase:block.phase,scope:s?copy(s):t.foundation?{foundation_id:t.foundation_id,hand:t.hand,contract:'LOCAL_FOUNDATION_WITHOUT_RETENTION_CREDIT'}:{legacy_contract:t.target_id||t.task_id},proof_contract:score?copy(score):null},
    success_criterion_fr:exit,required_identical_successes:required,prerequisites:copy(v?.prerequisites||[]),
    task_form:scaleTask?.form||null,parent_destination:destination,
    oral_task:oral?{modality:'ORAL',competence_fr:oralDomain,criteria:copy(t.criteria||[]),response_duration_seconds:oralDuration,
      question_delivery:'OWNED_QUESTION_STEP',question_prompt_disclosed:false,answer_disclosed:false,answer_readout_after_attempt:true,keyboard_credit:false,
      temporal_cold_gate_required:COLD.has(block.phase)&&block.phase!=='X',source_contract_unchanged:true}:null,
    competence_before:v?{status:v.status,local_witness_ids:v.work?.witness_observation_ids||[],retention_witness_ids:v.retained?.witness_observation_ids||[]}:null,
    time:{minimum_non_speech_seconds:block.clocks.non_speech_seconds,practice_seconds:block.clocks.practice_seconds,oral_response_seconds:block.clocks.oral_response_seconds||0,available_seconds:budget.available_seconds??null,measured_total_seconds:known?measured:null,total_known:known,complete_block_within_budget_promised:false},
    tempo_semantics:block.tempo_semantics||null,choice:copy(block.utility_assessment||{}),planning_annotation:copy(block.planning_annotation||{}),
    alternatives:alternatives.slice(0,4).map(b=>({node_id:b.curriculum_node_id,target_id:b.task_id,phase:b.phase,choice:copy(b.utility_assessment||{})})),
    response_branches:[
      {on:'ASSESSED_PASS',action:'RECOMPUTE_FROM_WHOLE_CONTRACT_AND_SUCCESS_COUNT',retention_credit:'ONLY_IF_THIS_OWNED_PHASE_PROVES_IT'},
      {on:'ASSESSED_PASS_DIFFICULT',action:'KEEP_VALID_SUCCESS_AND_REDUCE_NEXT_RATE_INCREMENT',success_revoked:false},
      {on:'ASSESSED_FAILURE_WITH_EXPLICIT_LOCATION',action:'BOUNDED_TARGETED_REPAIR_THEN_RETEST_WHOLE_CONTRACT',other_domains_reset:false},
      {on:'ASSESSED_FAILURE_LOCATION_UNKNOWN',action:'DIAGNOSTIC_OR_ONE_AXIS_REDUCTION',cause_inferred:false},
      {on:'UNCERTAIN_OR_NOT_PERFORMED_OR_INSTRUCTION_OR_TECHNICAL_ISSUE',action:'NO_SCORED_PROOF_PRESERVE_ACTUAL_EMISSIONS_AND_DECLARED_ATTEMPT'},
      {on:'FATIGUED_OR_TENSION',action:'DO_NOT_AUTOMATICALLY_INCREASE_DEMAND_REASSESS_READINESS'},
      {on:'BUDGET_EXHAUSTED_OR_INTERRUPTED',action:'PRESERVE_COMPLETED_EVENTS_AND_DEFER_REMAINDER',success_inferred:false}
    ],
    invariants:['NO_CALENDAR_PROMOTION','NO_OTHER_HAND_OR_OCTAVE_CREDIT','RHYTHMIC_GROUPING_IS_A_SEPARATE_CONTRACT','ACTUAL_EXPOSURE_REMAINS_RECORDED','NO_SENSOR_MEASUREMENT_FROM_SELF_REPORT','NO_CHANGED_HISTORICAL_CONTRACT','REAL_PREREQUISITES_AND_COMPLETE_BUDGET_FIRST'],
    calculated_at:{now_utc_ms:context.now_utc_ms,appointment_index:context.appointment_index},recompute_after:'RESULT_EXPOSURE_GOAL_READINESS_OR_BUDGET_EVENT',globally_optimal_human_path_claimed:false};
}
