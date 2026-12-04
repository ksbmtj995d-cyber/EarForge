

import {
  JOURNAL_SCHEMA as P5_SCHEMA, createState, append as p5Append, stable, copy, fail,
  observationFor, visitWork, guidanceEvents
} from "../../foundation/module/piano_journal.mjs";
import {validateLearnerFeedback,legacyFeedback} from './learner_feedback.mjs';
import {entityIdentity} from './journal_entities.mjs';

export {stable, copy, fail};
export const JOURNAL_SCHEMA='piano.journal.p7.v1';
const TABLES=['visits','trials','reports','instructions','recipes','sessions','waits'];
const ROOT_VALUES=['sequence','last_utc_ms','active_trial_id','active_wait_id','active_session_id','completed_appointments','last_completed_at_utc_ms'];
const EXTRA_TYPES=new Set(['DECLARATION_RECORDED','DELIVERY_STARTED','DELIVERY_ENDED','WORK_FEEDBACK_RECORDED','LEARNER_FEEDBACK_RECORDED','GOALS_RECORDED','SESSION_INTENT_RECORDED']);
const eq=(a,b)=>stable(a)===stable(b);
const full=t=>t?.status==='COMPLETE'&&t.covered_seconds+1e-7>=t.slot.transport_seconds&&!t.assistance_during_trial;
const fields=(x,allowed)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!==[...allowed].sort().join(','))fail('INVALID_FIELDS');};
const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
function frozenCopy(value){const x=copy(value);const freeze=v=>{if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}return v;};return freeze(x);}
function readonly(value,cache=new WeakMap()){
  if(!value||typeof value!=='object')return value;
  if(cache.has(value))return cache.get(value);
  const view=new Proxy(value,{get:(o,k)=>readonly(Reflect.get(o,k),cache),
    getOwnPropertyDescriptor(o,k){const d=Reflect.getOwnPropertyDescriptor(o,k);return d&&d.configurable&&'value'in d?{...d,value:readonly(d.value,cache)}:d;},
    set(){fail('READ_ONLY_JOURNAL_VIEW');},deleteProperty(){fail('READ_ONLY_JOURNAL_VIEW');},defineProperty(){fail('READ_ONLY_JOURNAL_VIEW');},
    setPrototypeOf(){fail('READ_ONLY_JOURNAL_VIEW');},preventExtensions(){fail('READ_ONLY_JOURNAL_VIEW');}});
  cache.set(value,view);return view;
}
function fresh(manifest){
  const s=createState(manifest);s.schema=JOURNAL_SCHEMA;
  s.declarations=Object.create(null);s.deliveries=Object.create(null);s.work_feedback=Object.create(null);s.learner_feedback=Object.create(null);
  s.goal_configurations=Object.create(null);s.session_intents=Object.create(null);
  s.host_costs={speech_emission_seconds:0,speech_request_wait_seconds:0,unknown_delivery_durations:0};
  return s;
}

export class IndexedReducer {
  #state; #view; #byId=new Map(); #activeInstructions=new Set(); #completeSlots=new Map();
  #visitInstructions=new Map(); #visitWaits=new Map(); #visitExposures=new Map();
  #observations=new Map(); #unassessed=new Map(); #work=new Map(); #guidance=[]; #fineExposures=[]; #deliveryExposures=new Map();
  #journalBase=0; #coarseBase=0; #guidanceBase=0; #fineBase=0; #lastType=null;
  #identities=new Set(); #templates=new Map();
  constructor({manifest,resolveTemplate,validateEvent=null}){
    if(typeof resolveTemplate!=='function')fail('TEMPLATE_RESOLVER_REQUIRED');
    this.resolveTemplate=resolveTemplate;this.validateEvent=validateEvent;
    this.#state=fresh(manifest);this.#view=readonly(this.#state);
  }
  get state(){return this.#view;}
  snapshot(){return copy(this.#state);}
  legacySnapshot(){const s=this.snapshot();s.schema=P5_SCHEMA;for(const k of ['declarations','deliveries','work_feedback','learner_feedback','goal_configurations','session_intents','host_costs'])delete s[k];return s;}
  event(id){const event=this.#byId.get(id);return event?copy(event):null;}
  events(){return this.#view.journal;}
  eventsSince(sequence){if(!Number.isInteger(sequence)||sequence<this.#journalBase||sequence>this.#state.sequence)fail('JOURNAL_CURSOR_OUTSIDE_CURRENT_SUFFIX');return this.#view.journal.slice(sequence-this.#journalBase);}
  coarseExposuresSince(offset){if(!Number.isInteger(offset)||offset<this.#coarseBase||offset>this.#coarseBase+this.#state.exposures.length)fail('EXPOSURE_CURSOR_OUTSIDE_CURRENT_SUFFIX');return this.#view.exposures.slice(offset-this.#coarseBase);}
  export(){if(this.#journalBase)fail('FULL_ARCHIVE_REQUIRES_DURABLE_STORE');return {schema:JOURNAL_SCHEMA,manifest:copy(this.#state.manifest),journal:copy(this.#state.journal)};}
  canCompact(){const s=this.#state;return (s.sequence===0||this.#lastType==='SESSION_CLOSED')&&!s.active_session_id&&!s.active_trial_id&&!s.active_wait_id&&!this.#activeInstructions.size&&!Object.values(s.deliveries).some(d=>d.status==='STARTED')&&!Object.values(s.visits).some(v=>!v.closed);}
  checkpoint(){
    if(!this.canCompact())fail('CHECKPOINT_REQUIRES_CLOSED_SESSION');const s=this.#state;
    return {schema:'piano.p8.reducer-checkpoint.v1',manifest:copy(s.manifest),roots:Object.fromEntries(ROOT_VALUES.map(k=>[k,copy(s[k])])),
      stats:copy(s.stats),recipes:copy(s.recipes),host_costs:copy(s.host_costs),
      cursors:{sequence:s.sequence,coarse:this.#coarseBase+s.exposures.length,guidance:this.#guidanceBase+this.#guidance.length,fine:this.#fineBase+this.#fineExposures.length}};
  }
  #clearExecution(){
    const s=this.#state;for(const table of [...TABLES.filter(t=>t!=='recipes'),'declarations','deliveries','work_feedback','learner_feedback','goal_configurations','session_intents'])s[table]=Object.create(null);
    s.journal=[];s.exposures=[];this.#byId.clear();this.#activeInstructions.clear();this.#completeSlots.clear();this.#visitInstructions.clear();this.#visitWaits.clear();this.#visitExposures.clear();
    this.#observations.clear();this.#unassessed.clear();this.#work.clear();this.#guidance=[];this.#fineExposures=[];this.#deliveryExposures.clear();
  }
  compactClosed(){
    if(!this.canCompact())fail('COMPACTION_REQUIRES_CLOSED_SESSION');this.#journalBase=this.#state.sequence;this.#coarseBase+=this.#state.exposures.length;this.#guidanceBase+=this.#guidance.length;this.#fineBase+=this.#fineExposures.length;this.#clearExecution();
    return {sequence:this.#journalBase,execution_tables_retained:0};
  }
  restoreCheckpoint(cp){
    if(this.#state.sequence!==0||cp?.schema!=='piano.p8.reducer-checkpoint.v1'||!eq(cp.manifest,this.#state.manifest)||!Number.isSafeInteger(cp.roots?.sequence)||cp.roots.sequence<0||cp.roots.sequence!==cp.cursors?.sequence)fail('INVALID_REDUCER_CHECKPOINT');
    if(cp.roots.active_session_id!==null||cp.roots.active_trial_id!==null||cp.roots.active_wait_id!==null||!Number.isSafeInteger(cp.roots.last_utc_ms)||!Number.isSafeInteger(cp.roots.completed_appointments)||cp.roots.completed_appointments<0||!cp.stats||!cp.recipes||!cp.host_costs)fail('INVALID_CLOSED_CHECKPOINT_STATE');
    for(const k of ['coarse','guidance','fine'])if(!Number.isSafeInteger(cp.cursors[k])||cp.cursors[k]<0)fail('INVALID_CHECKPOINT_CURSOR');
    this.#clearExecution();for(const k of ROOT_VALUES)this.#state[k]=copy(cp.roots[k]);
    this.#state.stats=copy(cp.stats);this.#state.recipes=copy(cp.recipes);this.#state.host_costs=copy(cp.host_costs);
    this.#journalBase=cp.cursors.sequence;this.#coarseBase=cp.cursors.coarse;this.#guidanceBase=cp.cursors.guidance;this.#fineBase=cp.cursors.fine;this.#lastType=cp.roots.sequence?'SESSION_CLOSED':null;

    this.#identities.clear();return this.#view;
  }
  #addIndex(index,key,value){if(!index.has(key))index.set(key,[]);index.get(key).push(value);}
  #projection(event){
    const s=this.#state,p=event.payload,m=createState(s.manifest);
    for(const k of ROOT_VALUES)m[k]=s[k];m.stats=s.stats;
    const add=(table,id)=>{if(typeof id==='string'&&Object.hasOwn(s[table],id))m[table][id]=s[table][id];};
    const visit=(id,all=false)=>{
      const v=s.visits[id];if(!v)return;
      m.visits[id]={...v,trials:m.visits[id]?.trials??[]};
      if(all)for(const tid of v.trials)trial(tid,true);
      add('recipes',v.template.recipe_id);
    };
    const trial=(id,includeInVisit=false)=>{
      const t=s.trials[id];if(!t)return;add('trials',id);add('reports',id);visit(t.visit_id);
      if(includeInVisit&&!m.visits[t.visit_id].trials.includes(id))m.visits[t.visit_id].trials.push(id);
    };
    visit(p.visit_id);trial(p.trial_id);for(const id of p.trial_ids??[])trial(id);
    add('instructions',p.instruction_id);const instruction=s.instructions[p.instruction_id];if(instruction)visit(instruction.visit_id);
    add('waits',p.wait_id);const wait=s.waits[p.wait_id];if(wait)visit(wait.visit_id);
    trial(s.active_trial_id);add('waits',s.active_wait_id);
    if(['INSTRUCTION_REQUESTED','VISIT_CLOSED'].includes(event.type))for(const id of this.#activeInstructions)add('instructions',id);
    if(['EXPOSURE_STARTED','TRIAL_STARTED'].includes(event.type)){
      const slots=this.#completeSlots.get(p.visit_id);
      for(const [slot,tid]of slots??[])if(event.type==='EXPOSURE_STARTED'||slot===p.slot_id)trial(tid,true);
    }
    if(['SESSION_OPENED','SESSION_CLOSED'].includes(event.type))add('sessions',p.session_id);
    if(event.type==='VISIT_OPENED'){
      const session=s.sessions[s.active_session_id];
      if(session)m.sessions[s.active_session_id]={...session,visits:[]};
    }
    if(event.type==='SESSION_CLOSED')for(const id of s.sessions[p.session_id]?.visits??[])visit(id,true);
    return m;
  }
  #extra(event){
    const s=this.#state,p=event.payload;
    if(event.type==='LEARNER_FEEDBACK_RECORDED'){
      fields(p,['visit_id','feedback']);const v=s.visits[p.visit_id];
      if(!v||v.closed||Object.hasOwn(s.learner_feedback,p.visit_id))fail('FEEDBACK_REQUIRES_OPEN_UNRECORDED_VISIT');
      const feedback=validateLearnerFeedback(p.feedback,v.template),reports=v.trials.map(id=>s.reports[id]).filter(Boolean);
      if(feedback.assessment==='assessed'&&!reports.length)fail('ASSESSED_FEEDBACK_REQUIRES_TRIAL_REPORT');
      if(feedback.assessment==='not_performed'&&reports.length)fail('NOT_PERFORMED_CONTRADICTS_EXISTING_REPORTS');
      if(feedback.failed_rubric_ids.length&&reports.length&&reports.every(r=>r.outcome==='SUCCESS'))fail('FAILED_RUBRIC_CONTRADICTS_SUCCESS_REPORTS');
      return()=>{s.learner_feedback[p.visit_id]={...copy(feedback),event_id:event.id,at_utc_ms:event.occurred_at_utc_ms,sequence:event.sequence,performance_credit:false};};
    }
    if(event.type==='GOALS_RECORDED'){
      fields(p,['configuration_id','schema','goals','source']);
      if(p.schema!=='piano.p7.goals.v1'||p.source!=='LEARNER_DECLARATION'||typeof p.configuration_id!=='string'||!p.configuration_id||s.goal_configurations[p.configuration_id]||!p.goals||typeof p.goals!=='object'||Array.isArray(p.goals))fail('INVALID_GOALS_CONFIGURATION');
      return()=>{s.goal_configurations[p.configuration_id]={...copy(p),event_id:event.id,at_utc_ms:event.occurred_at_utc_ms,performance_credit:false};};
    }
    if(event.type==='SESSION_INTENT_RECORDED'){
      fields(p,['intent_id','schema','session_id','budget_seconds','preferred_node_id','learner_readiness','source']);
      if(p.schema!=='piano.p7.session-intent.v1'||p.source!=='LEARNER_DECLARATION'||typeof p.intent_id!=='string'||!p.intent_id||s.session_intents[p.intent_id]||!s.sessions[p.session_id]||s.sessions[p.session_id].closed)fail('INVALID_SESSION_INTENT');
      if(!(p.budget_seconds===null||positive(p.budget_seconds))||!(p.preferred_node_id===null||typeof p.preferred_node_id==='string'&&p.preferred_node_id.length>0&&p.preferred_node_id.length<=2048))fail('INVALID_SESSION_INTENT_VALUES');
      if(!['ready','fatigued','tension','unreported'].includes(p.learner_readiness))fail('INVALID_SESSION_READINESS');
      return()=>{s.session_intents[p.intent_id]={...copy(p),event_id:event.id,at_utc_ms:event.occurred_at_utc_ms,sequence:event.sequence,performance_credit:false};};
    }
    if(event.type==='WORK_FEEDBACK_RECORDED'){
      fields(p,['visit_id','difficulty','source']);const v=s.visits[p.visit_id];
      if(!v||v.closed||!v.trials.some(id=>s.reports[id])||Object.hasOwn(s.work_feedback,p.visit_id))fail('FEEDBACK_REQUIRES_CURRENT_REPORTED_VISIT');
      if(!['comfortable','difficult','unreported'].includes(p.difficulty)||p.source!=='LEARNER_OPTIONAL_FEEDBACK')fail('INVALID_WORK_FEEDBACK');
      return()=>{s.work_feedback[p.visit_id]={difficulty:p.difficulty,source:p.source,event_id:event.id,at_utc_ms:event.occurred_at_utc_ms,performance_credit:false};};
    }
    if(event.type==='DECLARATION_RECORDED'){
      fields(p,['declaration_id','profile','source']);
      if(typeof p.declaration_id!=='string'||!p.declaration_id||p.source!=='LEARNER_DECLARATION'||!p.profile||typeof p.profile!=='object'||Array.isArray(p.profile))fail('INVALID_DECLARATION');
      if(Object.hasOwn(s.declarations,p.declaration_id))fail('DECLARATION_ID_CONFLICT');
      return()=>{s.declarations[p.declaration_id]={...copy(p),event_id:event.id,at_utc_ms:event.occurred_at_utc_ms,retention_credit:false};};
    }
    if(event.type==='DELIVERY_STARTED'){
      fields(p,['delivery_id','visit_id','kind','source','planned_seconds','observed_seconds','content_signature','descriptor','request_wait_seconds']);
      if(!s.visits[p.visit_id]||s.visits[p.visit_id].closed)fail('OPEN_VISIT_REQUIRED');
      if(typeof p.delivery_id!=='string'||!p.delivery_id||s.deliveries[p.delivery_id]||!['SPEECH','MOTOR_ATTEMPT','MODEL','NEUTRAL_PARAMETERS'].includes(p.kind))fail('INVALID_DELIVERY');
      if(!['AUDIO_CONTEXT_RECEIPT','SPEECH_SYNTHESIS_RECEIPT'].includes(p.source)||!positive(p.observed_seconds)||!(p.planned_seconds===null||positive(p.planned_seconds))||!positive(p.request_wait_seconds))fail('INVALID_DELIVERY_CLOCK');
      if(typeof p.content_signature!=='string'||!p.content_signature||!p.descriptor||typeof p.descriptor!=='object')fail('DELIVERY_DESCRIPTOR_REQUIRED');
      return()=>{
        s.deliveries[p.delivery_id]={...copy(p),started_event_id:event.id,at_utc_ms:event.occurred_at_utc_ms,status:'STARTED'};
        s.host_costs.speech_request_wait_seconds+=p.request_wait_seconds;
        const exposure={exposure_id:event.id,at_utc_ms:event.occurred_at_utc_ms,visit_id:p.visit_id,
          descriptor:copy(p.descriptor),delivery_started:true,delivery_ended:false,source:p.source,
          content_signature:p.content_signature,hearing_verified:false,provenance:'P6_HOST_DELIVERY'};
        this.#fineExposures.push(exposure);this.#deliveryExposures.set(p.delivery_id,exposure);
      };
    }
    fields(p,['delivery_id','observed_seconds','complete','reason']);
    const d=s.deliveries[p.delivery_id];
    if(!d||d.status!=='STARTED'||typeof p.complete!=='boolean'||typeof p.reason!=='string'||!p.reason)fail('DELIVERY_NOT_ACTIVE');
    if(!(p.observed_seconds===null||positive(p.observed_seconds)&&p.observed_seconds>=d.observed_seconds))fail('INVALID_DELIVERY_END');
    if(p.complete&&p.observed_seconds===null)fail('COMPLETION_REQUIRES_OBSERVED_CLOCK');
    return()=>{
      d.status=p.complete?'COMPLETE':'INTERRUPTED';d.ended_event_id=event.id;d.end_reason=p.reason;
      d.end_seconds=p.observed_seconds;d.elapsed_seconds=p.observed_seconds===null?null:p.observed_seconds-d.observed_seconds;
      const exposure=this.#deliveryExposures.get(p.delivery_id);
      exposure.delivery_ended=true;exposure.delivery_complete=p.complete;exposure.elapsed_seconds=d.elapsed_seconds;exposure.end_reason=p.reason;
      if(d.elapsed_seconds===null)s.host_costs.unknown_delivery_durations++;
      else if(d.kind==='SPEECH')s.host_costs.speech_emission_seconds+=d.elapsed_seconds;
    };
  }
  prepare(raw){
    fields(raw,['id','sequence','occurred_at_utc_ms','type','payload']);
    if(typeof raw.id!=='string'||!raw.id||raw.id.length>2048||typeof raw.type!=='string'||!raw.type||!raw.payload||typeof raw.payload!=='object'||Array.isArray(raw.payload))fail('INVALID_EVENT');
    const prior=this.#byId.get(raw.id);
    if(prior){if(!eq(prior,raw))fail('EVENT_ID_CONFLICT');return {duplicate:true,event:frozenCopy(prior)};}
    const identity=entityIdentity(raw);if(identity&&this.#identities.has(identity.key))fail('ENTITY_ID_CONFLICT');
    if(raw.sequence!==this.#state.sequence+1)fail('NONCONTIGUOUS_SEQUENCE');
    if(!Number.isSafeInteger(raw.occurred_at_utc_ms)||raw.occurred_at_utc_ms<this.#state.last_utc_ms)fail('CLOCK_MOVED_BACKWARDS');
    const event=copy(raw);this.validateEvent?.(event,this.#view);
    if(['SINGLE_REPORTED','BATCH_REPORTED'].includes(event.type)){
      const visitId=event.payload.visit_id??this.#state.trials[event.payload.trial_id]?.visit_id;
      if(this.#state.learner_feedback[visitId])fail('TRIAL_REPORT_AFTER_FINAL_FEEDBACK');
    }
    let next,extra;
    if(EXTRA_TYPES.has(event.type))extra=this.#extra(event);
    else next=p5Append(this.#projection(event),event,this.resolveTemplate);
    const expected=this.#state.sequence;
    return {event:frozenCopy(event),duplicate:false,apply:()=>{
      if(this.#state.sequence!==expected)fail('STALE_PREPARED_TRANSITION');
      const s=this.#state,p=event.payload;
      if(extra)extra();
      else{
        for(const table of TABLES)for(const [id,row]of Object.entries(next[table])){
          if(table==='visits'){
            const templateId=row.template.template_id;
            if(!this.#templates.has(templateId))this.#templates.set(templateId,row.template);
            row.template=this.#templates.get(templateId);
          }
          if(table==='visits'&&s.visits[id])row.trials=s.visits[id].trials;
          if(table==='sessions'&&s.sessions[id])row.visits=s.sessions[id].visits;
          s[table][id]=row;
        }
        if(event.type==='VISIT_OPENED')s.sessions[s.active_session_id].visits.push(p.visit_id);
        if(event.type==='TRIAL_STARTED')s.visits[p.visit_id].trials.push(p.trial_id);
        for(const k of ROOT_VALUES)s[k]=next[k];s.stats=next.stats;
        for(const exposure of next.exposures){s.exposures.push(exposure);this.#addIndex(this.#visitExposures,exposure.visit_id,exposure);}
      }
      s.sequence=event.sequence;s.last_utc_ms=event.occurred_at_utc_ms;s.journal.push(event);this.#byId.set(event.id,event);
      this.#lastType=event.type;if(identity)this.#identities.add(identity.key);
      this.#index(event);return this.#view;
    }};
  }
  appendForReplay(raw){const patch=this.prepare(raw);if(patch.duplicate)fail('DUPLICATE_EVENT_IN_EXPORT');return patch.apply();}
  #scopedVisit(id){
    const s=this.#state,v=s.visits[id],m={...s,visits:{[id]:v},trials:{},reports:{},instructions:{},waits:{},exposures:this.#visitExposures.get(id)??[]};
    for(const tid of v.trials){m.trials[tid]=s.trials[tid];if(s.reports[tid])m.reports[tid]=s.reports[tid];}
    for(const key of this.#visitInstructions.get(id)??[])m.instructions[key]=s.instructions[key];
    for(const key of this.#visitWaits.get(id)??[])m.waits[key]=s.waits[key];
    return m;
  }
  #index(event){
    const s=this.#state,p=event.payload;
    if(event.type==='INSTRUCTION_REQUESTED'){this.#activeInstructions.add(p.instruction_id);this.#addIndex(this.#visitInstructions,p.visit_id,p.instruction_id);}
    if(['INSTRUCTION_FINISHED','INSTRUCTION_FAILED'].includes(event.type))this.#activeInstructions.delete(p.instruction_id);
    if(event.type==='WAIT_STARTED')this.#addIndex(this.#visitWaits,p.visit_id,p.wait_id);
    if(event.type==='TRIAL_COMPLETED'){
      const t=s.trials[p.trial_id];if(full(t)){if(!this.#completeSlots.has(t.visit_id))this.#completeSlots.set(t.visit_id,new Map());this.#completeSlots.get(t.visit_id).set(t.slot.slot_id,p.trial_id);}
    }
    if(['INSTRUCTION_FINISHED','SINGLE_REPORTED','BATCH_REPORTED'].includes(event.type)){
      this.#guidance.push(...guidanceEvents({...s,journal:[event]}));
    }
    if(event.type==='VISIT_CLOSED'){
      const m=this.#scopedVisit(p.visit_id);this.#work.set(p.visit_id,visitWork(m,p.visit_id));
      if(s.visits[p.visit_id].template.proof_format.control_trials>0){const o=observationFor(m,p.visit_id),feedback=s.work_feedback[p.visit_id];
        if(!s.visits[p.visit_id].template.p7_origin&&!s.visits[p.visit_id].template.p6_origin&&!s.learner_feedback[p.visit_id]){this.#observations.set(p.visit_id,o);return;}
        const declared=s.learner_feedback[p.visit_id],learner=declared?copy(declared):legacyFeedback(feedback?.difficulty,{assessed:o.total_whole_trials>0});
        const row={...o,learner_feedback:learner,reported_difficulty:learner.effort,reported_difficulty_source:declared?.source??feedback?.source??'UNREPORTED'};
        if(learner.assessment!=='assessed'||o.total_whole_trials===0){
          const unassessed={...row,outcome:'UNASSESSED',assessment_status:learner.assessment,performance_credit:false};
          this.#unassessed.set(p.visit_id,unassessed);
        }else this.#observations.set(p.visit_id,row);}
    }
  }
  workFor(id){return copy(this.#work.get(id)??visitWork(this.#scopedVisit(id),id));}
  observation(id){const row=this.#observations.get(id);return row?copy(row):null;}
  unassessedObservation(id){const row=this.#unassessed.get(id);return row?copy(row):null;}
  proofInputs(){
    const s=this.#state;

    const ordered=Object.fromEntries([...this.#observations].sort(([a],[b])=>a<b?-1:a>b?1:0));
    return {evidence:Object.values(ordered).map(copy),exposures:s.exposures.map(x=>{
      const v=s.visits[x.visit_id];return {exposure_id:x.event_id,observation_id:v?.closed_event_id??null,at_utc_ms:x.occurred_at_utc_ms,
        appointment_index:v?.appointment_index??0,scope_ids:[...x.exposure_scope_ids],answer_scope_ids:[...x.exposed_answer_scope_ids],
        source:x.source,channel:x.channel,response_attempted:v?.template.phase==='X'&&x.channel==='learner_attempt',provenance:'P5_CONSERVATIVE_SCOPE'};
    }),fine_exposures:this.#fineExposures.map(copy)};
  }
  guidance(){return this.#guidance.map(copy);}
  guidanceSince(offset){if(offset<this.#guidanceBase)fail('GUIDANCE_CURSOR_OUTSIDE_CURRENT_SUFFIX');return this.#guidance.slice(offset-this.#guidanceBase).map(copy);}
  fineExposuresSince(offset){if(offset<this.#fineBase)fail('FINE_CURSOR_OUTSIDE_CURRENT_SUFFIX');return this.#fineExposures.slice(offset-this.#fineBase).map(copy);}
  closedVisits(){return [...this.#work.keys()];}
}

export class IndexedJournal {
  constructor({manifest,resolveTemplate,store,reducer=null,head=null,validateEvent=null,onCommitted=null}){
    if(typeof store?.commit!=='function')fail('JOURNAL_STORE_REQUIRED');
    this.reducer=reducer??new IndexedReducer({manifest,resolveTemplate,validateEvent});
    this.store=store;this.head=head;this.pending=null;this.queue=Promise.resolve();this.resolveTemplate=resolveTemplate;this.onCommitted=onCommitted;
  }
  get state(){return this.reducer.state;}
  submit(event){
    const work=async()=>{
      if(this.pending&&!eq(this.pending,event))fail('UNSAVED_EVENT_MUST_BE_RETRIED');
      if(!this.pending&&event.sequence<=this.state.sequence&&!this.reducer.event(event.id)&&typeof this.store.getEventById==='function'){
        const prior=await this.store.getEventById(event.id,this.head);if(prior){if(!eq(prior,event))fail('EVENT_ID_CONFLICT');return this.state;}
      }
      const patch=this.reducer.prepare(event);if(patch.duplicate)return this.state;
      this.pending=copy(event);
      const head=await this.store.commit(this.head,patch.event,this.state.manifest);
      patch.apply();this.head=head;this.pending=null;await this.onCommitted?.(patch.event);return this.state;
    };
    const result=this.queue.then(work,work);this.queue=result.catch(()=>{});return result;
  }
  retry(){return this.pending?this.submit(copy(this.pending)):Promise.resolve(this.state);}
  snapshot(){return this.reducer.snapshot();}
  export(){if(this.pending)fail('UNSAVED_EVENT_BLOCKS_NORMAL_EXPORT');return this.reducer.export();}
  recoveryExport(){return {schema:'piano.p6.recovery.v1',committed:this.reducer.export(),pending:this.pending?copy(this.pending):null};}
  async exportArchive(){if(this.pending)fail('UNSAVED_EVENT_BLOCKS_NORMAL_EXPORT');return (await this.store.snapshot(this.state.manifest,{expectedHead:this.head})).journal;}
  async recoveryArchive(){return {schema:'piano.p8.recovery.v1',committed:(await this.store.snapshot(this.state.manifest)).journal,pending:this.pending?copy(this.pending):null};}
}
