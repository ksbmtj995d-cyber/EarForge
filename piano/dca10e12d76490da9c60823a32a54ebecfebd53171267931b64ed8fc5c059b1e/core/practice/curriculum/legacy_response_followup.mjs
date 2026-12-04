

export const RESPONSE_FOLLOWUP_VERSION='PIANO_P7_LEARNED_RESPONSE_FOLLOWUP_V1';
export const RESPONSE_FOLLOWUP_PHASES=Object.freeze(['DELAYED_RECHECK','RESPONSE_MAINTENANCE']);
const copy=x=>JSON.parse(JSON.stringify(x));
const unique=xs=>[...new Set(xs)];
const sameSet=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));

export function hasResponseFollowup(target){return target?.p7_response_followup?.version===RESPONSE_FOLLOWUP_VERSION;}
export function isDerivedResponsePhase(target,phase){return hasResponseFollowup(target)&&target.p7_response_followup.added_formats.includes(phase);}
export function sourcePhase(target,phase){return isDerivedResponsePhase(target,phase)?'X':phase;}

export function withResponseFollowupTarget(source){
  if(hasResponseFollowup(source))return source;
  const f=source?.proof_formats,sequence=source?.sequence||[];
  if(!sequence.includes('A')||!sequence.includes('X')||!f?.X||!f.A_X_CORRECTIVE)return source;
  const missing=RESPONSE_FOLLOWUP_PHASES.filter(p=>!f[p]);
  if(!missing.length)return source;
  if(missing.length!==2)throw Error('PARTIAL_LEGACY_RESPONSE_EXTENSION_REQUIRES_EXPLICIT_REVIEW');
  const x=f.X,exposure=source.format_exposures?.X,answers=unique(source.answer_scope_ids||[]);
  if(x.cold_or_transfer!==true||!x.source_capsule_id||!x.bank_atom_id||!answers.length||
    !exposure||!answers.every(id=>exposure.exposure_scope_ids?.includes(id))||
    !answers.every(id=>exposure.exposed_answer_scope_ids?.includes(id)))throw Error('P7_RESPONSE_SOURCE_CONTRACT_NOT_COMPLETE');
  const byPhase=source.admission?.by_phase||{},xRequirements=byPhase.X||[];
  if((source.admission?.all||[]).some(r=>r.kind==='RESERVED_RESPONSE')||
    xRequirements.some(r=>!['ENTRY','RESERVED_RESPONSE'].includes(r.kind)))throw Error('P7_RESPONSE_ADMISSION_REQUIRES_EXPLICIT_REVIEW');
  const remaining=xRequirements.filter(r=>r.kind!=='RESERVED_RESPONSE');

  const result=copy(source);
  result.p7_response_followup={version:RESPONSE_FOLLOWUP_VERSION,source_target_id:source.target_id,
    source_signature:source.signature,source_phase:'X',source_capsule_id:x.source_capsule_id,
    source_atom_id:x.bank_atom_id,added_formats:[...missing],
    cold_scope_ids_by_phase:Object.fromEntries(missing.map(p=>[p,[...answers]])),
    cold_scope_source:'RESERVED_RESPONSE_IDS_VERIFIED_IN_THE_AUTHORED_X_EXPOSURE',
    source_sequence_changed:false,source_formats_changed:false,novelty_restored:false,
    musical_contract_changed:false,learned_response_is_separate_from_trained_pattern:true};
  result.admission??={all:[]};result.admission.by_phase??={};
  result.format_exposures??={};result.format_rubric_ids??={};
  for(const phase of missing){
    result.proof_formats[phase]={...copy(x),source_phase:'X',
      p7_response_followup_version:RESPONSE_FOLLOWUP_VERSION,novelty_required:false};
    result.admission.by_phase[phase]=copy(remaining);
    result.format_exposures[phase]=copy(exposure);
    result.format_rubric_ids[phase]=copy(source.format_rubric_ids?.X||x.rubric_ids||source.rubric_ids);
  }
  return result;
}

export function withResponseFollowups(bundle){
  if(bundle?.p7_response_followup_version===RESPONSE_FOLLOWUP_VERSION)return bundle;
  if(!bundle||!Array.isArray(bundle.targets)||!Array.isArray(bundle.visits))throw Error('P7_RESPONSE_REAL_BANK_REQUIRED');
  const targets=bundle.targets.map(withResponseFollowupTarget),extended=targets.filter(hasResponseFollowup);
  if(!extended.length)return bundle;
  const visits=[...bundle.visits];
  for(const target of extended){
    const sourceVisits=bundle.visits.filter(v=>v.target_id===target.target_id&&v.phase==='X'&&v.variant==='COLD_QUESTION');
    if(sourceVisits.length!==1)throw Error('P7_RESPONSE_COLD_SOURCE_VISIT_NOT_UNIQUE:'+target.target_id);
    const source=sourceVisits[0];
    if(source.source_phase&&source.source_phase!=='X')throw Error('P7_RESPONSE_SOURCE_VISIT_IS_NOT_X');
    for(const phase of target.p7_response_followup.added_formats){
      if(visits.some(v=>v.target_id===target.target_id&&v.phase===phase))throw Error('P7_RESPONSE_VISIT_ALREADY_OWNED');
      visits.push({...copy(source),visit_id:'P7:RESPONSE:'+target.target_id+':'+phase+':COLD_QUESTION',phase,source_phase:'X',
        p7_response_followup_version:RESPONSE_FOLLOWUP_VERSION,
        source_refs:[...(source.source_refs||[]),{kind:'P7_LEARNED_RESPONSE_FOLLOWUP',id:RESPONSE_FOLLOWUP_VERSION,source_visit_id:source.visit_id}]});
    }
  }
  return {...bundle,targets,visits,p7_response_followup_version:RESPONSE_FOLLOWUP_VERSION,
    p7_response_followup_target_ids:extended.map(t=>t.target_id)};
}

export function responsePhaseExposure(target,phase,kind){
  if(!hasResponseFollowup(target)||!phase)return null;
  const exposure=target.format_exposures?.[phase];if(!exposure)throw Error('P7_RESPONSE_PHASE_EXPOSURE_NOT_BOUND');
  if(!['ANSWER_DISCLOSURE','MOTOR_ATTEMPT','NEUTRAL_PARAMETERS','LEGACY_CONSERVATIVE'].includes(kind))throw Error('INVALID_EXPOSURE_KIND');
  const neutral=kind==='NEUTRAL_PARAMETERS';
  return {schema:'P6_EXPOSURE_DESCRIPTOR_V1',kind:neutral?'NEUTRAL_PARAMETERS':'LEGACY_CONSERVATIVE',
    source_target_id:target.target_id,source_signature:target.signature,phase,
    scope_ids:neutral?[]:copy(exposure.exposure_scope_ids||[]),answer_scope_ids:neutral?[]:copy(exposure.exposed_answer_scope_ids||[]),
    p7_response_followup_version:RESPONSE_FOLLOWUP_VERSION,phase_bound_source:true,
    emission_is_not_audition:true,performance_credit:false};
}

export function assertResponseSourceEquivalent(expected,actual){
  if(!hasResponseFollowup(expected)||!hasResponseFollowup(actual)||expected.target_id!==actual.target_id||expected.signature!==actual.signature||
    !sameSet(expected.p7_response_followup.added_formats,actual.p7_response_followup.added_formats)||
    expected.p7_response_followup.source_capsule_id!==actual.p7_response_followup.source_capsule_id||
    expected.p7_response_followup.source_atom_id!==actual.p7_response_followup.source_atom_id)throw Error('P7_RESPONSE_PLANNER_MATERIALIZATION_MISMATCH');
}
