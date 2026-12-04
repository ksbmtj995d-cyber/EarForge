

export const JOURNAL_SCHEMA = 'piano.journal.v1';
export const OUTCOMES = Object.freeze(['SUCCESS', 'PARTIAL', 'FAILURE', 'INTERRUPTED']);
const EPS = 1e-7;
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
export function fail(code, message = code) { throw Object.assign(new Error(message), { code }); }
export function stable(x) {
  if (x === null || typeof x !== 'object') {
    if (typeof x === 'number' && !Number.isFinite(x) || ['undefined','function','symbol','bigint'].includes(typeof x)) fail('NON_JSON_VALUE');
    return JSON.stringify(x);
  }
  if (Array.isArray(x)) return '[' + x.map(stable).join(',') + ']';
  return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
}
export const copy = x => JSON.parse(stable(x));
function exactKeys(x, allowed, required = allowed) {
  if (!obj(x) || Object.keys(x).some(k => !allowed.includes(k)) || required.some(k => !Object.hasOwn(x,k))) fail('INVALID_FIELDS');
}
function text(x, code='INVALID_ID') { if (typeof x !== 'string' || !x || x.length>2048) fail(code); }
function number(x, code='INVALID_NUMBER', min=0) { if (typeof x !== 'number' || !Number.isFinite(x) || x<min) fail(code); }
function integer(x, code='INVALID_INTEGER', min=0) { if (!Number.isSafeInteger(x) || x<min) fail(code); }
function scopes(x) { if (!Array.isArray(x) || x.some(s=>typeof s!=='string'||!s) || new Set(x).size!==x.length) fail('INVALID_SCOPES'); }
function identity(manifest) {
  exactKeys(manifest,['program_id','content_sha256','policy_version']);
  text(manifest.program_id);text(manifest.policy_version);
  if (!/^[a-f0-9]{64}$/.test(manifest.content_sha256)) fail('INVALID_CONTENT_ID');
  return copy(manifest);
}
export function createState(manifest) {
  return {schema:JOURNAL_SCHEMA,manifest:identity(manifest),sequence:0,last_utc_ms:0,journal:[],
    visits:{},trials:{},reports:{},instructions:{},recipes:{},exposures:[],active_trial_id:null,
    sessions:{},active_session_id:null,completed_appointments:0,last_completed_at_utc_ms:null,waits:{},active_wait_id:null,
    stats:{transport_covered_seconds:0,completed_prescribed_task_seconds:0,completed_prescribed_note_coverage_seconds:0,
      instruction_elapsed_seconds:0,transition_instruction_elapsed_seconds:0,auxiliary_transport_seconds:0,completed_oral_response_seconds:0,completed_trials:0,interrupted_trials:0,whole_trials_reported_successful:0,
      physical_keyboard_seconds:null,automatically_detected_correct_notes:null}};
}
export function validateTemplate(t) {
  if (!obj(t)) fail('INVALID_TEMPLATE');
  for (const k of ['template_id','target_id','recipe_id','phase']) text(t[k]);
  text(t.task_signature,'INVALID_SIGNATURE');
  scopes(t.rubric_ids);
  if(!t.rubric_ids.length)fail('MISSING_RUBRIC');
  number(t.tempo_bpm,'INVALID_TEMPO');
  if(!obj(t.proof_format)||typeof t.proof_format.cold_or_transfer!=='boolean')fail('PINNED_PROOF_FORMAT_REQUIRED');
  integer(t.proof_format.control_trials,'INVALID_CONTROL_COUNT');
  if (!Array.isArray(t.slots)||!t.slots.length||t.slots.length>64) fail('INVALID_SLOTS');
  if (new Set(t.slots.map(x=>x.slot_id)).size!==t.slots.length) fail('DUPLICATE_SLOT');
  for (const s of t.slots) {
    text(s.slot_id);text(s.atom_id);
    if (!['CONTROL','HOLD','WARMUP','MODEL','ORAL'].includes(s.kind)) fail('INVALID_SLOT_KIND');
    number(s.transport_seconds,'INVALID_TRANSPORT_DURATION',Number.MIN_VALUE);
    number(s.musical_task_seconds);number(s.note_coverage_seconds);
    if(s.kind==='ORAL'){
      number(s.oral_response_seconds,'INVALID_ORAL_RESPONSE_DURATION',Number.MIN_VALUE);
      if(s.musical_task_seconds!==0||s.note_coverage_seconds!==0||s.oral_response_seconds>s.transport_seconds+EPS)fail('ORAL_IS_NOT_KEYBOARD_PRACTICE');
    }
    if(t.tempo_bpm===0&&s.kind!=='ORAL')fail('ZERO_TEMPO_RESERVED_FOR_ORAL');
    if(s.tempo_bpm!==undefined){
      number(s.tempo_bpm,'INVALID_SLOT_TEMPO');
      if(!['MODEL','WARMUP'].includes(s.kind)&&s.tempo_bpm!==t.tempo_bpm)fail('SCORED_TEMPO_OVERRIDE_FORBIDDEN');
      if(s.kind!=='ORAL'&&s.tempo_bpm===0)fail('ZERO_TEMPO_RESERVED_FOR_ORAL');
    }
    if (s.note_coverage_seconds>s.musical_task_seconds+EPS || s.musical_task_seconds>s.transport_seconds+EPS) fail('CLOCK_INCONSISTENCY');
    scopes(s.exposure_scope_ids);
    scopes(s.answer_scope_ids);
    if(s.practice_windows!==undefined){
      if(!Array.isArray(s.practice_windows))fail('INVALID_PRACTICE_WINDOWS');
      let last=0,total=0;
      for(const window of s.practice_windows){
        number(window.start_seconds);number(window.end_seconds);
        if(window.start_seconds<last-EPS||window.end_seconds<=window.start_seconds||window.end_seconds>s.transport_seconds+EPS)fail('INVALID_PRACTICE_WINDOWS');
        total+=window.end_seconds-window.start_seconds;last=window.end_seconds;
      }
      if(Math.abs(total-s.musical_task_seconds)>EPS)fail('PRACTICE_WINDOW_CLOCK_MISMATCH');
    }
    if(s.cues!==undefined){
      if(!Array.isArray(s.cues)||new Set(s.cues.map(c=>c.cue_id)).size!==s.cues.length)fail('INVALID_CUE_BINDINGS');
      for(const c of s.cues){text(c.cue_id);number(c.after_transport_seconds);if(c.after_transport_seconds>=s.transport_seconds)fail('CUE_OUTSIDE_TASK');}
    }
  }
  if(t.slots.filter(s=>['CONTROL','ORAL'].includes(s.kind)).length!==t.proof_format.control_trials)fail('TEMPLATE_CONTROL_COUNT_MISMATCH');
  if(t.waits!==undefined){
    if(!Array.isArray(t.waits)||new Set(t.waits.map(w=>w.step_id)).size!==t.waits.length)fail('INVALID_WAIT_BINDINGS');
    for(const w of t.waits){text(w.step_id);text(w.category);number(w.duration_seconds,'INVALID_WAIT_DURATION',Number.MIN_VALUE);}
  }
  if(t.scheduling_context!==undefined){
    if(!obj(t.scheduling_context))fail('INVALID_SCHEDULING_CONTEXT');
    text(t.scheduling_context.parent_target_id,'SCHEDULING_PARENT_BINDING_REQUIRED');
    for(const name of ['repair_epoch','preparation_epoch'])if(t.scheduling_context[name]!==undefined)integer(t.scheduling_context[name],'INVALID_SCHEDULING_EPOCH');
  }
  return copy(t);
}
function visitFor(s,id) { const v=s.visits[id];if(!v)fail('UNKNOWN_VISIT');return v; }
function trialFor(s,id) { const t=s.trials[id];if(!t)fail('UNKNOWN_TRIAL');return t; }
function slotFor(v,id) { const slot=v.template.slots.find(s=>s.slot_id===id);if(!slot)fail('UNKNOWN_SLOT');return slot; }
function writableVisit(s,id) { const v=visitFor(s,id);if(v.closed)fail('VISIT_CLOSED');return v; }
function addExposure(s,event,scopeIds,channel,answerIds=[]) {
  scopes(scopeIds);
  scopes(answerIds);
  if(scopeIds.length||answerIds.length)s.exposures.push({event_id:event.id,occurred_at_utc_ms:event.occurred_at_utc_ms,
    visit_id:event.payload.visit_id??null,channel,exposure_scope_ids:[...scopeIds],exposed_answer_scope_ids:[...answerIds],source:'HOST_DECLARED_EXPOSURE'});
}
function fullTrial(t) {return t.status==='COMPLETE'&&t.covered_seconds+EPS>=t.slot.transport_seconds&&!t.assistance_during_trial;}
function outcome(o) {if(!OUTCOMES.includes(o))fail('INVALID_OUTCOME');}
function reportOnce(s,id) {if(s.reports[id])fail('TRIAL_ALREADY_REPORTED');}

export function visitWork(state,visitId){
  const v=visitFor(state,visitId),trials=v.trials.map(id=>({id,...state.trials[id]}));
  const scored=v.template.slots.filter(x=>['CONTROL','HOLD','ORAL'].includes(x.kind));
  const required=scored.length?scored:v.template.slots.filter(x=>x.kind==='WARMUP');
  const complete=v.closed&&required.length>0&&required.every(slot=>trials.some(t=>{
    const r=state.reports[t.id];return t.slot.slot_id===slot.slot_id&&fullTrial(t)&&r&&(r.aggregate||r.outcome!=='INTERRUPTED');
  }));
  const completed=trials.filter(t=>t.status==='COMPLETE');
  const uncertain=trials.filter(t=>t.end_reason==='process-loss-position-unknown');
  function consumed(t){

    const covered=t.end_reason==='process-loss-position-unknown'?t.slot.transport_seconds:(t.covered_seconds??0);
    if(t.slot.kind==='ORAL')return{practice:0,oral:Math.min(covered,t.slot.oral_response_seconds)};
    if(t.slot.kind==='MODEL')return{practice:0,oral:0};
    if(!Array.isArray(t.slot.practice_windows))return{practice:Math.min(covered,t.slot.musical_task_seconds),oral:0};
    return{practice:t.slot.practice_windows.reduce((n,w)=>n+Math.max(0,Math.min(covered,w.end_seconds)-w.start_seconds),0),oral:0};
  }
  const costs=trials.map(consumed);
  return{complete_block:complete,practice_seconds:completed.reduce((n,t)=>n+t.slot.musical_task_seconds,0),
    consumed_practice_seconds:costs.reduce((n,c)=>n+c.practice,0),consumed_oral_response_seconds:costs.reduce((n,c)=>n+c.oral,0),
    unknown_transport_reserve_seconds:uncertain.reduce((n,t)=>n+t.slot.transport_seconds,0),
    clock_policy:'KNOWN_RECEIPTS_PLUS_MAXIMUM_RESERVE_FOR_UNKNOWN_INTERRUPTION; completed work remains separate',
    oral_response_seconds:completed.reduce((n,t)=>n+(t.slot.oral_response_seconds??0),0),
    non_speech_seconds:trials.reduce((n,t)=>n+(t.covered_seconds??0),0)+Object.values(state.waits).filter(w=>w.visit_id===visitId).reduce((n,w)=>n+(w.covered_seconds??0),0),
    measured_speech_seconds:Object.values(state.instructions).filter(i=>i.visit_id===visitId).reduce((n,i)=>n+(i.elapsed_seconds??0),0)+
      trials.reduce((n,t)=>n+Object.values(t.cues).reduce((m,c)=>m+(c.elapsed_seconds??0),0),0)};
}

export function append(state,raw,resolveTemplate) {
  if(state.schema!==JOURNAL_SCHEMA)fail('UNKNOWN_JOURNAL_SCHEMA');
  exactKeys(raw,['id','sequence','occurred_at_utc_ms','type','payload']);text(raw.id);text(raw.type);
  integer(raw.sequence,'INVALID_SEQUENCE',1);integer(raw.occurred_at_utc_ms,'INVALID_TIME');
  if(!obj(raw.payload))fail('INVALID_PAYLOAD');
  const prior=state.journal.find(e=>e.id===raw.id);
  if(prior){if(stable(prior)!==stable(raw))fail('EVENT_ID_CONFLICT');return state;}
  if(raw.sequence!==state.sequence+1)fail('NONCONTIGUOUS_SEQUENCE');
  if(raw.occurred_at_utc_ms<state.last_utc_ms)fail('CLOCK_MOVED_BACKWARDS');
  const e=copy(raw),p=e.payload,s=copy(state);
  switch(e.type){
    case 'SESSION_OPENED': {
      exactKeys(p,['session_id']);text(p.session_id);
      if(s.active_session_id||s.sessions[p.session_id])fail('SESSION_OWNERSHIP_CONFLICT');
      s.sessions[p.session_id]={opened_at_utc_ms:e.occurred_at_utc_ms,appointment_index:s.completed_appointments+1,visits:[],closed:false,
        gap_since_last_completed_ms:s.last_completed_at_utc_ms===null?null:e.occurred_at_utc_ms-s.last_completed_at_utc_ms};
      s.active_session_id=p.session_id;break;
    }
    case 'SESSION_CLOSED': {
      exactKeys(p,['session_id','reason']);text(p.reason);
      const session=s.sessions[p.session_id];
      if(!session||s.active_session_id!==p.session_id||session.closed)fail('SESSION_NOT_ACTIVE');
      if(session.visits.some(id=>!s.visits[id].closed)||s.active_trial_id||s.active_wait_id)fail('OPEN_VISIT_ON_SESSION_CLOSE');
      const completeBlock=session.visits.some(id=>visitWork(s,id).complete_block);
      session.closed=true;session.closed_at_utc_ms=e.occurred_at_utc_ms;session.reason=p.reason;session.qualifies_as_appointment=completeBlock;
      if(completeBlock){s.completed_appointments++;s.last_completed_at_utc_ms=e.occurred_at_utc_ms;}
      s.active_session_id=null;break;
    }
    case 'VISIT_OPENED': {
      exactKeys(p,['visit_id','template_id','appointment_index']);text(p.visit_id);integer(p.appointment_index,'INVALID_APPOINTMENT',1);
      if(s.visits[p.visit_id])fail('VISIT_ID_CONFLICT');
      const session=s.sessions[s.active_session_id];if(!session||session.closed)fail('ACTIVE_SESSION_REQUIRED');
      if(p.appointment_index!==session.appointment_index)fail('APPOINTMENT_INDEX_NOT_DERIVED');
      const t=validateTemplate(resolveTemplate(p.template_id));
      if(t.template_id!==p.template_id)fail('TEMPLATE_RESOLUTION_MISMATCH');
      s.visits[p.visit_id]={template:t,appointment_index:p.appointment_index,opened_event_id:e.id,
        opened_at_utc_ms:e.occurred_at_utc_ms,instruction_complete:false,assistance_received:false,
        assessment_abandoned:false,trials:[],closed:false,session_id:s.active_session_id};
      session.visits.push(p.visit_id);break;
    }
    case 'INSTRUCTION_REQUESTED': {
      exactKeys(p,['visit_id','instruction_id','variant','reveals_answer','exposure_scope_ids','answer_scope_ids']);
      const v=writableVisit(s,p.visit_id);text(p.instruction_id);text(p.variant);scopes(p.exposure_scope_ids);scopes(p.answer_scope_ids);
      if(typeof p.reveals_answer!=='boolean'||s.instructions[p.instruction_id])fail('INVALID_INSTRUCTION');
      if(s.active_trial_id||s.active_wait_id)fail('SPEECH_DURING_ACTIVE_TRIAL');
      if(Object.values(s.instructions).some(x=>x.status==='STARTED'))fail('SPEECH_OWNERSHIP_CONFLICT');
      v.instruction_complete=false;
      s.instructions[p.instruction_id]={visit_id:p.visit_id,variant:p.variant,status:'STARTED',started_at_utc_ms:e.occurred_at_utc_ms,
        reveals_answer:p.reveals_answer,exposure_scope_ids:p.exposure_scope_ids,answer_scope_ids:p.answer_scope_ids};
      break;
    }
    case 'INSTRUCTION_FINISHED':
    case 'INSTRUCTION_FAILED': {
      exactKeys(p,['visit_id','instruction_id','elapsed_seconds','source','reason']);
      const v=writableVisit(s,p.visit_id),i=s.instructions[p.instruction_id];
      if(!i||i.visit_id!==p.visit_id||i.status!=='STARTED')fail('INSTRUCTION_NOT_ACTIVE');
      number(p.elapsed_seconds);
      if(!['HOST_SPEECH_RECEIPT','USER_READING_CONFIRMATION'].includes(p.source))fail('INVALID_SPEECH_SOURCE');
      if(p.source==='USER_READING_CONFIRMATION'&&p.elapsed_seconds!==0)fail('READING_CONFIRMATION_HAS_NO_SPEECH_DURATION');
      text(p.reason);
      i.status=e.type==='INSTRUCTION_FINISHED'?'COMPLETE':'FAILED';i.elapsed_seconds=p.elapsed_seconds;i.instruction_source=p.source;
      s.stats.instruction_elapsed_seconds+=p.elapsed_seconds;
      if(i.status==='COMPLETE'){
        v.instruction_complete=true;
        const r=s.recipes[v.template.recipe_id]??{described:false,whole_success:false};
        if(p.source==='HOST_SPEECH_RECEIPT'&&['FULL_NOTES','FULL_DEGREES','HELP_NOTES','HELP_DEGREES'].includes(i.variant))r.described=true;
        s.recipes[v.template.recipe_id]=r;
      }else v.instruction_complete=false;
      break;
    }
    case 'EXPOSURE_STARTED': {
      exactKeys(p,['visit_id','channel','exposure_scope_ids','answer_scope_ids']);
      const v=writableVisit(s,p.visit_id);text(p.channel);addExposure(s,e,p.exposure_scope_ids,p.channel,p.answer_scope_ids);
      if(['help','model','answer_readout','instruction','screen_instruction','possible_instruction_after_process_loss'].includes(p.channel)){
        const controls=v.template.slots.filter(slot=>['CONTROL','ORAL'].includes(slot.kind));
        const allControlsDone=controls.length>0&&controls.every(slot=>v.trials.some(id=>s.trials[id].slot.slot_id===slot.slot_id&&fullTrial(s.trials[id])));
        if(!allControlsDone){v.assistance_received=true;if(v.template.proof_format.cold_or_transfer)v.assessment_abandoned=true;}
        if(s.active_trial_id){s.trials[s.active_trial_id].assistance_during_trial=true;}
      }break;
    }
    case 'TRIAL_STARTED': {
      exactKeys(p,['visit_id','trial_id','slot_id']);const v=writableVisit(s,p.visit_id);text(p.trial_id);
      if(s.active_trial_id||s.active_wait_id||s.trials[p.trial_id])fail('TRIAL_OWNERSHIP_CONFLICT');
      if(!v.instruction_complete)fail('REQUIRED_INSTRUCTION_NOT_COMPLETED');
      if(v.assessment_abandoned)fail('ASSESSMENT_ABANDONED_REOPEN_PRACTICE');
      const slot=slotFor(v,p.slot_id);
      if(v.trials.some(id=>s.trials[id].slot.slot_id===p.slot_id&&fullTrial(s.trials[id])))fail('SLOT_ALREADY_COMPLETED');
      s.trials[p.trial_id]={visit_id:p.visit_id,slot:copy(slot),started_event_id:e.id,started_at_utc_ms:e.occurred_at_utc_ms,
        status:'PLAYING',covered_seconds:0,assistance_during_trial:false,instruction_complete_at_start:v.instruction_complete,cues:{}};v.trials.push(p.trial_id);s.active_trial_id=p.trial_id;
      addExposure(s,e,slot.exposure_scope_ids,slot.kind==='MODEL'?'model':'learner_attempt',slot.answer_scope_ids);
      if(slot.kind==='MODEL')v.assistance_received=true;
      if(slot.kind==='MODEL'&&v.template.proof_format.cold_or_transfer)fail('MODEL_BEFORE_COLD_TRIAL');
      break;
    }
    case 'TRIAL_CUE_REQUESTED': {
      exactKeys(p,['trial_id','cue_id','boundary_covered_seconds']);const t=trialFor(s,p.trial_id);
      if(s.active_trial_id!==p.trial_id||t.status!=='PLAYING')fail('TRIAL_NOT_ACTIVE');
      const cue=(t.slot.cues||[]).find(c=>c.cue_id===p.cue_id);
      if(!cue||t.cues[p.cue_id]||Math.abs(cue.after_transport_seconds-p.boundary_covered_seconds)>EPS)fail('CUE_BOUNDARY_MISMATCH');
      if(Object.values(t.cues).some(c=>c.status==='STARTED'))fail('CUE_OWNERSHIP_CONFLICT');
      t.cues[p.cue_id]={status:'STARTED',started_at_utc_ms:e.occurred_at_utc_ms};break;
    }
    case 'TRIAL_CUE_FINISHED':
    case 'TRIAL_CUE_FAILED': {
      exactKeys(p,['trial_id','cue_id','elapsed_seconds','source','reason']);const t=trialFor(s,p.trial_id),cue=t.cues[p.cue_id];
      if(s.active_trial_id!==p.trial_id||!cue||cue.status!=='STARTED')fail('CUE_NOT_ACTIVE');
      number(p.elapsed_seconds);text(p.reason);if(!['HOST_SPEECH_RECEIPT','USER_READING_CONFIRMATION'].includes(p.source))fail('INVALID_SPEECH_SOURCE');
      if(p.source==='USER_READING_CONFIRMATION'&&p.elapsed_seconds!==0)fail('READING_CONFIRMATION_HAS_NO_SPEECH_DURATION');
      cue.status=e.type==='TRIAL_CUE_FINISHED'?'COMPLETE':'FAILED';cue.elapsed_seconds=p.elapsed_seconds;cue.instruction_source=p.source;
      s.stats.transition_instruction_elapsed_seconds+=p.elapsed_seconds;break;
    }
    case 'TRIAL_COMPLETED':
    case 'TRIAL_INTERRUPTED': {
      exactKeys(p,['trial_id','covered_seconds','source','reason']);const t=trialFor(s,p.trial_id);
      if(s.active_trial_id!==p.trial_id||t.status!=='PLAYING')fail('TRIAL_NOT_ACTIVE');
      number(p.covered_seconds);if(p.source!=='HOST_TRANSPORT_RECEIPT')fail('INVALID_TRANSPORT_SOURCE');text(p.reason);
      if(p.covered_seconds>t.slot.transport_seconds+EPS)fail('COVERAGE_EXCEEDS_TASK');
      if(e.type==='TRIAL_COMPLETED'&&p.covered_seconds+EPS<t.slot.transport_seconds)fail('INCOMPLETE_TRANSPORT');
      if(e.type==='TRIAL_COMPLETED'&&(t.slot.cues||[]).some(c=>t.cues[c.cue_id]?.status!=='COMPLETE'))fail('REQUIRED_CUE_NOT_COMPLETED');
      t.status=e.type==='TRIAL_COMPLETED'?'COMPLETE':'INTERRUPTED';t.covered_seconds=p.covered_seconds;
      t.end_reason=p.reason;
      t.ended_at_utc_ms=e.occurred_at_utc_ms;t.ended_event_id=e.id;s.active_trial_id=null;
      s.stats.transport_covered_seconds+=p.covered_seconds;
      if(t.status==='COMPLETE'){
        s.stats.completed_trials++;
        if(t.slot.kind==='ORAL')s.stats.completed_oral_response_seconds+=t.slot.oral_response_seconds;
        if(!['MODEL','ORAL'].includes(t.slot.kind)){
          s.stats.completed_prescribed_task_seconds+=t.slot.musical_task_seconds;
          s.stats.completed_prescribed_note_coverage_seconds+=t.slot.note_coverage_seconds;
        }
      }else s.stats.interrupted_trials++;
      break;
    }
    case 'SINGLE_REPORTED': {
      exactKeys(p,['trial_id','outcome','source']);const t=trialFor(s,p.trial_id);outcome(p.outcome);reportOnce(s,p.trial_id);
      writableVisit(s,t.visit_id);
      if(p.source!=='LEARNER_SELF_REPORT')fail('INVALID_SELF_REPORT_SOURCE');
      if(t.status==='PLAYING'||t.slot.kind==='MODEL')fail('UNSCORABLE_TRIAL');
      if(p.outcome!=='INTERRUPTED'&&!fullTrial(t))fail('INCOMPLETE_TRIAL_CANNOT_SCORE');
      s.reports[p.trial_id]={event_id:e.id,source:p.source,outcome:p.outcome,aggregate:false};
      if(p.outcome==='SUCCESS'){
        s.stats.whole_trials_reported_successful++;
        const recipe=visitFor(s,t.visit_id).template.recipe_id;
        s.recipes[recipe]={...(s.recipes[recipe]??{described:false}),whole_success:true};
      }break;
    }
    case 'BATCH_REPORTED': {
      exactKeys(p,['visit_id','trial_ids','successful_whole_trials','source']);const v=writableVisit(s,p.visit_id);
      if(p.source!=='LEARNER_SELF_REPORT_BATCH')fail('INVALID_SELF_REPORT_SOURCE');
      if(v.template.proof_format.cold_or_transfer||v.template.proof_format.control_trials!==5)fail('BATCH_NOT_ALLOWED_BY_PROOF_FORMAT');
      if(!Array.isArray(p.trial_ids)||p.trial_ids.length!==5||new Set(p.trial_ids).size!==5)fail('BATCH_REQUIRES_FIVE_DISTINCT_TRIALS');
      integer(p.successful_whole_trials);if(p.successful_whole_trials>5)fail('INVALID_SUCCESS_COUNT');
      const rows=p.trial_ids.map(id=>{reportOnce(s,id);const t=trialFor(s,id);if(t.visit_id!==p.visit_id||t.slot.kind!=='CONTROL'||!fullTrial(t))fail('BATCH_REQUIRES_COMPARABLE_COMPLETE_CONTROLS');return t;});
      const key=t=>stable({atom_id:t.slot.atom_id,tempo_bpm:t.slot.tempo_bpm??v.template.tempo_bpm,musical_task_seconds:t.slot.musical_task_seconds,note_coverage_seconds:t.slot.note_coverage_seconds});
      if(rows.some(t=>key(t)!==key(rows[0])))fail('BATCH_NOT_COMPARABLE');
      const batch={event_id:e.id,source:p.source,aggregate:true,trial_ids:[...p.trial_ids],successful_whole_trials:p.successful_whole_trials,total_whole_trials:5,individual_outcomes:null};
      for(const id of p.trial_ids)s.reports[id]=copy(batch);
      s.stats.whole_trials_reported_successful+=p.successful_whole_trials;
      if(p.successful_whole_trials>0)s.recipes[v.template.recipe_id]={...(s.recipes[v.template.recipe_id]??{described:false}),whole_success:true};
      break;
    }
    case 'WAIT_STARTED': {
      exactKeys(p,['visit_id','wait_id','step_id']);const v=writableVisit(s,p.visit_id);text(p.wait_id);
      const spec=(v.template.waits||[]).find(x=>x.step_id===p.step_id);
      if(!spec)fail('UNKNOWN_WAIT_STEP');if(s.active_wait_id||s.active_trial_id||s.waits[p.wait_id])fail('WAIT_OWNERSHIP_CONFLICT');
      s.waits[p.wait_id]={visit_id:p.visit_id,spec:copy(spec),status:'PLAYING',started_at_utc_ms:e.occurred_at_utc_ms};s.active_wait_id=p.wait_id;break;
    }
    case 'WAIT_COMPLETED':
    case 'WAIT_INTERRUPTED': {
      exactKeys(p,['wait_id','covered_seconds','source','reason']);const w=s.waits[p.wait_id];
      if(!w||s.active_wait_id!==p.wait_id||w.status!=='PLAYING')fail('WAIT_NOT_ACTIVE');number(p.covered_seconds);text(p.reason);
      if(p.source!=='HOST_TRANSPORT_RECEIPT'||p.covered_seconds>w.spec.duration_seconds+EPS)fail('INVALID_WAIT_RECEIPT');
      if(e.type==='WAIT_COMPLETED'&&p.covered_seconds+EPS<w.spec.duration_seconds)fail('INCOMPLETE_WAIT_TRANSPORT');
      w.status=e.type==='WAIT_COMPLETED'?'COMPLETE':'INTERRUPTED';w.covered_seconds=p.covered_seconds;w.ended_at_utc_ms=e.occurred_at_utc_ms;
      s.stats.auxiliary_transport_seconds+=p.covered_seconds;s.active_wait_id=null;break;
    }
    case 'VISIT_CLOSED': {
      exactKeys(p,['visit_id','reason']);const v=writableVisit(s,p.visit_id);text(p.reason);
      if(s.active_trial_id&&s.trials[s.active_trial_id].visit_id===p.visit_id)fail('ACTIVE_TRIAL_ON_CLOSE');
      if(s.active_wait_id&&s.waits[s.active_wait_id].visit_id===p.visit_id)fail('ACTIVE_WAIT_ON_CLOSE');
      if(Object.values(s.instructions).some(x=>x.visit_id===p.visit_id&&x.status==='STARTED'))fail('ACTIVE_INSTRUCTION_ON_CLOSE');
      v.closed=true;v.closed_event_id=e.id;v.closed_at_utc_ms=e.occurred_at_utc_ms;v.close_reason=p.reason;break;
    }
    default:fail('UNKNOWN_EVENT_TYPE');
  }
  s.sequence=e.sequence;s.last_utc_ms=e.occurred_at_utc_ms;s.journal.push(e);return s;
}

export function recipeFamiliar(state,recipeId) {
  const r=state.recipes[recipeId];return Boolean(r?.described&&r?.whole_success);
}
export function replay(manifest,journal,resolveTemplate) {
  if(!Array.isArray(journal))fail('INVALID_JOURNAL');
  let s=createState(manifest);for(const event of journal){const next=append(s,event,resolveTemplate);if(next===s)fail('DUPLICATE_EVENT_IN_EXPORT');s=next;}return s;
}
export function exportJournal(state){return {schema:JOURNAL_SCHEMA,manifest:copy(state.manifest),journal:copy(state.journal)};}
export function importJournal(raw,expectedManifest,resolveTemplate) {
  exactKeys(raw,['schema','manifest','journal']);
  if(raw.schema!==JOURNAL_SCHEMA)fail('MIGRATION_REQUIRED');
  if(stable(identity(raw.manifest))!==stable(identity(expectedManifest)))fail('PROGRAM_MIGRATION_REQUIRED');
  return replay(raw.manifest,raw.journal,resolveTemplate);
}
export function observationFor(state,visitId) {
  const v=visitFor(state,visitId),t=v.template;
  if(!v.closed)fail('VISIT_NOT_CLOSED');
  const controls=v.trials.map(id=>({id,...state.trials[id]})).filter(x=>['CONTROL','ORAL'].includes(x.slot.kind)&&x.status==='COMPLETE');
  const scored=controls.filter(x=>state.reports[x.id]);
  const groups=new Map();for(const row of scored){const r=state.reports[row.id];groups.set(r.event_id,r);}
  let successes=0,total=0;for(const r of groups.values()){successes+=r.aggregate?r.successful_whole_trials:Number(r.outcome==='SUCCESS');total+=r.aggregate?r.total_whole_trials:1;}
  const reportGroups=[...groups.values()];
  const observedOutcome=reportGroups.length===1&&!reportGroups[0].aggregate?reportGroups[0].outcome:
    total&&successes===total?'SUCCESS':successes||reportGroups.some(r=>r.outcome==='PARTIAL')?'PARTIAL':null;
  const interrupted=v.trials.some(id=>state.trials[id].status==='INTERRUPTED');
  const holdRow=v.trials.map(id=>({id,...state.trials[id]})).find(x=>x.slot.kind==='HOLD'&&x.status==='COMPLETE'&&state.reports[x.id]);
  const allScored=holdRow?[...scored,holdRow]:scored;
  const o={observation_id:v.closed_event_id,target_id:t.target_id,task_signature:copy(t.task_signature),tempo_bpm:t.tempo_bpm,phase:t.phase,
    observed_at_utc_ms:v.closed_at_utc_ms,appointment_index:v.appointment_index,
    started_at_utc_ms:allScored.length?Math.min(...allScored.map(x=>x.started_at_utc_ms)):v.opened_at_utc_ms,
    ended_at_utc_ms:allScored.length?Math.max(...allScored.map(x=>x.ended_at_utc_ms)):v.closed_at_utc_ms,
    source:[...groups.values()].some(r=>r.aggregate)?'LEARNER_SELF_REPORT_BATCH':'LEARNER_SELF_REPORT',
    outcome:observedOutcome??(interrupted?'INTERRUPTED':'FAILURE'),
    trial_ids:scored.map(x=>x.id),successful_whole_trials:successes,total_whole_trials:total,
    scored_duration_seconds:scored.reduce((sum,x)=>sum+(x.slot.kind==='ORAL'?x.slot.oral_response_seconds:x.slot.musical_task_seconds),0),
    transport_complete:scored.length>0&&scored.every(fullTrial),instruction_complete:allScored.length>0&&allScored.every(x=>x.instruction_complete_at_start),
    assistance_received:v.assistance_received,assistance_during_trial:scored.some(x=>x.assistance_during_trial),
    exposure_scope_ids:[...new Set(state.exposures.filter(x=>x.visit_id===visitId).flatMap(x=>x.exposure_scope_ids))],
    exposed_answer_scope_ids:[...new Set(state.exposures.filter(x=>x.visit_id===visitId).flatMap(x=>x.exposed_answer_scope_ids))],
    rubric_ids:[...t.rubric_ids],
    claim_scope:'LEARNER_DECLARATION_AFTER_HOST_CONFIRMED_PLAYBACK_NOT_SENSOR_VERIFIED'};
  if(o.source==='LEARNER_SELF_REPORT')o.trial_reports=scored.map(x=>({trial_id:x.id,outcome:state.reports[x.id].outcome,
    transport_complete:fullTrial(x),assistance_during_trial:x.assistance_during_trial}));
  if(holdRow){const r=state.reports[holdRow.id];o.hold={outcome:r.outcome,transport_complete:fullTrial(holdRow),duration_seconds:holdRow.slot.musical_task_seconds,trial_id:holdRow.id,assistance_during_trial:holdRow.assistance_during_trial};}
  for(const name of ['repair_epoch','preparation_epoch'])if(t.scheduling_context?.[name]!==undefined)o[name]=t.scheduling_context[name];
  return o;
}

export function guidanceEvents(state){
  return state.journal.flatMap(e=>{
    const p=e.payload;
    if(e.type==='INSTRUCTION_FINISHED'){
      const i=state.instructions[p.instruction_id],v=state.visits[i.visit_id];
      return [{type:'INSTRUCTION_COMPLETED',recipe_id:v.template.recipe_id,spoken:p.source==='HOST_SPEECH_RECEIPT',instruction_variant:i.variant,event_id:e.id}];
    }
    if(e.type==='SINGLE_REPORTED'){
      const t=state.trials[p.trial_id],v=state.visits[t.visit_id];
      return [{type:'SELF_REPORT_SINGLE',recipe_id:v.template.recipe_id,outcome:p.outcome,complete_trial:fullTrial(t),event_id:e.id}];
    }
    if(e.type==='BATCH_REPORTED')return [{type:'SELF_REPORT_BATCH_COUNT',recipe_id:state.visits[p.visit_id].template.recipe_id,
      successful_whole_trials:p.successful_whole_trials,total_whole_trials:p.trial_ids.length,
      complete_trials:p.trial_ids.every(id=>fullTrial(state.trials[id])),event_id:e.id}];
    return [];
  });
}
export function proofInputs(state){
  const evidence=Object.entries(state.visits).filter(([,v])=>v.closed&&v.template.proof_format.control_trials>0).map(([id])=>observationFor(state,id));
  const exposures=state.exposures.map(x=>{
    const v=state.visits[x.visit_id];
    return {exposure_id:x.event_id,observation_id:v?.closed_event_id??null,at_utc_ms:x.occurred_at_utc_ms,
      appointment_index:v?.appointment_index??0,scope_ids:[...x.exposure_scope_ids],answer_scope_ids:[...x.exposed_answer_scope_ids],
      source:x.source,channel:x.channel,response_attempted:v?.template.phase==='X'&&x.channel==='learner_attempt'};
  });
  return {evidence,exposures};
}

export class DurableJournal {
  constructor({manifest,resolveTemplate,store,state=null}) {
    if(typeof resolveTemplate!=='function'||typeof store?.commit!=='function')fail('JOURNAL_DEPENDENCIES_MISSING');
    this.resolveTemplate=resolveTemplate;this.store=store;this.state=state?importJournal(exportJournal(state),manifest,resolveTemplate):createState(manifest);
    this.pending=null;this.queue=Promise.resolve();
  }
  submit(event) {
    const work=async()=>{
      if(this.pending&&stable(this.pending)!==stable(event))fail('UNSAVED_EVENT_MUST_BE_RETRIED');
      const next=append(this.state,event,this.resolveTemplate);if(next===this.state)return this.state;
      this.pending=copy(event);
      await this.store.commit(this.state.sequence,event,this.state.manifest);
      this.state=next;this.pending=null;return this.state;
    };
    const result=this.queue.then(work,work);this.queue=result.catch(()=>{});return result;
  }
  retry(){if(!this.pending)return Promise.resolve(this.state);return this.submit(copy(this.pending));}
  snapshot(){return copy(this.state);}
  export(){if(this.pending)fail('UNSAVED_EVENT_BLOCKS_NORMAL_EXPORT');return exportJournal(this.state);}
  recoveryExport(){return {schema:'piano.recovery.v1',committed:exportJournal(this.state),pending:this.pending?copy(this.pending):null};}
}

export class MemoryPianoStore {
  constructor(){this.events=[];this.manifest=null;this.failNext=false;}
  async commit(expectedSequence,event,manifest){
    if(this.failNext){this.failNext=false;fail('INJECTED_STORAGE_FAILURE');}
    if(this.manifest&&stable(this.manifest)!==stable(manifest))fail('STORE_PROGRAM_CONFLICT');
    const prior=this.events.find(x=>x.id===event.id);if(prior){if(stable(prior)!==stable(event))fail('EVENT_ID_CONFLICT');return;}
    if(this.events.length!==expectedSequence||event.sequence!==expectedSequence+1)fail('CONCURRENT_WRITER');
    this.manifest=copy(manifest);this.events.push(copy(event));
  }
  async load(){return this.manifest?{schema:JOURNAL_SCHEMA,manifest:copy(this.manifest),journal:copy(this.events)}:null;}
}
