import {IndexedReducer,IndexedJournal,copy,stable,fail,JOURNAL_SCHEMA} from './indexed_journal.mjs';
import {createCourseFacts} from './course_facts.mjs';
import {createCourseBindings,parametersOf,validDefinition,LIMITS} from './course_bindings.mjs';
import {CoursePlayer} from './course_player.mjs';
import {verifyPolicyManifest} from './policy_manifest.mjs';
import {sha256} from '../audio/session_compiler.mjs';
import {resumeStatus} from './resume_guard.mjs';
import {loadSchedulerResources} from "../../foundation/module/load_program_resources.mjs";
import {createAdaptiveScheduler,generateScale,legacyCore,Events} from '../portable/piano_runtime.mjs';
import {createCurriculum,exposureDescriptor} from '../curriculum/curriculum.mjs';
import {withResponseFollowups} from '../curriculum/legacy_response_followup.mjs';
export const ARCHIVE_SCHEMA='piano.course-journal.p8.v1';
export const P8_MIGRATION='P8_TO_EARFORGE_PIANO1_SAME_BANK';
export const LEARNING_CONTRACT=Object.freeze({version:'1',journal_schema:JOURNAL_SCHEMA,curriculum_contract:'piano.p7.curriculum.v1',
  success:'EXPLICIT_ASSESSED_LEARNER_REPORT_AFTER_COMPLETE_UNASSISTED_TASK',unknown:'UNASSESSED_NOT_FAILURE_OR_SUCCESS',
  instruction:'COMPLETED_SPEECH_OR_EXPLICIT_READING_CONFIRMATION_NO_COMPREHENSION_INFERRED',
  exposure:'ACTUAL_PRESENTATION_AND_DECLARED_ATTEMPT_KEEP_THEIR_OWN_CHANNEL_AND_TIME',
  progression:'EXACT_HAND_EXTENT_GROUPING_TEMPO_AND_SUPPORT_WITH_OWNED_COLD_CHECKS',
  timing:'OBSERVED_TRANSPORT_AND_SPEECH_SEPARATE_FROM_PHYSICAL_PRACTICE',
  prior_definitions:'EXACT_BOUND_BYTES_AND_EVENT_REPLAY_REQUIRED'});
const P8_ORIGINAL_POLICY={schema:'piano.p8.policy_manifest.v1',version:'p8.1',content_sha256:'80ba3530bc4d34cda844ea2552878f3d49f71de03f7eef56b4890a8fc4b34218',
  base_bank_manifest:{program_id:'piano.p8.earforge',policy_version:'p8.1',content_sha256:'0a1db91d2a0783cf52d00ba0bfda1b47a4f7729f9b4dc7ada7391f3819fbbbf8'}};
const CURRENT_DELIVERY=new Set(['piano.p7.delivery.v1','piano.p8.delivery.v1','piano.p8.delivery.v2']);
const encoder=new TextEncoder(),equal=(a,b)=>stable(a)===stable(b);
const abort=signal=>{if(signal?.aborted)throw Object.assign(new Error('Ouverture annulée ; le journal enregistré reste inchangé.'),{code:'OPEN_ABORTED',name:'AbortError'});};
const defaultYield=()=>new Promise(resolve=>setTimeout(resolve,0));
const defaultDigest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
function archiveShape(raw,manifest,{checkBytes=true,policy=null,migration=null}={}){
  const keys=Object.keys(raw??{}).sort().join(',');
  if(['piano.course-journal.p7.v1','piano.course-journal.p6.v1','piano.adaptive-journal.v1'].includes(raw?.schema))fail('HISTORICAL_BANK_NOT_AVAILABLE');
  if(!raw||raw.schema!==ARCHIVE_SCHEMA||keys!=='definitions,journal,manifest,policy,schema,source_import'||!equal(raw.manifest,manifest)||!equal(raw.journal?.manifest,manifest))fail('ARCHIVE_VERSION_OR_IDENTITY_MISMATCH');
  if(migration!==null&&migration!==P8_MIGRATION)fail('UNKNOWN_ARCHIVE_MIGRATION');
  if(migration===P8_MIGRATION){if(!equal(raw.policy,P8_ORIGINAL_POLICY)||!equal(manifest,P8_ORIGINAL_POLICY.base_bank_manifest))fail('ORIGINAL_P8_POLICY_AND_BANK_REQUIRED');}
  else if(!equal(raw.policy,policy))fail(equal(raw.policy,P8_ORIGINAL_POLICY)?'P8_EXPLICIT_SAME_BANK_MIGRATION_REQUIRED':'P8_IMPORTED_POLICY_MISMATCH');
  if(raw.journal?.schema!==JOURNAL_SCHEMA||Object.keys(raw.journal).sort().join(',')!=='journal,manifest,schema'||!Array.isArray(raw.journal.journal)||raw.journal.journal.length>LIMITS.journal_events)fail('JOURNAL_ARCHIVE_LIMIT');
  if(!Array.isArray(raw.definitions)||raw.definitions.length>LIMITS.definitions)fail('DEFINITION_ARCHIVE_LIMIT');
  if(raw.definitions.some(d=>!CURRENT_DELIVERY.has(d.delivery?.schema)))fail('HISTORICAL_DEFINITION_NOT_AVAILABLE');
  if(checkBytes&&encoder.encode(stable(raw)).byteLength>LIMITS.archive_bytes)fail('ARCHIVE_BYTES_LIMIT');
}

export async function createCourseProgram({loader,manifest,policyManifest,readPolicyBytes,store,host,digest=defaultDigest,declaration=null,goals=null,options={},
  signal=null,onProgress=()=>{},yieldControl=defaultYield,batchEvents=192,maxBatchMs=10}={}){

  if(!options||typeof options!=='object'||Array.isArray(options)||Object.keys(options).length)fail('P7_VOLATILE_POLICY_OPTIONS_NOT_SUPPORTED');
  if(!store?.loadCurrent||!store?.readEvents||!store?.saveCheckpoint||!store?.snapshot||!store?.putDefinition||!store?.replaceAdaptive||!host?.clock||!host?.ids)fail('P8_CURRENT_STATE_STORE_REQUIRED');
  if(!Number.isInteger(batchEvents)||batchEvents<1||batchEvents>1000||maxBatchMs<=0||maxBatchMs>50)fail('REPLAY_BATCH_BOUND');
  const mark=(stage,completed,total,extra={})=>onProgress({stage,completed,total,...extra});
  mark('POLICY_SOURCE_VERIFICATION',0,null);const sourcePolicy=await verifyPolicyManifest(policyManifest,{baseManifest:manifest,readBytes:readPolicyBytes,digest,yieldControl,signal});
  if(sourcePolicy.schema!=='piano.p8.policy_manifest.v1')fail('P8_CURRENT_POLICY_REQUIRED');
  const policy={schema:'earforge.piano.learning-contract.v1',version:LEARNING_CONTRACT.version,base_bank_manifest:copy(manifest),
    content_sha256:await digest(encoder.encode(stable({contract:LEARNING_CONTRACT,base_bank_manifest:manifest})))};
  if(typeof store.bindPolicy!=='function')fail('POLICY_AWARE_STORE_REQUIRED');await store.bindPolicy(policy);
  abort(signal);mark('RESOURCE_LOADING',0,null);const bundle=await loadSchedulerResources(loader);abort(signal);
  const p7Bundle=withResponseFollowups(bundle);
  const components=typeof loader.catalogue==='function'?await loader.catalogue('component_guidance'):{components:[]},componentMap=new Map();
  for(const row of components.components){const prior=componentMap.get(row.recipe_id);if(prior&&!equal(prior,row.required_recipe_ids))fail('COMPONENT_RECIPE_CONFLICT');componentMap.set(row.recipe_id,copy(row.required_recipe_ids));}
  const componentRecipes=id=>componentMap.get(id)??[];
  function environment(profile,selectedGoals){
    const scheduler=createAdaptiveScheduler(p7Bundle,legacyCore,{generateScale,options}),curriculum=createCurriculum({declaration:profile,goals:selectedGoals,legacyScheduler:scheduler,options});
    const bank=createCourseBindings({loader,scheduler,generateScale,Events,digest}),validatedOrdinaryPreparation=new Set(),speechContracts=new Map(),cueContracts=new Map();let facts;
    const temporal=(state,visit_id,now_utc_ms)=>resumeStatus({state,visit_id,now_utc_ms,
      work_freshness_days:options.work_freshness_days??curriculum.graph.policy_choices.local_freshness_days,
      absence_recheck_days:scheduler.policy.DEFAULT_POLICY.absence_recheck_days});
    const validateEvent=(e,s)=>{
      if(e.type==='TRIAL_STARTED'&&(s.visits[e.payload.visit_id]?.template.p7_origin??s.visits[e.payload.visit_id]?.template.p6_origin)&&temporal(s,e.payload.visit_id,e.occurred_at_utc_ms).status==='RESTART_WHOLE_CONTROL_REQUIRED')fail('STALE_PARTIAL_CONTROL_REQUIRES_NEW_BLOCK');
      if(e.type==='TRIAL_COMPLETED'){
        const trial=s.trials[e.payload.trial_id],v=trial&&s.visits[trial.visit_id];
        if((v?.template.p7_origin??v?.template.p6_origin)){const days=Math.min(options.work_freshness_days??curriculum.graph.policy_choices.local_freshness_days,scheduler.policy.DEFAULT_POLICY.absence_recheck_days);
          if(e.occurred_at_utc_ms-trial.started_at_utc_ms>=days*86400000)fail('STALE_CONTINUOUS_TRANSPORT_RECEIPT');}
      }
      if(e.type==='VISIT_OPENED'){
        const d=bank.definitions.get(e.payload.template_id);if(!d)fail('IMPORTED_TEMPLATE_DEFINITION_MISSING');
        if(d.kind==='ADAPTIVE_SCALE'){
          const p=d.parameters,dependsOnPrefix=p.preparation.neighbour_preparation!==null||p.preparation.oral_variant==='PARAMETERS_ONLY';

          if(!dependsOnPrefix&&validatedOrdinaryPreparation.has(d.template_id))return;
          const f=facts.state(e.occurred_at_utc_ms);
          scheduler.validatePreparationEnvelope(p.generation_spec,p.phase,p.preparation,f,legacyCore.withP7ColdProfile(f.context));
          if(!dependsOnPrefix)validatedOrdinaryPreparation.add(d.template_id);
        }
      }
      if(e.type==='DELIVERY_STARTED'){
        const v=s.visits[e.payload.visit_id],block=v&&bank.blocks.get(v.template.template_id);if(!(v?.template.p7_origin??v?.template.p6_origin)||!block)fail('P6_DELIVERY_REQUIRES_RECONSTRUCTED_VISIT');
        const kind=e.payload.descriptor?.kind;if(!['ANSWER_DISCLOSURE','NEUTRAL_PARAMETERS','MOTOR_ATTEMPT','LEGACY_CONSERVATIVE'].includes(kind))fail('EXPOSURE_KIND_NOT_BOUND');
        if(!equal(e.payload.descriptor,exposureDescriptor(block,{kind})))fail('EXPOSURE_DESCRIPTOR_NOT_RECONSTRUCTED');
        if(e.payload.kind==='MOTOR_ATTEMPT')fail('TRANSPORT_CANNOT_ATTEST_PHYSICAL_PIANO_ATTEMPT');
        if(e.payload.kind==='SPEECH'){
          if(!speechContracts.has(v.template.template_id)){
            const binding=bank.bindings.exportTemplate(v.template.template_id),rows=binding.guidance.flatMap(g=>g.chunks.map((text,i)=>({hash:sha256(text),variant:g.variant,reveals:g.chunk_exposures?.[i]?.reveals_answer??g.reveals_answer})));
            speechContracts.set(v.template.template_id,rows);
            cueContracts.set(v.template.template_id,new Map(Object.entries(binding.playbacks).flatMap(([playback_id,p])=>(p.play_segments??[]).filter(segment=>segment.cue?.reveals_reserved_answer===false).map(({cue})=>[cue.cue_id,{playback_id,hash:sha256(cue.text_fr)}]))));
          }
          const instruction=facts.activeInstructionFor(e.payload.visit_id);
          const matched=speechContracts.get(v.template.template_id).some(row=>row.hash===e.payload.content_signature&&row.variant===instruction?.variant&&
            (equal(e.payload.descriptor,exposureDescriptor(block,{kind:row.reveals?'ANSWER_DISCLOSURE':'NEUTRAL_PARAMETERS'}))||
              !row.reveals&&kind==='LEGACY_CONSERVATIVE'&&!(block.source_object?.p5_spec||block.source_object?.generation_spec)&&equal(e.payload.descriptor,exposureDescriptor(block,{kind:'LEGACY_CONSERVATIVE'}))));
          const trial=s.trials[s.active_trial_id],activeCue=trial?.visit_id===e.payload.visit_id&&trial.status==='PLAYING'?Object.keys(trial.cues).find(id=>trial.cues[id].status==='STARTED'):null;
          const cue=activeCue&&cueContracts.get(v.template.template_id).get(activeCue),matchedCue=cue&&cue.playback_id===trial.slot.playback_id&&cue.hash===e.payload.content_signature&&kind==='NEUTRAL_PARAMETERS';
          if(!(matched||matchedCue)||e.payload.source!=='SPEECH_SYNTHESIS_RECEIPT')fail('SPEECH_EXPOSURE_NOT_BOUND_TO_ACTIVE_AUTHORED_INSTRUCTION');
        }else if(e.payload.kind==='MODEL'){
          const trial=s.trials[s.active_trial_id];if(trial?.visit_id!==e.payload.visit_id||trial.slot.kind!=='MODEL'||e.payload.content_signature!==v.template.task_signature||
            e.payload.source!=='AUDIO_CONTEXT_RECEIPT'||!equal(e.payload.descriptor,exposureDescriptor(block,{kind:'ANSWER_DISCLOSURE'})))fail('MODEL_EXPOSURE_NOT_BOUND_TO_ACTIVE_MODEL');
        }else fail('UNSUPPORTED_DELIVERY_KIND');
      }
      if(e.type==='DECLARATION_RECORDED'){

        createCurriculum({declaration:e.payload.profile,goals:selectedGoals,legacyScheduler:scheduler,options});
      }
      if(e.type==='GOALS_RECORDED')createCurriculum({declaration:profile,goals:e.payload.goals,legacyScheduler:createAdaptiveScheduler(p7Bundle,legacyCore,{generateScale,options}),options});
    };
    const reducer=new IndexedReducer({manifest,resolveTemplate:bank.bindings.resolveTemplate,validateEvent});
    facts=createCourseFacts({reducer,curriculum,scheduler,componentRecipes,bundle:p7Bundle});return {scheduler,curriculum,bank,reducer,facts,temporal};
  }
  function declarationFrom(events){let last=declaration;for(const e of events)if(e.type==='DECLARATION_RECORDED')last=e.payload?.profile;return last;}
  function goalsFrom(events){let last=goals??{};for(const e of events)if(e.type==='GOALS_RECORDED')last=e.payload.goals;return last;}
  async function restoreDefinitions(env,definitions,{signal:cancel=signal,progress=onProgress}={}){
    abort(cancel);if(definitions.some(d=>!CURRENT_DELIVERY.has(d.delivery?.schema)))fail('HISTORICAL_DEFINITION_NOT_AVAILABLE');
    const seen=new Set();let materialized=0;
    for(const [i,d]of definitions.entries()){
      abort(cancel);validDefinition(d);if(seen.has(d.template_id))fail('DUPLICATE_TEMPLATE_DEFINITION');seen.add(d.template_id);
      const built=await env.bank.restore(d),binding=built.owner.exportTemplate(built.template.template_id);
      if(d.delivery&&d.kind==='ADAPTIVE_SCALE')env.curriculum.registerRestoredNode({node_id:d.delivery.node_id,target_id:built.template.target_id,generation_spec:d.parameters.generation_spec,phase:d.parameters.phase});
      materialized+=Object.values(binding.playbacks).reduce((n,p)=>n+p.plan.events.length,0);if(materialized>LIMITS.materialized_events)fail('MATERIALIZATION_SIZE_LIMIT');
      progress({stage:'DEFINITIONS',completed:i+1,total:definitions.length});await yieldControl();
    }
  }
  async function restore(raw,{strictUsed=true,signal:cancel=signal,progress=onProgress}={}){
    const env=environment(declarationFrom(raw.journal.journal),goalsFrom(raw.journal.journal));await restoreDefinitions(env,raw.definitions,{signal:cancel,progress});
    const log=raw.journal.journal,used=new Set();let started=performance.now();
    for(let i=0;i<log.length;i++){
      abort(cancel);const e=log[i];if(e.type==='VISIT_OPENED')used.add(e.payload.template_id);env.reducer.appendForReplay(e);
      if((i+1)%batchEvents===0||performance.now()-started>=maxBatchMs){env.facts.update();progress({stage:'JOURNAL_REPLAY',completed:i+1,total:log.length});await yieldControl();abort(cancel);started=performance.now();}
    }
    env.facts.update();if(strictUsed&&raw.definitions.some(d=>!used.has(d.template_id)))fail('UNREFERENCED_IMPORTED_DEFINITION');
    progress({stage:'JOURNAL_REPLAY',completed:log.length,total:log.length});return env;
  }
  mark('CURRENT_STATE_LOADING',0,null);const saved=await store.loadCurrent(manifest);abort(signal);
  if(!equal(saved.policy,policy))fail('P8_STORED_POLICY_MISMATCH');
  if(saved.head.sequence>LIMITS.journal_events||saved.definitions.length>LIMITS.definitions)fail('STORED_PROGRAM_BOUND_EXCEEDED');
  const initialProfile=declarationFrom(saved.configuration_events),initialGoals=goalsFrom(saved.configuration_events);
  let env=environment(initialProfile,initialGoals);await restoreDefinitions(env,saved.definitions);
  const resumeDiagnostics={checkpoint_status:saved.checkpoint_status,checkpoint_used:false,checkpoint_error:saved.checkpoint_error??null,replayed_events:0,checkpoint_writes:0,checkpoint_write_error:null};
  if(saved.checkpoint){try{env.reducer.restoreCheckpoint(saved.checkpoint.payload.reducer);env.facts.restoreCheckpoint(saved.checkpoint.payload.facts);resumeDiagnostics.checkpoint_used=true;}
    catch(error){resumeDiagnostics.checkpoint_status='REBUILD_REQUIRED';resumeDiagnostics.checkpoint_error=error.code??error.message;env=environment(initialProfile,initialGoals);await restoreDefinitions(env,saved.definitions);}}
  let pendingCheckpoint=null,replayCursor=env.reducer.state.sequence;
  while(replayCursor<saved.head.sequence){
    abort(signal);const page=await store.readEvents({after:replayCursor,limit:batchEvents,head:saved.head});let started=performance.now();
    for(const e of page){env.reducer.appendForReplay(e);replayCursor=e.sequence;resumeDiagnostics.replayed_events++;
      if(e.type==='SESSION_CLOSED'&&env.reducer.canCompact()){
        env.facts.update();
        if(e.sequence===saved.last_closed_sequence)pendingCheckpoint={payload:{reducer:env.reducer.checkpoint(),facts:env.facts.checkpoint()},prefix:{generation:saved.head.generation,sequence:e.sequence,event_id:e.id,event_sha256:await digest(encoder.encode(stable(e)))}};
        env.reducer.compactClosed();
      }
      if(performance.now()-started>=maxBatchMs){env.facts.update();await yieldControl();abort(signal);started=performance.now();}
    }
    env.facts.update();mark('JOURNAL_SUFFIX_REPLAY',replayCursor,saved.head.sequence,{replayed_events:resumeDiagnostics.replayed_events});await yieldControl();
  }
  env.facts.update();abort(signal);
  if(pendingCheckpoint){try{await store.saveCheckpoint(saved.head,manifest,pendingCheckpoint.payload,{prefix:pendingCheckpoint.prefix,policy});resumeDiagnostics.checkpoint_writes++;}catch(error){resumeDiagnostics.checkpoint_write_error=error.code??error.message;}}
  let replaced=false,runActive=false;const preparedSelections=new WeakMap();
  const journal=new IndexedJournal({manifest,resolveTemplate:env.bank.bindings.resolveTemplate,store,reducer:env.reducer,head:saved.head,onCommitted:async event=>{env.facts.update();if(event.type==='SESSION_CLOSED'&&env.reducer.canCompact())await writeCheckpoint();}});
  async function writeCheckpoint(){
    env.facts.update();const payload={reducer:env.reducer.checkpoint(),facts:env.facts.checkpoint()};let result;
    try{result={stored:true,...await store.saveCheckpoint(journal.head,manifest,payload,{policy})};resumeDiagnostics.checkpoint_writes++;resumeDiagnostics.checkpoint_write_error=null;}
    catch(error){resumeDiagnostics.checkpoint_write_error=error.code??error.message;result={stored:false,error:resumeDiagnostics.checkpoint_write_error,committed_history_preserved:true};}
    env.reducer.compactClosed();return result;
  }
  const player=new CoursePlayer({journal,...host,bindings:env.bank.bindings,blockForTemplate:id=>env.bank.blocks.get(id)});
  function live(){if(replaced)fail('PROGRAM_REOPEN_REQUIRED_AFTER_IMPORT');if(journal.pending)fail('UNSAVED_EVENT_BLOCKS_NEXT_ACTION');}
  const assertHostClock=()=>{const now=host.clock.utc();if(!Number.isSafeInteger(now)||now<journal.state.last_utc_ms)fail('HOST_CLOCK_BEFORE_JOURNAL');return now;};
  const state=()=>env.facts.state(assertHostClock());
  function sessionIntent(sessionId=journal.state.active_session_id){
    return env.facts.sessionIntent(sessionId);
  }
  function remainingBudget(){
    const intent=sessionIntent(),session=journal.state.sessions[journal.state.active_session_id];
    if(!intent||intent.budget_seconds===null||!session)return null;
    const elapsed=(host.clock.utc()-session.opened_at_utc_ms)/1000;if(elapsed<0)fail('BUDGET_CLOCK_MOVED_BACKWARDS');return Math.max(0,intent.budget_seconds-elapsed);
  }
  function currentReadiness(){
    const sessionId=journal.state.active_session_id,latest=env.facts.currentMetadata().latest_readiness;

    if(!latest||latest.session_id!==sessionId&&latest.value==='ready')return null;
    return {...latest,carried_from_previous_session:latest.session_id!==sessionId};
  }
  const blockedReadiness=()=>{const r=currentReadiness();return r&&['fatigued','tension'].includes(r.value)?r:null;};
  const admittedBudget=requested=>{const current=remainingBudget();return current===null?requested:requested===null?current:Math.min(current,requested);};
  async function prepare(selection){
    live();if(!['READY','BLOCK'].includes(selection?.status))return selection;
    const b=selection.block;if(!b?.curriculum_node_id)fail('CURRICULUM_BOUND_BLOCK_REQUIRED');
    if(b.kind==='FOUNDATION')fail('RETIRED_FOUNDATION_VISIT');
    const delivery={schema:b.kind==='ADAPTIVE_SCALE'?'piano.p8.delivery.v2':'piano.p8.delivery.v1',transport:'SEQUENTIAL',node_id:b.curriculum_node_id};
    const built=await env.bank.materialize(b.kind,parametersOf(b),delivery),f=state();
    if(b.kind==='ADAPTIVE_SCALE')env.scheduler.validatePreparationEnvelope(built.definition.parameters.generation_spec,b.phase,built.definition.parameters.preparation,f,legacyCore.withP7ColdProfile(f.context));
    await store.putDefinition(journal.head,manifest,built.definition);env.bank.register(built);
    if(b.kind==='ADAPTIVE_SCALE')env.curriculum.registerRestoredNode({node_id:b.curriculum_node_id,target_id:built.template.target_id,generation_spec:b.generation_spec,phase:b.phase});
    const result={...selection,template:copy(built.template),definition:copy(built.definition),block:{...built.block,...b}};
    preparedSelections.set(result,{sequence:journal.state.sequence,generation:journal.head.generation,at_utc_ms:host.clock.utc(),available_seconds:selection.p7_available_seconds??null});return result;
  }
  async function selectNext({available_seconds=null,...overrides}={}){
    live();if(runActive||env.facts.openVisits().length||journal.state.active_trial_id||journal.state.active_wait_id)fail('FINISH_OR_RECOVER_ACTIVE_WORK_BEFORE_SCHEDULING');
    assertHostClock();
    if(Object.hasOwn(overrides,'learner_readiness'))fail('READINESS_REQUIRES_DURABLE_SESSION_INTENT');
    await yieldControl();live();const f=state(),intent=sessionIntent(),readiness=currentReadiness(),ctx={...f.context,...(intent?.preferred_node_id?{preferred_node_id:intent.preferred_node_id}:{}),...overrides,
      ...(readiness?{learner_readiness:readiness.value,learner_readiness_source:readiness.source,learner_readiness_sequence:readiness.sequence}:{})};
    if(ctx.preferred_node_id?.startsWith('EARFORGE:FOUNDATION_NODE:v1:'))delete ctx.preferred_node_id;
    const budget=admittedBudget(available_seconds);
    const selection=env.curriculum.selectNext(f,ctx,{available_seconds:budget,execution_mode:'INTERACTIVE_BOUNDARIES_WITH_UNMEASURED_VOICE'});return prepare({...selection,p7_available_seconds:budget});
  }
  async function exportState(){
    live();const log=await journal.exportArchive(),ids=new Set(log.journal.filter(e=>e.type==='VISIT_OPENED').map(e=>e.payload.template_id));
    return {schema:ARCHIVE_SCHEMA,manifest:copy(manifest),policy:copy(policy),source_import:copy(saved.source_import),definitions:[...ids].map(id=>copy(env.bank.definitions.get(id)??fail('DEFINITION_ARCHIVE_GAP'))),journal:log};
  }
  async function validateArchive(raw,{signal:cancel=null,onProgress:progress=onProgress,migration=null,sourceArchiveBytes=null}={}){
    abort(cancel);archiveShape(raw,manifest,{policy,migration});raw=copy(raw);let sourceArchive=null;
    if(migration===P8_MIGRATION){
      if(!(sourceArchiveBytes instanceof Uint8Array)||sourceArchiveBytes.byteLength>LIMITS.archive_bytes)fail('ORIGINAL_ARCHIVE_BYTES_REQUIRED');
      const bytes=sourceArchiveBytes.slice();let decoded;
      try{decoded=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{fail('ORIGINAL_ARCHIVE_UTF8_JSON_REQUIRED');}
      if(!equal(decoded,raw))fail('ORIGINAL_ARCHIVE_BYTES_MISMATCH');
      sourceArchive={bytes,sha256:await digest(bytes),byte_length:bytes.byteLength};
    }
    await yieldControl();abort(cancel);const checked=await restore(raw,{signal:cancel,progress});abort(cancel);
    const result={validated_only:true,schema:ARCHIVE_SCHEMA,journal:checked.reducer.export(),definitions:copy(raw.definitions),
      source_archive:sourceArchive,
      source_import:migration===P8_MIGRATION?{schema:'piano.p8.explicit-envelope-migration.v1',migration,source_schema:raw.schema,source_manifest:copy(raw.manifest),
        source_policy:copy(P8_ORIGINAL_POLICY),prior_source_import:copy(raw.source_import??null),canonical_archive_sha256:await digest(encoder.encode(stable(raw))),
        original_archive_sha256:sourceArchive.sha256,original_archive_bytes:sourceArchive.byte_length,
        source_events_sha256:await digest(encoder.encode(stable(raw.journal.journal))),source_definitions_sha256:await digest(encoder.encode(stable(raw.definitions))),
        events_preserved:raw.journal.journal.length,events_rewritten:0,definitions_rewritten:0,new_learner_successes:0,
        original_archive_storage:'SEPARATE_BYTES_EXPLICIT_EXPORT_ONLY',assessment_policy:'EXACT_SELF_REPORTS_REVALIDATED_NO_NEW_CREDIT'}:copy(raw.source_import),
      evidence_count:checked.facts.state(host.clock.utc()).evidence.length,p5_scopes_preserved:true};
    abort(cancel);return result;
  }
  async function importArchive(raw,opts={}){
    live();if(runActive||player.active)fail('STOP_BEFORE_IMPORT');const expectedHead=copy(journal.head);
    const result=await store.replaceAdaptive(raw,{manifest,expectedHead,validateArchive:x=>validateArchive(x,opts),signal:opts?.signal});replaced=true;return result;
  }
  async function executeRun(selection,{visit_id=host.ids('visit'),onResults,onStep=()=>{}}={},resumeExisting=false){
    live();if(runActive)fail('RUN_ALREADY_ACTIVE');if(!selection?.template)fail('PREPARE_BEFORE_RUN');
    assertHostClock();
    if(!resumeExisting){
      if(blockedReadiness())fail('LEARNER_READINESS_REQUIRES_PAUSE_OR_REVIEW');
      const prepared=preparedSelections.get(selection);if(!prepared||prepared.sequence!==journal.state.sequence||prepared.generation!==journal.head.generation)fail('SELECTION_STATE_CHANGED_REPLAN_REQUIRED');
      const elapsed=(host.clock.utc()-prepared.at_utc_ms)/1000;if(elapsed<0)fail('BUDGET_CLOCK_MOVED_BACKWARDS');
      const offered=prepared.available_seconds===null?null:Math.max(0,prepared.available_seconds-elapsed),budget=admittedBudget(offered);
      const minimum=selection.minimum_non_speech_seconds??selection.template.materialized_clocks?.transport_and_authored_wait_seconds??0;
      if(budget!==null&&(budget<=0||minimum>budget))return {status:'DEFERRED_BEFORE_VISIT',reason:'ACTUAL_BUDGET_REQUIRES_REPLAN',new_visit_created:false};
    }
    runActive=true;
    const guardedStep=async context=>{
      const step=context.step,t=context.template;
      const readinessGate=()=>step.kind!=='RESULTS'&&blockedReadiness()?{proceed:false,reason:'LEARNER_READINESS_REQUIRES_PAUSE_OR_REVIEW'}:null;
      const before=readinessGate();if(before)return before;
      const cost=step.kind==='TRIAL'?t.slots.find(s=>s.slot_id===step.slot_id)?.transport_seconds??0:step.kind==='WAIT'?t.waits.find(w=>w.step_id===step.step_id)?.duration_seconds??0:0;
      const budgetGate=()=>{const budget=remainingBudget();return step.kind!=='RESULTS'&&budget!==null&&(budget<=0||cost>budget)?{proceed:false,reason:'PERSISTED_SESSION_BUDGET_AT_BOUNDARY'}:null;};
      const beforeBudget=budgetGate();if(beforeBudget)return beforeBudget;
      const permission=await onStep(context);

      await player.eventQueue;live();assertHostClock();
      return readinessGate()||budgetGate()||permission;
    };
    try{return await player.runTemplate({template_id:selection.template.template_id,visit_id,onResults,onStep:guardedStep});}finally{runActive=false;env.facts.update();}
  }
  async function run(selection,runOptions={}){
    if(Object.hasOwn(runOptions,'resume_existing'))fail('PUBLIC_RESUME_OVERRIDE_NOT_ALLOWED');
    return executeRun(selection,runOptions,false);
  }
  async function resume(visit_id,options={}){
    live();const visit=journal.state.visits[visit_id];if(!visit||visit.closed)fail('OPEN_VISIT_REQUIRED');
    const check=env.temporal(journal.state,visit_id,host.clock.utc());if(check.status==='RESTART_WHOLE_CONTROL_REQUIRED')return check;
    return executeRun({template:visit.template},{...options,visit_id},true);
  }
  async function restartStaleVisit(visit_id){
    live();if(runActive||player.active)fail('STOP_BEFORE_STALE_RESTART');const check=env.temporal(journal.state,visit_id,host.clock.utc());
    if(check.status!=='RESTART_WHOLE_CONTROL_REQUIRED')fail('STALE_RESTART_NOT_REQUIRED');
    if(env.facts.openVisits().some(id=>id!==visit_id))fail('OTHER_OPEN_VISIT_BLOCKS_NEW_SESSION');
    const sessionId=journal.state.visits[visit_id].session_id;
    await player.closeVisit(visit_id,'stale-partial-control-preserved-new-whole-block-required');
    await player.closeSession(sessionId,'long-interruption-replan-explicit');
    return {...check,status:'OLD_WORK_PRESERVED_NEW_SESSION_REQUIRED',new_learner_reports_created:0};
  }
  const retiredVisits=env.facts.openVisits().filter(id=>journal.state.visits[id].template.foundation&&
    env.temporal(journal.state,id,host.clock.utc()).status!=='RESULTS_ONLY_OR_CLOSE');
  if(retiredVisits.length){
    await player.recoverAfterProcessLoss();
    for(const id of retiredVisits)await player.closeVisit(id,'retired-keyboard-course-preserve-recorded-work');
  }
  mark('READY',journal.state.sequence,journal.state.sequence);
  return Object.freeze({journal,player,bindings:env.bank.bindings,scheduler:env.scheduler,curriculum:env.curriculum,bundle,
    prepare,selectNext,run,resume,restartStaleVisit,validateArchive,importArchive,export:exportState,
    hasOriginalImport:()=>Boolean(saved.source_archive_info),
    exportOriginalImport:async()=>{live();return typeof store.getSourceArchive==='function'?store.getSourceArchive({expectedHead:copy(journal.head)}):null;},
    resumeStatus:visit_id=>env.temporal(journal.state,visit_id,host.clock.utc()),
    recoveryExport:async()=>({schema:'piano.p8.unsaved-recovery.v1',policy:copy(policy),manifest:copy(manifest),definitions:[...env.bank.definitions.values()].map(copy),
      recovery:await journal.recoveryArchive(),normal_import_admitted:false,purpose:'Manual recovery of an unresolved exact write; never auto-merge into a changed generation.'}),
    checkpoint:()=>{live();return writeCheckpoint();},diagnostics:()=>copy({...resumeDiagnostics,current_sequence:journal.state.sequence,resident_suffix_events:journal.state.journal.length,store_metrics:store.metrics??null,verified_source_policy:sourcePolicy}),
    facts:()=>env.facts.publicSnapshot(host.clock.utc()),costs:()=>env.facts.costs(),
    project:()=>{live();const f=state();return env.curriculum.project(f,f.context);},
    horizons:()=>{live();const f=state();return env.curriculum.horizonReport(f,f.context);},
    openVisits:()=>env.facts.openVisits(),
    sessionIntent,remainingBudget,currentReadiness,
    async recordGoals(nextGoals){live();if(runActive||env.facts.openVisits().length)fail('FINISH_CURRENT_VISIT_BEFORE_GOAL_CHANGE');
      const checked=createCurriculum({declaration:env.facts.currentMetadata().latest_declaration?.profile??initialProfile,goals:nextGoals,legacyScheduler:createAdaptiveScheduler(p7Bundle,legacyCore,{generateScale,options}),options}).graph.goals;
      const same=equal(checked,env.curriculum.graph.goals);
      await player.emit('GOALS_RECORDED',{configuration_id:host.ids('goals'),schema:'piano.p7.goals.v1',goals:copy(checked),source:'LEARNER_DECLARATION'});
      if(!same)replaced=true;return{reopen_program_required:!same,performance_credit:false,goals:copy(checked)};},
    async recordSessionIntent({budget_seconds=null,preferred_node_id=null,learner_readiness='unreported',session_id=journal.state.active_session_id}={}){live();
      if(preferred_node_id!==null&&!env.curriculum.graph.nodes.some(n=>n.node_id===preferred_node_id))fail('SESSION_GOAL_NODE_NOT_AVAILABLE');
      await player.emit('SESSION_INTENT_RECORDED',{intent_id:host.ids('intent'),schema:'piano.p7.session-intent.v1',session_id,budget_seconds,preferred_node_id,learner_readiness,source:'LEARNER_DECLARATION'});
      return{durable:true,session_intent:sessionIntent(session_id),performance_credit:false};},
    async recordLearnerFeedback(visit_id,feedback){live();await player.emit('LEARNER_FEEDBACK_RECORDED',{visit_id,feedback});env.facts.update();return{recorded:true,performance_credit:false};},
    async recordDeclaration(profile){live();if(runActive||env.facts.openVisits().length)fail('FINISH_CURRENT_VISIT_BEFORE_DECLARATION_CHANGE');await player.emit('DECLARATION_RECORDED',{declaration_id:host.ids('declaration'),profile,source:'LEARNER_DECLARATION'});
      const same=equal(profile,initialProfile);if(!same)replaced=true;return {reopen_program_required:!same,performance_credit:false};},
    async repeatInstruction(visit_id,{full=false}={}){live();const v=journal.state.visits[visit_id];if(!v||v.closed)fail('OPEN_VISIT_REQUIRED');const t=env.bank.bindings.resolveTemplate(v.template.template_id),id=full?t.help_guidance_id:t.steps.find(s=>s.kind==='INSTRUCTION')?.guidance_id;
      if(!id)fail('HELP_BINDING_NOT_AVAILABLE');return player.instruction({visit_id,instruction_id:host.ids('instruction'),guidance_id:id});},
    contract:{schema:ARCHIVE_SCHEMA,replay:'VERIFIED_LOCAL_CHECKPOINT_AND_BOUNDED_SUFFIX_OR_FULL_VERIFIED_REBUILD',learning_success:'EXPLICIT_LEARNER_REPORT_ONLY',
      human_playing_observed:false,real_indexed_db_qualified:false,ios_voiceover_qualified:false,history_never_shortened:true,migration_from_p8:'EXPLICIT_SAME_BANK_REPLAY_WITH_ORIGINAL_BYTES',
      readiness_guard:'NEW_WORK_AND_RESUME_EMISSIONS_BLOCKED_UNTIL_EXPLICIT_READY; RESULTS_HELP_EXPORT_CLOSE_REMAIN_AVAILABLE',
      policy_options:'FIXED_BY_VERIFIED_P8_SOURCE_MANIFEST_NO_VOLATILE_OVERRIDE',current_state_is_full_archive:false,full_archive_reads:'EXPLICIT_EXPORT_IMPORT_REBUILD_ONLY',proof_cache_time_policy:'ACTUAL_CLOCK_EVALUATED_ON_EVERY_PROJECTION_NO_TTL',effective_policy_choices:copy(env.curriculum.graph.policy_choices)}});
}
