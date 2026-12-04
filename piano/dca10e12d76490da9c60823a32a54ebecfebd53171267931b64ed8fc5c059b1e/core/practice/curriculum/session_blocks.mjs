import {generateScale,capability as cap} from '../portable/piano_runtime.mjs';
import {spokenCycleDose} from "../../foundation/module/adaptive_bindings.mjs";
import {exposureDescriptor,supportContract} from './proof_state.mjs';
import {bindSessionBlock} from '../audio/session_compiler.mjs';
import {hasResponseFollowup,withResponseFollowupTarget} from './legacy_response_followup.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
const cold=new Set(['R1','R2','MAINTENANCE','RECOVERY_CHECK','DELAYED_RECHECK','RESPONSE_MAINTENANCE','X']);

export function scoreOf(music){
  const s=music.signature;if(!s||!Array.isArray(music.events))throw Error('EXACT_MUSICAL_SCORE_REQUIRED');
  return {events:copy(music.events),signature:copy(s),meter:copy(s.meter||[4,4]),pulse_quarters:s.pulse_quarters??1,bpm:s.bpm,
    duration_quarters:s.duration_quarters,duration_seconds:s.duration_seconds??cap.q(s.duration_quarters)*60/(s.bpm*cap.q(s.pulse_quarters||1)),
    source_refs:copy(music.source_refs||[])};
}

function announcement(id,text,role,{first=false,scopes=[],answer_scopes=[],new_parameters=[]}={}){
  return {id,text,role,preview_allowed:!first,on_unavailable:'STOP_REQUIRED',new_parameters,
    exposure_scopes:scopes,answer_scope_ids:answer_scopes};
}

export function sessionBlockFromScale(block,{response_window_seconds=null,generate=generateScale}={}){
  if(block?.kind!=='ADAPTIVE_SCALE')throw Error('ADAPTIVE_SCALE_BLOCK_REQUIRED');
  const t=block.source_object,f=t.proof_formats[block.phase];
  const block_id='P6:BLOCK:'+block.delivery_key+':'+(block.curriculum_node_id||'standalone'),phases=[];
  const answer=exposureDescriptor(block,{kind:'ANSWER_DISCLOSURE'}),attempt=exposureDescriptor(block,{kind:'MOTOR_ATTEMPT'}),neutral=exposureDescriptor(block,{kind:'NEUTRAL_PARAMETERS'});
  let first=true;
  function add(kind,spec,index,extra={}){
    const music=generate(spec),score=scoreOf(music),phase_id=block_id+':'+kind.toLowerCase()+':'+index;
    const words=music.instruction,primary=block.oral_variant==='FULL_NOTES'?words.spoken_full||words.full:cold.has(block.phase)?words.spoken_neutral_recall||words.neutral_recall:words.spoken_summary||words.summary;
    const authoredBacking=score.events.some(e=>e.role==='BACKING'),authoredClick=score.events.some(e=>e.role==='BACKING'&&e.part_id==='CLICK'&&e.kind==='percussion');
    const supportWords=authoredClick?'sans modèle de notes, avec la pulsation sonore prescrite':'sans modèle de notes et sans pulsation sonore pendant le jeu';
    let text=first?(kind==='MODEL'?'Écoute le modèle. ':block.phase==='POSITIONING'?'Sonde de positionnement. ':'Rappel contrôlé. ')+primary+(kind==='CONTROL'?' Joue '+supportWords+'.':''):
      kind==='GUIDED'?'Joue le même parcours au même tempo.':kind==='CONTROL'?(index===1?'Les essais contrôlés commencent. Joue '+supportWords+'. '+spokenCycleDose(music)+' Conserve ton résultat pour le bilan.':null):kind==='HOLD'?'Maintenant, le maintien continu prévu. Joue '+supportWords+'. '+spokenCycleDose(music)+' Garde le même débit jusqu’au repère de fin.':null;
    const role=first?block.oral_variant:'PARAMETERS_ONLY';
    const before=phases.at(-1),parts=[...new Set(score.events.filter(e=>e.role==='LEARNER'&&e.kind==='note').map(e=>e.part_id))];
    const sameEndpoint=parts.every(part=>{const notes=score.events.filter(e=>e.role==='LEARNER'&&e.kind==='note'&&e.part_id===part);return cap.stable(notes[0]?.pitches)===cap.stable(notes.at(-1)?.pitches);});
    const followsCompatibleGuided=before?.kind==='GUIDED'&&sameEndpoint&&cap.stable(before.score.events)===cap.stable(score.events)&&before.score.bpm===score.bpm;
    const repeatedSupportedControl=kind==='CONTROL'&&index>1&&before?.kind==='CONTROL'&&authoredClick&&sameEndpoint&&before.assistance_policy.authored_click===true&&cap.stable(before.score.events)===cap.stable(score.events)&&before.score.bpm===score.bpm;
    const controlContinues=kind==='CONTROL'&&(index===1&&followsCompatibleGuided||repeatedSupportedControl);
    const p={phase_id,kind,repetitions:1,score,protected:kind!=='GUIDED',proof_window_id:['CONTROL','HOLD'].includes(kind)?phase_id+':proof':null,
      proof_role:kind==='HOLD'?'SEPARATE_CONTINUOUS_HOLD':kind==='CONTROL'?'WHOLE_TRIAL':'NO_SUCCESS_CREDIT',
      assistance_policy:{mode:kind==='GUIDED'&&!authoredBacking?'click':'none',authorized_for_proof:authoredBacking,start_cue_allowed:true,
        authored_backing_preserved:authoredBacking,authored_click:authoredClick,proof_policy:authoredBacking?'BACKING_AS_AUTHORED':'NO_AUTHORED_BACKING',
        additional_continuous_click:false,invariants:['NO_ANSWER_VOICE_DURING_PROOF','NO_SUPPORT_CHANGE_INSIDE_PROOF']},
      exposure_scopes:(kind==='MODEL'?answer:attempt).answer_facets,p6_exposure_descriptor:kind==='MODEL'?answer:attempt,announcement:text?{...announcement(phase_id+':voice',text,role,{first,scopes:role==='FULL_NOTES'?answer.answer_facets:[]}),p6_exposure_descriptor:role==='FULL_NOTES'?answer:neutral}:null,
      count_in_pulses:block.count_in_pulses,minimum_rest_after_seconds:0,rest_reason:null,
      allow_preannouncement:kind==='GUIDED',forbidden_preview_scopes:[],
      continuity_allowed:kind==='GUIDED'&&!first||controlContinues,
      requires_reset:!(['MODEL','GUIDED'].includes(kind)||controlContinues),keep_pulse_during_rest:kind==='CONTROL'&&index<f.control_trials&&authoredClick&&sameEndpoint,
      entry_alignment:'NEXT_EXPLICIT_PULSE_AFTER_COMPLETE_SCORE_AND_REQUIRED_REST; BAR_ALIGNMENT_MAY_ADD_REAL_PREPARATION_TIME',
      action_cue_audible:true,start_gesture:score.events.find(e=>e.role==='LEARNER'&&e.kind==='note')||null,end_gesture:[...score.events].reverse().find(e=>e.role==='LEARNER'&&e.kind==='note')||null,...extra};
    phases.push(p);first=false;return p;
  }
  for(let i=0;i<(block.template_data.model_repetitions||0);i++)add('MODEL',block.generation_spec,i+1);
  for(let i=0;i<block.template_data.guided_repetitions;i++)add('GUIDED',block.generation_spec,i+1);
  const controlled=f.control_trials+(f.hold_minimum_seconds>0?1:0),pause=block.rest_seconds/controlled;
  for(let i=0;i<f.control_trials;i++)add('CONTROL',block.control_generation_spec,i+1,{minimum_rest_after_seconds:pause,rest_reason:'RELEASE_BETWEEN_CONTROL_TRIALS_P5_EXACT_DOSE'});
  if(f.hold_minimum_seconds>0)add('HOLD',block.hold_generation_spec,1,{minimum_rest_after_seconds:pause,rest_reason:'RELEASE_AFTER_CONTINUOUS_HOLD_P5_EXACT_DOSE'});
  const responseText=f.control_trials===1?'Indique si ce parcours entier respecte les critères, s’il reste partiel, ou s’il a échoué. Une interruption ou une aide se déclare séparément.':
    'Indique le nombre de parcours entiers réussis sur cinq, puis le résultat séparé du maintien. Quatre sur cinq et un maintien réussi satisfont ce contrôle local ; ils ne prouvent pas encore la rétention.';
  if(response_window_seconds!==null){
    if(!Number.isFinite(response_window_seconds)||response_window_seconds<=0)throw Error('POSITIVE_EXPLICIT_FIXED_RESPONSE_WINDOW_REQUIRED');
    phases.push({phase_id:block_id+':response',kind:'ORAL',repetitions:1,score:null,duration_seconds:response_window_seconds,protected:true,proof_window_id:null,assistance_policy:{mode:'none'},exposure_scopes:neutral,
      announcement:announcement(block_id+':response:voice',responseText,'PARAMETERS_ONLY',{first:true,scopes:[]}),response_policy:'AUTHOR_ALLOCATED_FIXED_AUDIO_PAUSE_NOT_OBSERVED_HUMAN_RESPONSE',count_in_pulses:0});
  }
  return bindSessionBlock({schema:'PIANO_P6_SESSION_BLOCK_V1',block_id,node_id:block.curriculum_node_id||null,target_id:block.task_id,signature:block.signature,
    label_fr:block.curriculum_label||t.generated_music.instruction.summary,first_session_label:block.first_session_label||null,
    pedagogic_role:block.curriculum_role|| (block.phase==='POSITIONING'?'POSITIONING':cold.has(block.phase)?'RECALL':block.phase==='A_CORRECTIVE'?'REPAIR':'LOCAL_CONTROL'),
    generation_spec:copy(block.generation_spec),meter:copy(t.generated_music.signature.meter||[4,4]),pulse_quarters:t.pulse_quarters,phases,
    proof_contract:{...copy(f),phase:block.phase,target_id:block.task_id,signature:block.signature,evidence_source:'ACTUAL_LEARNER_SELF_REPORT',automatic_performance_detection:false,windows_indivisible:true,support_contract:supportContract(t)},
    response:{text:responseText,window_seconds:response_window_seconds,status:response_window_seconds===null?'WAIT_FOR_USER_UNKNOWN_DURATION':'EXPLICIT_FIXED_AUDIO_ALLOCATION'},
    transitions:copy(block.curriculum_transitions||[]),clocks:{...copy(block.clocks),wall_clock_total_seconds:null,actual_response_seconds:null,voice_seconds:null,fixed_audio_response_seconds:response_window_seconds},
    help:{button_in_application:true,fixed_audio_requires_named_help_file:true,exposure_descriptor:answer,invalidates_open_cold_trial_when_emitted:true},
    observations_created:0,human_listening_qualification:'NOT_ESTABLISHED'});
}

export function sessionBlockFromLegacy(block,resources,{response_window_seconds=null}={}){
  if(!['TARGET','ENTRY'].includes(block?.kind))throw Error('LEGACY_BLOCK_REQUIRED');
  if(response_window_seconds!==null&&(!Number.isFinite(response_window_seconds)||response_window_seconds<=0))throw Error('POSITIVE_EXPLICIT_FIXED_RESPONSE_WINDOW_REQUIRED');
  const source=(block.kind==='TARGET'?resources.targets:resources.entry_tasks)?.find(t=>(t.target_id||t.task_id)===block.task_id);
  if(!source)throw Error('BOUND_LEGACY_TARGET_REQUIRED');
  const t=hasResponseFollowup(block.source_object)?withResponseFollowupTarget(source):source;
  if(block.signature&&block.signature!==t.signature)throw Error('LEGACY_BLOCK_SIGNATURE_MISMATCH');
  const f=t.proof_formats[block.phase];if(!f?.source_capsule_id)throw Error('OWNED_LEGACY_CAPSULE_ID_REQUIRED');
  const matching=(resources.capsule_guidance||[]).filter(c=>c.capsule_id===f.source_capsule_id&&c.variant===block.oral_variant);
  if(matching.length!==1)throw Error(matching.length?'AMBIGUOUS_LEGACY_CAPSULE':'BOUND_LEGACY_CAPSULE_MISSING');
  const capsule=matching[0];if(!Array.isArray(capsule.sequence)||!capsule.sequence.length)throw Error('LEGACY_CAPSULE_SEQUENCE_REQUIRED');
  if(capsule.target_id&&capsule.target_id!==block.task_id)throw Error('LEGACY_CAPSULE_TARGET_MISMATCH');
  if(f.bank_atom_id&&capsule.bank_atom_id!==f.bank_atom_id)throw Error('LEGACY_CAPSULE_BANK_ATOM_MISMATCH');
  const atoms=new Map((resources.atoms||[]).map(a=>[a.atom_id,a])),clips=new Map((resources.clips||[]).map(c=>[c.clip_id,c]));
  function resolve(id){const seen=new Set();let a=atoms.get(id);while(a?.realization_atom_id){if(seen.has(a.atom_id))throw Error('MUSIC_ALIAS_CYCLE');seen.add(a.atom_id);a=atoms.get(a.realization_atom_id);}if(!a?.events)throw Error('LEGACY_SCORE_MISSING:'+id);return a;}
  const block_id='P6:LEGACY:'+cap.hash({id:block.task_id,phase:block.phase,variant:block.oral_variant}),phases=[];let pending=[],count=0,finalResponse=null;
  function bindSpeech(rows,id,first){const reveals=rows.some(c=>c.contains_answer_material===true);return {...announcement(id,rows.map(c=>c.text_fr).join(' '),reveals?block.oral_variant:'PARAMETERS_ONLY',{first,
    scopes:reveals?[...new Set(rows.flatMap(c=>c.exposure_scope_ids||[]))]:[],answer_scopes:reveals?t.exposed_answer_scope_ids||[]:[]}),reveals_answer:reveals,source_clip_ids:rows.map(c=>c.clip_id)};}
  for(const [i,step] of capsule.sequence.entries()){
    if(step.kind==='SPEECH'){const c=clips.get(step.clip_id);if(!c?.text_fr)throw Error('LEGACY_CLIP_MISSING');pending.push(c);continue;}
    if(step.kind==='COUNT_IN'){count=step.pulses;continue;}
    const ann=pending.length?bindSpeech(pending,block_id+':voice:'+i,!phases.length):null;pending=[];
    if(step.kind==='MUSIC'){
      const a=resolve(step.atom_id);if(a.transitions_after_q?.length)throw Error('NEEDS_INTERNAL_TRANSITION_BINDING:'+step.atom_id);
      const bpm=step.bpm_override??t.bpm,score=scoreOf({...a,signature:{...a.signature,bpm,duration_seconds:cap.q(a.signature.duration_quarters)*60/(bpm*cap.q(a.signature.pulse_quarters))}});
      const kind=step.purpose==='MODEL'?'MODEL':step.evidence==='HOLD_SEPARATE'?'HOLD':['WHOLE_TRIALS','LOCAL_ADMISSION_ONLY'].includes(step.evidence)?'CONTROL':'GUIDED';
      const pid=block_id+':'+i;
      phases.push({phase_id:pid,kind,repetitions:1,score,protected:kind!=='GUIDED',proof_window_id:['CONTROL','HOLD'].includes(kind)?pid+':proof':null,
        assistance_policy:{mode:'none',authorized_for_proof:true,start_cue_allowed:true,authored_backing_preserved:score.events.some(e=>e.role==='BACKING'),proof_policy:score.events.some(e=>e.role==='BACKING')?'BACKING_AS_AUTHORED':'AUTONOMOUS'},announcement:ann,exposure_scopes:t.exposure_scope_ids||[],count_in_pulses:count,minimum_rest_after_seconds:0,
        allow_preannouncement:kind==='GUIDED',continuity_allowed:false,requires_reset:true,action_cue_audible:true});count=0;
    }else if(['RESET','BAR_ALIGNMENT','SELF_ASSESSMENT_SILENCE','RESULT_WINDOW'].includes(step.kind)){
      const seconds=cap.q(step.duration_seconds);if(!(seconds>0))continue;
      if(step.kind==='RESULT_WINDOW'&&response_window_seconds===null)continue;
      phases.push({phase_id:block_id+':'+i,kind:step.kind==='RESULT_WINDOW'?'ORAL':'REST',score:null,repetitions:1,duration_seconds:step.kind==='RESULT_WINDOW'?response_window_seconds:seconds,protected:true,proof_window_id:null,announcement:ann,assistance_policy:{mode:'none'},rest_reason:'PINNED_LEGACY_'+step.kind,count_in_pulses:0});
    }else throw Error('LEGACY_PHASE_NOT_BOUND:'+step.kind);
  }
  if(pending.length){
    if(!pending.every(c=>c.purpose==='result_record'))throw Error('TRAILING_LEGACY_SPEECH_PURPOSE_NOT_BOUND');
    if(pending.some(c=>c.contains_answer_material===true))throw Error('RESULT_PROMPT_CANNOT_DISCLOSE_ANSWER');
    const ann=bindSpeech(pending,block_id+':result:voice',true);
    finalResponse={text:ann.text,announcement:ann,source_clip_ids:pending.map(c=>c.clip_id),role:'SELF_REPORT_RESPONSE',automatic_success:false};
    if(response_window_seconds!==null)phases.push({phase_id:block_id+':result',kind:'ORAL',repetitions:1,score:null,duration_seconds:response_window_seconds,
      protected:true,proof_window_id:null,proof_role:'SELF_REPORT_RESPONSE',assistance_policy:{mode:'none'},exposure_scopes:[],announcement:ann,
      response_policy:'AUTHOR_ALLOCATED_FIXED_AUDIO_PAUSE_NOT_OBSERVED_HUMAN_RESPONSE',count_in_pulses:0});
  }
  return bindSessionBlock({schema:'PIANO_P6_SESSION_BLOCK_V1',block_id,node_id:block.curriculum_node_id||null,target_id:block.task_id,signature:t.signature,label_fr:block.curriculum_label||block.task_id,pedagogic_role:'APPLICATION',phases,proof_contract:{...copy(f),phase:block.phase,target_id:block.task_id,signature:t.signature,windows_indivisible:true},clocks:{...copy(block.clocks),wall_clock_total_seconds:null,voice_seconds:null,actual_response_seconds:null},response:{...(finalResponse||{}),window_seconds:response_window_seconds,status:response_window_seconds===null?'WAIT_FOR_USER_UNKNOWN_DURATION':'EXPLICIT_FIXED_AUDIO_ALLOCATION'},source_refs:[t.source_P2_signature,t.P3_signature].filter(Boolean),observations_created:0});
}
