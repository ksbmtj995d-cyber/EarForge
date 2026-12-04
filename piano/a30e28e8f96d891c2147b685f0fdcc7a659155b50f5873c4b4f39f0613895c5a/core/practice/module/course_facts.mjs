import {copy,fail} from './indexed_journal.mjs';
import * as oral from "../../foundation/module/oral_policy.mjs";
import {legacyFeedback} from './learner_feedback.mjs';
import {legacyCore} from '../portable/piano_runtime.mjs';
import {createProofIndex,indexState} from '../curriculum/proof_state.mjs';
import {createServiceIndex} from '../curriculum/service_policy.mjs';

const add=(map,key,value)=>{if(!map.has(key))map.set(key,[]);map.get(key).push(value);};
const contextKey=e=>e.descriptor?.gesture_facets?`${e.descriptor.mode_id}|${e.descriptor.tonic_pc}`:'__LEGACY__';
const blankHistory=()=>({completed_blocks:0,strand_practice_seconds:Object.create(null),tonic_practice_seconds:Object.create(null),
  last_strand:null,last_parent_target_id:null,blocks_this_appointment:0,maintenance_practice_this_appointment:0,recent_blocks:[],recent_appointments:[]});
const blankCost=()=>({practice_used_seconds:0,oral_response_used_seconds:0,non_speech_used_seconds:0,measured_speech_seconds:0,
  observed_practice_seconds:0,observed_non_speech_seconds:0,unknown_transport_reserve_seconds:0,unknown_practice_reserve_seconds:0,
  speech_emission_seconds:0,speech_request_wait_seconds:0,unknown_delivery_durations:0});

function declaredAttemptTiming(visit,state,reportedAt){
  const trials=visit.trials.map(id=>({id,trial:state.trials[id]})).filter(({trial})=>trial&&trial.slot.kind!=='MODEL');
  const hasUnknown=trials.some(({trial:t})=>t.status==='PLAYING'||t.end_reason==='process-loss-position-unknown'||!Number.isFinite(t.started_at_utc_ms)||!Number.isFinite(t.ended_at_utc_ms)||t.ended_at_utc_ms<t.started_at_utc_ms);
  const dated=trials.filter(({trial:t})=>['COMPLETE','INTERRUPTED'].includes(t.status)&&t.covered_seconds>0&&Number.isFinite(t.started_at_utc_ms)&&Number.isFinite(t.ended_at_utc_ms)&&t.ended_at_utc_ms>=t.started_at_utc_ms&&t.end_reason!=='process-loss-position-unknown');
  if(dated.length&&!hasUnknown){const start=Math.min(...dated.map(({trial:t})=>t.started_at_utc_ms)),end=Math.max(...dated.map(({trial:t})=>t.ended_at_utc_ms));
    return {at_utc_ms:end,reported_at_utc_ms:reportedAt,attempt_time_status:'DECLARED_ATTEMPT_IN_DATED_VISIT_CONTEXT',
      attempt_time_basis:'LEARNER_DECLARATION_ABOUT_THE_RECORDED_VISIT_NOT_A_PIANO_SENSOR',transport_trial_ids:dated.map(x=>x.id),
      transport_time_window:{started_at_utc_ms:start,ended_at_utc_ms:end},physical_attempt_at_utc_ms:null};
  }
  return {at_utc_ms:reportedAt,reported_at_utc_ms:reportedAt,declared_at_utc_ms:reportedAt,
    attempt_time_status:'UNKNOWN_ATTEMPT_TIME_DECLARATION_BOUND_ONLY',attempt_time_basis:'CONSERVATIVE_UPPER_BOUND_NOT_A_MEASURED_PLAYING_TIME',physical_attempt_at_utc_ms:null};
}

export function createCourseFacts({reducer,curriculum,scheduler,componentRecipes=()=>[],bundle={}}){
  let cursor=0,coarseCursor=0,guidanceCursor=0,lastAbsence=null;
  const proofIndex=createProofIndex(id=>curriculum.targetFor(id)),{evidence,exposures,evidence_by_target,exposures_by_context}=proofIndex,unassessed_observations=[];
  const guidanceByRecipe=new Map(),fineByDelivery=new Map(),openVisits=new Set(),costBySession=new Map(),historyBySession=new Map(),activeInstructions=new Map(),intentsBySession=new Map();
  const metadata={latest_declaration:null,latest_goals:null,latest_readiness:null};
  const recipeTargets=new Map(),componentParents=new Map(),familiar=new Set(),dirtyRecipes=new Set();
  const history=blankHistory();let indexedTargets=0,serviceIndex=createServiceIndex(history.recent_blocks);
  const sessionCost=id=>{if(!costBySession.has(id))costBySession.set(id,blankCost());return costBySession.get(id);};
  const costWork=id=>{const work=reducer.workFor(id),s=reducer.state;
    const reserve=s.visits[id].trials.reduce((n,key)=>{const t=s.trials[key];return n+(t.end_reason==='process-loss-position-unknown'?t.slot.musical_task_seconds:0);},0);
    return {...work,p6_unknown_practice_reserve_seconds:reserve};};
  const includeWork=(out,work)=>{out.practice_used_seconds+=work.consumed_practice_seconds??work.practice_seconds;
    out.oral_response_used_seconds+=work.consumed_oral_response_seconds??work.oral_response_seconds;
    out.non_speech_used_seconds+=work.non_speech_seconds+(work.unknown_transport_reserve_seconds??0);out.measured_speech_seconds+=work.measured_speech_seconds;
    out.observed_non_speech_seconds+=work.non_speech_seconds;out.unknown_transport_reserve_seconds+=work.unknown_transport_reserve_seconds??0;
    out.unknown_practice_reserve_seconds+=work.p6_unknown_practice_reserve_seconds??0;
    out.observed_practice_seconds+=(work.consumed_practice_seconds??work.practice_seconds)-(work.p6_unknown_practice_reserve_seconds??0);};
  const recordRecipe=(recipe,id)=>{if(!recipe||!id)return;if(!recipeTargets.has(recipe))recipeTargets.set(recipe,new Set());recipeTargets.get(recipe).add(id);};
  for(const v of [...(bundle.visits||[]),...(bundle.entry_visits||[])])recordRecipe(v.recipe_id,v.target_id??v.task_id);
  for(const recipe of recipeTargets.keys())for(const part of componentRecipes(recipe)){if(!componentParents.has(part))componentParents.set(part,new Set());componentParents.get(part).add(recipe);}
  const mark=recipe=>{dirtyRecipes.add(recipe);for(const parent of componentParents.get(recipe)??[])dirtyRecipes.add(parent);};
  function publishExposure(row){return proofIndex.addExposure(row);}
  function recordGuidance(e){
    const summary=guidanceByRecipe.get(e.recipe_id)??{described:false,complete_success:false,comprehension_failed:false,exact_recipe_mastery_verified:false};
    if(e.type==='INSTRUCTION_COMPLETED'&&e.spoken===true&&['FULL_NOTES','FULL_DEGREES','HELP_NOTES','HELP_DEGREES'].includes(e.instruction_variant))summary.described=true;
    if(e.type==='SELF_REPORT_SINGLE'&&e.outcome==='SUCCESS'&&e.complete_trial===true)summary.complete_success=true;
    if(e.type==='SELF_REPORT_BATCH_COUNT'&&e.complete_trials===true&&Number.isInteger(e.successful_whole_trials)&&Number.isInteger(e.total_whole_trials)&&e.total_whole_trials>0&&e.successful_whole_trials>0&&e.successful_whole_trials<=e.total_whole_trials)summary.complete_success=true;
    if(e.type==='EXACT_RECIPE_MASTERY_VERIFIED'&&e.validated===true)summary.exact_recipe_mastery_verified=true;
    if(e.type==='COMPREHENSION_FAILED')summary.comprehension_failed=true;if(e.type==='COMPREHENSION_RESTORED')summary.comprehension_failed=false;
    guidanceByRecipe.set(e.recipe_id,summary);mark(e.recipe_id);
  }
  function update(){
    const s=reducer.state;
    for(;indexedTargets<scheduler.targets.length;indexedTargets++){const t=scheduler.targets[indexedTargets];recordRecipe(t.recipe_id,t.target_id);}
    for(const e of reducer.eventsSince(cursor)){
      const p=e.payload;
      if(e.type==='DECLARATION_RECORDED')metadata.latest_declaration={...copy(p),event_id:e.id,sequence:e.sequence};
      if(e.type==='GOALS_RECORDED')metadata.latest_goals={...copy(p),event_id:e.id,sequence:e.sequence};
      if(e.type==='SESSION_INTENT_RECORDED'){
        const intent={...copy(p),event_id:e.id,sequence:e.sequence,at_utc_ms:e.occurred_at_utc_ms,performance_credit:false};intentsBySession.set(p.session_id,intent);
        if(p.learner_readiness!=='unreported')metadata.latest_readiness={sequence:e.sequence,value:p.learner_readiness,source:'DURABLE_SESSION_INTENT',session_id:p.session_id};
      }
      if(e.type==='LEARNER_FEEDBACK_RECORDED'&&p.feedback.readiness!=='unreported')metadata.latest_readiness={sequence:e.sequence,value:p.feedback.readiness,source:'LATEST_LEARNER_FEEDBACK',session_id:s.visits[p.visit_id].session_id};
      if(e.type==='SESSION_OPENED'){
        const session=s.sessions[p.session_id],days=scheduler.policy.DEFAULT_POLICY.absence_recheck_days;
        if(session.gap_since_last_completed_ms!==null&&session.gap_since_last_completed_ms>=days*scheduler.policy.DAY_MS)lastAbsence=session.opened_at_utc_ms;
      }
      if(e.type==='VISIT_OPENED')openVisits.add(p.visit_id);
      if(e.type==='INSTRUCTION_REQUESTED')activeInstructions.set(p.visit_id,p.instruction_id);
      if(e.type==='INSTRUCTION_FINISHED'||e.type==='INSTRUCTION_FAILED')activeInstructions.delete(p.visit_id);
      if(e.type==='DELIVERY_STARTED'){
        const v=s.visits[p.visit_id],row={exposure_id:e.id,observation_id:null,visit_id:p.visit_id,at_utc_ms:e.occurred_at_utc_ms,
          appointment_index:v.appointment_index,descriptor:copy(p.descriptor),source:p.source,content_signature:p.content_signature,
          delivery_started:true,delivery_ended:false,hearing_verified:false,provenance:'P6_HOST_DELIVERY'};
        fineByDelivery.set(p.delivery_id,publishExposure(row));
        sessionCost(v.session_id).speech_request_wait_seconds+=p.request_wait_seconds;
      }
      if(e.type==='DELIVERY_ENDED'){
        const row=fineByDelivery.get(p.delivery_id),d=s.deliveries[p.delivery_id];
        if(!row)fail('DELIVERY_FACT_PREFIX_MISSING');row.delivery_ended=true;row.delivery_complete=p.complete;
        row.elapsed_seconds=p.observed_seconds===null?null:p.observed_seconds-d.observed_seconds;row.end_reason=p.reason;
        const cost=sessionCost(s.visits[d.visit_id].session_id);if(row.elapsed_seconds===null)cost.unknown_delivery_durations++;else if(d.kind==='SPEECH')cost.speech_emission_seconds+=row.elapsed_seconds;
        proofIndex.touchExposure(row);fineByDelivery.delete(p.delivery_id);
      }
      if(e.type==='SINGLE_REPORTED'||e.type==='BATCH_REPORTED'){
        for(const trialId of p.trial_ids??[p.trial_id]){
          const trial=s.trials[trialId],v=s.visits[trial.visit_id];if(!(v.template.p7_origin??v.template.p6_origin)||p.outcome==='INTERRUPTED')continue;
          publishExposure({exposure_id:e.id+':'+trialId,observation_id:null,visit_id:trial.visit_id,at_utc_ms:trial.ended_at_utc_ms,
            reported_at_utc_ms:e.occurred_at_utc_ms,
            appointment_index:v.appointment_index,descriptor:copy((v.template.p7_origin??v.template.p6_origin).exposure_descriptor),source:'LEARNER_SELF_REPORT',
            physical_performance_measured:false,provenance:'P6_DECLARED_ATTEMPT'});
        }
      }
      if(e.type==='LEARNER_FEEDBACK_RECORDED'&&p.feedback.attempted===true){
        const v=s.visits[p.visit_id],origin=v.template.p7_origin??v.template.p6_origin;
        if(origin&&!v.trials.some(id=>s.reports[id]))publishExposure({exposure_id:e.id+':declared-attempt',observation_id:null,visit_id:p.visit_id,
          ...declaredAttemptTiming(v,s,e.occurred_at_utc_ms),appointment_index:v.appointment_index,
          descriptor:copy(origin.exposure_descriptor),source:'LEARNER_DECLARATION',physical_performance_measured:false,
          provenance:'P8_DECLARED_UNASSESSED_ATTEMPT'});
      }
      if(e.type==='VISIT_CLOSED'){
        const v=s.visits[p.visit_id],work=costWork(p.visit_id),descriptor=curriculum.historyDescriptor(v.template);
        openVisits.delete(p.visit_id);includeWork(sessionCost(v.session_id),work);
        const raw=reducer.observation(p.visit_id);
        const unassessed=reducer.unassessedObservation(p.visit_id);if(unassessed){const origin=v.template.p7_origin??v.template.p6_origin;
          unassessed_observations.push(proofIndex.addUnassessed({...unassessed,...(origin?{curriculum_node_id:origin.node_id,program_version:v.template.p7_origin?'piano.p7.curriculum.v1':'piano.p6.curriculum.v1',p6_exposure_descriptor:copy(origin.exposure_descriptor)}:{})}));}
        if(raw&&raw.total_whole_trials===0){unassessed_observations.push(proofIndex.addUnassessed({...raw,outcome:'UNASSESSED',assessment_status:'uncertain',performance_credit:false,learner_feedback:legacyFeedback()}));}
        if(raw&&raw.total_whole_trials>0){

          const origin=v.template.p7_origin??v.template.p6_origin;
          const contextual={...raw,learner_feedback:raw.learner_feedback??legacyFeedback(null,{assessed:true})};
          const o=origin?{...contextual,program_version:v.template.p7_origin?'piano.p7.curriculum.v1':'piano.p6.curriculum.v1',
            p6_exposure_descriptor:copy(origin.exposure_descriptor),curriculum_node_id:origin.node_id}:contextual;
          proofIndex.addEvidence(o);mark(v.template.recipe_id);
        }
        if(work.complete_block){
          if(!descriptor?.strand)fail('INVALID_SCHEDULER_HISTORY_DESCRIPTOR');history.completed_blocks++;
          history.strand_practice_seconds[descriptor.strand]=(history.strand_practice_seconds[descriptor.strand]??0)+work.practice_seconds;
          if(descriptor.tonic_pc!==null&&descriptor.tonic_pc!==undefined)history.tonic_practice_seconds[descriptor.tonic_pc]=(history.tonic_practice_seconds[descriptor.tonic_pc]??0)+work.practice_seconds;
          history.last_strand=descriptor.strand;history.last_parent_target_id=descriptor.parent_target_id??null;
          if(!historyBySession.has(v.session_id))historyBySession.set(v.session_id,{count:0,maintenance:0});const current=historyBySession.get(v.session_id);current.count++;if(descriptor.maintenance)current.maintenance+=work.practice_seconds;
          history.recent_blocks.push({visit_id:p.visit_id,closed_at_utc_ms:v.closed_at_utc_ms,opened_at_utc_ms:v.opened_at_utc_ms,
            appointment_index:v.appointment_index,strand:descriptor.strand,tonic_pc:descriptor.tonic_pc??null,parent_target_id:descriptor.parent_target_id??null,
            practice_seconds:work.practice_seconds,oral_response_seconds:work.oral_response_seconds??0,maintenance:Boolean(descriptor.maintenance),phase:v.template.phase,signature:v.template.task_signature,
            ...(descriptor.curriculum_strand?{curriculum_strand:descriptor.curriculum_strand}:{}),...(descriptor.curriculum_node_id?{curriculum_node_id:descriptor.curriculum_node_id}:{}),
            ...(descriptor.curriculum_parent_node_id?{curriculum_parent_node_id:descriptor.curriculum_parent_node_id}:{})});
          serviceIndex.add(history.recent_blocks.at(-1));
        }
      }
      if(e.type==='SESSION_CLOSED'){
        const a=s.sessions[p.session_id];history.recent_appointments.push({opened_at_utc_ms:a.opened_at_utc_ms,closed_at_utc_ms:a.closed_at_utc_ms,
          appointment_index:a.appointment_index,complete:Boolean(a.qualifies_as_appointment)});
        costBySession.delete(p.session_id);historyBySession.delete(p.session_id);intentsBySession.delete(p.session_id);
      }
      cursor=e.sequence;
    }

    const coarse=reducer.coarseExposuresSince(coarseCursor);
    for(const e of coarse){
      const v=s.visits[e.visit_id];
      if((v?.template.p7_origin??v?.template.p6_origin)){
        if(e.channel==='screen_instruction')publishExposure({exposure_id:e.event_id,observation_id:null,visit_id:e.visit_id,
          at_utc_ms:e.occurred_at_utc_ms,appointment_index:v.appointment_index,scope_ids:[...e.exposure_scope_ids],answer_scope_ids:[...e.exposed_answer_scope_ids],
          descriptor:{...copy((v.template.p7_origin??v.template.p6_origin).exposure_descriptor),kind:'ANSWER_DISCLOSURE'},source:'USER_INTERFACE_PRESENTATION',channel:e.channel,
          hearing_verified:false,comprehension_verified:false,provenance:'SCREEN_INSTRUCTION_ACTUALLY_PRESENTED'});
        if(e.channel==='possible_instruction_after_process_loss')publishExposure({exposure_id:e.event_id,observation_id:null,
          at_utc_ms:e.occurred_at_utc_ms,appointment_index:v.appointment_index,scope_ids:[...e.exposure_scope_ids],answer_scope_ids:[...e.exposed_answer_scope_ids],
          descriptor:{...copy((v.template.p7_origin??v.template.p6_origin).exposure_descriptor),kind:'ANSWER_DISCLOSURE'},source:'PROCESS_LOSS_UNCERTAINTY',
          delivery_started:null,hearing_verified:false,possible_not_attested:true,provenance:'P6_CONSERVATIVE_UNRESOLVED_SPEECH'});
        continue;
      }
      publishExposure({exposure_id:e.event_id,observation_id:v?.closed_event_id??null,at_utc_ms:e.occurred_at_utc_ms,
        appointment_index:v?.appointment_index??0,scope_ids:[...e.exposure_scope_ids],answer_scope_ids:[...e.exposed_answer_scope_ids],
        source:e.source,channel:e.channel,response_attempted:v?.template.phase==='X'&&e.channel==='learner_attempt',provenance:'P5_CONSERVATIVE_SCOPE'});
    }
    coarseCursor+=coarse.length;
    const guides=reducer.guidanceSince(guidanceCursor);guidanceCursor+=guides.length;
    for(const e of guides)recordGuidance(e);
    return s;
  }
  function context(now){const s=update();return legacyCore.withP7ColdProfile({now_utc_ms:now,appointment_index:s.sessions[s.active_session_id]?.appointment_index??s.completed_appointments+1,
    last_completed_at_utc_ms:s.last_completed_at_utc_ms,last_long_absence_end_utc_ms:lastAbsence,targets:scheduler.targets,entry_tasks:scheduler.entries,degree_gates:bundle.degree_gates??{}});}
  function familiarity(ctx){
    const target=id=>scheduler.targets.find(t=>t.target_id===id),known=new Map();
    const direct=recipe=>{if(known.has(recipe))return known.get(recipe);const summary=guidanceByRecipe.get(recipe)??{};
      const verified=summary.exact_recipe_mastery_verified||[...(recipeTargets.get(recipe)??[])].some(id=>{const t=target(id);return t&&scheduler.policy.stateFor(t,evidence_by_target.get(id)??[],ctx).historically_confirmed;});
      const value=Boolean(((summary.described&&summary.complete_success)||verified)&&!summary.comprehension_failed);known.set(recipe,value);return value;};
    for(const recipe of dirtyRecipes){const parts=componentRecipes(recipe);if(direct(recipe)||parts.length&&parts.every(direct))familiar.add(recipe);else familiar.delete(recipe);}
    dirtyRecipes.clear();return [...familiar].sort();
  }
  function state(now){
    const ctx=context(now),s=reducer.state,current=historyBySession.get(s.active_session_id),h={...history,
      blocks_this_appointment:current?.count??0,maintenance_practice_this_appointment:current?.maintenance??0};
    return indexState({evidence,unassessed_observations,exposures,proof_index:proofIndex,
      familiar_recipe_ids:familiarity(ctx),scheduler_history:h,service_index:serviceIndex,context:ctx},id=>curriculum.targetFor(id));
  }
  function costs(){
    const s=update(),out={...sessionCost(s.active_session_id)};
    for(const id of openVisits)if(s.visits[id].session_id===s.active_session_id)includeWork(out,costWork(id));
    return out;
  }
  function checkpoint(){
    update();if(!reducer.canCompact()||openVisits.size||activeInstructions.size||fineByDelivery.size)fail('FACT_CHECKPOINT_REQUIRES_CLOSED_SESSION');
    return copy({schema:'piano.p8.course-facts-checkpoint.v1',cursor,coarseCursor,guidanceCursor,lastAbsence,evidence,unassessed_observations,exposures,history,
      service:serviceIndex.snapshot(),guidance_summary:[...guidanceByRecipe],familiar:[...familiar],dirty_recipes:[...dirtyRecipes],metadata});
  }
  function restoreCheckpoint(cp){
    if(cp?.schema!=='piano.p8.course-facts-checkpoint.v1'||cursor!==0||evidence.length||exposures.length||cp.cursor!==reducer.state.sequence||!Array.isArray(cp.evidence)||!Array.isArray(cp.exposures)||!Array.isArray(cp.unassessed_observations)||!Array.isArray(cp.history?.recent_blocks)||!Array.isArray(cp.history?.recent_appointments))fail('INVALID_COURSE_FACT_CHECKPOINT');
    for(const k of ['cursor','coarseCursor','guidanceCursor'])if(!Number.isSafeInteger(cp[k])||cp[k]<0)fail('INVALID_FACT_CURSOR');
    for(const o of cp.evidence)proofIndex.addEvidence(o);for(const o of cp.unassessed_observations)unassessed_observations.push(proofIndex.addUnassessed(o));for(const e of cp.exposures)proofIndex.addExposure(e);
    Object.assign(history,copy(cp.history));serviceIndex=createServiceIndex(history.recent_blocks);serviceIndex.restore(cp.service);
    for(const [id,summary]of cp.guidance_summary)guidanceByRecipe.set(id,copy(summary));for(const id of cp.familiar)familiar.add(id);for(const id of cp.dirty_recipes)dirtyRecipes.add(id);Object.assign(metadata,copy(cp.metadata));
    cursor=cp.cursor;coarseCursor=cp.coarseCursor;guidanceCursor=cp.guidanceCursor;lastAbsence=cp.lastAbsence;indexedTargets=0;
  }
  return {update,context,state,costs,checkpoint,restoreCheckpoint,
    currentMetadata:()=>{update();return copy(metadata);},sessionIntent:id=>{update();return intentsBySession.has(id)?copy(intentsBySession.get(id)):null;},
    openVisits:()=>{update();return [...openVisits];},
    activeInstructionFor:id=>{update();const key=activeInstructions.get(id);return key?reducer.state.instructions[key]:null;},
    publicSnapshot:now=>{const x=state(now);return copy({evidence:x.evidence,unassessed_observations:x.unassessed_observations,exposures:x.exposures,familiar_recipe_ids:x.familiar_recipe_ids,scheduler_history:x.scheduler_history,context:x.context});}};
}
