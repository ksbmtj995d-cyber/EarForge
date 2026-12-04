import {createAdaptiveScheduler,generateScale,legacyCore,capability as cap} from '../portable/piano_runtime.mjs';
import {buildCourseGraph,COURSE_VERSION,REVIEW_HORIZONS} from './course_graph.mjs';
import {proofState,contextForTarget,exposureDescriptor,exposureImpact,coverageFromStates,validateContext,indexState,isTrustedProofState,qualifiedColdReadiness,supportContract,compatibleContradiction,isScoredObservation,DAY} from './proof_state.mjs';
import {sessionBlockFromScale,sessionBlockFromLegacy} from './session_blocks.mjs';
import {rankCandidates,recentHistory} from './service_policy.mjs';
import {withResponseFollowups,isDerivedResponsePhase} from './legacy_response_followup.mjs';
import {annotateCandidates,sessionObjective,competenceBoard} from './competency_plan.mjs';
import {foundationTarget,isFoundationTarget,foundationBlock} from './foundation_path.mjs';
export {buildCourseGraph,COURSE_VERSION,REVIEW_HORIZONS,exposureDescriptor,exposureImpact,sessionBlockFromScale,sessionBlockFromLegacy};
const copy=x=>JSON.parse(JSON.stringify(x));
const at=o=>o.ended_at_utc_ms??o.observed_at_utc_ms;
const practicalBpm=x=>Math.round(x*10)/10;
const COLD=new Set(['R1','R2','MAINTENANCE','RECOVERY_CHECK','DELAYED_RECHECK','RESPONSE_MAINTENANCE','X']);
const EMPTY_BANK=()=>({targets:[],entry_tasks:[],visits:[],entry_visits:[],target_order:[],profile_target_ids:[],tempo_routes:[],degree_gates:{}});

export function createCurriculum({declaration=null,goals={},legacyBundle=null,legacyScheduler=null,music=generateScale,options={}}={}){
  const hasLegacy=!!legacyScheduler||!!legacyBundle;
  const scheduler=legacyScheduler||createAdaptiveScheduler(legacyBundle?withResponseFollowups(legacyBundle):EMPTY_BANK(),legacyCore,{generateScale:music});
  const graph=buildCourseGraph({declaration,goals,legacyTargets:hasLegacy?scheduler.targets:[],legacyEntries:hasLegacy?scheduler.entries:[]}),byNode=new Map(graph.nodes.map(n=>[n.node_id,n])),nodeTargets=new Map(),dynamic=new Map();
  const allTargets=()=>scheduler.registry||new Map(scheduler.targets.map(t=>[t.target_id,t]));
  const motorKeys=new WeakMap(),motorGroups=new Map(),registeredTargets=new Map();
  const motorKey=t=>{if(!t.p5_spec)return null;if(!motorKeys.has(t))motorKeys.set(t,cap.stable({motor:cap.motorIdentity(t.p5_spec),support:supportContract(t).identity}));return motorKeys.get(t);};
  function refreshMotorGroups(){
    const registry=allTargets();
    for(const [id,prior]of registeredTargets)if(registry.get(id)!==prior){const key=motorKey(prior),group=motorGroups.get(key);group?.delete(id);if(group?.size===0)motorGroups.delete(key);registeredTargets.delete(id);}
    for(const [id,t]of registry)if(!registeredTargets.has(id)){registeredTargets.set(id,t);const key=motorKey(t);if(key!==null){if(!motorGroups.has(key))motorGroups.set(key,new Map());motorGroups.get(key).set(id,t);}}
  }
  for(const n of graph.nodes){
    if(n.role==='FOUNDATION')nodeTargets.set(n.node_id,foundationTarget(n.foundation_id));
    else if(n.spec){music(n.spec);nodeTargets.set(n.node_id,scheduler.makeTarget(n.spec));}
    else if(n.legacy_target_id)nodeTargets.set(n.node_id,scheduler.targetFor(n.legacy_target_id));
  }
  function targetFor(id){return isFoundationTarget(id)?foundationTarget(id):scheduler.targetFor(id)||scheduler.entries?.find(e=>e.task_id===id)||null;}
  function targetForNode(id){if(!byNode.has(id)&&!dynamic.has(id))throw Error('UNKNOWN_CURRICULUM_NODE:'+id);return nodeTargets.get(id)||dynamic.get(id)?.target||null;}
  function registerRestoredNode({node_id,target_id=null,generation_spec=null,phase=null}={}){
    if(typeof node_id!=='string'||!node_id||node_id.length>2048)throw Error('RESTORED_CURRICULUM_NODE_ID_REQUIRED');
    let target=target_id?targetFor(target_id):null;
    if(!target&&generation_spec)target=scheduler.makeTarget(generation_spec);
    if(!target)return {registered:false,reason:'RESTORED_EXACT_TARGET_REQUIRED',node_id};
    const actualId=target.target_id||target.task_id;
    if(target_id&&actualId!==target_id)throw Error('RESTORED_TARGET_IDENTITY_MISMATCH');
    if(generation_spec&&scheduler.makeTarget(generation_spec).target_id!==actualId)throw Error('RESTORED_TARGET_IDENTITY_MISMATCH');
    const direct=byNode.get(node_id);

    if(direct?.role==='LEGACY')return {registered:false,reason:'LEGACY_VISIT_NOT_A_DYNAMIC_SCALE_NODE',node_id,target_id:actualId};
    if(direct){if(targetForNode(node_id)?.target_id!==target.target_id)throw Error('RESTORED_NODE_TARGET_BINDING_MISMATCH');return {registered:true,existing:true,node_id,target_id:target.target_id};}
    const parent=graph.nodes.find(n=>node_id.startsWith(n.node_id+':'));
    if(!parent)return {registered:false,reason:'NOT_CURRENT_GRAPH',node_id,target_id:target.target_id};
    const suffix=node_id.slice(parent.node_id.length+1),development=suffix.startsWith('approach-');
    if(!development&&!['direct-position-','repair-after-','residual-','chosen-capacity-','retained-source-'].some(prefix=>suffix.startsWith(prefix)))return {registered:false,reason:'UNKNOWN_DYNAMIC_NODE_CONTRACT',node_id,target_id:target.target_id};
    const selectedPhase=phase||(target.p5_no_retention?'POSITIONING':'A');
    if(!target.proof_formats?.[selectedPhase])throw Error('RESTORED_PHASE_NOT_OWNED');
    if(development&&(selectedPhase!=='POSITIONING'||!target.p5_no_retention))throw Error('RESTORED_DEVELOPMENT_MUST_BE_WORK_PROBE');
    const n={...parent,node_id,role:development?'DEVELOPMENT':suffix.startsWith('retained-source-')?'MAINTENANCE_SOURCE':selectedPhase==='POSITIONING'?'DIAGNOSTIC':'REPAIR',
      local_phase:selectedPhase,work_successes:development?graph.policy_choices.development_successes_required:1,
      spec:target.generation_spec,retention_required:selectedPhase!=='POSITIONING',parent_node_id:parent.node_id,requires:[],
      restored_contract_from:'PERSISTENT_NODE_ID_AND_EXACT_GENERATED_TARGET'};
    const old=dynamic.get(node_id);if(old&&old.target.target_id!==target.target_id)throw Error('RESTORED_DYNAMIC_TARGET_CONFLICT');
    dynamic.set(node_id,{node:n,target});nodeTargets.set(node_id,target);
    return {registered:true,node_id,target_id:target.target_id,role:n.role,work_successes:n.work_successes};
  }
  function restoreObservedNodes(state){
    const observed=isTrustedProofState(state)?state.observed_nodes.values():state.evidence||[];
    for(const o of observed){if(!o.curriculum_node_id||byNode.has(o.curriculum_node_id)||dynamic.has(o.curriculum_node_id))continue;
      registerRestoredNode({node_id:o.curriculum_node_id,target_id:o.target_id||o.task_id,phase:o.phase});}
  }
  function currentReadiness(state,context){
    if(['ready','fatigued','tension'].includes(context.learner_readiness))return {readiness:context.learner_readiness,source:'EXPLICIT_CURRENT_CONTEXT',observation_id:null};
    const candidates=isTrustedProofState(state)?state.observations_by_appointment.get(context.appointment_index)||[]:[...(state.evidence||[]),...(state.unassessed_observations||[])];
    const rows=candidates.filter(o=>o.appointment_index===context.appointment_index&&
      ['ready','fatigued','tension'].includes(o.learner_feedback?.readiness)&&Number.isFinite(at(o))&&at(o)<=context.now_utc_ms)
      .sort((a,b)=>at(a)-at(b)||String(a.observation_id).localeCompare(String(b.observation_id)));
    const latest=rows.at(-1);return {readiness:latest?.learner_feedback.readiness||'unreported',source:latest?'RECENT_EXPLICIT_LEARNER_FEEDBACK':'NOT_REPORTED',observation_id:latest?.observation_id||null};
  }
  function stateForNode(node,target,state,context){return proofState(target,node,state,context,targetFor);}

  function planningNeeds(views,records,context){
    const vm=new Map(views.map(v=>[v.node_id,v])),rm=new Map(records.filter(r=>r.node).map(r=>[r.node.node_id,r]));
    const targetRecords=new Map();for(const r of records){const id=r.target.target_id||r.target.task_id;if(!targetRecords.has(id)||byNode.has(r.node?.node_id))targetRecords.set(id,r);}
    const explicitId=byNode.has(context.preferred_node_id)?context.preferred_node_id:graph.nodes.find(n=>context.preferred_node_id?.startsWith(n.node_id+':'))?.node_id;
    for(const v of views)v.planning_need={schema:'PIANO_P7_ACTIVE_NEED_V1',explicitly_requested:v.node_id===explicitId,
      retention_required_now:false,local_action_required:false,owned_acquisition_required:false,
      retention_reason_ids:[],work_consumer_node_ids:[],retained_consumer_node_ids:[],
      automatic_recall_active:false,recall_owner_target_id:null,recall_owner_node_id:null,
      recall_mode:'NO_ACTIVE_RECALL_OBLIGATION',proof_state_changed:false};

    for(const id of graph.bounded_mastery_node_ids)if(vm.has(id))vm.get(id).planning_need.retention_required_now=true;
    if(explicitId&&byNode.get(explicitId).retention_required)vm.get(explicitId).planning_need.retention_required_now=true;
    const visited=new Set(),add=(list,value)=>{if(value&&!list.includes(value))list.push(value);};
    function demand(id,kind,consumer,reason){
      const v=vm.get(id),n=byNode.get(id),rec=rm.get(id);if(!v||!n)return;
      const need=v.planning_need,retention=kind==='RETAINED';
      if(retention){need.retention_required_now=true;add(need.retention_reason_ids,reason);add(need.retained_consumer_node_ids,consumer);}
      else add(need.work_consumer_node_ids,consumer);
      const visit=id+'|'+kind;if(visited.has(visit))return;visited.add(visit);
      if(!rec||n.role==='LEGACY')return;
      const st=rec.status,cov=v.retained_coverage,ownId=rec.target.target_id;
      if(!retention&&need.retention_required_now&&st.retained.acquired&&COLD.has(st.retained.next_phase)&&!v.current_failure_observation_id)return;

      const ownRequested=need.explicitly_requested&&cov?.source_target_id&&cov.source_target_id!==ownId;
      if(retention){
        if(cov?.usable_for_entry&&!ownRequested)return;
        if(st.retained.acquired&&COLD.has(st.retained.next_phase)&&!v.current_failure_observation_id)return;
        need.owned_acquisition_required=!st.retained.acquired;
        need.local_action_required=!v.work.ready||need.owned_acquisition_required||!!v.current_failure_observation_id;
      }else need.local_action_required||=!v.work.ready;
      if(!need.local_action_required||v.entry_ready)return;
      if(need.explicitly_requested&&context.direct_positioning===true)return;
      for(const gate of n.requires){
        const prerequisite=vm.get(gate.node_id),ready=gate.kind==='RETAINED'?prerequisite?.retained_coverage?.usable_for_entry:prerequisite?.work.ready;
        if(gate.kind==='RETAINED'||!ready)demand(gate.node_id,gate.kind,id,gate.kind==='RETAINED'?'ACTIVE_RETAINED_GATE':'ACTIVE_WORK_GATE');
      }
    }
    for(const id of graph.bounded_mastery_node_ids)demand(id,'RETAINED',null,'SELECTED_TERMINAL_GOAL');
    if(explicitId){const n=byNode.get(explicitId);demand(explicitId,n.retention_required?'RETAINED':'WORK',null,context.direct_positioning?'EXPLICIT_DIRECT_POSITIONING':'EXPLICIT_REQUEST');}
    const owners=new Map();
    for(const v of views){
      const need=v.planning_need,rec=rm.get(v.node_id);if(!need.retention_required_now||!rec)continue;
      const cov=v.retained_coverage,sourceId=cov?.maintenance_target_id||cov?.source_target_id,source=targetRecords.get(sourceId);
      const canDelegate=!need.explicitly_requested&&cov?.usable_for_entry&&sourceId!==v.target_id&&source?.target.p5_spec&&
        cap.compareCoverage(source.target.p5_spec,rec.target.p5_spec).compatible&&supportContract(source.target).identity===supportContract(rec.target).identity&&
        source.status.retained.historically_confirmed&&!source.status.current_failure_observation_id;
      const owner=canDelegate?source:rec,ownerId=owner.target.target_id||owner.target.task_id;
      need.recall_owner_target_id=ownerId;need.recall_owner_node_id=owner.node?.node_id||null;
      need.recall_mode=canDelegate?'SHARED_RETAINED_WITNESS':'OWNED_CONTRACT';
      need.automatic_recall_active=!canDelegate;
      const coveredCurrent=cov?.usable_for_entry&&(cov.currency||v.retained.currency)==='current'&&
        !(need.explicitly_requested&&cov.source_target_id&&cov.source_target_id!==v.target_id);
      let row=owners.get(ownerId);
      if(!row){row={record:owner,requested_by_node_ids:[],covered_current_for_all_requests:true};owners.set(ownerId,row);}
      add(row.requested_by_node_ids,v.node_id);row.covered_current_for_all_requests&&=!!coveredCurrent;
    }

    for(const row of owners.values()){
      const n=vm.get(row.record.node?.node_id);
      if(n&&row.record.status.retained.historically_confirmed&&row.requested_by_node_ids.some(id=>id!==n.node_id)){
        n.planning_need.automatic_recall_active=true;n.planning_need.retention_required_now=true;
        n.planning_need.recall_owner_target_id??=row.record.target.target_id||row.record.target.task_id;n.planning_need.recall_owner_node_id??=n.node_id;
        if(n.planning_need.recall_mode==='NO_ACTIVE_RECALL_OBLIGATION')n.planning_need.recall_mode='ACTUAL_RETAINED_SOURCE';
        add(n.planning_need.retention_reason_ids,'ACTUAL_RETAINED_SOURCE_STILL_SERVING_A_NEED');}
    }
    const obligations=[...owners.values()].map(({record:r,requested_by_node_ids,covered_current_for_all_requests})=>({
      target_id:r.target.target_id||r.target.task_id,node_id:r.node?.node_id||requested_by_node_ids[0],requested_by_node_ids:[...requested_by_node_ids],
      phase:r.status.retained.next_phase,active:COLD.has(r.status.retained.next_phase)&&!covered_current_for_all_requests&&!r.status.current_failure_observation_id,
      cold_readiness:r.status.cold_readiness,current_failure_observation_id:r.status.current_failure_observation_id,
      compatible_source_is_not_a_new_observation:true}));
    return {owners,obligations};
  }
  function project(state={},context){
    validateContext(context);context=legacyCore.withP7ColdProfile({work_freshness_days:options.work_freshness_days??graph.policy_choices.local_freshness_days,...context});state=indexState(state,targetFor);restoreObservedNodes(state);refreshMotorGroups();
    const records=[],statuses=new Map();
    for(const n of [...graph.nodes,...[...dynamic.values()].map(x=>x.node)]){
      const t=targetForNode(n.node_id);if(!t)continue;
      if(!statuses.has(t.target_id||t.task_id))statuses.set(t.target_id||t.task_id,stateForNode(n,t,state,context));
      records.push({node:n,target:t,status:statuses.get(t.target_id||t.task_id)});
    }

    for(const t of allTargets().values())if(t.p5_spec&&!statuses.has(t.target_id)&&state.evidence_by_target.has(t.target_id)){
      const st=proofState(t,null,state,context,targetFor);statuses.set(t.target_id,st);records.push({node:null,target:t,status:st});
    }
    const customCore={...legacyCore,stateFor(t){if(!statuses.has(t.target_id))statuses.set(t.target_id,proofState(t,null,state,context,targetFor));return statuses.get(t.target_id).retained;},coldReadiness(t,phase,c,e){return qualifiedColdReadiness(t,phase,c,e,contextForTarget(t,state,context,targetFor));}};
    const views=[];
    for(const n of graph.nodes){
      const t=targetForNode(n.node_id);if(!t){views.push({node_id:n.node_id,role:n.role,strand:n.strand,status:'NEEDS_LEGACY_RESOURCES',work:{ready:false},retained:{historically_confirmed:false,currency:'none'},required:n.retention_required});continue;}
      const st=statuses.get(t.target_id||t.task_id),localCoverage=t.p5_spec?coverageFromStates(t,records,state,context,targetFor,{local:true}):{covered:false};
      const relatedRegistry=t.p5_spec?motorGroups.get(motorKey(t))||new Map():null;
      const relatedEvidence=relatedRegistry?[...relatedRegistry.keys()].flatMap(id=>state.evidence_by_target.get(id)||[]).filter(isScoredObservation):[];
      const retainedCoverage=t.p5_spec&&!t.p5_no_retention?cap.coverage(t,relatedEvidence,context,relatedRegistry,customCore):{usable_for_entry:st.retained.historically_confirmed&&['current','review_due'].includes(st.retained.currency),status:'direct',witness_observation_ids:st.retained.witness_observation_ids};
      const compatibleResolution=localCoverage.covered||retainedCoverage.usable_for_entry;
      const currentFailureId=compatibleResolution?null:st.current_failure_observation_id;
      const workReady=!currentFailureId&&(st.work.ready||compatibleResolution);
      views.push({node_id:n.node_id,target_id:t.target_id||t.task_id,role:n.role,strand:n.strand,status:retainedCoverage.usable_for_entry?'RETAINED_WITHIN_BOUND':currentFailureId?'NEEDS_REPAIR':workReady?'WORK_READY_RETENTION_SEPARATE':st.valid_observations.length?'IN_PROGRESS':'NOT_OBSERVED',
        work:{...st.work,ready:workReady,next_challenge_eligible:workReady,coverage:localCoverage},retained:st.retained,retained_coverage:retainedCoverage,cold_readiness:st.cold_readiness,
        required:n.retention_required,latest_observation_id:st.latest_observation?.observation_id||null,failure_observation_id:st.retained.failure_observation_id||st.work.last_failure_observation_id,
        current_failure_observation_id:currentFailureId,historical_failure_observation_id:st.historical_failure_observation_id,
        local_resolution_observation_id:st.local_resolution_observation_id,rejected:st.rejected});
    }
    const vm=new Map(views.map(v=>[v.node_id,v]));
    for(const v of views){const n=byNode.get(v.node_id);v.prerequisites=n.requires.map(r=>({node_id:r.node_id,kind:r.kind,ready:r.kind==='RETAINED'?vm.get(r.node_id)?.retained_coverage?.usable_for_entry===true:vm.get(r.node_id)?.work.ready===true}));
      const target=targetForNode(n.node_id),direct=target?.p5_spec?records.find(r=>r.target.p5_no_retention&&r.status.work.ready&&cap.exactMotor(r.target.p5_spec,target.p5_spec)&&cap.exactRhythm(r.target.p5_spec,target.p5_spec)&&supportContract(r.target).identity===supportContract(target).identity&&cap.rateFor(r.target.p5_spec)>=cap.rateFor(target.p5_spec)):null;
      v.direct_positioning_witness_ids=direct?.status.work.witness_observation_ids||[];v.entry_ready=v.prerequisites.every(p=>p.ready)||!!direct;}
    const needs=planningNeeds(views,records,context),required=graph.bounded_mastery_node_ids.map(id=>vm.get(id)),achieved=required.every(v=>v?.retained_coverage?.usable_for_entry===true);
    return {schema:'PIANO_P6_PROJECTION_V1',version:COURSE_VERSION,now_utc_ms:context.now_utc_ms,appointment_index:context.appointment_index,nodes:views,
      work_ready_node_ids:views.filter(v=>v.work.ready).map(v=>v.node_id),retained_node_ids:views.filter(v=>v.retained_coverage?.usable_for_entry).map(v=>v.node_id),
      bounded_mastery:{achieved,required_node_ids:[...graph.bounded_mastery_node_ids],outstanding_node_ids:required.filter(v=>!v?.retained_coverage?.usable_for_entry).map(v=>v?.node_id),scope:graph.mastery_definition,human_general_mastery_claimed:false},
      active_recall_obligations:needs.obligations,cold_policy_profile:context.p7_cold_profile,
      no_promotion_by_session_count:true,observations_created:0,_records:records,_statuses:statuses,_indexed_state:state,_recall_owners:needs.owners};
  }
  function decorate(block,node,reason,extra={}){
    const n=typeof node==='string'?byNode.get(node)||dynamic.get(node)?.node:node;
    const t=block.source_object;
    return {...block,curriculum_node_id:n.node_id,curriculum_label:n.label_fr,curriculum_role:n.role,curriculum_strand:n.strand,selection_strand:n.strand,
      curriculum_order:graph.nodes.findIndex(x=>x.node_id===n.node_id),reason:reason||block.reason,
      p6_exposure_descriptor:exposureDescriptor(block,{kind:'MOTOR_ATTEMPT'}),support_contract:supportContract(t),
      curriculum_transitions:[{on:'VALID_LOCAL_PASS',action:'RECOMPUTE_WORK_FRONTIER',maximum_reaction_delay:'BEFORE_NEXT_BLOCK',evidence_required:'ACTUAL_ACCEPTED_OBSERVATION',retention_inferred:false},{on:'VALID_FAILURE',action:'BOUNDED_DIAGNOSTIC_OR_ONE_AXIS_REDUCTION',maximum_reaction_delay:'BEFORE_NEXT_BLOCK',cause_not_inferred_from_global_result:true},{on:'AID_OR_INTERRUPTION',action:'PRESERVE_EXPOSURE_AND_RESUME_OR_RESTART_A_NEW_TRIAL',success_credit:false},{on:'NO_COMPLETE_BUDGET',action:'DEFER_WITH_VISIBLE_DEBT',success_credit:false}],
      tempo_semantics:t?.p5_spec?cap.tempoMetrics(t.p5_spec):{beat_unit:t?.beat_unit,pulse_quarters:t?.pulse_quarters,bpm:t?.bpm,policy:'INHERITED_MUSICAL_CONTRACT_TEMPO_NOT_AUTOMATICALLY_REAUTHORED'},...extra};
  }
  function blockFor(nodeId,{phase=null,state={},context={}}={}){
    context=legacyCore.withP7ColdProfile(context);
    const n=byNode.get(nodeId)||dynamic.get(nodeId)?.node;if(!n)throw Error('UNKNOWN_CURRICULUM_NODE');
    const t=targetForNode(nodeId);if(!t)throw Error('NEEDS_LEGACY_RESOURCES');
    if(n.role==='FOUNDATION'){
      if(phase&&phase!=='POSITIONING')throw Error('FOUNDATION_PHASE_NOT_OWNED');
      return decorate(foundationBlock(n.foundation_id),n,'EXPLICIT_FOUNDATION_PREREQUISITES');
    }
    if(n.role==='LEGACY'){
      if(!hasLegacy)throw Error('NEEDS_LEGACY_RESOURCES');
      const built=scheduler.buildCandidates(state,{...context,candidate_root_target_ids:[t.target_id]}),b=built.candidates.find(b=>b.task_id===t.target_id&&(!phase||b.phase===phase));
      if(!b)throw Error('LEGACY_PREREQUISITE_OR_COLD_WINDOW_NOT_READY');return decorate(b,n,'OWNED_LEGACY_CONTRACT');
    }
    const p=phase||n.local_phase||'A';
    const block=scheduler.candidateFromSpec(t.generation_spec,{phase:p,context,familiar_recipe_ids:state.familiar_recipe_ids||[]});
    return decorate(block,n,n.purpose_fr);
  }
  function dynamicBlock(node,spec,phase,state,context,key,reason){
    const direct=key.startsWith('direct-position-');

    const target=scheduler.makeTarget(phase==='POSITIONING'?{...spec,intent:direct?'positioning':'diagnostic',sustain_seconds:0}:spec);
    const node_id=node.node_id+':'+key;registerRestoredNode({node_id,target_id:target.target_id,phase});const n=dynamic.get(node_id).node;
    return decorate(scheduler.candidateFromSpec(target.generation_spec,{phase,context,familiar_recipe_ids:state.familiar_recipe_ids||[]}),n,reason);
  }
  function approach(node,view,state,context,{direct=false}={}){
    const target=targetForNode(node.node_id),demand=target.p5_spec,demandRate=cap.rateFor(demand);
    const readiness=currentReadiness(state,context);
    if(['fatigued','tension'].includes(readiness.readiness))return {blocked:{node_id:node.node_id,reason:'LEARNER_READINESS_REQUIRES_PAUSE_OR_REVIEW',
      learner_readiness:readiness.readiness,readiness_source:readiness.source,readiness_observation_id:readiness.observation_id,automatic_demand_increase_blocked:true,diagnosis_inferred:false}};
    const same=view._records.filter(r=>r.target.p5_spec&&cap.exactMotor(r.target.p5_spec,demand)&&cap.exactRhythm(r.target.p5_spec,demand)&&supportContract(r.target).identity===supportContract(target).identity);
    const sources=same.filter(r=>r.status.work.ready&&cap.rateFor(r.target.p5_spec)<=demandRate+1e-7&&
      !compatibleContradiction(r.target,state.evidence||[],context,targetFor,at(r.status.latest_observation)));
    sources.sort((a,b)=>cap.rateFor(b.target.p5_spec)-cap.rateFor(a.target.p5_spec));
    const base=sources[0];
    if(base&&cap.rateFor(base.target.p5_spec)>=demandRate-1e-7)return {block:blockFor(node.node_id,{state,context}),reason:'ACTUAL_DIRECT_POSITIONING_OR_LOCAL_APPROACH_COMPLETE'};
    const attempts=same.flatMap(r=>r.status.valid_observations.map(o=>({o,target:r.target}))).sort((a,b)=>at(a.o)-at(b.o));
    const lastPassed=attempts.filter(x=>cap.checkedProof(legacyCore,x.target,x.o,context).passed).at(-1);
    const failures=attempts.filter(x=>(!lastPassed||at(x.o)>at(lastPassed.o))&&!cap.checkedProof(legacyCore,x.target,x.o,context).passed);
    if(failures.length>=3)return {blocked:{node_id:node.node_id,reason:'APPROACH_REPAIR_LIMIT',failure_observation_ids:failures.map(x=>x.o.observation_id)}};
    let next=demandRate;
    const requested=context.preferred_node_id===node.node_id?context.requested_attack_rate_per_hand:undefined;
    if(requested!==undefined&&(!Number.isFinite(requested)||requested<30||requested>demandRate))throw Error('REQUESTED_PROBE_RATE_OUTSIDE_TARGET_BOUND');
    const requestObserved=requested!==undefined&&base&&Math.abs(cap.rateFor(base.target.p5_spec)-requested)<1e-7;
    if(requestObserved&&base.target.p5_no_retention)return {block:dynamicBlock(node,{...demand,bpm:demand.bpm*requested/demandRate,intent:'capacity',sustain_seconds:30},'A',state,context,'chosen-capacity-'+cap.hash(requested),'LOCAL_CONTROL_AT_ACTUALLY_POSITIONED_CHOSEN_RATE_NOT_FINAL_GOAL_CREDIT')};
    if(requestObserved&&!base.target.p5_no_retention)direct=false;
    const reported=base?.status.latest_observation?.learner_feedback?.effort||base?.status.latest_observation?.reported_difficulty||'unreported',fraction=graph.policy_choices.approach_fraction_by_reported_difficulty[reported]??graph.policy_choices.approach_fraction_by_reported_difficulty.unreported;
    if(!direct&&base){const current=cap.rateFor(base.target.p5_spec);next=Math.min(demandRate,current+Math.min(options.maximum_probe_increment_per_hand??48,Math.max(options.minimum_probe_increment_per_hand??4,current*fraction)));
      const failedAbove=failures.filter(x=>cap.rateFor(x.target.p5_spec)>current).at(-1);if(failedAbove)next=Math.min(next,current+(cap.rateFor(failedAbove.target.p5_spec)-current)/2);}
    if(requested!==undefined&&!requestObserved)next=requested;
    const probeSpec={...demand,bpm:requested!==undefined&&!requestObserved?demand.bpm*next/demandRate:Math.min(demand.bpm,practicalBpm(demand.bpm*next/demandRate)),intent:'positioning',sustain_seconds:0};
    const b=dynamicBlock(node,probeSpec,'POSITIONING',state,context,(direct?'direct-position-':'approach-')+cap.hash({rate:next,rhythm:demand.subdivision}),direct?'CHOSEN_DIRECT_POSITIONING_ONE_COMPLETE_PROBE_NO_RETENTION_CREDIT':'OBSERVATION_SIZED_DEVELOPMENT_REQUIRES_TWO_IDENTICAL_SUCCESSES');
    b.approach_decision={target_rate_per_hand:demandRate,probe_rate_per_hand:cap.rateFor(b.generation_spec),previous_work_rate_per_hand:base?cap.rateFor(base.target.p5_spec):null,reported_difficulty:reported,fraction_used:direct?null:fraction,direct_choice:direct,required_successes_at_same_setting:direct?1:graph.policy_choices.development_successes_required,old_targets_not_marked_passed:true,automatic_bpm_resolution:.1};
    return {block:b};
  }
  function residualRecall(nodeId,{state={},context}={}){
    context=legacyCore.withP7ColdProfile(context);
    const node=byNode.get(nodeId),target=targetForNode(nodeId);if(!node||!target?.p5_spec)throw Error('SCALE_NODE_REQUIRED_FOR_RESIDUAL_RECALL');
    const st=proofState(target,node,state,context,targetFor),partials=st.cold_readiness.partial_exposures||[];
    if(!partials.length)return {status:'NOT_NEEDED',block:null};
    const touched=new Set(partials.flatMap(p=>p.affected_facets.map(f=>f.hand+'|'+f.facet))),anchor=partials.map(p=>p.exposure_id).sort().join('|'),proposals=[];
    for(const variant of ['turnaround','crossing','start_inside']){
      const spec={...target.p5_spec,variant,direction:variant==='crossing'?'ascending':'up_down',intent:'diagnostic',sustain_seconds:0,seed:'p6-residual:'+anchor};
      const b=dynamicBlock(node,spec,'POSITIONING',state,context,'residual-'+variant+'-'+cap.hash(anchor),'QUALIFIED_LOCAL_RESIDUAL_RECALL_NOT_A_WHOLE_COLD_CERTIFICATE'),d=exposureDescriptor(b,{kind:'MOTOR_ATTEMPT'}),facets=Object.entries(d.gesture_facets).flatMap(([h,x])=>x.map(f=>h+'|'+f)),unexposed=facets.filter(f=>!touched.has(f));
      const seen=(state.evidence||[]).some(o=>o.target_id===b.task_id&&at(o)>=Math.max(...partials.map(p=>p.at_utc_ms)));
      if(unexposed.length&&!seen)proposals.push({...b,learning_need:{risk:.1,uncertainty:.25,unlock:.1,new_facets:unexposed.length/facets.length},residual_recall:{observed_common_facets:touched.size,unexposed_variant_facets:unexposed.length,total_variant_facets:facets.length,whole_cold_certificate:false,formula_answer_not_assumed_disclosed:true,source_exposure_ids:partials.map(p=>p.exposure_id)}});
    }
    proposals.sort((a,b)=>b.residual_recall.unexposed_variant_facets/b.clocks.practice_seconds-a.residual_recall.unexposed_variant_facets/a.clocks.practice_seconds);
    return {status:proposals.length?'OPTIONAL_LOCAL_RESIDUAL_AVAILABLE':'NO_UNSEEN_RESIDUAL_VARIANT',block:proposals[0]||null,whole_cold_certificate:false};
  }
  function repair(node,rec,state,context){
    const t=rec.target,st=rec.status,fail=st.last_failure;
    if(!fail)return null;
    const completePhase=o=>node.role==='POSITION'?o.phase==='POSITIONING':['A','A_CORRECTIVE','R1','R2','MAINTENANCE','RECOVERY_CHECK'].includes(o.phase);
    const resolution=st.valid_observations.filter(o=>completePhase(o)&&cap.checkedProof(legacyCore,t,o,context).passed).at(-1);
    const episode=st.valid_observations.filter(o=>!resolution||at(o)>at(resolution)),failed=episode.filter(o=>!cap.checkedProof(legacyCore,t,o,context).passed),
      correctives=episode.filter(o=>o.phase==='A_CORRECTIVE').length;
    const episodeDescriptor={anchor_observation_id:resolution?.observation_id||null,current_failure_count:failed.length,current_corrective_count:correctives,
      historical_failure_count:st.valid_observations.filter(o=>!cap.checkedProof(legacyCore,t,o,context).passed).length,retention_credit:false};
    if(correctives>=2||failed.length>=3)return {blocked:{node_id:node.node_id,target_id:t.target_id,reason:'BOUNDED_REPAIR_REQUIRES_LOCAL_REVIEW',attempts:failed.length,repair_episode:episodeDescriptor,no_false_regression_of_other_nodes:true}};
    const feedback=fail.learner_feedback||null,readiness=currentReadiness(state,context);
    if(['fatigued','tension'].includes(readiness.readiness))return {blocked:{node_id:node.node_id,target_id:t.target_id,reason:'LEARNER_READINESS_REQUIRES_PAUSE_OR_REVIEW',
      learner_readiness:readiness.readiness,readiness_source:readiness.source,readiness_observation_id:readiness.observation_id,diagnosis_inferred:false,repair_episode:episodeDescriptor,performance_credit:false}};
    const suffix='repair-after-'+fail.observation_id;
    if(node.role==='POSITION'){

      const old=t.p5_spec,r=cap.rateFor(old),lower=Math.max(30,r*.80),tempo={bpm:practicalBpm(old.bpm*lower/r),subdivision:old.subdivision};
      const spec=r>30?{...old,...tempo,intent:'positioning',sustain_seconds:0}:{...old,variant:'cell',cell_length:5,direction:'ascending',intent:'diagnostic',sustain_seconds:0};
      const b=dynamicBlock(node,spec,'POSITIONING',state,context,suffix,'ENTRY_CALIBRATION_ONE_AXIS_NO_BEGINNER_ASSUMPTION');
      const rs=proofState(b.source_object,dynamic.get(b.curriculum_node_id).node,state,context,targetFor);
      if(rs.work.ready&&at(rs.latest_observation)>at(fail)){
        const controlled=dynamicBlock(node,{...spec,variant:'full',direction:'up_down',intent:'capacity',sustain_seconds:30},'A',state,context,suffix+'-capacity','CALIBRATED_LOCAL_CAPACITY_NOT_OLD_TARGET_SUCCESS');
        const cs=proofState(controlled.source_object,dynamic.get(controlled.curriculum_node_id).node,state,context,targetFor);
        if(cs.work.ready&&at(cs.latest_observation)>at(fail))return {block:blockFor(node.node_id,{state,context}),calibrated:true,reason:'RECHECK_DECLARED_ENTRY_AFTER_ACTUAL_LOWER_CONTROL_NOT_OLD_TARGET_PASS'};
        return {block:controlled,calibrated:true};
      }
      if(rs.valid_observations.filter(o=>!cap.checkedProof(legacyCore,b.source_object,o,context).passed).length>=2)return {blocked:{node_id:node.node_id,reason:'CALIBRATION_REPAIR_LIMIT',failure_observation_id:fail.observation_id}};
      return {block:b};
    }

    if(correctives>=1||failed.length>=2){
      const lowered={...t.p5_spec,bpm:practicalBpm(t.bpm*.82),intent:'capacity',sustain_seconds:30},low=dynamicBlock(node,lowered,'A',state,context,suffix+'-lower','SECOND_REPAIR_REDUCES_RATE_AFTER_FAILED_WHOLE_RETEST');
      const ls=proofState(low.source_object,dynamic.get(low.curriculum_node_id).node,state,context,targetFor);
      if(ls.work.ready&&at(ls.latest_observation)>at(fail))return {block:decorate(scheduler.candidateFromSpec(t.generation_spec,{phase:'A_CORRECTIVE',context,familiar_recipe_ids:state.familiar_recipe_ids||[]}),node,'SECOND_WHOLE_RETEST_AFTER_ACTUAL_LOWER_RATE_CONTROL')};
      if(ls.valid_observations.filter(o=>at(o)>at(fail)&&!cap.checkedProof(legacyCore,low.source_object,o,context).passed).length>=2)return {blocked:{node_id:node.node_id,reason:'SECOND_REPAIR_LOWER_RATE_LIMIT',failure_observation_id:fail.observation_id}};
      return {block:low};
    }
    const location=feedback?.failure_location||'unknown',facets=Object.values(t.generated_music?.motor_facets||{});
    const localized=location==='crossing'&&facets.some(f=>f.crossings?.length)?'crossing':location==='turnaround'&&facets.some(f=>f.turnaround?.length)?'turnaround':null;
    const variant=localized||'full',direction=localized==='crossing'?'ascending':localized==='turnaround'?'up_down':
      ['ascending','descending'].includes(location)?location:t.p5_spec.direction;
    const spec={...t.p5_spec,variant,direction,cycles:1,intent:'diagnostic',sustain_seconds:0,seed:suffix};
    const probe=dynamicBlock(node,spec,'POSITIONING',state,context,suffix+'-diagnostic-p7-'+cap.hash({variant,direction}),localized?'LEARNER_LOCALIZATION_PROBE_NOT_A_DETECTED_CAUSE':'UNLOCALIZED_WHOLE_PATH_PROBE_NO_CAUSE_INFERRED');
    probe.diagnostic_hypothesis={declared_failure_location:location,failed_rubric_ids:copy(feedback?.failed_rubric_ids||fail.failed_rubric_ids||[]),
      selected_variant:variant,selected_direction:direction,location_supported_by_score:!!localized||['ascending','descending'].includes(location),
      cause_detected:false,notes_error_does_not_imply_crossing:true,repair_episode:episodeDescriptor};
    const ps=proofState(probe.source_object,dynamic.get(probe.curriculum_node_id).node,state,context,targetFor);
    if(!ps.valid_observations.length)return {block:probe};
    if(ps.work.ready&&at(ps.latest_observation)>at(fail)&&correctives<2)return {block:decorate(scheduler.candidateFromSpec(t.generation_spec,{phase:'A_CORRECTIVE',context,familiar_recipe_ids:state.familiar_recipe_ids||[]}),node,'RETEST_WHOLE_CONTRACT_AFTER_LOCAL_PROBE')};
    const lowered={...t.p5_spec,bpm:practicalBpm(t.bpm*.82),intent:'capacity',sustain_seconds:30};
    const low=dynamicBlock(node,lowered,'A',state,context,suffix+'-lower','ONE_AXIS_RATE_REDUCTION_PRESERVES_OTHER_PARAMETERS');
    const ls=proofState(low.source_object,dynamic.get(low.curriculum_node_id).node,state,context,targetFor);
    if(ls.work.ready&&at(ls.latest_observation)>at(fail)&&correctives<2)return {block:decorate(scheduler.candidateFromSpec(t.generation_spec,{phase:'A_CORRECTIVE',context,familiar_recipe_ids:state.familiar_recipe_ids||[]}),node,'RETEST_ORIGINAL_DEMAND_AFTER_LOWER_WORK_NOT_HIGH_RATE_CREDIT')};
    if(ls.valid_observations.filter(o=>!cap.checkedProof(legacyCore,low.source_object,o,context).passed).length>=2)return {blocked:{node_id:node.node_id,reason:'LOWER_REPAIR_LIMIT',failure_observation_id:fail.observation_id}};
    return {block:low};
  }
  function buildCandidates(state={},context){
    context=legacyCore.withP7ColdProfile({work_freshness_days:options.work_freshness_days??graph.policy_choices.local_freshness_days,...context});
    const view=project(state,context),vm=new Map(view.nodes.map(v=>[v.node_id,v])),records=new Map(view._records.filter(r=>r.node).map(r=>[r.node.node_id,r])),candidates=[],deferred=[];state=view._indexed_state;
    const readiness=currentReadiness(state,context);
    if(['fatigued','tension'].includes(readiness.readiness))return {candidates:[],deferred:[{node_id:null,scope:'CURRENT_APPOINTMENT_ALL_AUTOMATIC_WORK',reason:'LEARNER_READINESS_REQUIRES_PAUSE_OR_REVIEW',
      learner_readiness:readiness.readiness,readiness_source:readiness.source,readiness_observation_id:readiness.observation_id,automatic_work_paused:true,diagnosis_inferred:false}],view};
    const foundation=graph.nodes.find(n=>n.role==='FOUNDATION'&&!vm.get(n.node_id)?.work.ready);
    if(foundation){
      const v=vm.get(foundation.node_id),rec=records.get(foundation.node_id),failed=rec.status.valid_observations.filter(o=>!cap.checkedProof(legacyCore,rec.target,o,context).passed),lastPass=rec.status.local_resolution_observation_id;
      const failuresSincePass=(lastPass?failed.filter(o=>at(o)>at(rec.status.valid_observations.find(x=>x.observation_id===lastPass))):failed).filter(o=>o.appointment_index===context.appointment_index);
      if(failuresSincePass.length>=3)return {candidates:[],deferred:[{node_id:foundation.node_id,reason:'FOUNDATION_REPAIR_LIMIT_REQUIRES_LOCAL_REVIEW',failure_observation_ids:failuresSincePass.map(o=>o.observation_id)}],view};
      if(!v.entry_ready)return {candidates:[],deferred:[{node_id:foundation.node_id,reason:'REAL_PREREQUISITE_NOT_YET_READY',prerequisites:v.prerequisites}],view};
      return {candidates:[blockFor(foundation.node_id,{state,context})],deferred,view};
    }
    const appointmentRows=isTrustedProofState(state)?state.evidence_by_appointment.get(context.appointment_index)||[]:state.evidence||[];
    const currentWork=appointmentRows.filter(o=>o.appointment_index===context.appointment_index&&isScoredObservation(o)),newWork=new Set(currentWork.map(o=>o.target_id));
    const developmentTargets=new Set([...dynamic.values()].filter(r=>r.node.role==='DEVELOPMENT').map(r=>r.target.target_id));
    const developed=new Set(currentWork.filter(o=>{
      const target=targetFor(o.target_id||o.task_id);if(!target||o.phase!=='POSITIONING')return false;
      const semanticId=typeof o.curriculum_node_id==='string'&&graph.nodes.some(n=>o.curriculum_node_id.startsWith(n.node_id+':approach-'));
      return (semanticId||developmentTargets.has(target.target_id))&&cap.checkedProof(legacyCore,target,o,context).valid;
    }).map(o=>o.target_id||o.task_id)).size;
    const activeRecallTargets=new Set(view.active_recall_obligations.filter(r=>r.active).map(r=>r.target_id));
    for(const [ownerId,obligation]of view._recall_owners){
      if(!activeRecallTargets.has(ownerId))continue;
      const rec=obligation.record,t=rec.target,st=rec.status,phase=st.retained.next_phase;
      if(rec.node?.role==='LEGACY')continue;
      const ownerNode=rec.node||byNode.get(obligation.requested_by_node_ids[0]);
      if(!t.generation_spec||!ownerNode)continue;
      if(st.cold_readiness.ready){
        const block=rec.node?decorate(scheduler.candidateFromSpec(t.generation_spec,{phase,context,familiar_recipe_ids:state.familiar_recipe_ids||[],witness_refs:st.retained.witness_observation_ids}),ownerNode,'ACTIVE_COLD_OBLIGATION_WITH_ACTUAL_OWNER'):
          dynamicBlock(ownerNode,t.generation_spec,phase,state,context,'retained-source-'+cap.hash(ownerId),'MAINTAIN_ACTUAL_COMPATIBLE_RETAINED_SOURCE');
        candidates.push({...block,recall_serves_node_ids:[...obligation.requested_by_node_ids],actual_recall_owner_target_id:ownerId,
          overdue_days:Math.max(0,(context.now_utc_ms-(st.cold_readiness.earliest_at_utc_ms||context.now_utc_ms))/DAY)});
      }else deferred.push({node_id:ownerNode.node_id,target_id:ownerId,serves_node_ids:[...obligation.requested_by_node_ids],phase,reason:st.cold_readiness.reason,
        earliest_at_utc_ms:st.cold_readiness.earliest_at_utc_ms,earliest_appointment_index:st.cold_readiness.earliest_appointment_index,
        partial_motor_exposures:st.cold_readiness.partial_exposures||[],residual_action:st.cold_readiness.residual_action||null,
        residual_probe_api:byNode.has(rec.node?.node_id)&&st.cold_readiness.partial_exposures?.length?'residualRecall(node_id,{state,context})':null,
        cold_policy_profile:st.cold_readiness.cold_policy_profile||context.p7_cold_profile,does_not_block_other_work:true});
    }
    for(const n of graph.nodes){
      const v=vm.get(n.node_id);if(n.role==='LEGACY'||n.role==='FOUNDATION')continue;
      const rec=records.get(n.node_id),t=rec.target,st=rec.status,need=v.planning_need;

      if(activeRecallTargets.has(t.target_id)&&!v.current_failure_observation_id)continue;
      if(!need.local_action_required)continue;
      const direct=context.preferred_node_id===n.node_id&&context.direct_positioning===true;
      if(direct&&!v.work.ready){const r=approach(n,view,state,context,{direct:true});if(r.block)candidates.push(r.block);if(r.blocked)deferred.push(r.blocked);continue;}
      if(!v.entry_ready){deferred.push({node_id:n.node_id,reason:'REAL_PREREQUISITE_NOT_YET_READY',prerequisites:v.prerequisites});continue;}
      if(v.current_failure_observation_id&&st.last_failure?.observation_id===v.current_failure_observation_id){const r=repair(n,rec,state,context);if(r?.block)candidates.push(r.block);if(r?.blocked)deferred.push(r.blocked);continue;}
      if(v.current_failure_observation_id){candidates.push(decorate(scheduler.candidateFromSpec(t.generation_spec,{phase:n.local_phase||'A',context,familiar_recipe_ids:state.familiar_recipe_ids||[]}),n,'WHOLE_CONTROL_REQUIRED_AFTER_ACTUAL_COMPATIBLE_FAILURE',{contradiction_observation_id:v.current_failure_observation_id,retention_inferred:false}));continue;}
      if(st.retained.acquired&&need.work_consumer_node_ids.length&&!v.work.ready){
        candidates.push({...blockFor(n.node_id,{phase:'A',state,context}),reason:'STALE_WORK_REFRESH_FOR_ACTUAL_UNACQUIRED_CONSUMER',
          work_refresh_for_node_ids:[...need.work_consumer_node_ids],retention_inferred:false});continue;
      }
      if(!v.work.ready){
        if(n.adaptive_approach){
          const r=approach(n,view,state,context);if(r.block){if(developed>=graph.policy_choices.maximum_new_development_nodes_per_appointment&&r.block.phase==='POSITIONING'&&!newWork.has(r.block.task_id))deferred.push({node_id:n.node_id,reason:'NEW_DEVELOPMENT_LIMIT_FOR_THIS_APPOINTMENT',heuristic:true});else candidates.push(r.block);}if(r.blocked)deferred.push(r.blocked);
        }else candidates.push(blockFor(n.node_id,{state,context}));continue;
      }
      if(need.owned_acquisition_required)candidates.push({...blockFor(n.node_id,{phase:'A',state,context}),reason:'OWNED_ACQUISITION_ANCHOR_FOR_ACTIVE_RETENTION_GOAL',retention_inferred:false});
    }
    const openLegacy=graph.nodes.filter(n=>n.role==='LEGACY'&&vm.get(n.node_id)?.entry_ready&&n.legacy_target_id);
    if(hasLegacy&&openLegacy.length){
      const rootIds=openLegacy.map(n=>n.legacy_target_id),wanted=new Set(rootIds),ownership=new Map(openLegacy.map(n=>[n.legacy_target_id,n]));

      const queue=[...wanted];while(queue.length){const target=targetFor(queue.pop());if(!target)continue;const stack=[target.admission?.all||[],Object.values(target.admission?.by_phase||{})];while(stack.length){const x=stack.pop();if(Array.isArray(x)){stack.push(...x);continue;}if(!x||typeof x!=='object')continue;if(x.items)stack.push(x.items);if(x.target_id&&!wanted.has(x.target_id)){wanted.add(x.target_id);queue.push(x.target_id);ownership.set(x.target_id,ownership.get(target.target_id));}}}
      const built=scheduler.buildCandidates({...state,optional_degree_guidance:false},{...context,candidate_root_target_ids:rootIds});
      for(const b of built.candidates){const owner=ownership.get(b.parent_target_id)||ownership.get(b.task_id);if(!owner)continue;candidates.push(decorate(b,owner,b.reason,{legacy_contract_unchanged:true}));}
      deferred.push(...built.blocked.filter(b=>wanted.has(b.target_id)||wanted.has(b.parent_target_id)));
    }
    for(const n of graph.nodes.filter(n=>n.role==='LEGACY'&&!n.legacy_target_id))deferred.push({node_id:n.node_id,reason:'NEEDS_LEGACY_RESOURCES'});
    const unique=new Map();for(const b of candidates){const key=b.task_id+'|'+b.phase;if(!unique.has(key))unique.set(key,b);}
    return {candidates:[...unique.values()],deferred,view};
  }
  function publicView(view){const {_records,_statuses,_indexed_state,_recall_owners,...plain}=view;return plain;}
  function selectNext(state={},context,budget={}){
    const built=buildCandidates(state,context),history=recentHistory(state,context,options),available=budget.available_seconds??null;
    if(available!==null&&(!Number.isFinite(available)||available<0))throw Error('NONNEGATIVE_AVAILABLE_SECONDS_REQUIRED');
    const executionMode=budget.execution_mode??'FIXED_TOTAL_REQUIRED';
    if(!['FIXED_TOTAL_REQUIRED','INTERACTIVE_BOUNDARIES_WITH_UNMEASURED_VOICE'].includes(executionMode))throw Error('UNKNOWN_DELIVERY_BUDGET_MODE');
    const interactive=executionMode==='INTERACTIVE_BOUNDARIES_WITH_UNMEASURED_VOICE';
    const measured=budget.measured_total_seconds_by_delivery||{},fits=[],unfitting=[];
    for(const b of built.candidates){
      const total=measured[b.delivery_key||b.task_id+'|'+b.phase],minimum=b.clocks.non_speech_seconds;
      if(Number.isFinite(total)&&total+1e-7<minimum){unfitting.push({node_id:b.curriculum_node_id,task_id:b.task_id,reason:'MEASURED_TOTAL_BELOW_COMPLETE_NON_SPEECH_MINIMUM',minimum_non_speech_seconds:minimum,measured_total_seconds:total});continue;}

      const unresolved=!Number.isFinite(total),interactiveMinimumFits=interactive&&unresolved&&minimum<=available+1e-7;
      if(available!==null&&(unresolved?!interactiveMinimumFits:total>available)){
        unfitting.push({node_id:b.curriculum_node_id,task_id:b.task_id,reason:unresolved?(interactive?'COMPLETE_NON_SPEECH_MINIMUM_EXCEEDS_REMAINING_BUDGET':'VOICE_AND_RESPONSE_TOTAL_UNRESOLVED'):'INDIVISIBLE_BLOCK_EXCEEDS_TOTAL_BUDGET',
          minimum_non_speech_seconds:minimum,measured_total_seconds:unresolved?null:total});continue;
      }
      if(budget.practice_seconds!==undefined&&b.clocks.practice_seconds>budget.practice_seconds-(budget.practice_used_seconds||0)+1e-7){unfitting.push({node_id:b.curriculum_node_id,task_id:b.task_id,reason:'INDIVISIBLE_PRACTICE_EXCEEDS_BUDGET',minimum_practice_seconds:b.clocks.practice_seconds});continue;}
      fits.push(b);
    }
    const base={view:publicView(built.view),competence_board:competenceBoard(graph,built.view),deferred:[...built.deferred,...unfitting],observations_created:0,replan_after:'ACTUAL_RESULT_EXPOSURE_OR_BUDGET_EVENT'};
    if(!fits.length)return {...base,status:built.view.bounded_mastery.achieved?'COMPLETE':built.candidates.length?'NEEDS_BUDGET':built.deferred.some(d=>/REPAIR_LIMIT|REQUIRES_LOCAL_REVIEW|REQUIRES_PAUSE_OR_REVIEW/.test(d.reason))?'SUSPENDED':'WAITING',block:null,session_block:null,reason:built.candidates.length?'NO_COMPLETE_BOUND_BLOCK_FITS':'NO_CURRENTLY_ELIGIBLE_BLOCK'};
    const baseNodeId=b=>byNode.has(b.curriculum_node_id)?b.curriculum_node_id:graph.nodes.find(n=>b.curriculum_node_id?.startsWith(n.node_id+':'))?.node_id;
    let pool=fits,route={kind:fits.every(b=>b.kind==='FOUNDATION')?'INITIAL_FOUNDATIONS':'AVAILABLE_USEFUL_WORK',requested_goal_node_id:context.preferred_node_id||null,admission_or_budget_bypassed:false};
    const entryTarget=targetForNode(graph.entry_node_id),entryObserved=(state.evidence||[]).some(o=>o.target_id===entryTarget.target_id);
    if(!context.preferred_node_id){
      if(!entryObserved){const entryOnly=fits.filter(b=>b.curriculum_node_id===graph.entry_node_id);if(entryOnly.length){pool=entryOnly;route={...route,kind:'INITIAL_POSITIONING'};}}
      else if(!built.view.nodes.find(v=>v.node_id===graph.local_entry_node_id)?.retained.acquired){
        const firstControl=fits.filter(b=>baseNodeId(b)===graph.local_entry_node_id);
        if(firstControl.length){pool=firstControl;route={...route,kind:'FIRST_WHOLE_LOCAL_CONTROL_AFTER_POSITIONING',goal_node_id:graph.local_entry_node_id};}
      }
    }
    if(context.preferred_node_id&&route.kind!=='INITIAL_FOUNDATIONS'){
      const requested=fits.filter(b=>baseNodeId(b)===context.preferred_node_id);
      if(requested.length){pool=requested;route={...route,kind:'REQUESTED_GOAL_ADMISSIBLE'};}
      else{

        const vm=new Map(built.view.nodes.map(v=>[v.node_id,v])),ancestors=new Set(),seen=new Set();
        function missingAncestors(id){if(seen.has(id))return;seen.add(id);const n=byNode.get(id);if(!n)return;
          for(const r of n.requires){const v=vm.get(r.node_id),ready=r.kind==='RETAINED'?v?.retained_coverage?.usable_for_entry:v?.work.ready;
            if(ready)continue;ancestors.add(r.node_id);missingAncestors(r.node_id);}}
        missingAncestors(context.preferred_node_id);
        const prerequisiteWork=fits.filter(b=>ancestors.has(baseNodeId(b)));
        if(prerequisiteWork.length){pool=prerequisiteWork;route={...route,kind:'ACTUAL_MISSING_PREREQUISITE_ROUTE',missing_prerequisite_node_ids:[...ancestors]};}
        else route={...route,kind:'OTHER_USEFUL_WORK_WHILE_GOAL_ROUTE_UNAVAILABLE',missing_prerequisite_node_ids:[...ancestors]};
      }
    }
    let annotated=annotateCandidates(pool,{graph,view:built.view,targetFor});

    const recurring=new Set(['MAINTENANCE','RESPONSE_MAINTENANCE','RECOVERY_CHECK']);
    const shouldHold=b=>route.kind!=='REQUESTED_GOAL_ADMISSIBLE'&&recurring.has(b.phase)&&b.planning_annotation.first_retention_conflict_node_ids.length;
    let protectedPool=annotated.filter(b=>!shouldHold(b));
    if(!protectedPool.length&&pool!==fits){
      annotated=annotateCandidates(fits,{graph,view:built.view,targetFor});
      protectedPool=annotated.filter(b=>!shouldHold(b));
      if(protectedPool.length)route={...route,kind:'OTHER_USEFUL_WORK_WHILE_FIRST_RETENTION_WINDOW_RESERVED'};
    }
    const reservationDeferrals=annotated.filter(shouldHold).map(b=>({node_id:b.curriculum_node_id,target_id:b.task_id,phase:b.phase,
      reason:'RECURRING_UPKEEP_WOULD_POSTPONE_FIRST_REQUIRED_RETENTION',waiting_for_node_ids:b.planning_annotation.first_retention_conflict_node_ids,
      no_result_inferred:true,explicit_admissible_request_remains_possible:true}));
    base.deferred.push(...reservationDeferrals);
    if(!protectedPool.length){
      const firstReady=built.view.nodes.filter(n=>graph.bounded_mastery_node_ids.includes(n.node_id)&&n.retained.acquired&&!n.retained.historically_confirmed&&
        !n.retained_coverage?.usable_for_entry&&!n.current_failure_observation_id&&['R1','R2'].includes(n.retained.next_phase)&&n.cold_readiness?.ready);
      const budgetBlocked=unfitting.filter(u=>firstReady.some(n=>u.node_id===n.node_id||u.task_id===n.target_id));
      return {...base,status:budgetBlocked.length?'NEEDS_BUDGET':'WAITING',block:null,session_block:null,
        reason:budgetBlocked.length?'FIRST_REQUIRED_RETENTION_READY_BUT_OUTSIDE_BUDGET':'FIRST_REQUIRED_RETENTION_WINDOW_PROTECTED',selection_route:route,
        first_retention_reservation:{held_recurring_blocks:reservationDeferrals,budget_blocked_first_contracts:budgetBlocked,proof_rules_unchanged:true,elapsed_time_is_not_practice:true}};
    }
    const ranked=rankCandidates(protectedPool,history,options),block={...ranked[0],selection_route:{...route,selected_base_node_id:baseNodeId(ranked[0])}};
    const session_block=block.kind==='ADAPTIVE_SCALE'?sessionBlockFromScale(block):null;
    const selectedTotal=measured[block.delivery_key||block.task_id+'|'+block.phase],totalKnown=Number.isFinite(selectedTotal);
    return {...base,status:'READY',block,session_block,node_id:block.curriculum_node_id,reason:block.reason,selection_route:block.selection_route,minimum_non_speech_seconds:block.clocks.non_speech_seconds,
      session_objective:sessionObjective(block,{graph,view:built.view,context,budget,alternatives:ranked.slice(1,5)}),
      total_time_status:interactive&&!totalKnown?'INTERACTIVE_TOTAL_UNKNOWN_REAL_BOUNDARY_GUARD_REQUIRED':'REQUIRES_MEASURED_VOICE_AND_ACTUAL_OR_ALLOCATED_RESPONSE',
      budget_admission:{execution_mode:executionMode,available_seconds:available,minimum_complete_non_speech_seconds:block.clocks.non_speech_seconds,
        measured_total_seconds:totalKnown?selectedTotal:null,completion_within_limit_promised:false,requires_actual_boundary_guard:interactive&&!totalKnown},
      alternatives:ranked.slice(1,5).map(b=>({node_id:b.curriculum_node_id,task_id:b.task_id,phase:b.phase,reason:b.reason,clocks:b.clocks})),local_order_is_global_optimum:false};
  }
  function observe(block,rawObservation,context,state={}){
    validateContext(context);context=legacyCore.withP7ColdProfile(context);const t=targetFor(block.task_id);if(!t||block.signature&&block.signature!==t.signature)throw Error('BLOCK_TARGET_BINDING_MISMATCH');
    if(!isScoredObservation(rawObservation))return {accepted:false,valid:false,passed:false,reason:'ASSESSMENT_NOT_A_SCORED_PERFORMANCE',observation:null,
      preserve_actual_exposure:rawObservation.learner_feedback?.attempted!==false&&rawObservation.learner_feedback?.assessment!=='not_performed'};
    const o=copy(rawObservation);

    if(isDerivedResponsePhase(t,o.phase)){
      if(o.phase!==block.phase)return {accepted:false,valid:false,reason:'OBSERVATION_PHASE_DIFFERS_FROM_OPEN_BLOCK',observation:null};
      o.program_version=COURSE_VERSION;
    }
    const p=cap.checkedProof(legacyCore,t,o,context);
    if(!p.valid)return {...p,accepted:false,observation:null,preserve_actual_exposure:true};
    if((state.evidence||[]).some(e=>e.observation_id===o.observation_id))return {accepted:false,valid:false,reason:'DUPLICATE_OBSERVATION_ID',observation:null};
    if(o.phase!==block.phase)return {accepted:false,valid:false,reason:'OBSERVATION_PHASE_DIFFERS_FROM_OPEN_BLOCK',observation:null};
    o.program_version=COURSE_VERSION;
    if(COLD.has(o.phase)&&o.phase!=='X'){
      const ctx=contextForTarget(t,state,context,targetFor),local=(state.evidence||[]).filter(e=>(e.target_id||e.task_id)===(t.target_id||t.task_id)),ready=qualifiedColdReadiness(t,o.phase,o,local,ctx);
      if(!ready.ready)return {accepted:false,valid:false,passed:false,reason:ready.reason,observation:null,preserve_actual_exposure:true};
    }
    return {...p,accepted:true,observation:{...o,program_version:COURSE_VERSION,p6_exposure_descriptor:exposureDescriptor(block,{kind:'MOTOR_ATTEMPT'}),p6_support_contract:supportContract(t),curriculum_node_id:block.curriculum_node_id},append_required_by_host:true,observations_appended:0};
  }
  function horizonReport(state,context){
    const p=publicView(project(state,context)),map=new Map(p.nodes.map(n=>[n.node_id,n]));
    return {schema:'PIANO_P6_HORIZON_REPORT_V1',actual_appointment_index:context.appointment_index,horizons:graph.horizon_definitions.map(h=>({appointment:h.appointment,status:context.appointment_index>=h.appointment?'REVIEW_REACHED':'INDICATIVE_FUTURE_REVIEW',promised_achievement:false,
      tasks:h.node_ids.map(id=>({node_id:id,label_fr:byNode.get(id).label_fr,status:map.get(id)?.status,required_observation:byNode.get(id).role==='FOUNDATION'?'TWO_REPORTED_CONTROLS_FOR_THE_EXACT_FOUNDATION':byNode.get(id).role==='LEGACY'?'OWNED_MUSICAL_CONTRACT':byNode.get(id).local_phase==='POSITIONING'?'ACTUAL_LOCAL_POSITIONING':'FOUR_OF_FIVE_AND_CONTINUOUS_HOLD_THEN_OWNED_COLD_CHAIN',work_ready:map.get(id)?.work.ready===true,retained:map.get(id)?.retained_coverage?.usable_for_entry===true}))})),bounded_mastery:p.bounded_mastery,calendar_dates_inferred:false,session_count_is_not_success:true};
  }
  return Object.freeze({graph,entry:graph.entry,scheduler,targetFor,targetForNode,registerRestoredNode,blockFor,buildCandidates,project:(s,c)=>publicView(project(s,c)),selectNext,observe,horizonReport,residualRecall,
    competenceBoard:(s,c)=>competenceBoard(graph,project(s,c)),
    sessionBlock:(b,o)=>b.kind==='ADAPTIVE_SCALE'?sessionBlockFromScale(b,o):sessionBlockFromLegacy(b,o?.resources,o),exposureDescriptor,exposureImpact,
    policyContext:(state,context)=>scheduler.policyContext(state,legacyCore.withP7ColdProfile(context)),historyDescriptor:template=>{
      const id=template.p6_origin?.node_id||template.curriculum_node_id||template.scheduling_context?.curriculum_node_id;

      const n=byNode.get(id)||dynamic.get(id)?.node||(typeof id==='string'?graph.nodes.find(node=>id.startsWith(node.node_id+':')):null);
      const history=template.foundation?{strand:'foundations',tonic_pc:0,parent_target_id:template.target_id,maintenance:false}:scheduler.historyDescriptor(template);
      return {...history,...(n?{curriculum_node_id:id,curriculum_parent_node_id:n.parent_node_id||n.node_id,curriculum_strand:n.strand}:{})};
    },
    schema:COURSE_VERSION,legacy_bank_bound:hasLegacy});
}
