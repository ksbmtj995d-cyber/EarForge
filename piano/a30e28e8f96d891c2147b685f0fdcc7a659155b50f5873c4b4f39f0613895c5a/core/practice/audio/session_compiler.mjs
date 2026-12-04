
export const SAMPLE_RATE=48000;
export const COMPILER_VERSION='piano.p6.continuum.v1';
export const KINDS=Object.freeze(['MODEL','GUIDED','CONTROL','HOLD','ORAL','REST']);
const PROTECTED=new Set(['MODEL','CONTROL','HOLD','ORAL']);
const ARTICULATION_GATES={legato:1,held:1,rearticulated:1,detached:.8,staccato:.5};
const END_CUE_FRAMES=2880;
const LABELS={MODEL:'Modèle à écouter',GUIDED:'Pratique guidée',CONTROL:'Essai autonome',HOLD:'Maintien autonome',ORAL:'Réponse à déclarer',REST:'Relâchement et préparation'};
export function ensure(ok,code,detail=''){if(!ok){const e=new Error(code+(detail?': '+detail:''));e.code=code;throw e;}}
export function stable(value){if(value===null||typeof value!=='object')return JSON.stringify(value);if(Array.isArray(value))return'['+value.map(stable).join(',')+']';return'{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}';}
const copy=x=>JSON.parse(JSON.stringify(x));
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export function sha256(text){
  const bytes=new TextEncoder().encode(text),K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const length=Math.ceil((bytes.length+9)/64)*64,b=new Uint8Array(length);b.set(bytes);b[bytes.length]=128;
  const dv=new DataView(b.buffer),bits=BigInt(bytes.length)*8n;dv.setUint32(length-8,Number(bits>>32n));dv.setUint32(length-4,Number(bits&0xffffffffn));
  const H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],W=new Uint32Array(64),r=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let offset=0;offset<length;offset+=64){
    for(let i=0;i<16;i++)W[i]=dv.getUint32(offset+4*i);
    for(let i=16;i<64;i++){const a=W[i-15],z=W[i-2];W[i]=(W[i-16]+(r(a,7)^r(a,18)^(a>>>3))+W[i-7]+(r(z,17)^r(z,19)^(z>>>10)))>>>0;}
    let[a,c,d,e,f,g,h,j]=H;
    for(let i=0;i<64;i++){const t=(j+(r(f,6)^r(f,11)^r(f,25))+((f&g)^(~f&h))+K[i]+W[i])>>>0,v=((r(a,2)^r(a,13)^r(a,22))+((a&c)^(a&d)^(c&d)))>>>0;j=h;h=g;g=f;f=(e+t)>>>0;e=d;d=c;c=a;a=(t+v)>>>0;}
    [a,c,d,e,f,g,h,j].forEach((x,i)=>H[i]=(H[i]+x)>>>0);
  }return H.map(x=>x.toString(16).padStart(8,'0')).join('');
}
function frac(x){
  if(typeof x==='number'){ensure(Number.isFinite(x),'NONFINITE_CLOCK');x=String(x);}
  ensure(typeof x==='string'&&/^\d+(?:\/\d+|\.\d+)?$/.test(x),'INVALID_RATIONAL',String(x));
  let n,d;if(x.includes('/'))[n,d]=x.split('/').map(BigInt);else if(x.includes('.')){const[a,b]=x.split('.');n=BigInt(a+b);d=10n**BigInt(b.length);}else{n=BigInt(x);d=1n;}
  ensure(d>0n,'ZERO_DENOMINATOR');return[n,d];
}
export const numeric=x=>{const[n,d]=frac(x);return Number(n)/Number(d);};
function sameNumber(a,b){return numeric(a)===numeric(b);}
function blockBindingValue(block){const value=copy(block);delete value.source_binding;return value;}

export function bindSessionBlock(block){
  const value=blockBindingValue(block);ensure(value.block_id&&value.signature&&value.target_id,'TARGET_BINDING_FIELDS_REQUIRED');
  if(value.proof_contract?.signature!==undefined)ensure(stable(value.proof_contract.signature)===stable(value.signature),'BLOCK_PROOF_SIGNATURE_CONFLICT');
  if(value.proof_contract?.target_id!==undefined)ensure(value.proof_contract.target_id===value.target_id,'BLOCK_PROOF_TARGET_CONFLICT');
  value.source_binding={schema:'PIANO_P6_BLOCK_CONTENT_BINDING_V1',target_id:value.target_id,target_signature:copy(value.signature),
    contract_sha256:sha256(stable(value)),meaning:'Concrete delivery content linked to an inherited target; compare to an independently reconstructed curriculum block.'};
  return freeze(value);
}
function frameQ(q,clock){const[n,d]=frac(q),[bn,bd]=frac(clock.bpm),[pn,pd]=frac(clock.pulse_quarters);ensure(bn>0n&&pn>0n,'POSITIVE_CLOCK_REQUIRED');const N=n*60n*BigInt(SAMPLE_RATE)*bd*pd,D=d*bn*pn;return Number((N+D/2n)/D);}
const seconds=x=>{ensure(typeof x==='number'&&Number.isFinite(x)&&x>=0,'INVALID_SECONDS');return Math.round(x*SAMPLE_RATE);};
const intersects=(a,b)=>Math.max(a.start_frame,b.start_frame)<Math.min(a.end_frame,b.end_frame);
const list=x=>x===undefined||x===null?[]:Array.isArray(x)?x:[x];
function scopeKeys(values){return list(values).flatMap(value=>{
  if(typeof value==='string')return['id:'+value];
  ensure(value&&typeof value==='object','EXPOSURE_SCOPE_TYPE_REQUIRED');
  const keys=[...list(value.scope_ids),...list(value.answer_scope_ids),...list(value.answer_facets)].map(x=>'id:'+x);
  if(value.gesture_facets)for(const [hand,facets]of Object.entries(value.gesture_facets))for(const facet of list(facets))keys.push('gesture:'+stable([value.mode_id,value.tonic_pc,hand,facet]));
  return keys.length?keys:['object:'+stable(value)];
});}
function unionFrames(rows){let n=0,z=-1;for(const r of [...rows].sort((a,b)=>a.start_frame-b.start_frame)){n+=Math.max(0,r.end_frame-Math.max(z,r.start_frame));z=Math.max(z,r.end_frame);}return n;}
function supportOf(value,kind){
  const s=typeof value==='string'?{mode:value.toLowerCase()}:copy(value??{mode:'none'});
  s.mode=(s.mode??s.temporal_support??'none').toLowerCase();
  if(s.mode==='silent'||s.mode==='autonomous')s.mode='none';
  ensure(['none','click','groove'].includes(s.mode),'UNSUPPORTED_ASSISTANCE_POLICY',s.mode);
  if(['CONTROL','HOLD'].includes(kind))ensure(s.authorized_for_proof===true||s.mode==='none','UNDECLARED_SUPPORT_DURING_PROTECTED_PHASE');
  return s;
}
function musicEvents(score,kind,start,clock,id,assets){
  const out=[];for(const[index,event]of (score.events||[]).entries()){
    ensure(['LEARNER','BACKING'].includes(event.role),'SOURCE_ROLE_REQUIRED',id);
    ensure(['note','choice_note','rest','percussion'].includes(event.kind),'SOURCE_KIND_REQUIRED',id);
    const a=frameQ(event.onset_q,clock),d=frameQ(event.duration_q,clock),endQ=numeric(event.onset_q)+numeric(event.duration_q);
    ensure(a>=0&&d>0&&endQ<=numeric(score.duration_quarters??score.signature.duration_quarters)+1e-8,'SOURCE_EVENT_OUTSIDE_PHASE',id);
    if(event.kind==='rest'||event.role==='LEARNER'&&kind!=='MODEL')continue;
    const duration=frameQ(String(endQ),clock)-a;
    if(event.kind==='percussion'){
      const key=[event.sound,event.dynamic,event.accent?'accent':'plain'].join(':'),binding=assets?.percussion_catalogue?.[key];
      ensure(binding?.measured===true&&binding.sample_rate===SAMPLE_RATE&&Number.isInteger(binding.frames)&&binding.frames>0&&binding.frames<=4*SAMPLE_RATE,'MEASURED_PERCUSSION_REQUIRED',key);
      ensure(binding.profile==='EARFORGE_V11_60_P5_DRUM_MAPPING_FROZEN_PCM'&&binding.sound===event.sound&&binding.dynamic===event.dynamic&&binding.accent===!!event.accent&&/^[a-f0-9]{64}$/.test(binding.sha256),'PERCUSSION_BINDING_CONFLICT',key);
      out.push({event_id:id+':'+index,phase_id:id,kind:'percussion',start_frame:start+a,duration_frames:duration,audio_frames:binding.frames,
        acoustic_end_frame:start+a+binding.frames,path:binding.path,sha256:binding.sha256,sample_rate:SAMPLE_RATE,sound:event.sound,dynamic:event.dynamic,accent:!!event.accent,
        part_id:event.part_id,role:'BACKING',velocity:binding.velocity,percussion_key:key,profile:binding.profile,seed:binding.seed});continue;
    }
    ensure(Array.isArray(event.pitches)&&event.pitches.length>0,'SOURCE_PITCHES_REQUIRED',id);
    const articulation=event.articulation??'legato',gate=ARTICULATION_GATES[articulation];ensure(gate!==undefined,'ARTICULATION_GATE_UNDECLARED',id);
    event.pitches.forEach((p,voice)=>{ensure(Number.isInteger(p.midi)&&p.midi>=21&&p.midi<=108,'PIANO_RANGE',id);const keyDuration=Math.max(1,Math.round(duration*gate)),release=seconds(p.midi<60?.32:.23);out.push({
      event_id:id+':'+index+':'+voice,phase_id:id,kind:'note',start_frame:start+a,duration_frames:duration,midi:p.midi,
      velocity:event.accent?76:event.role==='LEARNER'?64:46,part_id:event.part_id,role:event.role,
      key_duration_frames:keyDuration,release_frames:release,acoustic_end_frame:start+a+keyDuration+release,
      release_policy:'V49_RECORDED_PIANO_EXPLICIT_RELEASE',articulation,source_pitch:copy(p),source_event_index:index});});
  }return out;
}
function normalize(planBlocs){
  const source=Array.isArray(planBlocs)?{session_id:'session',blocks:planBlocs}:copy(planBlocs);
  ensure(Array.isArray(source.blocks)&&source.blocks.length>0&&source.blocks.length<=128,'SESSION_BLOCKS_REQUIRED');
  const units=[],ids=new Set();
  for(const[bi,b]of source.blocks.entries()){
    ensure(typeof b.block_id==='string'&&b.block_id&&Array.isArray(b.phases),'SESSION_BLOCK_CONTRACT');
    ensure(b.source_binding?.schema==='PIANO_P6_BLOCK_CONTENT_BINDING_V1','SOURCE_BLOCK_BINDING_REQUIRED',b.block_id);
    ensure(b.source_binding.contract_sha256===sha256(stable(blockBindingValue(b))),'STALE_SOURCE_BLOCK_BINDING',b.block_id);
    ensure(b.source_binding.target_id===b.target_id&&stable(b.source_binding.target_signature)===stable(b.signature),'SOURCE_TARGET_BINDING_CONFLICT',b.block_id);
    if(b.proof_contract?.signature!==undefined)ensure(stable(b.proof_contract.signature)===stable(b.signature),'BLOCK_PROOF_SIGNATURE_CONFLICT',b.block_id);
    for(const[pi,p]of b.phases.entries()){
      ensure(KINDS.includes(p.kind),'UNKNOWN_PHASE_KIND',p.kind);
      const reps=p.repetitions??1;ensure(Number.isInteger(reps)&&reps>=1&&reps<=64,'REPETITION_BOUND');
      for(let r=0;r<reps;r++){
        const id=(p.phase_id??b.block_id+':'+pi)+(reps>1?':'+(r+1):'');
        ensure(!ids.has(id),'DUPLICATE_PHASE_ID',id);ids.add(id);
        const score=p.score??b.score??null;
        if(['ORAL','REST'].includes(p.kind)&&!score){
          const duration=p.duration_seconds??p.response_window_seconds;
          ensure(typeof duration==='number'&&Number.isFinite(duration)&&duration>0,'UNMEASURED_RESPONSE_WINDOW',id);
          units.push({id,block_id:b.block_id,node_id:b.node_id??b.block_id,label:p.label_fr??LABELS[p.kind],kind:p.kind,frames:seconds(duration),
            clock:null,meter:null,score:null,protected:true,allow_preannouncement:false,assistance:{mode:'none'},
            announcement:r===0?p.announcement:null,count:0,rest:0,rest_reason:p.rest_reason??'response',source:p,block:b});continue;
        }
        ensure(score&&Array.isArray(score.events)&&score.signature,'EXACT_SCORE_REQUIRED',id);
        for(const key of ['bpm','pulse_quarters','duration_quarters']){
          ensure(score.signature[key]!==undefined,'SCORE_SIGNATURE_CLOCK_REQUIRED',id+':'+key);
          if(score[key]!==undefined)ensure(sameNumber(score[key],score.signature[key]),'SCORE_SIGNATURE_CLOCK_CONFLICT',id+':'+key);
        }
        if(score.meter!==undefined&&score.signature.meter!==undefined)ensure(stable(score.meter)===stable(score.signature.meter),'SCORE_SIGNATURE_METER_CONFLICT',id);
        const clock={bpm:score.bpm??score.signature.bpm,pulse_quarters:score.pulse_quarters??score.signature.pulse_quarters};
        ensure(numeric(clock.bpm)>0&&numeric(clock.bpm)<=400,'TEMPO_BOUND');
        const meter=score.meter??b.meter;ensure(Array.isArray(meter)&&meter.length===2&&meter.every(n=>Number.isInteger(n)&&n>0),'EXPLICIT_METER_REQUIRED',id);
        const quarters=score.duration_quarters??score.signature.duration_quarters,frames=frameQ(quarters,clock);
        ensure(frames>0,'EMPTY_PHASE',id);
        for(const value of [score.duration_seconds,score.signature.duration_seconds])if(value!==undefined)ensure(Math.abs(seconds(value)-frames)<=1,'SCORE_SIGNATURE_DURATION_CONFLICT',id);
        const assistance=supportOf(p.assistance_policy,p.kind),hasBacking=score.events.some(e=>e.role==='BACKING'&&e.kind!=='rest');
        const hasAuthoredClick=score.events.some(e=>e.role==='BACKING'&&e.kind==='percussion'&&e.part_id==='CLICK');
        ensure(!(hasAuthoredClick&&assistance.mode!=='none'),'DUPLICATED_TEMPORAL_SUPPORT',id);
        if(hasBacking&&['CONTROL','HOLD'].includes(p.kind))ensure(assistance.authorized_for_proof===true&&assistance.authored_backing_preserved===true&&assistance.proof_policy==='BACKING_AS_AUTHORED','UNDECLARED_BACKING_DURING_PROOF',id);
        assistance.authored_backing=hasBacking;assistance.authored_click=hasAuthoredClick;assistance.autonomous_silence=['CONTROL','HOLD'].includes(p.kind)&&assistance.mode==='none'&&!hasBacking;
        if(['CONTROL','HOLD'].includes(p.kind)&&!assistance.autonomous_silence)ensure(b.proof_contract?.requires_autonomous_silence!==true,'BACKED_PROOF_CANNOT_CERTIFY_SILENT_CONTRACT',id);
        const count=p.count_in_pulses??0;ensure(Number.isInteger(count)&&count>=0&&count<=16,'COUNT_IN_BOUND');
        const rest=seconds(p.minimum_rest_after_seconds??0);
        ensure(!rest||typeof p.rest_reason==='string'&&p.rest_reason.trim(),'REST_REASON_REQUIRED',id);
        const label=p.label_fr??(['CONTROL','HOLD'].includes(p.kind)?(p.kind==='HOLD'?'Maintien':'Essai')+(hasAuthoredClick?' avec pulsation prescrite':hasBacking?' avec accompagnement prescrit':assistance.mode!=='none'?' avec soutien sonore prescrit':' sans soutien sonore continu'):LABELS[p.kind]);
        units.push({id,block_id:b.block_id,node_id:b.node_id??b.block_id,label,kind:p.kind,frames,clock,meter,score,
          protected:p.protected===true||PROTECTED.has(p.kind),allow_preannouncement:p.allow_preannouncement===true&&p.kind==='GUIDED',
          assistance,announcement:r===0?p.announcement:null,
          count,rest,rest_reason:p.rest_reason??null,source:p,block:b});
      }
    }
  }
  ensure(units.length>0&&units.length<=512,'SESSION_PHASE_BOUND');return{source,units};
}
function speechBinding(ann,registry){
  ensure(ann&&typeof ann.id==='string'&&typeof ann.text==='string'&&ann.text.trim(),'ANNOUNCEMENT_ID_TEXT_REQUIRED');
  const clip=registry[ann.id];if(!clip)return null;
  ensure(clip.measured===true&&clip.sample_rate===SAMPLE_RATE&&Number.isInteger(clip.frames)&&clip.frames>0,'MEASURED_PCM_REQUIRED',ann.id);
  ensure(clip.text_sha256===sha256(ann.text),'SPEECH_TEXT_PIN_MISMATCH',ann.id);
  ensure(typeof clip.path==='string'&&/^[a-f0-9]{64}$/.test(clip.sha256),'SPEECH_ASSET_PIN_REQUIRED',ann.id);
  return clip;
}
function compatibleClock(a,b){return a&&b&&numeric(a.clock.bpm)===numeric(b.clock.bpm)&&numeric(a.clock.pulse_quarters)===numeric(b.clock.pulse_quarters)&&stable(a.meter)===stable(b.meter);}
function build(normalized,registry,options,mode){
  const {source,units}=normalized,segments=[],speech_events=[],music_events=[],support_events=[],cues=[],proof_windows=[],decisions=[],stops=[],navigation=[],debt=[];
  const guard=seconds(options.speech_guard_seconds??.15);
  let cursor=0,previous=null,lastGrid=0,lastAcousticEnd=0,lastCueEnd=0;
  function segment(kind,start,end,data={}){if(end>start)segments.push({kind,start_frame:start,end_frame:end,...data});}
  function clicks(start,count,unit,role,reason){const pulse=frameQ(unit.clock.pulse_quarters,unit.clock);for(let i=0;i<count;i++)support_events.push({kind:'click',start_frame:start+frameQ(String(i*numeric(unit.clock.pulse_quarters)),unit.clock),duration_frames:Math.min(seconds(.04),pulse),accent:i===0,role,reason,phase_id:unit.id});}
  function aligned(frame,unit){const beatFrames=60*SAMPLE_RATE/numeric(unit.clock.bpm),index=Math.ceil((frame-lastGrid)/beatFrames-1e-9);return lastGrid+frameQ(String(index*numeric(unit.clock.pulse_quarters)),unit.clock);}
  for(const u of units){
    let start=cursor,usedCount=0,ann=u.announcement,clip=ann?speechBinding(ann,registry):null;
    if(ann&&!clip){debt.push({code:'UNMEASURED_SPEECH',clip_id:ann.id,phase_id:u.id});continue;}
    const clearance=Math.max(lastAcousticEnd,lastCueEnd);
    if(clearance>start){const marker=lastCueEnd>=lastAcousticEnd,kind=marker?'CUE_CLEARANCE':'ACOUSTIC_CLEARANCE',reason=marker?'END_MARKER_MUST_FINISH_BEFORE_NEW_INSTRUCTION_OR_TASK':'RECORDED_NOTE_RELEASE_MUST_FINISH_BEFORE_NEW_INSTRUCTION_OR_TASK';segment(kind,start,clearance,{phase_id:u.id,protected:true,reason});stops.push({phase_id:u.id,reason:marker?'END_CUE_CLEARANCE':'ACOUSTIC_RELEASE_CLEARANCE',start_frame:start,end_frame:clearance});start=clearance;}
    let speechStart=null,anticipated=false,previewFailure=null;
    const continuation=mode==='continuous'&&previous&&u.clock&&previous.clock&&compatibleClock(previous,u)
      &&u.source.requires_reset!==true&&u.source.continuity_allowed===true
      &&!['ORAL','REST'].includes(previous.kind)&&!['ORAL','REST'].includes(u.kind);
    if(ann&&mode==='continuous'&&ann.preview_allowed===true){
      const alternatives=ann.anticipate_bars===undefined?[2,3]:[ann.anticipate_bars];ensure(alternatives.every(bars=>bars===2||bars===3),'PREVIEW_MUST_BE_TWO_OR_THREE_BARS',ann.id);
      const attempts=[];
      if(!continuation)previewFailure='CLOCK_OR_ACTION_REQUIRES_REORIENTATION';
      else for(const bars of alternatives){
        const lead=frameQ(String(bars*previous.meter[0]*4/previous.meter[1]),previous.clock);
        const candidate=aligned(start,u)-lead,span={start_frame:candidate,end_frame:candidate+clip.frames};
        const overlap=segments.filter(s=>s.kind==='MUSIC'&&intersects(s,span));
        const allowed=overlap.length>0&&overlap.every(s=>s.allow_preannouncement===true&&!s.protected);
        const reserved=new Set(overlap.flatMap(s=>scopeKeys(s.forbidden_preview_scopes)));
        const revealing=['FULL_NOTES','HELP_NOTES','FULL_DEGREES','HELP_DEGREES'].includes(ann.role)||ann.reveals_answer===true;
        const exposes=revealing&&scopeKeys([...list(ann.exposure_scopes),...list(ann.answer_scope_ids)]).some(x=>reserved.has(x));
        if(candidate<0||clip.frames+guard>lead)previewFailure='SPEECH_DOES_NOT_FIT_NOTICE';
        else if(!allowed||unionFrames(overlap.map(s=>({start_frame:Math.max(s.start_frame,span.start_frame),end_frame:Math.min(s.end_frame,span.end_frame)})))<clip.frames)previewFailure='NO_COMPATIBLE_PLAYING_WINDOW';
        else if(exposes)previewFailure='PREVIEW_REVEALS_CURRENT_RESERVED_MATERIAL';
        else if(speech_events.some(s=>intersects(s,span)))previewFailure='SPEECH_COLLISION';
        else{speechStart=candidate;anticipated=true;previewFailure=null;decisions.push({phase_id:u.id,clip_id:ann.id,policy:'ANTICIPATED',notice_bars:bars,notice_frames:lead,margin_frames:start-span.end_frame,selection:ann.anticipate_bars===undefined?'SHORTEST_FEASIBLE_OF_TWO_THREE_BARS':'AUTHOR_FIXED_NOTICE',rejected_alternatives:attempts});break;}
        attempts.push({bars,reason:previewFailure});
      }
      if(previewFailure){decisions.push({phase_id:u.id,clip_id:ann.id,policy:'PREVIEW_NOT_ADMITTED',reason:previewFailure,rejected_alternatives:attempts});
        if((ann.on_unavailable??'STOP_REQUIRED')==='BLOCK')debt.push({code:'NEEDS_LONGER_PREPARATION',phase_id:u.id,reason:previewFailure});
      }
    }
    if(ann&&!anticipated){speechStart=start;start+=clip.frames+guard;segment('PREPARATION',speechStart,start,{reason:previewFailure??'INSTRUCTION_BEFORE_ACTION',phase_id:u.id});stops.push({phase_id:u.id,reason:previewFailure??'INSTRUCTION_REQUIRES_ATTENTION',start_frame:speechStart,end_frame:start});}
    const countRequired=u.clock&&(mode==='p5_stop_start'||!continuation||ann&&!anticipated||u.source.requires_reset===true);
    if(countRequired){usedCount=u.count;if(usedCount){const length=frameQ(String(usedCount*numeric(u.clock.pulse_quarters)),u.clock);clicks(start,usedCount,u,'COUNT_IN','orientation');segment('COUNT_IN',start,start+length,{phase_id:u.id});start+=length;lastGrid=start;}}

    if(continuation&&!countRequired){const next=aligned(start,u);if(next>start){segment('ALIGNMENT',start,next,{phase_id:u.id,reason:'NEXT_PULSE_AFTER_COMPLETE_GESTURE'});start=next;}}
    if(anticipated){

      const d=start-(speechStart+clip.frames);
      ensure(d>=guard,'SPEECH_DEADLINE_AFTER_ALIGNMENT');
      const decision=decisions.at(-1);decision.margin_frames=d;decision.actual_notice_frames=start-speechStart;
      ensure(decision.actual_notice_frames===decision.notice_frames,'PREVIEW_ALIGNMENT_REQUIRES_REPLAN',u.id);
    }
    if(ann){speech_events.push({event_id:u.id+':speech',clip_id:ann.id,text_fr:ann.text,start_frame:speechStart,end_frame:speechStart+clip.frames,
      frames:clip.frames,path:clip.path,sha256:clip.sha256,text_sha256:clip.text_sha256,phase_id:u.id,target_signature:u.block.signature??null,
      role:ann.role??'PARAMETERS_ONLY',reveals_answer:ann.reveals_answer===true||['FULL_NOTES','HELP_NOTES','FULL_DEGREES','HELP_DEGREES'].includes(ann.role),
      exposure_scopes:copy(list(ann.exposure_scopes??u.source.exposure_scopes)),answer_scope_ids:copy(list(ann.answer_scope_ids)),
      anticipated,information_items:copy(ann.new_parameters??[])});}
    if(!previous&&u.clock)lastGrid=start;
    if(continuation&&!countRequired){const beatSeconds=60*SAMPLE_RATE/numeric(u.clock.bpm),priorPulses=[...support_events.filter(e=>e.phase_id===previous.id&&['TASK_SUPPORT','REST_ORIENTATION'].includes(e.role)),...music_events.filter(e=>e.phase_id===previous.id&&e.kind==='percussion'&&e.part_id==='CLICK'),...cues.filter(e=>e.phase_id===previous.id&&e.kind==='END'&&Math.abs((e.start_frame-lastGrid)/beatSeconds-Math.round((e.start_frame-lastGrid)/beatSeconds))<1e-6)];
      const last=priorPulses.length?Math.max(...priorPulses.map(e=>e.start_frame)):null,firstOnPulse=u.assistance.mode!=='none'||u.score.events.some(e=>e.kind==='percussion'&&e.part_id==='CLICK'&&numeric(e.onset_q)===0),beat=frameQ(u.clock.pulse_quarters,u.clock);
      decisions.push({phase_id:u.id,policy:'NO_REDUNDANT_COUNT_IN',pulse_basis:last!==null&&firstOnPulse&&Math.abs(start-last-beat)<=1?'DECLARED_AUDIBLE_PULSE':'INTERNAL_PULSE_NO_PROMISE_OF_AUDIBLE_CONTINUITY'});}
    const end=start+u.frames;
    if(u.score){
      segment('MUSIC',start,end,{phase_id:u.id,block_id:u.block_id,kind_label:u.kind,protected:u.protected,allow_preannouncement:u.allow_preannouncement,
        forbidden_preview_scopes:copy(list(u.source.forbidden_preview_scopes??u.source.exposure_scopes)),assistance_policy:copy(u.assistance)});
      const rendered=musicEvents(u.score,u.kind,start,u.clock,u.id,source.assets);music_events.push(...rendered);
      for(const e of rendered)lastAcousticEnd=Math.max(lastAcousticEnd,e.acoustic_end_frame??e.start_frame+e.duration_frames);
      if(u.assistance.mode!=='none'){
        const pulse=frameQ(u.clock.pulse_quarters,u.clock),count=Math.ceil(u.frames/pulse),pulsesPerBar=(u.meter[0]*4/u.meter[1])/numeric(u.clock.pulse_quarters);
        ensure(Number.isInteger(pulsesPerBar)&&pulsesPerBar>0,'EXPLICIT_GROUPING_NEEDED_FOR_NONINTEGRAL_PULSE_METER',u.id);
        for(let k=0;k<count;k++){const at=start+frameQ(String(k*numeric(u.clock.pulse_quarters)),u.clock);if(at>=end)break;support_events.push({kind:u.assistance.mode==='groove'?'groove':'click',start_frame:at,duration_frames:Math.min(seconds(.045),end-at),accent:k%pulsesPerBar===0,role:'TASK_SUPPORT',phase_id:u.id,pattern_index:k});}
      }
      cues.push({cue_id:u.id+':act',label_fr:u.kind==='MODEL'?'Écoute maintenant.':'Commence au repère.',start_frame:start,phase_id:u.id,
        auditory:u.source.action_cue_audible!==false&&(u.assistance.mode!=='none'||u.assistance.start_cue_allowed===true),scope:'TEMPORAL_ORIENTATION_ONLY',success_credit:false});
    }else segment(u.kind==='ORAL'?'ORAL_RESPONSE':'REST',start,end,{phase_id:u.id,protected:true,reason:u.rest_reason});
    if(['CONTROL','HOLD'].includes(u.kind)||u.kind==='ORAL'&&u.source.proof_window_id&&u.source.proof_role==='ORAL_ASSESSMENT'){
      proof_windows.push({slot_id:u.id,proof_window_id:u.source.proof_window_id??u.id,kind:u.kind,start_frame:start,end_frame:end,
        duration_frames:u.frames,source_signature:u.block.signature??null,source_binding_sha256:u.block.source_binding.contract_sha256,source_score_sha256:sha256(stable(u.score)),assistance_policy:copy(u.assistance),
        immutable_requirements:copy(u.block.proof_contract??{}),source_exposure_scopes:copy(list(u.source.exposure_scopes)),continuous_required:u.kind==='HOLD',
        qualification:u.assistance.autonomous_silence?'NO_CONTINUING_AUDIO_SUPPORT':'EXACT_DECLARED_SUPPORT_ONLY_NOT_SILENT_AUTONOMY',success_inferred:false});
    }
    if(['CONTROL','HOLD'].includes(u.kind)){
      cues.push({cue_id:u.id+':end',kind:'END',label_fr:'Fin de ce passage. Relâche.',start_frame:end,end_frame:end+END_CUE_FRAMES,duration_frames:END_CUE_FRAMES,
        frequency_hz:1760,signal_profile:'P6_END_MARKER_V1',phase_id:u.id,auditory:true,scope:'TRANSPORT_END_BOUNDARY_ONLY',belongs_to_proof:false,success_credit:false});
      lastCueEnd=Math.max(lastCueEnd,end+END_CUE_FRAMES);
    }
    navigation.push({native_name:u.id,clear_name:u.label,search_terms:[u.label,u.kind,u.node_id],start_frame:start,end_frame:end,
      next_phase_id:units[units.indexOf(u)+1]?.id??null,restart_policy:['CONTROL','HOLD'].includes(u.kind)?'RESTART_WHOLE_UNFINISHED_PROOF':'RESTART_PHASE',
      block_id:u.block_id,node_id:u.node_id});
    if(u.rest){segment('REST',end,end+u.rest,{phase_id:u.id,reason:u.rest_reason,protected:true});
      if(u.clock&&u.source.keep_pulse_during_rest===true){const beat=60*SAMPLE_RATE/numeric(u.clock.bpm),first=Math.ceil((end-lastGrid)/beat-1e-9);for(let k=first;;k++){const at=lastGrid+frameQ(String(k*numeric(u.clock.pulse_quarters)),u.clock);if(at>=end+u.rest)break;const length=Math.min(seconds(.04),end+u.rest-at);if(cues.some(c=>c.kind==='END'&&intersects({start_frame:at,end_frame:at+length},c)))continue;support_events.push({kind:'click',start_frame:at,duration_frames:length,accent:false,role:'REST_ORIENTATION',phase_id:u.id,reason:u.rest_reason});}}}
    cursor=end+u.rest;previous=u;
  }
  if(lastAcousticEnd>cursor){segment('ACOUSTIC_CLEARANCE',cursor,lastAcousticEnd,{phase_id:previous?.id,protected:true,reason:'FINAL_RECORDED_RELEASE'});cursor=lastAcousticEnd;}
  if(lastCueEnd>cursor){segment('CUE_CLEARANCE',cursor,lastCueEnd,{phase_id:previous?.id,protected:true,reason:'FINAL_END_MARKER'});cursor=lastCueEnd;}
  if(debt.length)return freeze({schema:'PIANO_P6_SESSION_PLAN_V1',compiler_version:COMPILER_VERSION,status:debt.some(x=>x.code==='UNMEASURED_SPEECH')?'BUDGET_UNRESOLVED':'NEEDS_LONGER_PREPARATION',mode,issues:debt,ready:false});
  for(const s of speech_events)for(const p of segments.filter(x=>x.protected))ensure(!intersects(s,p),'SPEECH_OVER_PROTECTED_WINDOW',s.clip_id);
  const ordered=[...speech_events].sort((a,b)=>a.start_frame-b.start_frame);for(let i=1;i<ordered.length;i++)ensure(ordered[i-1].end_frame<=ordered[i].start_frame,'OVERLAPPING_SPEECH');
  for(const note of music_events.filter(e=>e.kind==='note'&&e.role==='LEARNER')){const acoustic={start_frame:note.start_frame,end_frame:note.acoustic_end_frame};for(const w of proof_windows)ensure(!intersects(acoustic,w),'MODEL_ACOUSTIC_TAIL_INSIDE_PROOF',note.event_id);for(const s of speech_events)ensure(!intersects(acoustic,s),'VOICE_MASKS_RECORDED_MODEL_OR_RELEASE',note.event_id);}
  for(const cue of cues.filter(c=>c.kind==='END')){const own=proof_windows.find(w=>w.slot_id===cue.phase_id);ensure(own&&cue.start_frame===own.end_frame,'END_CUE_NOT_ON_EXACT_PROOF_BOUNDARY');for(const w of proof_windows)ensure(!intersects(cue,w),'END_CUE_INSIDE_PROOF_WINDOW');for(const s of speech_events)ensure(!intersects(cue,s),'END_CUE_MASKED_BY_SPEECH');for(const n of navigation)if(n.native_name!==cue.phase_id)ensure(n.start_frame<cue.start_frame||n.start_frame>=cue.end_frame,'END_CUE_COVERS_NEXT_ACTION');}
  const speechFrames=unionFrames(speech_events),musicSegments=segments.filter(x=>x.kind==='MUSIC'),musicFrames=unionFrames(musicSegments);
  const overlaps=[];for(const s of speech_events)for(const m of musicSegments){const a=Math.max(s.start_frame,m.start_frame),z=Math.min(s.end_frame,m.end_frame);if(a<z)overlaps.push({start_frame:a,end_frame:z});}
  const proofSemantics=proof_windows.map(({start_frame,end_frame,slot_id,...rest})=>({slot_id,...rest}));
  const taskSemantics=units.map(u=>({id:u.id,kind:u.kind,frames:u.frames,score:u.score,assistance:u.assistance,rest:u.rest,announcement:u.announcement??null}));
  const result={schema:'PIANO_P6_SESSION_PLAN_V1',compiler_version:COMPILER_VERSION,status:'READY',ready:true,mode,
    session_id:source.session_id??'session',label_fr:source.label_fr??'Parcours de piano',sample_rate:SAMPLE_RATE,total_frames:cursor,
    segments,speech_events:ordered,music_events,support_events,cues,proof_windows,navigation,decisions,necessary_stops:stops,
    task_contract_sha256:sha256(stable(taskSemantics)),proof_contract_sha256:sha256(stable(proofSemantics)),
    source_block_bindings:source.blocks.map(b=>({block_id:b.block_id,target_id:b.target_id,...copy(b.source_binding)})),
    assets:copy(source.assets??{piano_manifest:'atelier49_piano/assets/piano/MANIFEST.json'}),
    checkpoint:{after_interruption:'Restart the unfinished phase; prior complete windows remain independent. No transport event grants success.',fixed_audio_state:'MANUAL_CHECKPOINT_REQUIRED'},
    response_debts:source.blocks.filter(b=>b.response?.status==='WAIT_FOR_USER_UNKNOWN_DURATION').map(b=>({block_id:b.block_id,status:b.response.status,text:b.response.text??null,duration_seconds:null})),
    budget:{total_frames:cursor,total_seconds:cursor/SAMPLE_RATE,music_frames:musicFrames,speech_frames:speechFrames,
      practice_frames:unionFrames(musicSegments.filter(s=>s.kind_label!=='MODEL')),model_frames:unionFrames(musicSegments.filter(s=>s.kind_label==='MODEL')),
      protected_proof_frames:unionFrames(proof_windows),shared_speech_music_frames:unionFrames(overlaps),
      count_in_frames:unionFrames(segments.filter(s=>s.kind==='COUNT_IN')),count_in_pulses:support_events.filter(e=>e.role==='COUNT_IN').length,
      rest_frames:unionFrames(segments.filter(s=>['REST','ALIGNMENT','ACOUSTIC_CLEARANCE','CUE_CLEARANCE'].includes(s.kind))),acoustic_clearance_frames:unionFrames(segments.filter(s=>s.kind==='ACOUSTIC_CLEARANCE')),end_cue_frames:unionFrames(cues.filter(c=>c.kind==='END')),end_cue_clearance_frames:unionFrames(segments.filter(s=>s.kind==='CUE_CLEARANCE')),oral_response_frames:unionFrames(segments.filter(s=>s.kind==='ORAL_RESPONSE')),
      wall_clock_rule:'Union on the sample clock. Overlaid speech is not added twice. No host startup or UI response duration is invented.'},
    scope:{human_performance_observed:false,listening_qualified:false,phone_qualified:false,transport_is_not_success:true,
      cognitive_load:'Descriptive announcement-item counts only; no measured human cognitive load.'}};
  if(options.max_seconds!==undefined){ensure(Number.isFinite(options.max_seconds)&&options.max_seconds>0,'INVALID_SESSION_BUDGET');result.budget.limit_seconds=options.max_seconds;if(cursor>seconds(options.max_seconds)){result.status='BUDGET_EXCEEDED';result.ready=false;result.issues=[{code:'MEASURED_FULL_SESSION_EXCEEDS_BUDGET',required_seconds:cursor/SAMPLE_RATE,available_seconds:options.max_seconds}];}}
  result.content_sha256=sha256(stable(result));return freeze(result);
}
export function compileSession(planBlocs,measuredSpeech={},options={}){
  ensure(options.sample_rate===undefined||options.sample_rate===SAMPLE_RATE,'FIXED_PCM_CLOCK_REQUIRED');
  const normalized=normalize(planBlocs),mode=options.mode??'continuous';ensure(['continuous','p5_stop_start'].includes(mode),'UNKNOWN_DELIVERY_MODE');
  return build(normalized,measuredSpeech,options,mode);
}
export function compareSessions(continuous,reference){
  ensure(continuous.ready&&reference.ready,'TWO_MEASURED_PLANS_REQUIRED');
  ensure(continuous.task_contract_sha256===reference.task_contract_sha256&&continuous.proof_contract_sha256===reference.proof_contract_sha256,'MATCHED_TASK_AND_PROOF_REQUIRED');
  ensure(stable(continuous.speech_events.map(s=>[s.clip_id,s.sha256,s.frames]).sort())===stable(reference.speech_events.map(s=>[s.clip_id,s.sha256,s.frames]).sort()),'MATCHED_ACTUAL_VOICES_REQUIRED');
  ensure(stable(continuous.cues.filter(c=>c.kind==='END').map(c=>[c.cue_id,c.duration_frames,c.frequency_hz]))===stable(reference.cues.filter(c=>c.kind==='END').map(c=>[c.cue_id,c.duration_frames,c.frequency_hz])),'MATCHED_END_MARKERS_REQUIRED');
  return freeze({schema:'PIANO_P6_PAIRED_TIMING_V1',status:'MATCHED',continuous_sha256:continuous.content_sha256,reference_sha256:reference.content_sha256,
    task_contract_sha256:continuous.task_contract_sha256,proof_contract_sha256:continuous.proof_contract_sha256,
    practice_frames_identical:continuous.budget.practice_frames===reference.budget.practice_frames,
    model_frames_identical:continuous.budget.model_frames===reference.budget.model_frames,
    speech_frames_identical:continuous.budget.speech_frames===reference.budget.speech_frames,
    reference_frames:reference.total_frames,continuous_frames:continuous.total_frames,
    saved_frames:reference.total_frames-continuous.total_frames,saved_seconds:(reference.total_frames-continuous.total_frames)/SAMPLE_RATE,
    count_in_pulses_reference:reference.budget.count_in_pulses,count_in_pulses_continuous:continuous.budget.count_in_pulses,
    overlaid_speech_frames:continuous.budget.shared_speech_music_frames,
    baseline_scope:'Reconstructed P5 stop-start delivery using the identical supplied tasks, voices, minimum rests and proof assistance. Not a previously recorded P5 session.',
    measured_source:'Supplied PCM-frame metadata and exact musical-event clock; actual rendered-asset qualification belongs to the voice/render receipts. No human performance or hardware-latency claim.'});
}
