import {fail,copy} from './piano_journal.mjs';

export class MediaLease {
  constructor(){this.owner=null;}
  acquire(id){if(this.owner!==null&&this.owner!==id)fail('MEDIA_ALREADY_OWNED');this.owner=id;}
  isCurrent(id){return this.owner===id;}
  release(id){if(this.owner===id)this.owner=null;}
}

export class PianoPlayer {
  constructor({journal,speaker,audio,resolvePlayback,resolveInstruction,clock,ids,assertSpeechText,lease}){
    if(!journal||typeof speaker?.say!=='function'||typeof speaker?.cancel!=='function'||
       typeof audio?.playTimeline!=='function'||typeof audio?.wait!=='function'||typeof audio?.stop!=='function'||
       typeof resolvePlayback!=='function'||typeof resolveInstruction!=='function'||typeof clock?.utc!=='function'||typeof clock?.monotonic!=='function'||
       typeof ids!=='function'||typeof assertSpeechText!=='function'||typeof lease?.acquire!=='function')fail('PLAYER_DEPENDENCIES_MISSING');
    Object.assign(this,{journal,speaker,audio,resolvePlayback,resolveInstruction,clock,ids,assertSpeechText,lease});
    this.owner=null;this.active=null;this.eventQueue=Promise.resolve();
  }
  emit(type,payload,id=null){
    const work=()=>this.journal.submit({id:id??this.ids('event'),sequence:this.journal.state.sequence+1,
      occurred_at_utc_ms:this.clock.utc(),type,payload:copy(payload)});
    const result=this.eventQueue.then(work,work);this.eventQueue=result.catch(()=>{});return result;
  }
  startOwner(kind){
    if(this.active)fail('PLAYER_BUSY');
    const run={id:this.ids('owner'),kind,cancelled:false,reason:null,handle:null,promise:null};
    this.lease.acquire(run.id);this.owner=run.id;this.active=run;return run;
  }
  owns(run){return !!run&&this.active===run&&this.owner===run.id&&this.lease.isCurrent(run.id)&&!run.cancelled;}
  release(run){this.lease.release(run.id);if(this.active===run){this.active=null;this.owner=null;}}
  async openSession(session_id){return this.emit('SESSION_OPENED',{session_id});}
  async closeSession(session_id,reason='completed'){return this.emit('SESSION_CLOSED',{session_id,reason});}
  async openVisit({visit_id,template_id}){
    const session=this.journal.state.sessions[this.journal.state.active_session_id];if(!session)fail('ACTIVE_SESSION_REQUIRED');
    return this.emit('VISIT_OPENED',{visit_id,template_id,appointment_index:session.appointment_index});
  }
  canReadInstruction(run,reason){return this.owns(run)&&typeof this.speaker.confirmText==='function'&&['unsupported','start-timeout','end-timeout','audio-busy','audio-hardware','synthesis-unavailable','synthesis-failed','language-unavailable','voice-unavailable','not-allowed','error','exception','speech-failed','end'].includes(reason);}
  async readInstruction(run,visit_id,guidance,reason=null){
    if(!this.owns(run))return {confirmed:false,reason:run.reason??'ownership-lost',exposure_recorded:false};
    if(typeof this.speaker.confirmText!=='function')return {confirmed:false,reason:'TEXT_INSTRUCTION_UNAVAILABLE',exposure_recorded:false};
    let exposed=false;
    const receipt=await this.speaker.confirmText(guidance.chunks,{reason,onDisplay:async()=>{
      if(!this.owns(run))fail('INSTRUCTION_DISPLAY_CANCELLED');
      const revealing=guidance.chunks.map((_,i)=>guidance.chunk_exposures?.[i]??guidance).filter(e=>e.reveals_answer);
      if(revealing.length){await this.emit('EXPOSURE_STARTED',{visit_id,channel:'screen_instruction',
        exposure_scope_ids:[...new Set(revealing.flatMap(e=>e.exposure_scope_ids??[]))],answer_scope_ids:[...new Set(revealing.flatMap(e=>e.answer_scope_ids??[]))]});exposed=true;}
    }});
    return {...receipt,confirmed:receipt?.confirmed===true&&this.owns(run),exposure_recorded:exposed};
  }
  speakCue(run,visit_id,cue){return this.speaker.say(cue.text_fr);}

  instruction({visit_id,instruction_id,guidance_id,speech_options={}}){
    const visit=this.journal.state.visits[visit_id];if(!visit)fail('UNKNOWN_VISIT');
    const guidance=this.resolveInstruction(guidance_id,{template:visit.template});
    if(guidance?.recipe_id!==visit.template.recipe_id)fail('INSTRUCTION_RECIPE_MISMATCH');
    for(const slot_id of guidance.after_control_slot_ids||[]){
      if(!visit.trials.some(id=>this.journal.state.trials[id].slot.slot_id===slot_id&&this.journal.state.trials[id].status==='COMPLETE'))fail('ANSWER_BEFORE_RESPONSE');
    }
    const {variant,chunks,chunk_exposures,reveals_answer,exposure_scope_ids=[],answer_scope_ids=[]}=guidance;
    if(!Array.isArray(chunks)||!chunks.length||chunks.some(x=>typeof x!=='string'||!x.trim()||x.length>250))fail('AUTHORED_SPEECH_CHUNKS_REQUIRED');
    for(const text of chunks)this.assertSpeechText(text);
    const run=this.startOwner('SPEECH');
    run.promise=(async()=>{
      const started=this.clock.monotonic();let exposed=false,spoken=false,reason='not-started',manual=this.speaker.instructionMode?.()==='text',confirmed=false;
      try{
        await this.emit('INSTRUCTION_REQUESTED',{visit_id,instruction_id,variant,reveals_answer,exposure_scope_ids,answer_scope_ids});
        for(const [chunkIndex,text] of manual?[]:chunks.entries()){
          if(!this.owns(run)){reason=run.reason??'ownership-lost';break;}
          const receipt=await this.speaker.say(text,speech_options);

          const exposure=chunk_exposures?.[chunkIndex]??{reveals_answer,exposure_scope_ids,answer_scope_ids};
          if(exposure.reveals_answer&&(receipt?.started===true||receipt?.spoken===true)){
            await this.emit('EXPOSURE_STARTED',{visit_id,channel:'instruction',exposure_scope_ids:exposure.exposure_scope_ids,answer_scope_ids:exposure.answer_scope_ids});exposed=true;
          }
          if(!this.owns(run)||receipt?.spoken!==true){reason=run.reason??receipt?.reason??'speech-failed';spoken=false;break;}
          spoken=true;reason=receipt.reason??'end';
        }
        if(!this.owns(run))spoken=false;
        if(manual||!spoken&&this.canReadInstruction(run,reason)){
          const read=await this.readInstruction(run,visit_id,guidance,manual?null:reason);manual=true;confirmed=read.confirmed;reason=read.reason;exposed=exposed||read.exposure_recorded;
        }
        const elapsed=Math.max(0,(this.clock.monotonic()-started)/1000);
        await this.emit(spoken||confirmed?'INSTRUCTION_FINISHED':'INSTRUCTION_FAILED',{
          visit_id,instruction_id,elapsed_seconds:manual?0:elapsed,source:manual?'USER_READING_CONFIRMATION':'HOST_SPEECH_RECEIPT',reason:spoken?'end':reason});
        return {ready:spoken||confirmed,spoken,confirmed,reason,exposure_recorded:exposed,learner_hearing_verified:false};
      } finally {this.release(run);}
    })();
    return run.promise;
  }

  play({visit_id,slot_id,trial_id}){
    const v=this.journal.state.visits[visit_id],slot=v?.template.slots.find(x=>x.slot_id===slot_id);
    if(!slot)fail('UNKNOWN_SLOT');
    const mode=slot.kind==='MODEL'?'MODEL':'SCORED';
    const playback=this.resolvePlayback(slot.atom_id,{mode,template:v.template,slot});
    if(!playback?.plan||playback.tempo_bpm!==(slot.tempo_bpm??v.template.tempo_bpm))fail('PLAYBACK_TEMPO_IDENTITY_MISMATCH');
    if(Math.abs(playback.plan.duration-slot.transport_seconds)>1e-7)fail('PLAYBACK_DURATION_MISMATCH');
    if(playback.mode!==mode||playback.atom_id!==slot.atom_id)fail('PLAYBACK_ROLE_OR_ATOM_MISMATCH');
    if((playback.required_exact_cues||[]).length)fail('EXACT_CUE_ADAPTER_NOT_QUALIFIED');
    if(JSON.stringify((slot.cues||[]).map(c=>[c.cue_id,c.after_transport_seconds]))!==JSON.stringify((playback.bound_cues||[]).map(c=>[c.cue_id,c.after_transport_seconds])))fail('CUE_TEMPLATE_MISMATCH');
    if(mode==='SCORED'&&playback.plan.events.some(e=>e.source_role==='LEARNER'))fail('LEARNER_PART_MUST_BE_SILENT');
    for(const {cue}of playback.play_segments??[]){
      if(!cue)continue;if(cue.reveals_reserved_answer!==false)fail('REVEALING_CUE_DURING_CONTROL');
      if(slot.kind!=='ORAL'&&(slot.kind==='HOLD'||cue.policy!=='PAUSE_VOICE_THEN_FULL_PRESCRIBED_PREPARATION'||
        !slot.source_music?.transitions?.some(t=>t.music_clock_paused===true&&cue.cue_id.endsWith(':cue:'+t.after_q))))fail('ASYNCHRONOUS_CUE_IN_CONTINUOUS_TRIAL');
    }
    const run=this.startOwner('MUSIC');run.trial_id=trial_id;run.slot=slot;
    run.promise=(async()=>{
      let receipt=null,ended=false,reason='playback-failed',trialStarted=false,covered=0;
      try{
        await this.emit('TRIAL_STARTED',{visit_id,trial_id,slot_id});trialStarted=true;
        try{
          if(!this.owns(run))fail('OWNER_CANCELLED_BEFORE_TRANSPORT');
          for(const segment of playback.play_segments||[{plan:playback.plan}]){
            if(!this.owns(run))fail('OWNER_CANCELLED_BEFORE_SEGMENT');
            if(segment.cue){
              const cue=segment.cue;this.assertSpeechText(cue.text_fr);
              if(cue.reveals_reserved_answer!==false)fail('REVEALING_CUE_DURING_CONTROL');
              await this.emit('TRIAL_CUE_REQUESTED',{trial_id,cue_id:cue.cue_id,boundary_covered_seconds:covered});
              const begin=this.clock.monotonic();let speech,manual=this.speaker.instructionMode?.()==='text',confirmed=false,cueReason='not-started';
              try{
                run.speaking=true;
                if(!manual){speech=await this.speakCue(run,visit_id,cue);cueReason=speech?.reason??'speech-failed';}
                if(manual||speech?.spoken!==true&&this.canReadInstruction(run,cueReason)){
                  const read=await this.readInstruction(run,visit_id,{chunks:[cue.text_fr],reveals_answer:false},manual?null:cueReason);
                  manual=true;confirmed=read.confirmed;cueReason=read.reason;
                }
              }finally{run.speaking=false;}
              const ok=(manual?confirmed:speech?.spoken===true)&&this.owns(run);
              await this.emit(ok?'TRIAL_CUE_FINISHED':'TRIAL_CUE_FAILED',{trial_id,cue_id:cue.cue_id,
                elapsed_seconds:manual?0:speech?.emitted_seconds??Math.max(0,(this.clock.monotonic()-begin)/1000),source:manual?'USER_READING_CONFIRMATION':'HOST_SPEECH_RECEIPT',reason:ok?(manual?'read':'end'):run.reason??cueReason});
              if(!ok)fail('TRANSITION_CUE_FAILED');
              continue;
            }
            run.handle=await this.audio.playTimeline(segment.plan,{lead:playback.lead_seconds??.22,slotKind:slot.kind});
            if(!this.owns(run))run.handle.stop?.(run.reason??'OWNER_CANCELLED');
            let segmentReceipt;
            try{segmentReceipt=await this.audio.wait(run.handle,0);}
            finally{
              const raw=run.handle?.getPosition?.()?.elapsedSeconds;
              covered+=Number.isFinite(raw)?Math.max(0,Math.min(segment.plan.duration,raw)):0;
            }
            receipt=segmentReceipt;
            if(receipt?.status!=='ended'||!this.owns(run))fail('TRANSPORT_SEGMENT_INTERRUPTED');
          }
          ended=this.owns(run);reason=ended?'end':run.reason??'ownership-lost';
        }catch(error){reason=run.reason??error?.code??error?.message??'playback-failed';}

        covered=Math.max(0,Math.min(slot.transport_seconds,covered));
        ended=ended&&covered+1e-7>=slot.transport_seconds;
        if(!ended&&reason==='end')reason='incomplete-audio-position';
        await this.emit(ended?'TRIAL_COMPLETED':'TRIAL_INTERRUPTED',{
          trial_id,covered_seconds:covered,source:'HOST_TRANSPORT_RECEIPT',reason});
        return {transport_complete:ended,trial_id,covered_seconds:covered,reason,performance_success:null};
      }finally{

        if(trialStarted&&!ended)try{run.handle?.stop?.();}catch{}
        this.release(run);
      }
    })();
    return run.promise;
  }
  async interrupt(reason='user-interruption'){
    const run=this.active;if(!run)return {interrupted:false};
    run.cancelled=true;run.reason=String(reason);
    if(run.kind==='SPEECH')this.speaker.cancel(reason);
    else if(run.speaking){this.speaker.cancel(reason);this.audio.stop(reason);}
    else {try{run.handle?.stop?.(reason);}finally{this.audio.stop(reason);}}

    await run.promise;return {interrupted:true,kind:run.kind};
  }
  wait({visit_id,step_id,wait_id}){
    const visit=this.journal.state.visits[visit_id],spec=visit?.template.waits?.find(w=>w.step_id===step_id);
    if(!spec)fail('UNKNOWN_WAIT_STEP');const run=this.startOwner('WAIT');
    run.promise=(async()=>{
      let complete=false,covered=0,reason='wait-failed';
      try{
        await this.emit('WAIT_STARTED',{visit_id,step_id,wait_id});
        try{
          if(!this.owns(run))fail('OWNER_CANCELLED_BEFORE_WAIT');
          run.handle=await this.audio.playTimeline({events:[],duration:spec.duration_seconds},{lead:.12,slotKind:'WAIT'});
          if(!this.owns(run))run.handle.stop?.(run.reason??'OWNER_CANCELLED');
          const receipt=await this.audio.wait(run.handle,0);complete=receipt?.status==='ended'&&this.owns(run);reason=complete?'end':run.reason??'ownership-lost';
        }catch(e){reason=run.reason??e.code??e.message??'wait-failed';}
        const value=run.handle?.getPosition?.()?.elapsedSeconds;
        covered=Number.isFinite(value)?Math.max(0,Math.min(spec.duration_seconds,value)):0;complete=complete&&covered+1e-7>=spec.duration_seconds;
        await this.emit(complete?'WAIT_COMPLETED':'WAIT_INTERRUPTED',{wait_id,covered_seconds:covered,source:'HOST_TRANSPORT_RECEIPT',reason});
        return{complete,covered_seconds:covered,counts_as_practice:false};
      }finally{this.release(run);}
    })();return run.promise;
  }
  async recoverAfterProcessLoss(){
    if(this.active)fail('PLAYER_BUSY');
    if(this.journal.pending)fail('RETRY_STORAGE_BEFORE_RECOVERY');
    for(const [instruction_id,i]of Object.entries(this.journal.state.instructions).filter(([,x])=>x.status==='STARTED')){
      if(i.reveals_answer)await this.emit('EXPOSURE_STARTED',{visit_id:i.visit_id,channel:'possible_instruction_after_process_loss',
        exposure_scope_ids:i.exposure_scope_ids,answer_scope_ids:i.answer_scope_ids});
      await this.emit('INSTRUCTION_FAILED',{visit_id:i.visit_id,instruction_id,elapsed_seconds:0,source:'HOST_SPEECH_RECEIPT',reason:'process-loss-duration-unknown'});
    }
    const trial_id=this.journal.state.active_trial_id;
    if(trial_id)await this.emit('TRIAL_INTERRUPTED',{trial_id,covered_seconds:0,source:'HOST_TRANSPORT_RECEIPT',reason:'process-loss-position-unknown'});
    const wait_id=this.journal.state.active_wait_id;
    if(wait_id)await this.emit('WAIT_INTERRUPTED',{wait_id,covered_seconds:0,source:'HOST_TRANSPORT_RECEIPT',reason:'process-loss-position-unknown'});
    return this.journal.snapshot();
  }
  async reportSingle(trial_id,outcome){return this.emit('SINGLE_REPORTED',{trial_id,outcome,source:'LEARNER_SELF_REPORT'});}
  async reportBatch(visit_id,trial_ids,successful_whole_trials){return this.emit('BATCH_REPORTED',{visit_id,trial_ids,successful_whole_trials,source:'LEARNER_SELF_REPORT_BATCH'});}
  async closeVisit(visit_id,reason='completed'){return this.emit('VISIT_CLOSED',{visit_id,reason});}
}

export function bindLifecycle(player,{document,window,audioContext,onError}){
  if(typeof onError!=='function')fail('RECOVERY_ERROR_HANDLER_REQUIRED');
  const stop=reason=>{player.interrupt(reason).catch(onError);};
  const hidden=()=>{if(document.visibilityState==='hidden')stop('page-hidden');};
  const pagehide=()=>stop('pagehide');
  const blur=()=>stop('focus-lost');
  const audioState=()=>{if(['interrupted','suspended','closed'].includes(audioContext.state))stop('audio-context-'+audioContext.state);};
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',pagehide);window.addEventListener('blur',blur);
  audioContext.addEventListener('statechange',audioState);
  return ()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',pagehide);window.removeEventListener('blur',blur);audioContext.removeEventListener('statechange',audioState);};
}
