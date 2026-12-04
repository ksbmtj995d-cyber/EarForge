
const fail=code=>{throw Object.assign(new Error(code),{code});};
export const shaBytes=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
export function createLocalReader(rootURL=new URL('../',import.meta.url)){
  return async path=>{
    if(typeof path!=='string'||path.startsWith('/')||path.includes('\\')||path.includes('://')||path.split('/').includes('..'))fail('LOCAL_ASSET_PATH_REQUIRED');
    let response;try{response=await fetch(new URL(path,rootURL));}catch{fail('PIANO_RESOURCE_UNAVAILABLE');}if(!response.ok)fail('PIANO_RESOURCE_UNAVAILABLE');
    return new Uint8Array(await response.arrayBuffer());
  };
}

const PIANO_MIX_ROLES=Object.freeze({
  'LEARNER:RH:note':'target','LEARNER:LH:note':'target',
  'BACKING:CLICK:drum':'target','BACKING:DRUMS:drum':'percussion',
  'BACKING:BACKING_BASS:note':'bass','BACKING:BACKING_HARMONY:note':'chord'
});
export function prepareHostTimeline(plan){
  if(!Number.isFinite(plan?.duration)||plan.duration<=0)fail('POSITIVE_TIMELINE_REQUIRED');
  const events=(plan.events??[]).map(e=>{

    const key=`${e.source_role}:${e.source_part}:${e.kind}`,owned=Object.hasOwn(PIANO_MIX_ROLES,key)?PIANO_MIX_ROLES[key]:undefined;
    const rendered={...e,...(e.mixRole===undefined&&owned?{mixRole:owned}:{})};
    if(e.kind!=='note')return rendered;
    const articulation=e.source_articulation??'legato';
    const gate={legato:1,held:1,rearticulated:1,detached:.8,staccato:.5}[articulation];
    if(gate===undefined)fail('UNDECLARED_ARTICULATION');
    return {...rendered,duration:e.duration*gate,source_written_duration:e.duration,source_gate:gate};
  });
  return {...plan,events,markers:[...(plan.markers??[])]};
}

export const PIANO_PHASE_LABELS=Object.freeze({PREPARING:'Préparation du son.',INSTRUCTION:'Consigne vocale.',READING:'Consigne à lire.',COUNT_IN:'Décompte.',MODEL:'Écoute du modèle.',WARMUP:'Pratique guidée.',GUIDED:'Pratique guidée.',CONTROL:'À toi de jouer.',HOLD:'Maintien continu.',ORAL:'À toi de répondre.',WAIT:'Repos et préparation.',RESULTS:'Bilan à renseigner.',STOPPED:'Passage arrêté.'});

export function createEarForgeHost({audio:sharedAudio,speaker:sharedSpeaker,voice=()=>null,rate=()=>1,
  instructionMode=()=> 'speech',presentInstruction=null,cancelInstruction=()=>{},onPhase=()=>{},
  clock={utc:()=>Date.now(),monotonic:()=>performance.now()},ids=kind=>kind+':'+crypto.randomUUID()}={}){
  if(!sharedAudio?.playTimeline||!sharedAudio.ensure||!sharedSpeaker?.say)fail('EXISTING_EARFORGE_SERVICES_REQUIRED');
  let active=null,speaking=null,reading=null,disposed=false,observedContext=null;
  const alive=()=>{if(disposed)fail('PIANO_VIEW_DISPOSED');};
  const phase=(id,slotKind=null)=>{if(!disposed)onPhase({id,label:PIANO_PHASE_LABELS[id]??PIANO_PHASE_LABELS.PREPARING,slotKind});};
  const audioState=()=>{if(['suspended','interrupted','closed'].includes(observedContext?.state)){const reason='AUDIO_CONTEXT_'+observedContext.state.toUpperCase();if(speaking)speaker.cancel(reason);audio.stop(reason);}};
  const observeContext=()=>{if(disposed)return;const context=sharedAudio.context;if(context===observedContext)return;observedContext?.removeEventListener?.('statechange',audioState);observedContext=context;context?.addEventListener?.('statechange',audioState);};
  const speaker={
    async say(text,options={}){
      alive();if(speaking||reading||active)fail('BROWSER_MEDIA_ALREADY_ACTIVE');
      const owner={cancelled:false,serial:null};speaking=owner;
      try{
        phase('INSTRUCTION');
        const pending=sharedSpeaker.say(text,{rate:rate(),voice:voice(),...options,onStart:receipt=>{if(speaking===owner&&!owner.cancelled&&!disposed)options.onStart?.(receipt);}});
        owner.serial=sharedSpeaker.serial;const receipt=await pending;
        return owner.cancelled?{...receipt,spoken:false,reason:owner.reason,observed_end_monotonic_ms:null}:receipt;
      }finally{if(speaking===owner)speaking=null;}
    },
    instructionMode:()=>instructionMode()==='text'?'text':'speech',
    async confirmText(chunks,{onDisplay=()=>{},reason=null}={}){
      alive();if(speaking||reading||active)fail('BROWSER_MEDIA_ALREADY_ACTIVE');
      if(typeof presentInstruction!=='function')return {confirmed:false,reason:'TEXT_INSTRUCTION_UNAVAILABLE'};
      const owner={cancelled:false,displayed:false,displaying:false,finish:null};reading=owner;
      const cancelled=new Promise(resolve=>{owner.finish=resolve;});
      try{
        phase('READING');
        const shown=Promise.resolve().then(()=>{
          if(reading!==owner||owner.cancelled||disposed)return {confirmed:false,reason:owner.reason??'PIANO_VIEW_DISPOSED'};
          return presentInstruction({chunks:[...chunks],reason,onDisplay:async()=>{
            if(reading!==owner||owner.cancelled||disposed)fail('INSTRUCTION_DISPLAY_CANCELLED');
            if(owner.displaying)fail('DUPLICATE_INSTRUCTION_DISPLAY');owner.displaying=true;
            await onDisplay({observed_monotonic_ms:clock.monotonic()});
            if(reading!==owner||owner.cancelled||disposed)fail('INSTRUCTION_DISPLAY_CANCELLED');owner.displayed=true;
          }});
        });
        const result=await Promise.race([shown,cancelled]);
        return {confirmed:result?.confirmed===true&&owner.displayed&&!owner.cancelled&&!disposed,reason:owner.reason??result?.reason??(owner.displayed?'read':'instruction-not-displayed')};
      }catch(error){try{cancelInstruction('INSTRUCTION_DISPLAY_FAILED');}catch{}throw error;}
      finally{if(reading===owner)reading=null;}
    },
    cancel(reason='USER_INTERRUPTION'){
      if(reading){const owner=reading;owner.cancelled=true;owner.reason=reason;owner.finish({confirmed:false,reason});try{cancelInstruction(reason);}catch{}}
      if(speaking){speaking.cancelled=true;speaking.reason=reason;if(speaking.serial===sharedSpeaker.serial)sharedSpeaker.cancel(reason);}
      if(reading||speaking)phase('STOPPED');
    },
    voices:()=>sharedSpeaker.synth?.getVoices?.().filter(v=>/^fr(?:-|_|$)/i.test(v.lang))??[]
  };
  const audio={
    phase,
    async playTimeline(plan,{lead=.22,slotKind=null,onStarted,onModelStarted}={}){
      alive();if(active||speaking||reading)fail('BROWSER_MEDIA_ALREADY_ACTIVE');
      const timeline=prepareHostTimeline(plan);let firstModel=Infinity;
      for(const event of timeline.events)if(event.kind==='note'&&event.source_role==='LEARNER'&&event.time<firstModel)firstModel=event.time;
      timeline.markers.push({time:0,type:'P8_TRANSPORT_STARTED'});
      if(Number.isFinite(firstModel))timeline.markers.push({time:firstModel,type:'P8_FIRST_MODEL_NOTE'});
      const owner={cancelled:false,raw:null,started:false,modelStarted:false,audioToken:undefined};active=owner;
      const taskPhase=Object.hasOwn(PIANO_PHASE_LABELS,slotKind)?slotKind:'CONTROL';
      const countIn=timeline.markers.some(m=>m.type==='TASK_STARTED'&&m.time>0||m.type==='PREPARATION_STARTED'&&m.time===0&&m.duration>0);
      try{
        phase('PREPARING',slotKind);
        if(active!==owner||owner.cancelled||disposed)fail('EARFORGE_PLAY_CANCELLED');
        const previousIntent=sharedAudio.playIntent,pending=sharedAudio.playTimeline(timeline,{lead,onMarker:m=>{
          if(active!==owner||owner.cancelled||disposed)return;
          if(m.type==='P8_TRANSPORT_STARTED'&&!owner.started){owner.started=true;phase(countIn?'COUNT_IN':taskPhase,slotKind);onStarted?.({audio_context_time:sharedAudio.context.currentTime,source:'EARFORGE_AUDIO_CLOCK_MARKER'});}
          if(m.type==='TASK_STARTED'||m.type==='TASK_RESUMED')phase(taskPhase,slotKind);
          if(m.type==='PREPARATION_STARTED')phase('COUNT_IN',slotKind);
          if(m.type==='P8_FIRST_MODEL_NOTE'&&!owner.modelStarted){owner.modelStarted=true;onModelStarted?.({audio_context_time:sharedAudio.context.currentTime,source:'EARFORGE_FIRST_MODEL_NOTE',offset_seconds:firstModel});}
        }});
        const audioOwner=sharedAudio.playIntent??sharedAudio.token;owner.audioToken=typeof previousIntent==='number'&&previousIntent===sharedAudio.playIntent?undefined:audioOwner;observeContext();const raw=await pending;owner.raw=raw;observeContext();
        if(owner.cancelled||disposed)raw.stop?.();
        const handle={
          getPosition:()=>({...raw.getPosition(),audio_context_time:sharedAudio.context?.currentTime??null}),
          stop(reason='USER_INTERRUPTION'){if(active!==owner)return false;owner.reason=reason;owner.cancelled=true;phase('STOPPED',slotKind);return raw.stop?.();}
        };
        handle.done=raw.done.then(result=>{
          const ended=!owner.cancelled&&!disposed&&result.status==='ended';
          if(!ended&&active===owner)phase('STOPPED',slotKind);
          return {status:ended?'ended':'interrupted',reason:owner.reason??result.error??result.status,
            audio_context_time:sharedAudio.context?.currentTime??null,receipt:result};
        }).finally(()=>{if(active===owner)active=null;});
        return handle;
      }catch(error){if(active===owner){active=null;phase('STOPPED',slotKind);}throw error;}
    },
    wait:handle=>handle.done,
    stop(reason='USER_INTERRUPTION'){
      const owner=active;if(!owner)return;owner.cancelled=true;owner.reason=reason;
      phase('STOPPED');
      if(owner.raw)owner.raw.stop?.();else if(Number.isFinite(owner.audioToken)&&owner.audioToken===(sharedAudio.playIntent??sharedAudio.token))sharedAudio.stop();
    }
  };
  return {speaker,audio,clock,ids,
    async unlock(){alive();await sharedAudio.ensure();alive();observeContext();if(sharedAudio.context?.state!=='running')fail('AUDIO_CONTEXT_USER_ACTIVATION_REQUIRED');},
    stopAll(reason='USER_INTERRUPTION'){speaker.cancel(reason);audio.stop(reason);},
    dispose(){if(disposed)return;speaker.cancel('PIANO_VIEW_DISPOSED');audio.stop('PIANO_VIEW_DISPOSED');disposed=true;observedContext?.removeEventListener?.('statechange',audioState);observedContext=null;},
    semantics:{shared_audio_engine:true,shared_speaker:true,second_synthesizer:false,recorded_assets:false,
      emission_is_not_hearing:true,no_microphone:true,no_automatic_musical_score:true}};
}
