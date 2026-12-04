import {capability as cap,legacyCore} from '../portable/piano_runtime.mjs';
import {hasResponseFollowup,responsePhaseExposure} from './legacy_response_followup.mjs';
export const DAY=86400000;
const at=o=>o.ended_at_utc_ms??o.observed_at_utc_ms;
const uniq=a=>[...new Set(a)];
const intersects=(a,b)=>a.some(x=>b.includes(x));
const hands=s=>s.hand==='HT'?['RH','LH']:[s.hand];
const PRECISE_PROGRAMS=new Set(['piano.p6.curriculum.v1','piano.p7.curriculum.v1']);
const TRUSTED_INDEXES=new WeakSet(),OWNED_EVIDENCE=new WeakSet(),SUPPORT_CACHE=new WeakMap(),PROOF_CACHE=new WeakMap();
const frozenCopy=value=>{const out=JSON.parse(JSON.stringify(value));const freeze=v=>{if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}return v;};return freeze(out);};
const trusted=state=>TRUSTED_INDEXES.has(state?.proof_index)&&state.evidence===state.proof_index.evidence&&state.exposures===state.proof_index.exposures&&state.evidence.length===state.proof_index.evidence_count&&state.exposures.length===state.proof_index.exposure_count;
export function isTrustedProofState(state){return trusted(state);}
function checkedProof(target,o,context){
  if(!OWNED_EVIDENCE.has(o))return cap.checkedProof(legacyCore,target,o,context);

  if(Number.isFinite(context.now_utc_ms)&&Number.isFinite(o.observed_at_utc_ms)&&o.observed_at_utc_ms>context.now_utc_ms)return cap.checkedProof(legacyCore,target,o,context);
  let cache=PROOF_CACHE.get(target);if(!cache){cache=new WeakMap();PROOF_CACHE.set(target,cache);}
  if(!cache.has(o))cache.set(o,cap.checkedProof(legacyCore,target,o,context));return cache.get(o);
}
const contextKey=d=>d?.mode_id!==undefined?d.mode_id+'|'+d.tonic_pc:'__LEGACY__';
const contradictionKey=target=>target?.p5_spec?cap.stable({motor:cap.motorIdentity(target.p5_spec),rhythm:cap.rhythmIdentity(target.p5_spec),support:supportContract(target).identity}):null;

export function createProofIndex(targetFor){
  const index={evidence:[],exposures:[],evidence_by_target:new Map(),evidence_by_appointment:new Map(),observations_by_appointment:new Map(),
    evidence_by_context:new Map(),exposures_by_context:new Map(),evidence_by_facet:new Map(),exposures_by_facet:new Map(),contradiction_groups:new Map(),observed_nodes:new Map(),
    evidence_count:0,exposure_count:0,revision:0,row_versions:new WeakMap()};
  const ids=new Set(),exposureRows=new Set();
  const add=(map,key,row)=>{if(!map.has(key))map.set(key,[]);const list=map.get(key);list.push(row);index.row_versions.set(list,(index.row_versions.get(list)||0)+1);};
  const facets=(map,d,row)=>{for(const [h,values]of Object.entries(d?.gesture_facets||{}))for(const f of new Set(values))add(map,h+'|'+f,row);};
  index.addEvidence=raw=>{if(!raw?.observation_id)throw Error('OBSERVATION_ID_REQUIRED');if(ids.has(raw.observation_id))throw Error('DUPLICATE_OBSERVATION_ID:'+raw.observation_id);
    const o=frozenCopy(raw);ids.add(o.observation_id);OWNED_EVIDENCE.add(o);index.evidence.push(o);const id=o.target_id||o.task_id,t=targetFor(id),d=o.p6_exposure_descriptor||(PRECISE_PROGRAMS.has(o.program_version)&&t?.p5_spec?exposureDescriptor(t,{kind:'MOTOR_ATTEMPT'}):null);
    add(index.evidence_by_target,id,o);add(index.evidence_by_appointment,o.appointment_index,o);add(index.observations_by_appointment,o.appointment_index,o);add(index.evidence_by_context,contextKey(d),o);facets(index.evidence_by_facet,d,o);
    const key=contradictionKey(t);if(key)add(index.contradiction_groups,key,o);if(o.curriculum_node_id&&!index.observed_nodes.has(o.curriculum_node_id))index.observed_nodes.set(o.curriculum_node_id,o);
    index.evidence_count++;index.revision++;return o;
  };
  index.addUnassessed=raw=>{const o=frozenCopy(raw);add(index.observations_by_appointment,o.appointment_index,o);index.revision++;return o;};
  index.addExposure=raw=>{const e=JSON.parse(JSON.stringify(raw)),d=e.descriptor||e.p6_exposure_descriptor;index.exposures.push(e);exposureRows.add(e);add(index.exposures_by_context,contextKey(d),e);facets(index.exposures_by_facet,d,e);index.exposure_count++;index.revision++;return e;};
  index.touchExposure=e=>{if(!exposureRows.has(e))throw Error('EXPOSURE_NOT_OWNED_BY_INDEX');const d=e.descriptor||e.p6_exposure_descriptor,lists=[index.exposures_by_context.get(contextKey(d))];
    for(const [h,values]of Object.entries(d?.gesture_facets||{}))for(const f of new Set(values))lists.push(index.exposures_by_facet.get(h+'|'+f));for(const row of lists)if(row)index.row_versions.set(row,(index.row_versions.get(row)||0)+1);index.revision++;};
  TRUSTED_INDEXES.add(index);return index;
}

export function isScoredObservation(o){return !o?.learner_feedback||o.learner_feedback.assessment==='assessed';}

export function compatibleContradiction(target,evidence,context,targetFor,after=-Infinity){
  if(!target?.p5_spec)return null;
  const demand=target.p5_spec,support=supportContract(target).identity,rows=[];
  for(const o of evidence||[]){
    if(at(o)<after||!isScoredObservation(o))continue;
    const owner=targetFor(o.target_id||o.task_id),s=owner?.p5_spec;
    if(!s||supportContract(owner).identity!==support||!cap.exactMotor(s,demand)||!cap.exactRhythm(s,demand)||
      cap.rateFor(s)>cap.rateFor(demand)+1e-9||s.sustain_seconds>demand.sustain_seconds+1e-9)continue;
    const checked=checkedProof(owner,o,context);if(checked.valid&&!checked.passed)rows.push(o);
  }
  return rows.sort((a,b)=>at(b)-at(a)||String(a.observation_id).localeCompare(String(b.observation_id)))[0]||null;
}

export function supportContract(target){
  if(SUPPORT_CACHE.has(target))return SUPPORT_CACHE.get(target);
  const events=target.generated_music?.events;
  if(!Array.isArray(events))return {identity:'UNKNOWN_SOURCE_SUPPORT:'+target.signature,status:'SOURCE_SCORE_REQUIRED',authored_click:null,model_notes_during_control:false};
  const backing=events.filter(e=>e.role==='BACKING'),types=uniq(backing.map(e=>[e.part_id,e.kind,e.sound||'',e.dynamic||'',e.articulation||''].join('|'))).sort();
  const click=backing.some(e=>e.part_id==='CLICK'&&e.kind==='percussion');
  const contract=Object.freeze({identity:cap.hash({types}),status:backing.length?'WITH_AUTHORED_BACKING':'NO_AUTHORED_BACKING',authored_click:click,authored_backing_types:Object.freeze(types),model_notes_during_control:false,not_a_claim_of_performance_without_pulse:click});SUPPORT_CACHE.set(target,contract);return contract;
}

export function exposureDescriptor(block,{kind='ANSWER_DISCLOSURE',hand=null,phase=null}={}){
  const t=block.source_object||block,s=t.p5_spec||t.generation_spec;

  if(!s){const exact=responsePhaseExposure(t,phase||(block.source_object?block.phase:null),kind);
    if(exact)return exact;
    if(kind==='NEUTRAL_PARAMETERS')return {schema:'P6_EXPOSURE_DESCRIPTOR_V1',kind,source_target_id:t.target_id||t.task_id,scope_ids:[],answer_scope_ids:[],emission_is_not_audition:true,performance_credit:false};
    return {schema:'P6_EXPOSURE_DESCRIPTOR_V1',kind:'LEGACY_CONSERVATIVE',source_target_id:t.target_id||t.task_id,scope_ids:t.exposure_scope_ids||[],answer_scope_ids:t.answer_scope_ids||[]};}
  if(!['ANSWER_DISCLOSURE','MOTOR_ATTEMPT','NEUTRAL_PARAMETERS'].includes(kind))throw Error('INVALID_EXPOSURE_KIND');
  const selected=hand?[hand]:hands(s);if(selected.some(h=>!hands(s).includes(h)))throw Error('EXPOSURE_HAND_NOT_IN_SCORE');
  const facets=t.generated_music?.motor_facets||s.motor_facets||{};
  const gesture_facets=Object.fromEntries(selected.map(h=>[h,uniq(Object.values(facets[h]||{}).flat().filter(x=>typeof x==='string'))]));
  return {schema:'P6_EXPOSURE_DESCRIPTOR_V1',kind,mode_id:s.mode_id,tonic_pc:s.tonic_pc,hands:selected,gesture_facets,
    answer_facets:kind==='NEUTRAL_PARAMETERS'?[]:selected.map(h=>'p6:gesture-answer:'+cap.hash({mode:s.mode_id,key:s.tonic_pc,hand:h,facets:gesture_facets[h]})),
    source_signature:t.signature,source_target_id:t.target_id||t.task_id,phase:phase||block.phase||null,
    emission_is_not_audition:true,performance_credit:false};
}

export function exposureImpact(exposure,targetDescriptor){
  const d=exposure.descriptor||exposure.p6_exposure_descriptor||exposure;
  if(d.kind==='NEUTRAL_PARAMETERS')return {affects_cold:false,reason:'PARAMETERS_DO_NOT_REVEAL_THE_RESPONSE',hands:[],affected_facets:[]};
  if(!d.gesture_facets||!targetDescriptor.gesture_facets){
    const scopes=exposure.scope_ids||d.scope_ids||[],targetScopes=targetDescriptor.scope_ids||[];
    return {affects_cold:intersects(scopes,targetScopes),reason:'LEGACY_SCOPES_PRESERVED_CONSERVATIVELY',hands:[],affected_facets:[]};
  }
  const common=(d.hands||[]).filter(h=>(targetDescriptor.hands||[]).includes(h));
  const affected=common.flatMap(h=>(d.gesture_facets[h]||[]).filter(f=>(targetDescriptor.gesture_facets[h]||[]).includes(f)).map(f=>({hand:h,facet:f})));
  const sameFormula=d.mode_id===targetDescriptor.mode_id&&d.tonic_pc===targetDescriptor.tonic_pc;
  return {affects_cold:sameFormula&&affected.length>0,partial_motor_reexposure:!sameFormula&&affected.length>0,
    formula_answer_disclosed:sameFormula&&d.kind==='ANSWER_DISCLOSURE',
    reason:affected.length?(sameFormula?'ACTUAL_RESPONSE_FACETS_REEXPOSED':'SHARED_MOTOR_FACETS_WITHOUT_FORMULA_IDENTITY'):common.length?'DISJOINT_SCORED_GESTURE':'OTHER_HAND_OUTSIDE_RESPONSE',hands:common,affected_facets:affected,
    partial_certificate_supported:false,whole_response_reexposure_inferred:!sameFormula?false:undefined};
}

export function validateContext(context){
  if(!Number.isFinite(context?.now_utc_ms)||!Number.isInteger(context?.appointment_index)||context.appointment_index<1)throw Error('ACTUAL_CLOCK_AND_APPOINTMENT_REQUIRED');
  return context;
}

export function indexState(state,targetFor){
  let index=trusted(state)?state.proof_index:null;
  if(!index){index=createProofIndex(targetFor);for(const o of state.evidence||[])index.addEvidence(o);for(const e of state.exposures||[])index.addExposure(e);for(const o of state.unassessed_observations||[])index.addUnassessed(o);}
  const fields=Object.fromEntries(['evidence','exposures','evidence_by_target','evidence_by_appointment','observations_by_appointment','evidence_by_context','exposures_by_context','evidence_by_facet','exposures_by_facet','observed_nodes'].map(k=>[k,index[k]]));
  return {...state,...fields,proof_index:index,_p6_index_validated:true,index_evidence_count:index.evidence_count,index_exposure_count:index.exposure_count};
}

export function contextForTarget(target,state,context,targetFor){
  validateContext(context);context=legacyCore.withP7ColdProfile(context);
  const descriptor={...exposureDescriptor(target,{kind:'MOTOR_ATTEMPT'}),scope_ids:legacyCore.coldScopeIdsForPhase(target,null)};
  const contextKey=descriptor.mode_id+'|'+descriptor.tonic_pc;
  const keys=Object.entries(descriptor.gesture_facets||{}).flatMap(([h,values])=>values.map(f=>h+'|'+f));
  const scopedExposures=trusted(state)?[...new Set([...(state.exposures_by_context.get(contextKey)||[]),...(state.exposures_by_context.get('__LEGACY__')||[]),...keys.flatMap(k=>state.exposures_by_facet.get(k)||[])])]:state.exposures||[];
  const scopedEvidence=trusted(state)?[...new Set([...(state.evidence_by_context.get(contextKey)||[]),...(state.evidence_by_context.get('__LEGACY__')||[]),...keys.flatMap(k=>state.evidence_by_facet.get(k)||[])])]:state.evidence||[];
  const candidates=[...scopedExposures,...(context.exposures||[])];
  for(const o of scopedEvidence){
    if(!Number.isFinite(at(o))||at(o)>context.now_utc_ms)continue;
    const source=targetFor(o.target_id||o.task_id);

    const precise=o.p6_exposure_descriptor||(PRECISE_PROGRAMS.has(o.program_version)&&source?exposureDescriptor(source,{kind:'MOTOR_ATTEMPT',phase:o.phase}):null);
    candidates.push({exposure_id:'obs:'+o.observation_id,observation_id:o.observation_id,at_utc_ms:at(o),appointment_index:o.appointment_index,
      scope_ids:o.exposure_scope_ids||[],answer_scope_ids:o.exposed_answer_scope_ids||[],...(precise?{descriptor:precise}:{})});
  }
  const exposures=[],seen=new Set(),impact=[];
  for(const e of candidates){
    if(!Number.isFinite(e.at_utc_ms)||e.at_utc_ms>context.now_utc_ms||!Number.isInteger(e.appointment_index))continue;
    const key=e.exposure_id||cap.hash(e);if(seen.has(key))continue;seen.add(key);
    const p=exposureImpact(e,descriptor);impact.push({exposure_id:key,observation_id:e.observation_id||null,at_utc_ms:e.at_utc_ms,appointment_index:e.appointment_index,...p});
    if(p.affects_cold){

      const d=e.descriptor||e.p6_exposure_descriptor;
      exposures.push(hasResponseFollowup(target)?{...e,scope_ids:e.scope_ids||d?.scope_ids||[],answer_scope_ids:e.answer_scope_ids||d?.answer_scope_ids||[]}:
        {...e,scope_ids:target.cold_scope_ids||[],answer_scope_ids:e.answer_scope_ids||[]});
    }
  }
  return {...context,exposures,p6_exposure_impacts:impact};
}

export function qualifiedColdReadiness(target,phase,clock,evidence,ctx){
  ctx=legacyCore.withP7ColdProfile(ctx);
  const local=evidence.filter(o=>(o.target_id||o.task_id)===(target.target_id||target.task_id));
  const base=legacyCore.coldReadiness(target,phase,clock,local,ctx),rule=legacyCore.resolveColdRule(phase,clock,ctx);
  if(!rule)return base;
  const now=clock.started_at_utc_ms??clock.now_utc_ms??ctx.now_utc_ms,appointment=clock.appointment_index??ctx.appointment_index;
  const ownObservationId=typeof clock.observation_id==='string'&&clock.observation_id.length?clock.observation_id:null;
  const partial=(ctx.p6_exposure_impacts||[]).filter(p=>p.partial_motor_reexposure&&(!ownObservationId||p.observation_id!==ownObservationId)&&p.at_utc_ms<=now&&(now<p.at_utc_ms+rule.days*DAY||appointment<p.appointment_index+rule.other_appointments+1));
  if(!partial.length)return base;
  return {...base,ready:false,reason:'PARTIAL_MOTOR_REEXPOSURE_REQUIRES_QUALIFIED_RECALL',base_whole_response_readiness:base,partial_exposures:partial,
    earliest_at_utc_ms:Math.max(base.earliest_at_utc_ms||0,...partial.map(p=>p.at_utc_ms+rule.days*DAY)),earliest_appointment_index:Math.max(base.earliest_appointment_index||0,...partial.map(p=>p.appointment_index+rule.other_appointments+1)),
    formula_answer_not_assumed_disclosed:true,whole_response_scope_not_reset:true,partial_retention_certificate_available:false,residual_action:'LOCAL_VARIANT_OR_OTHER_USEFUL_WORK_AVAILABLE; WHOLE_COLD_CERTIFICATE_REMAINS_UNQUALIFIED'};
}

export function proofState(target,node,state,context,targetFor){
  const evidence=state.evidence||[];if(!trusted(state))cap.validateEvidenceIdentity(evidence);
  const ctx=contextForTarget(target,state,context,targetFor),valid=[],rejected=[];
  const local=trusted(state)?state.evidence_by_target.get(target.target_id||target.task_id)||[]:evidence.filter(o=>(o.target_id||o.task_id)===(target.target_id||target.task_id));
  for(const o of local){
    if(!isScoredObservation(o)){rejected.push({observation_id:o.observation_id,reason:'ASSESSMENT_NOT_A_SCORED_PERFORMANCE'});continue;}
    const p=checkedProof(target,o,context);
    const qualification=p.valid&&target.proof_formats[o.phase]?.cold_or_transfer&&o.phase!=='X'?qualifiedColdReadiness(target,o.phase,o,local,ctx):null;
    (p.valid&&(!qualification||qualification.ready)?valid:rejected).push(p.valid&&(!qualification||qualification.ready)?o:{observation_id:o.observation_id,reason:qualification&&!qualification.ready?qualification.reason:p.reason});
  }
  valid.sort((a,b)=>at(a)-at(b)||a.observation_id.localeCompare(b.observation_id));
  const latest=valid.at(-1)||null;
  let consecutive=0;
  for(let i=valid.length-1;i>=0;i--){if(checkedProof(target,valid[i],context).passed)consecutive++;else break;}
  const sameTimeFailure=latest&&valid.some(o=>at(o)===at(latest)&&!checkedProof(target,o,context).passed);
  const successes=valid.filter(o=>checkedProof(target,o,context).passed);
  const lastSuccess=successes.at(-1)||null,lastFailure=valid.filter(o=>!checkedProof(target,o,context).passed).at(-1)||null;
  const freshness=context.work_freshness_days??context.policy?.work_freshness_days??14;
  if(!Number.isFinite(freshness)||freshness<=0||freshness>365)throw Error('EXPLICIT_WORK_FRESHNESS_MUST_BE_0_TO_365_DAYS');
  const passed=!!lastSuccess&&!sameTimeFailure&&(!lastFailure||at(lastSuccess)>at(lastFailure));
  const required=node?.work_successes||1;
  const procedural=target.local_only===true||target.p5_no_retention||node?.role==='POSITION'||node?.role==='DEVELOPMENT'||node?.role==='DIAGNOSTIC';
  const localWitness=procedural?lastSuccess:successes.filter(o=>['A','A_CORRECTIVE'].includes(o.phase)&&(!lastFailure||at(o)>at(lastFailure))).at(-1);
  const localControl=passed&&(procedural?consecutive>=required:!!localWitness);
  const workWitnesses=localControl?(procedural?valid.slice(-required):[localWitness]):[];
  const noAbsence=!Number.isFinite(context.last_long_absence_end_utc_ms)||workWitnesses.length>0&&workWitnesses.every(o=>at(o)>=context.last_long_absence_end_utc_ms);
  const age=workWitnesses.length?Math.max(...workWitnesses.map(o=>(context.now_utc_ms-at(o))/DAY)):Infinity;
  const foundation=target.foundation===true,workCurrent=foundation||age<freshness&&noAbsence;
  const work={ready:localControl&&workCurrent,locally_controlled:localControl,consecutive_successes:consecutive,required_successes:required,
    witness_observation_ids:workWitnesses.map(o=>o.observation_id),
    latest_observation_id:latest?.observation_id||null,last_failure_observation_id:lastFailure?.observation_id||null,
    next_challenge_eligible:localControl&&workCurrent,reason:!passed?'NO_UNCONTRADICTED_LOCAL_SUCCESS':!localControl?'LOCAL_WORK_CONTRACT_NOT_MET':foundation?'COMPLETED_FOUNDATION_NO_RETENTION_CREDIT':!noAbsence?'REPOSITION_AFTER_ABSENCE':age>=freshness?'LOCAL_CONTROL_STALE':'ACTUAL_LOCAL_WORK_CONTRACT',performance_source:'LEARNER_SELF_REPORT_NOT_SENSOR',freshness_policy_days:foundation?null:freshness,freshness_policy_is_design_choice:true,...(foundation?{completion_policy:'UNCONTRADICTED_LOCAL_COMPLETION_ONLY',retention_inferred:false}: {})};
  const scaleEpisodePolicy=!!target.p5_spec&&!target.p5_no_retention&&!target.p5_legacy_reference&&!target.p5_legacy_entry;
  const retained=procedural?{historically_confirmed:false,currency:'none',next_phase:'POSITIONING',witness_observation_ids:[],retention_stage:'NOT_A_RETENTION_TARGET',accepted:[],rejected:[]}:
    legacyCore.stateFor(target,valid,scaleEpisodePolicy?{...ctx,p7_reset_scale_repair_episode_on_full_success:true}:ctx);

  const resolutionIds=new Set([retained.acquisition_observation_id,retained.confirmation_observation_id].filter(Boolean));
  const resolution=procedural?lastSuccess:valid.filter(o=>resolutionIds.has(o.observation_id)).at(-1)||null;
  const contradictionEvidence=trusted(state)&&target.p5_spec?(state.proof_index.contradiction_groups.get(contradictionKey(target))||[]):evidence;
  const currentFailure=target.p5_spec?compatibleContradiction(target,contradictionEvidence,context,targetFor,resolution?at(resolution):-Infinity):
    valid.find(o=>o.observation_id===retained.failure_observation_id)||null;
  const historicalFailureId=retained.failure_observation_id||lastFailure?.observation_id||null;
  const next=retained.next_phase;

  const coldPhase=['R1','R2','MAINTENANCE','RECOVERY_CHECK','DELAYED_RECHECK','RESPONSE_MAINTENANCE'].includes(next);
  const readiness=coldPhase?qualifiedColdReadiness(target,next,context,valid,ctx):{ready:false,reason:'NO_COLD_REQUEST'};
  return {target_id:target.target_id||target.task_id,work,retained,cold_readiness:readiness,latest_observation:latest,last_failure:lastFailure,
    current_failure:currentFailure,current_failure_observation_id:currentFailure?.observation_id||null,historical_failure_observation_id:historicalFailureId,
    local_resolution_observation_id:resolution?.observation_id||null,
    valid_observations:valid,rejected:[...rejected,...(retained.rejected||[])],context:ctx,observation_created:false};
}

export function coverageFromStates(target,records,state,context,targetFor,{local=false}={}){
  if(!target.p5_spec)return {covered:false,reason:'LEGACY_OWNS_COVERAGE'};
  const candidates=[];
  for(const rec of records){
    const source=rec.target;if(!source?.p5_spec||source.p5_no_retention||supportContract(source).identity!==supportContract(target).identity)continue;
    const relation=cap.compareCoverage(source.p5_spec,target.p5_spec);
    if(!relation.motor_covered)continue;
    const ready=local?rec.status.work.ready:rec.status.retained.historically_confirmed&&['current','review_due'].includes(rec.status.retained.currency)&&!rec.status.retained.failure_observation_id;
    if(!ready)continue;
    const success=local?rec.status.valid_observations.filter(o=>rec.status.work.witness_observation_ids.includes(o.observation_id)).at(-1):rec.status.retained.confirmation_observation;
    if(!success)continue;
    const contradiction=compatibleContradiction(target,state.evidence,context,targetFor,at(success));
    if(contradiction)continue;
    candidates.push({covered:relation.compatible,motor_covered:true,rhythm_covered:relation.rhythm_covered,residual:relation.residual,
      source_target_id:source.target_id,witness_observation_ids:local?rec.status.work.witness_observation_ids:rec.status.retained.witness_observation_ids,
      source_observed_at_utc_ms:at(success),kind:local?'LOCAL_COMPATIBLE_WORK':'RETAINED_COMPATIBLE_CAPACITY',observation_created:false,derived_event_count:0});
  }
  candidates.sort((a,b)=>Number(b.covered)-Number(a.covered)||b.source_observed_at_utc_ms-a.source_observed_at_utc_ms);
  return candidates[0]||{covered:false,motor_covered:false,rhythm_covered:false,residual:['NO_UNCONTRADICTED_COMPATIBLE_WITNESS'],observation_created:false,derived_event_count:0};
}
