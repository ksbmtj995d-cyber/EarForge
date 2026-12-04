import {fail,copy} from './piano_journal.mjs';

export function rational(value){
  if(typeof value==='number'&&Number.isFinite(value))return value;
  if(typeof value!=='string'||!/^[-+]?\d+(?:\/\d+)?$/.test(value))fail('INVALID_RATIONAL');
  const [n,d=1]=value.split('/').map(Number);if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||d===0)fail('INVALID_RATIONAL');
  return n/d;
}
export const DRUM_MAP=Object.freeze({
  woodblock_low:{instrument:'woodblock',kit:'studio',accent:true},

  woodblock_high:{instrument:'woodblock',kit:'latin',accent:false},
  brush_hat:{instrument:'hatClosed',kit:'brushes'},
  brush_snare:{instrument:'snare',kit:'brushes'},
  soft_kick:{instrument:'kick',kit:'soft'}
});
export const RENDER_PROFILE=Object.freeze({
  id:'piano.earforge.symbolic-map.v1',

  dynamics:Object.freeze({ppp:.24,pp:.32,p:.42,mp:.52,mf:.64,f:.78,ff:.90}),
  instruments:Object.freeze({RH:'piano',LH:'piano',BACKING_HARMONY:'piano',BACKING_BASS:'bass'}),
  articulation_sound_qualified:false
});

function resolveRealization(atom,resolveAtom){
  const seen=new Set();let a=atom;
  while(a?.realization_atom_id){
    if(seen.has(a.atom_id))fail('REALIZATION_ALIAS_CYCLE');seen.add(a.atom_id);
    const id=a.realization_atom_id;a=resolveAtom(id);if(a?.atom_id!==id)fail('REALIZATION_NOT_FOUND');
  }
  if(!a||!Array.isArray(a.events)||!a.signature)fail('MATERIALIZED_ATOM_REQUIRED');return a;
}

export function compileAtom(atom,{resolveAtom,Events,mode='SCORED',count_in_pulses,profile=RENDER_PROFILE,transition_cue_bindings=[]}={}){
  if(!['SCORED','MODEL'].includes(mode)||typeof Events?.plan!=='function'||typeof resolveAtom!=='function')fail('MUSIC_ADAPTER_DEPENDENCIES_MISSING');
  if(!Number.isInteger(count_in_pulses)||count_in_pulses<0||count_in_pulses>16)fail('EXPLICIT_COUNT_IN_REQUIRED');
  const a=resolveRealization(atom,resolveAtom),sig=a.signature;
  const bpm=sig.bpm,pulse=rational(sig.pulse_quarters),durationQ=rational(sig.duration_quarters);
  if(!Number.isFinite(bpm)||bpm<=0||pulse<=0||durationQ<=0)fail('INVALID_MUSICAL_CLOCK');
  const sec=60/(bpm*pulse),countQ=count_in_pulses*pulse;
  const transitions=(a.transitions_after_q||[]).map(t=>({...copy(t),q:rational(t.after_q),preparation:rational(t.preparation_quarters)})).sort((x,y)=>x.q-y.q);
  for(let i=0;i<transitions.length;i++){
    const t=transitions[i];if(t.q<=0||t.q>=durationQ||t.preparation<=0||i&&transitions[i-1].q===t.q)fail('INVALID_INTERNAL_TRANSITION');
  }
  const before=q=>transitions.filter(t=>t.q<q-1e-9).reduce((n,t)=>n+t.preparation,0);
  const until=q=>transitions.filter(t=>t.q<=q+1e-9).reduce((n,t)=>n+t.preparation,0);
  const preparationQ=transitions.reduce((n,t)=>n+t.preparation,0);
  const events=[],markers=[],required_exact_cues=[];
  const drum=(source,time,duration,seed,extra={})=>{
    const map=DRUM_MAP[source.sound];if(!map)fail('UNBOUND_PERCUSSION_SOUND',source.sound);
    const dynamic=profile.dynamics[source.dynamic];if(!Number.isFinite(dynamic))fail('UNBOUND_DYNAMIC');
    return {kind:'drum',time,duration,instrument:map.instrument,kit:map.kit,velocity:Math.min(1,dynamic*(source.accent?1.18:1)),seed,
      role:'piano-backing',source_role:'BACKING',source_part:source.part_id,source_sound:source.sound,
      source_articulation:source.articulation,source_accent:Boolean(source.accent),...extra};
  };
  for(let i=0;i<count_in_pulses;i++)events.push(drum({sound:i?'woodblock_high':'woodblock_low',dynamic:'p',part_id:'CLICK',articulation:'percussive',accent:!i},i*pulse*sec,Math.min(pulse,1/32)*sec,`${a.atom_id}:countin:${i}`,{time_category:'count_in'}));
  markers.push({time:countQ*sec,type:'TASK_STARTED',atom_id:atom.atom_id});
  const intervals=[];
  for(const [index,e]of a.events.entries()){
    if(!['LEARNER','BACKING'].includes(e.role)||!['note','choice_note','rest','percussion'].includes(e.kind))fail('UNKNOWN_BANK_EVENT');
    const q=rational(e.onset_q),d=rational(e.duration_q),end=q+d;
    if(q<0||d<=0||end>durationQ+1e-9)fail('BANK_EVENT_OUTSIDE_TASK');
    if(transitions.some(t=>q<t.q-1e-9&&end>t.q+1e-9))fail('BANK_EVENT_CROSSES_PREPARATION');
    if(e.role==='LEARNER'&&['note','choice_note'].includes(e.kind))intervals.push([q,end]);
    if(e.kind==='rest'||mode==='SCORED'&&e.role==='LEARNER')continue;
    const time=(countQ+q+until(q))*sec,duration=d*sec;
    if(e.kind==='percussion'){
      if(e.role!=='BACKING')fail('LEARNER_PERCUSSION_NOT_IN_PIANO_CONTRACT');
      events.push(drum(e,time,duration,`${a.atom_id}:${index}`,{source_event_index:index,time_category:'musical_task'}));continue;
    }
    const instrument=profile.instruments[e.part_id],dynamic=profile.dynamics[e.dynamic];
    if(!instrument||!Number.isFinite(dynamic)||!Array.isArray(e.pitches)||!e.pitches.length)fail('UNBOUND_NOTE_RENDERING');
    for(const [voice,p]of e.pitches.entries()){
      if(!Number.isInteger(p.midi)||p.midi<0||p.midi>127)fail('INVALID_MIDI_PITCH');
      const level=Math.min(1,dynamic*(e.accent?1.18:1));
      events.push({kind:'note',time,duration,instrument,pitch:p.midi,velocity:level,level,

        releaseTime:0,seed:`${a.atom_id}:${index}:${voice}`,role:e.role==='LEARNER'?'piano-model':'piano-backing',
        source_role:e.role,source_part:e.part_id,source_event_index:index,source_pitch:copy(p),
        source_articulation:e.articulation,source_accent:Boolean(e.accent),time_category:'musical_task'});
    }
  }
  for(const t of transitions){
    const time=(countQ+t.q+before(t.q))*sec,prepSeconds=t.preparation*sec;
    markers.push({time,type:'PREPARATION_STARTED',score_q:t.after_q,duration:prepSeconds});
    markers.push({time:time+prepSeconds,type:'TASK_RESUMED',score_q:t.after_q});
    for(let q=0;q<t.preparation-1e-9;q+=pulse)events.push(drum({sound:q?'woodblock_high':'woodblock_low',dynamic:'p',part_id:'CLICK',articulation:'percussive',accent:!q},time+q*sec,Math.min(1/32,t.preparation-q)*sec,`${a.atom_id}:preparation:${t.after_q}:${q}`,{time_category:'alignment_and_preparation'}));
    if(t.voice_cue_fr)required_exact_cues.push({score_q:t.after_q,time,window_seconds:prepSeconds,text_fr:t.voice_cue_fr,policy:'FIXED_QUALIFIED_CUE_OR_REAUTHOR_VALIDATED_PREPARATION'});
  }
  let coverageQ=0,right=-Infinity;
  for(const [begin,end]of intervals.sort((x,y)=>x[0]-y[0])){coverageQ+=Math.max(0,end-Math.max(begin,right));right=Math.max(right,end);}
  const plan=Events.plan({events,markers,duration:(countQ+durationQ+preparationQ)*sec,
    spec:{kind:'piano-authored-bank',tempo:bpm,roomWet:0},
    piano:{atom_id:atom.atom_id,realization_atom_id:a.atom_id,mode,profile_id:profile.id,tempo_policy:'EXACT_NO_GLOBAL_ADAPTATION'}});
  const practice_windows=[];let scoreCursor=0;
  for(const transition of transitions){
    practice_windows.push({start_seconds:(countQ+scoreCursor+until(scoreCursor))*sec,end_seconds:(countQ+transition.q+before(transition.q))*sec});
    scoreCursor=transition.q;
  }
  practice_windows.push({start_seconds:(countQ+scoreCursor+until(scoreCursor))*sec,end_seconds:(countQ+durationQ+preparationQ)*sec});
  const play_segments=[],bound_cues=[],unresolved=[];let cursor=0;
  for(const cue of required_exact_cues){
    const binding=transition_cue_bindings.find(b=>b.after_q===cue.score_q);
    if(!binding||!binding.cue_id||typeof binding.text_fr!=='string'||!binding.text_fr.trim()||binding.reveals_reserved_answer!==false){unresolved.push(cue);continue;}
    if(typeof Events.slice!=='function')fail('EARFORGE_EVENT_SLICE_REQUIRED');
    play_segments.push({plan:Events.slice(plan,cursor,cue.time)});
    const bound={cue_id:binding.cue_id,text_fr:binding.text_fr,after_transport_seconds:cue.time,
      source_text_fr:cue.text_fr,policy:'PAUSE_VOICE_THEN_FULL_PRESCRIBED_PREPARATION',reveals_reserved_answer:false};
    play_segments.push({cue:bound});bound_cues.push(bound);cursor=cue.time;
  }
  play_segments.push({plan:cursor?Events.slice(plan,cursor,plan.duration):plan});
  return {atom_id:atom.atom_id,realization_atom_id:a.atom_id,mode,tempo_bpm:bpm,plan,required_exact_cues:unresolved,play_segments,bound_cues,practice_windows,
    timing:{count_in_seconds:countQ*sec,musical_task_seconds:durationQ*sec,preparation_seconds:preparationQ*sec,
      note_coverage_seconds:coverageQ*sec,notated_rest_seconds:(durationQ-coverageQ)*sec,transport_seconds:plan.duration,
      physical_keyboard_seconds:null,articulation_sound_duration_seconds:null},
    source_content_sha256:a.content_sha256??null,articulation_sound_qualified:profile.articulation_sound_qualified===true};
}
