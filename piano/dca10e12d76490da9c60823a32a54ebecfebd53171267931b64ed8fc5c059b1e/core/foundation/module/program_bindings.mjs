import {fail,copy,stable,validateTemplate} from './piano_journal.mjs';
import {compileAtom} from './earforge_music_adapter.mjs';

const list=(value,key)=>Array.isArray(value)?value:value?.[key]??[];
const unique=items=>[...new Set(items)];
function epoch(value){if(!Number.isSafeInteger(value)||value<0)fail('INVALID_SCHEDULING_EPOCH');return value;}
function seconds(x){const n=typeof x==='number'?x:x?.value??x?.numerator/x?.denominator;if(!Number.isFinite(n)||n<0)fail('INVALID_SOURCE_CLOCK');return n;}
function chunks(text,max=240){
  const words=text.trim().split(/\s+/u),out=[];let part='';
  for(const word of words){if(word.length>max)fail('UNSPEAKABLE_WORD');if(part&&part.length+word.length+1>max){out.push(part);part='';}part+=(part?' ':'')+word;}
  if(part)out.push(part);return out;
}
const COUNT_WORDS=['zéro','une','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze','treize','quatorze','quinze','seize'];

export function createProgramBindings(bundle,{Events,oral}){
  if(typeof Events?.plan!=='function'||typeof oral?.assertSpeechText!=='function')fail('BINDING_DEPENDENCIES_MISSING');
  const targets=new Map(list(bundle.targets,'targets').map(t=>[t.target_id,t]));
  const entries=new Map([...list(bundle.entry_tasks,'tasks'),...list(bundle.optional_degree_tasks,'tasks')].map(t=>[t.task_id,t]));
  const atoms=new Map(list(bundle.atoms,'atoms').map(a=>[a.atom_id,a]));
  const exposures=new Map(list(bundle.atom_exposures,'atoms').map(a=>[a.atom_id,a]));
  const contexts=new Map(list(bundle.contextual_exposures,'contexts').map(a=>[a.context_id,a]));
  const clips=new Map();
  for(const clip of [...list(bundle.clips,'clips'),...list(bundle.entry_clips,'clips')]){
    const previous=clips.get(clip.clip_id);if(previous&&previous.text_fr!==clip.text_fr)fail('CLIP_ID_CONFLICT');clips.set(clip.clip_id,clip);
  }
  const capsules=new Map(list(bundle.capsule_guidance,'capsules').map(c=>[c.capsule_id+'|'+c.variant,c]));
  const entryGuidance=new Map([...list(bundle.entry_guidance,'tasks'),...list(bundle.optional_degree_guidance,'scripts')].map(g=>[g.task_id,g]));
  const templates=new Map(),guidance=new Map(),playbacks=new Map();
  const entryByAtom=new Map([...entries.values()].map(t=>[t.atom_id,t]));
  function atom(id){
    if(atoms.has(id))return atoms.get(id);
    const task=entryByAtom.get(id);
    if(task?.modality==='KEYBOARD')return{atom_id:id,events:task.events,signature:task.signature_metadata,
      transitions_after_q:task.transitions_after_q||[],content_sha256:task.source_content_sha256??null};
    fail('MISSING_ATOM_RESOURCE',id);
  }
  function realization(id){let a=atom(id);const seen=new Set();while(a.realization_atom_id){if(seen.has(a.atom_id))fail('ALIAS_CYCLE');seen.add(a.atom_id);a=atom(a.realization_atom_id);}return a;}
  function speechExposure(clip,contextId,task,afterResponse){
    if(!clip.contains_answer_material)return{reveals_answer:false,exposure_scope_ids:[],answer_scope_ids:[]};
    if(task?.modality==='ORAL'){
      if(!afterResponse)fail('ORAL_ANSWER_BEFORE_RESPONSE_IN_SOURCE');
      return{reveals_answer:true,exposure_scope_ids:task.exposure_by_channel?.post_attempt_answer_readout??task.exposure_scope_ids,
        answer_scope_ids:task.answer_scope_ids||[]};
    }
    const context=contexts.get(contextId);
    if(!context)fail('CONTEXTUAL_SPEECH_EXPOSURES_MISSING',contextId);
    const binding=Object.values(context.speech_channels||{}).find(b=>b.contains_answer_material&&b.clip_ids.includes(clip.clip_id));
    if(!binding)fail('ANSWER_CLIP_NOT_BOUND_TO_CONTEXT',clip.clip_id);
    const raw=entryByAtom.get(contextId)??atom(contextId);
    return{reveals_answer:true,exposure_scope_ids:[...binding.exposure_scope_ids],answer_scope_ids:[...(raw.answer_scope_ids||task?.answer_scope_ids||[])]};
  }
  function putGuidance(template,clipRows,contextId,{variant,task=null,afterResponse=false,afterSlots=[]}={}){
    const id=template.template_id+':guidance:'+template.guidance_ids.length,allChunks=[],chunk_exposures=[];template.guidance_ids.push(id);
    for(const row of clipRows){
      const clip=typeof row==='string'?clips.get(row):row;if(!clip||typeof clip.text_fr!=='string')fail('MISSING_SPEECH_CLIP',String(row));
      oral.assertSpeechText(clip.text_fr);const exposure=speechExposure(clip,contextId,task,afterResponse);
      for(const text of chunks(clip.text_fr)){allChunks.push(text);chunk_exposures.push(copy(exposure));}
    }
    if(!allChunks.length)fail('EMPTY_GUIDANCE_GROUP');
    const reveals=chunk_exposures.some(x=>x.reveals_answer);
    const record={guidance_id:id,template_id:template.template_id,recipe_id:template.recipe_id,
      variant:reveals?variant:'PARAMETERS_ONLY',chunks:allChunks,chunk_exposures,reveals_answer:reveals,
      exposure_scope_ids:unique(chunk_exposures.flatMap(x=>x.exposure_scope_ids)),answer_scope_ids:unique(chunk_exposures.flatMap(x=>x.answer_scope_ids)),
      after_control_slot_ids:[...afterSlots],source_clip_ids:clipRows.filter(x=>typeof x==='string')};
    guidance.set(id,record);return id;
  }
  function baseTemplate(target,phase,variant,profile,proof){
    return{template_id:'P4T:'+target.target_id+':'+phase+':'+variant,target_id:target.target_id,recipe_id:profile.recipe_id??target.task_id??fail('RECIPE_BINDING_REQUIRED'),
      phase,task_signature:target.signature,tempo_bpm:target.bpm,rubric_ids:[...(target.format_rubric_ids?.[phase]||proof.rubric_ids||target.rubric_ids)],
      proof_format:copy(proof),slots:[],waits:[],steps:[],guidance_ids:[],source_refs:[],source_guidance_id:profile.capsule_id??profile.task_id,
      speech_duration_seconds:null,count_in_voice_policy:'SPOKEN_READY_CUE_THEN_MUSICAL_CLICKS_NO_UNQUALIFIED_OVERLAY'};
  }
  function waitStep(t,source,index){
    const duration=seconds(source.duration_seconds);if(duration===0)return;
    const step={step_id:t.template_id+':wait:'+index,category:source.kind,duration_seconds:duration};t.waits.push(step);t.steps.push({kind:'WAIT',step_id:step.step_id});
  }
  function scoped(atomId,channel,task){
    const entry=entryByAtom.get(atomId);
    if(entry)return entry.exposure_by_channel?.[channel]??entry.exposure_scope_ids;
    const e=exposures.get(atomId);if(!e)fail('ATOM_EXPOSURE_BINDING_MISSING',atomId);
    const result=e.exposure_by_channel?.[channel];if(!Array.isArray(result))fail('EXPOSURE_CHANNEL_MISSING',channel);return result;
  }
  function musicSlot(t,music,count,index,target){
    const kind=music.purpose==='MODEL'?'MODEL':music.evidence==='HOLD_SEPARATE'?'HOLD':
      ['WHOLE_TRIALS','LOCAL_ADMISSION_ONLY'].includes(music.evidence)?'CONTROL':'WARMUP';
    const mode=kind==='MODEL'?'MODEL':'SCORED',tempo=music.bpm_override??target.bpm;
    if(!['WARMUP','MODEL'].includes(kind)&&tempo!==target.bpm)fail('SOURCE_SCORED_TEMPO_MISMATCH');
    const raw=realization(music.atom_id),renderAtom={...copy(raw),atom_id:music.atom_id,signature:{...copy(raw.signature),bpm:tempo}};
    delete renderAtom.realization_atom_id;
    const bindings=(music.transitions||[]).map(x=>{
      const clip=clips.get(x.voice_clip_id);if(!clip)fail('MISSING_TRANSITION_CLIP');oral.assertSpeechText(clip.text_fr);
      if(clip.contains_answer_material)fail('REVEALING_CUE_DURING_CONTROL');
      return{after_q:x.after_q,cue_id:t.template_id+':slot:'+index+':cue:'+x.after_q,text_fr:clip.text_fr,reveals_reserved_answer:false};
    });
    const playback=compileAtom(renderAtom,{resolveAtom:atom,Events,mode,count_in_pulses:count?.pulses??0,transition_cue_bindings:bindings});
    if(Math.abs(playback.timing.musical_task_seconds-seconds(music.duration_seconds))>1e-7)fail('SOURCE_MUSIC_CLOCK_MISMATCH');
    if(count&&Math.abs(playback.timing.count_in_seconds-seconds(count.duration_seconds))>1e-7)fail('SOURCE_COUNTIN_CLOCK_MISMATCH');
    const slot_id=t.template_id+':slot:'+index,playback_id=slot_id+':playback';
    const exposure_scope_ids=scoped(music.atom_id,kind==='MODEL'?'teaching_model':'learner_attempt',target);
    const slot={slot_id,atom_id:music.atom_id,kind,tempo_bpm:tempo,playback_id,
      transport_seconds:playback.plan.duration,musical_task_seconds:kind==='MODEL'?0:playback.timing.musical_task_seconds,
      note_coverage_seconds:kind==='MODEL'?0:playback.timing.note_coverage_seconds,
      practice_windows:kind==='MODEL'?[]:copy(playback.practice_windows),
      exposure_scope_ids:[...exposure_scope_ids],answer_scope_ids:[...(entryByAtom.get(music.atom_id)?.answer_scope_ids||raw.answer_scope_ids||[])],
      cues:playback.bound_cues.map(c=>({cue_id:c.cue_id,after_transport_seconds:c.after_transport_seconds})),
      source_tempo_bpm:raw.signature.bpm,tempo_override_source:'PINNED_GUIDANCE_SEQUENCE',source_music:copy(music)};
    playbacks.set(playback_id,{...playback,source_atom_bpm:raw.signature.bpm,source_content_sha256:music.content_sha256??raw.content_sha256??null});t.slots.push(slot);t.steps.push({kind:'TRIAL',slot_id});return slot;
  }
  function compileSequence(t,profile,target,variant){
    let count=null,pending=[],pastControls=[];const spokenCountDescriptions=new Set();
    const sequence=profile.sequence;
    const flush=()=>{
      if(!pending.length)return;
      const index=sequence.indexOf(pending[0]),nextMusic=sequence.slice(index).find(s=>s.kind==='MUSIC'),contextId=nextMusic?.atom_id??profile.bank_atom_id??target.atom_id;
      const after=pending.every(p=>p.only_after_control_finished===true);
      const guidance_id=putGuidance(t,pending.map(x=>x.clip_id),contextId,{variant:['PREPARE_NOTES','HELP_THEN_ENTRY'].includes(variant)?'FULL_NOTES':variant==='PREPARE_DEGREES'?'FULL_DEGREES':variant,
        task:target,afterResponse:after,afterSlots:after?pastControls:[]});t.steps.push({kind:'INSTRUCTION',guidance_id});pending=[];
    };
    for(const [index,step]of sequence.entries()){
      if(step.kind==='SPEECH'){pending.push(step);continue;}flush();
      if(step.kind==='COUNT_IN'){
        if(count)fail('DOUBLE_COUNT_IN_WITHOUT_MUSIC');count=step;
        if(step.voice_enabled&&!spokenCountDescriptions.has(step.pulses)){
          const word=COUNT_WORDS[step.pulses];if(!word)fail('UNSUPPORTED_SPOKEN_COUNT_IN');
          const id=putGuidance(t,[{text_fr:'Le décompte comporte '+word+(step.pulses===1?' pulsation.':' pulsations.'),contains_answer_material:false}],profile.bank_atom_id??target.atom_id,{variant:'PARAMETERS_ONLY',task:target});
          t.steps.push({kind:'INSTRUCTION',guidance_id:id});
          spokenCountDescriptions.add(step.pulses);
        }
      }else if(step.kind==='MUSIC'){
        const slot=musicSlot(t,step,count,index,target);count=null;if(['CONTROL','ORAL'].includes(slot.kind))pastControls.push(slot.slot_id);
      }else if(['RESET','BAR_ALIGNMENT','SELF_ASSESSMENT_SILENCE'].includes(step.kind))waitStep(t,step,index);
      else if(step.kind==='RESULT_WINDOW')t.steps.push({kind:'RESULTS',nominal_fixed_audio_seconds:seconds(step.duration_seconds),app_wait:'ACTUAL_RESPONSE_WAIT'});
      else fail('UNHANDLED_GUIDANCE_STEP',step.kind);
    }
    flush();if(count)fail('COUNT_IN_WITHOUT_MUSIC');
    if(!t.steps.some(s=>s.kind==='RESULTS'))t.steps.push({kind:'RESULTS',app_wait:'ACTUAL_RESPONSE_WAIT'});
  }
  function compileOral(t,profile,target){
    const split=profile.unassisted_response_end_index;if(!Number.isInteger(split))fail('ORAL_RESPONSE_BOUNDARY_REQUIRED');
    const seq=profile.sequence,segments=[],cues=[];let duration=0,pending=[],first=true;
    for(const [index,step]of seq.slice(0,split).entries()){
      if(step.kind==='SPEECH'){pending.push(step.clip_id);continue;}
      if(step.kind!=='ORAL_RESPONSE_WINDOW')fail('UNKNOWN_ORAL_CONTROL_STEP');
      if(first){
        const id=putGuidance(t,pending,target.atom_id,{variant:'COLD_QUESTION',task:target});t.steps.push({kind:'INSTRUCTION',guidance_id:id});first=false;
      }else{
        const cue_id=t.template_id+':question:'+index,text_fr=pending.map(id=>{const c=clips.get(id);if(!c||c.contains_answer_material)fail('REVEALING_ORAL_QUESTION');return c.text_fr;}).join(' ');
        oral.assertSpeechText(text_fr);cues.push({cue_id,after_transport_seconds:duration});segments.push({cue:{cue_id,text_fr,after_transport_seconds:duration,reveals_reserved_answer:false}});
      }
      pending=[];const secondsForResponse=seconds(step.duration_seconds);duration+=secondsForResponse;segments.push({plan:Events.plan({events:[],duration:secondsForResponse})});
    }
    if(pending.length||first)fail('ORAL_WINDOW_MISSING');
    const slot_id=t.template_id+':oral',playback_id=slot_id+':playback';
    const slot={slot_id,atom_id:target.atom_id,kind:'ORAL',tempo_bpm:0,playback_id,transport_seconds:duration,oral_response_seconds:duration,
      musical_task_seconds:0,note_coverage_seconds:0,exposure_scope_ids:[...(target.exposure_by_channel?.learner_attempt||target.exposure_scope_ids)],answer_scope_ids:[...(target.answer_scope_ids||[])],cues};
    t.slots.push(slot);t.steps.push({kind:'TRIAL',slot_id});
    playbacks.set(playback_id,{atom_id:target.atom_id,mode:'SCORED',tempo_bpm:0,plan:Events.plan({events:[],duration}),play_segments:segments,required_exact_cues:[],bound_cues:cues});
    const after=seq.slice(split);if(after.some(x=>x.kind!=='SPEECH'||x.only_after_control_finished!==true))fail('UNTYPED_POST_ORAL_RESPONSE');
    if(after.length){const id=putGuidance(t,after.map(x=>x.clip_id),target.atom_id,{variant:'HELP_NOTES',task:target,afterResponse:true,afterSlots:[slot_id]});t.steps.push({kind:'INSTRUCTION',guidance_id:id});}
    t.steps.push({kind:'RESULTS',app_wait:'ACTUAL_RESPONSE_WAIT'});
  }
  function finish(t,profile){
    validateTemplate(t);
    const controls=t.slots.filter(s=>['CONTROL','ORAL'].includes(s.kind));
    const duration=controls.reduce((sum,s)=>sum+(s.kind==='ORAL'?s.oral_response_seconds:s.musical_task_seconds),0);
    if(duration+1e-7<(t.proof_format.minimum_scored_seconds??0))fail('MATERIALIZED_CONTROL_TOO_SHORT');
    if((t.proof_format.hold_minimum_seconds??0)>0&&!t.slots.some(s=>s.kind==='HOLD'&&s.musical_task_seconds+1e-7>=t.proof_format.hold_minimum_seconds))fail('MATERIALIZED_HOLD_MISSING');
    t.source_clocks=copy(profile.clocks??{});t.source_refs.push({kind:'P4_GUIDANCE',id:t.source_guidance_id},{kind:'P4_TARGET_SIGNATURE',id:t.task_signature});
    const resultReference=t.steps.filter(s=>s.kind==='RESULTS').reduce((sum,s)=>sum+(s.nominal_fixed_audio_seconds??0),0);
    t.materialized_clocks={practice_seconds:t.slots.reduce((sum,s)=>sum+s.musical_task_seconds,0),
      oral_response_seconds:t.slots.reduce((sum,s)=>sum+(s.oral_response_seconds??0),0),
      transport_and_authored_wait_seconds:t.slots.reduce((sum,s)=>sum+s.transport_seconds,0)+t.waits.reduce((sum,s)=>sum+s.duration_seconds,0),
      response_ui_reference_seconds:resultReference,actual_response_ui_seconds:null,speech_seconds:null};
    t.adaptation={count_in:'SPOKEN_PARAMETER_BEFORE_MUSICAL_CLICKS',transitions:'AWAIT_VOICE_AT_PRESCRIBED_BOUNDARY_THEN_FULL_PREPARATION',response_ui:'WAIT_FOR_REAL_SELF_REPORT',invented_tempo_changes:false};
    templates.set(t.template_id,copy(t));return copy(t);
  }
  const api={
    compileTarget({target_id,phase,variant,repair_epoch=0}){
      const target=targets.get(target_id),proof=target?.proof_formats?.[phase];if(!proof)fail('UNKNOWN_TARGET_PHASE');
      const profile=capsules.get(proof.source_capsule_id+'|'+variant);if(!profile)fail('MISSING_CAPSULE_GUIDANCE_VARIANT');
      const t=baseTemplate(target,phase,variant,profile,proof);t.scheduling_context={parent_target_id:target_id,repair_epoch:epoch(repair_epoch)};
      if(repair_epoch)t.template_id+=':repair:'+repair_epoch;
      if(templates.has(t.template_id))return copy(templates.get(t.template_id));
      compileSequence(t,profile,target,variant);return finish(t,profile);
    },
    compileEntry({task_id,variant='ENTRY_PROBE',parent_target_id=null,preparation_epoch=0,preparation_guidance='FULL_NOTES'}){
      const task=entries.get(task_id),guidanceRow=entryGuidance.get(task_id);if(!task||!guidanceRow||guidanceRow.task_signature!==task.signature)fail('ENTRY_GUIDANCE_SIGNATURE_MISMATCH');
      const preparation=variant.startsWith('PREPARE_'),phase=preparation?'PREPARE':'ENTRY_PROBE';
      const proof=preparation?{control_trials:0,cold_or_transfer:false,minimum_scored_seconds:0,rubric_ids:task.rubric_ids}:task.proof_formats.ENTRY_PROBE;
      let profile=task.modality==='ORAL'?guidanceRow:{...guidanceRow,...guidanceRow.variants.find(v=>v.variant===variant)};
      if(variant==='HELP_THEN_ENTRY'&&task.modality==='KEYBOARD'){
        if(proof.cold_or_transfer)fail('TEACHING_CANNOT_PRECEDE_COLD_PROOF');
        if(!['FULL_NOTES','PARAMETERS_ONLY'].includes(preparation_guidance))fail('UNKNOWN_PREPARATION_GUIDANCE');
        const prep=guidanceRow.variants.find(v=>v.variant==='PREPARE_NOTES'),probe=guidanceRow.variants.find(v=>v.variant==='ENTRY_PROBE');
        if(!prep?.sequence||!probe?.sequence)fail('ENTRY_REPAIR_GUIDANCE_MISSING');
        const parameterClips=new Set();
        const sequence=[...prep.sequence,...probe.sequence].filter(step=>{
          if(step.kind!=='SPEECH')return true;
          const clip=clips.get(step.clip_id);if(!clip)fail('MISSING_SPEECH_CLIP',step.clip_id);
          if(preparation_guidance==='PARAMETERS_ONLY'&&clip.purpose==='entry_note_help')return false;
          if(clip.purpose==='entry_parameters'){if(parameterClips.has(clip.clip_id))return false;parameterClips.add(clip.clip_id);}
          return true;
        });
        profile={...guidanceRow,...probe,variant,sequence};
      }
      if(!profile.sequence)fail('ENTRY_VARIANT_NOT_FOUND');
      const t=baseTemplate(task,phase,variant,profile,proof),parent=parent_target_id??task.source_target_id??task_id;
      if(typeof parent!=='string'||!parent)fail('SCHEDULING_PARENT_BINDING_REQUIRED');
      t.scheduling_context={parent_target_id:parent,preparation_epoch:epoch(preparation_epoch)};
      if(variant==='HELP_THEN_ENTRY'&&task.modality==='KEYBOARD'){
        t.scheduling_context.preparation_guidance=preparation_guidance;
        if(preparation_guidance==='PARAMETERS_ONLY')t.template_id+=':guidance:PARAMETERS_ONLY';
      }
      t.template_id+=':for:'+parent;
      if(preparation_epoch)t.template_id+=':preparation:'+preparation_epoch;
      if(templates.has(t.template_id))return copy(templates.get(t.template_id));
      if(task.modality==='ORAL')compileOral(t,profile,task);else compileSequence(t,profile,task,variant);return finish(t,profile);
    },
    compileScheduledBlock(selection){
      if(selection?.status!=='BLOCK'||!selection.block)fail('SCHEDULER_BLOCK_REQUIRED');
      const b=selection.block;
      if(typeof b.parent_target_id!=='string'||!b.parent_target_id)fail('SCHEDULING_PARENT_BINDING_REQUIRED');
      let t;
      if(b.kind==='TARGET')t=api.compileTarget({target_id:b.task_id,phase:b.phase,variant:b.oral_variant,repair_epoch:b.repair_epoch??0});
      else if(b.kind==='ENTRY'){
        if(b.phase!=='ENTRY_PROBE'||!['ENTRY_QUESTION','HELP_THEN_ENTRY'].includes(b.oral_variant))fail('UNKNOWN_SCHEDULED_ENTRY_VARIANT');
        t=api.compileEntry({task_id:b.task_id,variant:b.oral_variant==='HELP_THEN_ENTRY'?'HELP_THEN_ENTRY':'ENTRY_PROBE',
          parent_target_id:b.parent_target_id,preparation_epoch:b.preparation_epoch??0,preparation_guidance:b.preparation_guidance??'FULL_NOTES'});
      }else fail('UNKNOWN_SCHEDULED_BLOCK_KIND');
      const actual=t.materialized_clocks;
      for(const key of ['practice_seconds','oral_response_seconds'])if(Math.abs(actual[key]-seconds(b.clocks?.[key]))>1e-7)fail('SCHEDULER_MATERIALIZED_CLOCK_MISMATCH',key);
      const oralReference=b.kind==='ENTRY'&&entries.get(b.task_id)?.modality==='ORAL'?seconds(b.clocks?.self_assessment_seconds??0):0;
      const represented=actual.transport_and_authored_wait_seconds+actual.response_ui_reference_seconds+oralReference;
      if(Math.abs(represented-seconds(b.clocks?.non_speech_seconds))>1e-7)fail('SCHEDULER_MATERIALIZED_CLOCK_MISMATCH','non_speech_seconds');
      t.scheduler_binding={task_id:b.task_id,parent_target_id:b.parent_target_id,oral_variant:b.oral_variant,
        practice_clock_verified:true,response_clock_verified:true,non_speech_reference_clock_verified:true,
        response_ui_reference_seconds:actual.response_ui_reference_seconds+oralReference,actual_response_ui_seconds:null,
        no_preparation_success_promoted:true,one_selected_block_one_visit:true};

      return copy(t);
    },
    resolveTemplate(id){const t=templates.get(id);if(!t)fail('TEMPLATE_NOT_LOADED',id);return copy(t);},
    resolveInstruction(id,{template}={}){const g=guidance.get(id);if(!g||g.template_id!==template?.template_id)fail('GUIDANCE_TEMPLATE_MISMATCH');return copy(g);},
    resolvePlayback(atom_id,{template,slot,mode}={}){
      const p=playbacks.get(slot?.playback_id);if(!p||p.atom_id!==atom_id||p.mode!==mode||!template?.slots.some(s=>s.slot_id===slot.slot_id&&s.playback_id===slot.playback_id))fail('PLAYBACK_BINDING_MISMATCH');return p;
    },
    exportTemplate(id){const t=templates.get(id);if(!t)fail('TEMPLATE_NOT_LOADED');return{schema:'piano.bound-template.v1',template:copy(t),
      guidance:[...guidance.values()].filter(g=>g.template_id===id).map(copy),playbacks:Object.fromEntries(t.slots.map(s=>[s.playback_id,copy(playbacks.get(s.playback_id))]))};},
    sourceResources(){return{targets:[...targets.keys()],entries:[...entries.keys()],atoms:[...atoms.keys()],clips:[...clips.keys()]};}
  };
  return Object.freeze(api);
}

export async function runBoundVisit({player,bindings,template_id,visit_id,onResults}){
  if(typeof onResults!=='function')fail('REAL_RESULT_UI_REQUIRED');
  const template=bindings.resolveTemplate(template_id),trialIds={};await player.openVisit({visit_id,template_id});
  for(const [index,step]of template.steps.entries()){
    if(step.kind==='INSTRUCTION'){
      const r=await player.instruction({visit_id,instruction_id:visit_id+':instruction:'+index,guidance_id:step.guidance_id});if(!r.ready)return{status:'INTERRUPTED',visit_id,at_step:index};
    }else if(step.kind==='TRIAL'){
      const trial_id=visit_id+':trial:'+index,r=await player.play({visit_id,slot_id:step.slot_id,trial_id});trialIds[step.slot_id]=trial_id;
      if(!r.transport_complete)return{status:'INTERRUPTED',visit_id,at_step:index};
    }else if(step.kind==='WAIT'){
      const r=await player.wait({visit_id,step_id:step.step_id,wait_id:visit_id+':wait:'+index});if(!r.complete)return{status:'INTERRUPTED',visit_id,at_step:index};
    }else if(step.kind==='RESULTS')await onResults({visit_id,template:copy(template),trial_ids_by_slot:copy(trialIds),player});
    else fail('UNKNOWN_BOUND_EXECUTION_STEP');
  }
  const scorable=template.slots.filter(s=>['CONTROL','HOLD','ORAL'].includes(s.kind));
  if(scorable.some(s=>!player.journal.state.reports[trialIds[s.slot_id]]))fail('RESULTS_NOT_REPORTED');
  await player.closeVisit(visit_id,'completed');return{status:'COMPLETE',visit_id,template_id};
}
