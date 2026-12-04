import {fail,copy,stable,validateTemplate} from './piano_journal.mjs';
import {compileAtom} from './earforge_music_adapter.mjs';

function chunks(text){
  const out=[];let current='';
  for(const word of text.trim().split(/\s+/u)){
    if(word.length>240)fail('UNSPEAKABLE_WORD');
    if(current&&current.length+word.length+1>240){out.push(current);current='';}
    current+=(current?' ':'')+word;
  }
  if(current)out.push(current);return out;
}
const close=(a,b)=>Math.abs(a-b)<1e-7;
export function spokenCycleDose(music){
  const text=music?.instruction?.spoken_neutral_recall;
  const match=typeof text==='string'&&text.match(/Fais [^.]*parcours[^.]*\.(?: Le silence final[^.]*\.)?(?: Entre deux parcours[^.]*\.)?/u);
  if(!match)fail('GENERATED_SPOKEN_CYCLE_DOSE_REQUIRED');return match[0];
}
export function preparationOf(block){return {oral_variant:block.oral_variant,
  guided_repetitions:block.template_data.guided_repetitions,model_repetitions:block.template_data.model_repetitions,
  neighbour_preparation:copy(block.neighbour_preparation??null)};}

export function createAdaptiveBindings({scheduler,generateScale,Events,oral,dosePolicy='P7'}){
  if(typeof scheduler?.candidateFromSpec!=='function'||typeof generateScale!=='function'||typeof Events?.plan!=='function')fail('ADAPTIVE_DEPENDENCIES_REQUIRED');
  const templates=new Map(),instructions=new Map(),playbacks=new Map();
  function compile(block){
    if(block?.kind!=='ADAPTIVE_SCALE')fail('ADAPTIVE_BLOCK_REQUIRED');
    const preparation=preparationOf(block);
    const rebuilt=scheduler.candidateFromSpec(block.generation_spec,{phase:block.phase,repair_epoch:block.repair_epoch??0,
      familiar_recipe_ids:block.oral_variant==='PARAMETERS_ONLY'?[block.recipe_id]:[],
      guided_repetitions:preparation.guided_repetitions,neighbour_preparation:preparation.neighbour_preparation});
    if(rebuilt.task_id!==block.task_id||rebuilt.signature!==block.signature)fail('ADAPTIVE_IDENTITY_MISMATCH');
    if(stable(preparationOf(rebuilt))!==stable(preparation))fail('ADAPTIVE_PREPARATION_RECONSTRUCTION_MISMATCH');
    for(const key of ['practice_seconds','oral_response_seconds','non_speech_seconds'])if(!close(rebuilt.clocks[key],block.clocks[key]))fail('ADAPTIVE_CLOCK_RECONSTRUCTION_MISMATCH',key);
    const b=rebuilt,target=b.source_object,proof=target.proof_formats[b.phase];
    if(typeof b.delivery_key!=='string'||!b.delivery_key)fail('DELIVERY_IDENTITY_REQUIRED');
    const id='P5T:'+target.target_id+':'+b.phase+':'+b.delivery_key;
    if(templates.has(id))return copy(templates.get(id));
    const t={template_id:id,target_id:target.target_id,recipe_id:target.recipe_id,phase:b.phase,task_signature:target.signature,
      tempo_bpm:target.bpm,rubric_ids:copy(target.rubric_ids),proof_format:copy(proof),slots:[],waits:[],steps:[],guidance_ids:[],
      generation_spec:copy(target.generation_spec),source_refs:copy(target.source_refs),speech_duration_seconds:null,
      scheduling_context:{parent_target_id:b.parent_target_id,repair_epoch:b.repair_epoch??0},preparation,
      source_clocks:copy(b.clocks),count_in_voice_policy:'SPOKEN_READY_CUE_THEN_MUSICAL_CLICKS'};
    function instruction(kind,text,answer){
      oral.assertSpeechText(text);const guidance_id=id+':instruction:'+kind;
      const scope=answer?copy(target.exposure_scope_ids):[];
      instructions.set(guidance_id,{guidance_id,template_id:id,recipe_id:t.recipe_id,variant:kind,
        chunks:chunks(text),reveals_answer:answer,exposure_scope_ids:scope,answer_scope_ids:[],after_control_slot_ids:[]});
      t.guidance_ids.push(guidance_id);return guidance_id;
    }
    const words=target.generated_music.instruction;
    const cold=proof.cold_or_transfer;
    const compact=dosePolicy==='BRIEF',exactDose=compact||dosePolicy==='P8';
    const firstMusic=exactDose&&!(b.template_data.model_repetitions??(b.clocks.model_seconds>0?1:0))&&!b.template_data.guided_repetitions?generateScale(b.control_generation_spec):target.generated_music;
    const primaryWords=exactDose?firstMusic.instruction:words;
    const models=b.template_data.model_repetitions??(b.clocks.model_seconds>0?1:0);
    const beforeMusic=models?'Écoute le modèle.':b.count_in_pulses===4?'Après quatre clics, joue.':b.count_in_pulses?'Après le décompte, joue.':'Joue.';
    const brief=compact?primaryWords.spoken_neutral_recall
      .replace(/^Parcours entier\. /u,'')
      .replace(/(Main droite|Main gauche)\. (Étendue [^.]+\.) \1, départ/u,'$2 $1, départ')
      .replace('Étendue de une octave.','Une octave.')
      .replace('départ sur do dans l’octave du do central','départ du do central')
      .replace('sans redoubler la note au sommet','sans répéter le sommet')
      .replace(/La noire à ([^.]+) par minute\./u,'Noire à $1.')
      .replace('une note par battement, en noires.','Une note par temps.')
      .replace('Articulation liée.','Jeu lié.')
      .replace(/\s+/gu,' ').trim():null;
    const primary=compact?beforeMusic+' '+brief:b.oral_variant==='FULL_NOTES'?primaryWords.spoken_full:cold?primaryWords.spoken_neutral_recall:primaryWords.spoken_summary;
    const primaryId=instruction(compact?'PARAMETERS_ONLY':b.oral_variant,primary,!compact&&b.oral_variant==='FULL_NOTES');
    t.steps.push({kind:'INSTRUCTION',guidance_id:primaryId});

    t.help_guidance_id=instruction('HELP_NOTES',words.spoken_full,true);
    function slot(kind,spec){
      const music=generateScale(spec),atom_id=target.target_id+':'+(kind==='HOLD'?'hold':spec.cycles>1?'sustained':'base');
      if(compact&&kind==='WARMUP'&&models&&t.slots.at(-1)?.kind==='MODEL'){
        const guidance_id=instruction('PARAMETERS_ONLY:WARMUP','À toi, après le décompte.',false);
        t.steps.push({kind:'INSTRUCTION',guidance_id});
      }
      if(exactDose&&t.slots.length&&['CONTROL','HOLD'].includes(kind)){
        const first=t.slots.filter(s=>s.kind===kind).length===0;
        if(first){const prefix=kind==='HOLD'?'Maintien continu. ':'Essais contrôlés. ';
          const guidance_id=instruction('PARAMETERS_ONLY:'+kind,prefix+spokenCycleDose(music),false);
          t.steps.push({kind:'INSTRUCTION',guidance_id});}
      }
      const atom={atom_id,events:music.events,signature:music.signature,transitions_after_q:[]};
      const playback=compileAtom(atom,{resolveAtom:()=>atom,Events,mode:kind==='MODEL'?'MODEL':'SCORED',count_in_pulses:b.count_in_pulses});
      const slot_id=id+':slot:'+t.slots.length,playback_id=slot_id+':playback';
      const record={slot_id,atom_id,kind,tempo_bpm:t.tempo_bpm,playback_id,transport_seconds:playback.plan.duration,
        musical_task_seconds:kind==='MODEL'?0:playback.timing.musical_task_seconds,
        note_coverage_seconds:kind==='MODEL'?0:playback.timing.note_coverage_seconds,
        practice_windows:kind==='MODEL'?[]:copy(playback.practice_windows),
        exposure_scope_ids:copy(target.exposure_scope_ids),answer_scope_ids:[],cues:[],generation_spec:copy(spec)};
      t.slots.push(record);playbacks.set(playback_id,playback);t.steps.push({kind:'TRIAL',slot_id});
    }
    for(let i=0;i<models;i++)slot('MODEL',b.generation_spec);
    for(let i=0;i<b.template_data.guided_repetitions;i++)slot('WARMUP',b.generation_spec);
    const count=proof.control_trials+(proof.hold_minimum_seconds>0?1:0);

    const pause=b.rest_seconds/count;
    for(let i=0;i<proof.control_trials;i++){
      slot('CONTROL',b.control_generation_spec);
      const step_id=id+':wait:'+t.waits.length;t.waits.push({step_id,category:'RELEASE_AND_REPOSITION',duration_seconds:pause});t.steps.push({kind:'WAIT',step_id});
    }
    if(proof.hold_minimum_seconds>0){
      slot('HOLD',b.hold_generation_spec);
      const step_id=id+':wait:'+t.waits.length;t.waits.push({step_id,category:'RELEASE',duration_seconds:pause});t.steps.push({kind:'WAIT',step_id});
    }
    t.steps.push({kind:'RESULTS',app_wait:'ACTUAL_RESPONSE_WAIT'});
    validateTemplate(t);
    t.materialized_clocks={practice_seconds:t.slots.reduce((n,s)=>n+s.musical_task_seconds,0),oral_response_seconds:0,
      transport_and_authored_wait_seconds:t.slots.reduce((n,s)=>n+s.transport_seconds,0)+t.waits.reduce((n,w)=>n+w.duration_seconds,0),
      speech_seconds:null,actual_response_ui_seconds:null,response_ui_reference_seconds:0};
    if(!close(t.materialized_clocks.practice_seconds,b.clocks.practice_seconds)||!close(t.materialized_clocks.transport_and_authored_wait_seconds,b.clocks.non_speech_seconds))fail('GENERATED_SCHEDULER_CLOCK_MISMATCH');
    t.scheduler_binding={task_id:b.task_id,parent_target_id:b.parent_target_id,oral_variant:b.oral_variant,
      practice_clock_verified:true,non_speech_reference_clock_verified:true,one_selected_block_one_visit:true};
    templates.set(id,copy(t));return copy(t);
  }
  return Object.freeze({compile,
    resolveTemplate(id){if(!templates.has(id))fail('TEMPLATE_NOT_LOADED',id);return copy(templates.get(id));},
    resolveInstruction(id,{template}={}){const row=instructions.get(id);if(!row||row.template_id!==template?.template_id)fail('GUIDANCE_TEMPLATE_MISMATCH');return copy(row);},
    resolvePlayback(atom_id,{template,slot,mode}={}){const p=playbacks.get(slot?.playback_id);if(!p||p.atom_id!==atom_id||p.mode!==mode||!template?.slots.some(s=>s.playback_id===slot.playback_id))fail('PLAYBACK_BINDING_MISMATCH');return p;},
    exportTemplate(id){const t=this.resolveTemplate(id);return {schema:'piano.bound-template.v1',template:t,
      guidance:t.guidance_ids.map(i=>copy(instructions.get(i))),playbacks:Object.fromEntries(t.slots.map(s=>[s.playback_id,copy(playbacks.get(s.playback_id))]))};}
  });
}
