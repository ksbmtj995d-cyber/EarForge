import {PianoPlayer,MediaLease} from "../../foundation/module/piano_player.mjs";
import {copy,fail} from './indexed_journal.mjs';
import * as oral from "../../foundation/module/oral_policy.mjs";
import {exposureDescriptor} from '../curriculum/proof_state.mjs';
import {sha256} from '../audio/session_compiler.mjs';

const complete=t=>t?.status==='COMPLETE'&&t.covered_seconds+1e-7>=t.slot.transport_seconds&&!t.assistance_during_trial;

export class CoursePlayer extends PianoPlayer {
  constructor({journal,speaker,audio,bindings,blockForTemplate,clock,ids,lease=new MediaLease()}){
    let self;const deliveries=new WeakMap();
    const actualAudio={
      async playTimeline(plan,options={}){
        const ownerRun=self.active,slot=ownerRun?.slot,visitId=slot&&journal.state.trials[ownerRun.trial_id]?.visit_id,visit=visitId&&journal.state.visits[visitId];
        let firstNote=Infinity;for(const event of plan.events)if(event.kind==='note'&&event.source_role==='LEARNER'&&event.time<firstNote)firstNote=event.time;
        const model=slot?.kind==='MODEL'&&(visit?.template.p7_origin??visit?.template.p6_origin)&&Number.isFinite(firstNote);
        let delivery=null,startJob=null;
        const h=await audio.playTimeline(plan,{...options,onStarted:receipt=>options.onStarted?.(receipt),onModelStarted:receipt=>{
          if(!self.owns(ownerRun))return;options.onModelStarted?.(receipt);if(!model)return;
          if(!Number.isFinite(receipt.audio_context_time))fail('OBSERVED_AUDIO_START_CLOCK_REQUIRED');
          if(delivery)fail('DUPLICATE_MODEL_START_RECEIPT');
          delivery=ids('delivery');startJob=self.emit('DELIVERY_STARTED',{delivery_id:delivery,visit_id:visitId,
            kind:'MODEL',source:'AUDIO_CONTEXT_RECEIPT',planned_seconds:plan.duration-firstNote,observed_seconds:receipt.audio_context_time,
            content_signature:visit.template.task_signature,descriptor:exposureDescriptor(blockForTemplate(visit.template.template_id),{kind:'ANSWER_DISCLOSURE'}),request_wait_seconds:0});

          startJob.catch(()=>{if(self.owns(ownerRun))audio.stop('storage-failure');});
        }});
        deliveries.set(h,{model,get:()=>({delivery,startJob})});return h;
      },
      async wait(handle,offset){
        const receipt=await audio.wait(handle,offset),entry=deliveries.get(handle);
        if(entry?.model){const {delivery,startJob}=entry.get();
          if(!delivery){if(receipt?.status==='ended')fail('MODEL_START_RECEIPT_MISSING');return receipt;}
          await startJob;const time=receipt?.audio_context_time??handle.getPosition?.()?.audio_context_time;
          await self.emit('DELIVERY_ENDED',{delivery_id:delivery,observed_seconds:Number.isFinite(time)?time:null,
            complete:receipt?.status==='ended'&&Number.isFinite(time),reason:receipt?.reason??receipt?.status??'audio-ended-unknown'});
        }return receipt;
      },stop:reason=>audio.stop(reason),phase:(...args)=>audio.phase?.(...args)
    };
    super({journal,speaker,audio:actualAudio,resolvePlayback:bindings.resolvePlayback,resolveInstruction:bindings.resolveInstruction,
      clock,ids,assertSpeechText:oral.assertSpeechText,lease});self=this;this.bindings=bindings;this.blockForTemplate=blockForTemplate;
  }
  async speakCue(run,visit_id,cue){
    const visit=this.journal.state.visits[visit_id];
    if(!(visit?.template.p7_origin??visit?.template.p6_origin))return super.speakCue(run,visit_id,cue);
    const requested=this.clock.monotonic(),descriptor=exposureDescriptor(this.blockForTemplate(visit.template.template_id),{kind:'NEUTRAL_PARAMETERS'});
    let started=null,startJob=null,delivery=null;
    const receipt=await this.speaker.say(cue.text_fr,{onStart:r=>{
      if(!this.owns(run))return;if(started!==null)fail('DUPLICATE_SPEECH_START_RECEIPT');
      started=r?.observed_monotonic_ms;if(!Number.isFinite(started)||started<requested)fail('OBSERVED_SPEECH_START_REQUIRED');
      delivery=this.ids('delivery');startJob=this.emit('DELIVERY_STARTED',{delivery_id:delivery,visit_id,kind:'SPEECH',source:'SPEECH_SYNTHESIS_RECEIPT',planned_seconds:null,
        observed_seconds:started/1000,content_signature:sha256(cue.text_fr),descriptor,request_wait_seconds:(started-requested)/1000});
      startJob.catch(()=>{if(this.owns(run))this.speaker.cancel('storage-failure');});
    }});
    if(startJob)await startJob;
    if(this.owns(run)&&receipt?.started===true&&started===null)fail('SPEECH_RECEIPT_WITHOUT_START_CALLBACK');
    const ended=receipt?.observed_end_monotonic_ms,known=started!==null&&Number.isFinite(ended)&&ended>=started;
    if(delivery)await this.emit('DELIVERY_ENDED',{delivery_id:delivery,observed_seconds:known?ended/1000:null,complete:receipt?.spoken===true&&known,reason:receipt?.reason??'speech-ended-unknown'});
    return {...receipt,spoken:receipt?.spoken===true&&known,emitted_seconds:known?(ended-started)/1000:0,unknown_duration:delivery!==null&&!known};
  }
  instruction({visit_id,instruction_id,guidance_id,speech_options={}}){
    const visit=this.journal.state.visits[visit_id];if(!visit)fail('UNKNOWN_VISIT');
    if(!(visit.template.p7_origin??visit.template.p6_origin))return super.instruction({visit_id,instruction_id,guidance_id,speech_options});
    const guidance=this.resolveInstruction(guidance_id,{template:visit.template}),block=this.blockForTemplate(visit.template.template_id);
    if(guidance.recipe_id!==visit.template.recipe_id)fail('INSTRUCTION_RECIPE_MISMATCH');
    for(const id of guidance.after_control_slot_ids??[])if(!visit.trials.some(t=>this.journal.state.trials[t].slot.slot_id===id&&complete(this.journal.state.trials[t])))fail('ANSWER_BEFORE_RESPONSE');
    const {variant,chunks,chunk_exposures,reveals_answer,exposure_scope_ids=[],answer_scope_ids=[]}=guidance;
    if(!Array.isArray(chunks)||!chunks.length||chunks.some(t=>typeof t!=='string'||!t.trim()||t.length>250))fail('AUTHORED_SPEECH_CHUNKS_REQUIRED');
    for(const text of chunks)this.assertSpeechText(text);const run=this.startOwner('SPEECH');
    run.promise=(async()=>{
      let emitted=0,spoken=false,exposed=false,reason='not-started',unknown=false,manual=this.speaker.instructionMode?.()==='text',confirmed=false;
      try{
        await this.emit('INSTRUCTION_REQUESTED',{visit_id,instruction_id,variant,reveals_answer,exposure_scope_ids,answer_scope_ids});
        for(const [index,text]of manual?[]:chunks.entries()){
          if(!this.owns(run)){reason=run.reason??'ownership-lost';break;}
          const exposure=chunk_exposures?.[index]??{reveals_answer,exposure_scope_ids,answer_scope_ids};
          const descriptor=exposureDescriptor(block,{kind:exposure.reveals_answer?'ANSWER_DISCLOSURE':'NEUTRAL_PARAMETERS'});
          const requested=this.clock.monotonic();let started=null,startJob=null,delivery=null;
          const onStart=receipt=>{
            if(!this.owns(run))return;
            if(started!==null)fail('DUPLICATE_SPEECH_START_RECEIPT');
            started=receipt?.observed_monotonic_ms;if(!Number.isFinite(started)||started<requested)fail('OBSERVED_SPEECH_START_REQUIRED');
            delivery=this.ids('delivery');startJob=(async()=>{
              await this.emit('DELIVERY_STARTED',{delivery_id:delivery,visit_id,kind:'SPEECH',source:'SPEECH_SYNTHESIS_RECEIPT',planned_seconds:null,
                observed_seconds:started/1000,content_signature:sha256(text),descriptor,request_wait_seconds:(started-requested)/1000});
              if(exposure.reveals_answer){await this.emit('EXPOSURE_STARTED',{visit_id,channel:'instruction',exposure_scope_ids:exposure.exposure_scope_ids,answer_scope_ids:exposure.answer_scope_ids});exposed=true;}
            })();startJob.catch(()=>{if(this.owns(run))this.speaker.cancel('storage-failure');});
          };
          const receipt=await this.speaker.say(text,{...speech_options,onStart});
          if(startJob)await startJob;
          if(this.owns(run)&&receipt?.started===true&&started===null)fail('SPEECH_RECEIPT_WITHOUT_START_CALLBACK');
          const ended=receipt?.observed_end_monotonic_ms,known=started!==null&&Number.isFinite(ended)&&ended>=started;
          if(delivery){await this.emit('DELIVERY_ENDED',{delivery_id:delivery,observed_seconds:known?ended/1000:null,
            complete:receipt?.spoken===true&&known,reason:receipt?.reason??'speech-ended-unknown'});if(known)emitted+=(ended-started)/1000;else unknown=true;}
          if(!this.owns(run)||receipt?.spoken!==true||!known){reason=run.reason??receipt?.reason??'speech-failed';spoken=false;break;}
          spoken=true;reason='end';
        }
        if(!this.owns(run))spoken=false;
        if(manual||!spoken&&this.canReadInstruction(run,reason)){
          const read=await this.readInstruction(run,visit_id,guidance,manual?null:reason);manual=true;confirmed=read.confirmed;reason=read.reason;exposed=exposed||read.exposure_recorded;
        }
        await this.emit(spoken||confirmed?'INSTRUCTION_FINISHED':'INSTRUCTION_FAILED',{visit_id,instruction_id,elapsed_seconds:manual?0:emitted,
          source:manual?'USER_READING_CONFIRMATION':'HOST_SPEECH_RECEIPT',reason:manual?reason:unknown?'speech-duration-partly-unknown':spoken?'end':reason});
        return {ready:spoken||confirmed,spoken,confirmed,reason,emitted_seconds:emitted,unknown_duration:unknown,exposure_recorded:exposed,learner_hearing_verified:false};
      }finally{this.release(run);}
    })();return run.promise;
  }
  async recoverAfterProcessLoss(){
    if(this.active)fail('STOP_ACTIVE_PLAYER_BEFORE_RECOVERY');if(this.journal.pending)fail('RETRY_STORAGE_BEFORE_RECOVERY');
    let count=0;
    for(const [id,d]of Object.entries(this.journal.state.deliveries))if(d.status==='STARTED'){
      await this.emit('DELIVERY_ENDED',{delivery_id:id,observed_seconds:null,complete:false,reason:'process-loss-duration-unknown'});count++;
    }
    for(const [instruction_id,i]of Object.entries(this.journal.state.instructions))if(i.status==='STARTED'){
      if(i.reveals_answer)await this.emit('EXPOSURE_STARTED',{visit_id:i.visit_id,channel:'possible_instruction_after_process_loss',exposure_scope_ids:i.exposure_scope_ids,answer_scope_ids:i.answer_scope_ids});
      await this.emit('INSTRUCTION_FAILED',{visit_id:i.visit_id,instruction_id,elapsed_seconds:0,source:'HOST_SPEECH_RECEIPT',reason:'process-loss-duration-unknown'});count++;
    }
    const trial_id=this.journal.state.active_trial_id;if(trial_id){await this.emit('TRIAL_INTERRUPTED',{trial_id,covered_seconds:0,source:'HOST_TRANSPORT_RECEIPT',reason:'process-loss-position-unknown'});count++;}
    const wait_id=this.journal.state.active_wait_id;if(wait_id){await this.emit('WAIT_INTERRUPTED',{wait_id,covered_seconds:0,source:'HOST_TRANSPORT_RECEIPT',reason:'process-loss-position-unknown'});count++;}
    return {recovered_transitions:count,known_played_seconds_added:0,successes_added:0,restart:'NEW_ATTEMPT_ID_FOR_WHOLE_UNFINISHED_SLOT'};
  }
  async runTemplate({template_id,visit_id,onResults,onStep=()=>{}}){
    let v=this.journal.state.visits[visit_id];const t=this.bindings.resolveTemplate(template_id),resuming=!!v;let contextPresented=false;
    if(v){if(v.closed||v.template.template_id!==template_id)fail('RESUME_VISIT_IDENTITY_MISMATCH');}
    else{await this.openVisit({visit_id,template_id});v=this.journal.state.visits[visit_id];}
    if(v.assessment_abandoned)return {status:'COLD_ASSESSMENT_ABANDONED',visit_id,needs_explicit_close:true};
    for(const [index,step]of (t.steps??[]).entries()){
      v=this.journal.state.visits[visit_id];if(v.assessment_abandoned)return {status:'COLD_ASSESSMENT_ABANDONED',visit_id,needs_explicit_close:true};
      const prefix=visit_id+':step:'+index+':instruction:';

      if(step.kind==='INSTRUCTION'&&Object.entries(this.journal.state.instructions).some(([id,i])=>id.startsWith(prefix)&&i.status==='COMPLETE'))continue;
      if(step.kind==='TRIAL'&&v.trials.some(id=>this.journal.state.trials[id].slot.slot_id===step.slot_id&&complete(this.journal.state.trials[id])))continue;
      if(step.kind==='WAIT'&&Object.values(this.journal.state.waits).some(w=>w.visit_id===visit_id&&w.spec.step_id===step.step_id&&
        w.status==='COMPLETE'&&w.covered_seconds+1e-7>=w.spec.duration_seconds))continue;
      if(resuming&&!contextPresented&&step.kind==='TRIAL'){
        const slot=t.slots.find(s=>s.slot_id===step.slot_id),prior=(t.steps??[]).slice(0,index).filter(s=>s.kind==='INSTRUCTION').reverse();
        const candidates=[slot?.resume_guidance_id,...prior.map(s=>s.guidance_id)].filter(Boolean),cold=t.proof_format.cold_or_transfer===true;
        const guidance_id=candidates.find(id=>{const g=this.resolveInstruction(id,{template:t});return !cold||g.reveals_answer===false&&(g.chunk_exposures??[]).every(e=>!e.reveals_answer);});
        if(!guidance_id)return {status:'DEFERRED_AT_SAFE_BOUNDARY',visit_id,step:index,reason:'RESUME_CONTEXT_NOT_AVAILABLE_WITHOUT_DISCLOSURE'};
        const reminder={kind:'INSTRUCTION',guidance_id,resume_context:true},permission=await onStep({index,step:reminder,template:copy(t),visit_id});
        if(permission?.proceed===false)return {status:'DEFERRED_AT_SAFE_BOUNDARY',visit_id,step:index,reason:permission.reason??'HOST_BUDGET_OR_USER_PAUSE'};
        const result=await this.instruction({visit_id,instruction_id:visit_id+':resume:'+index+':'+this.ids('instruction'),guidance_id});
        if(!result.ready)return {status:'INTERRUPTED',visit_id,step:index,reason:result.reason};contextPresented=true;
      }
      const permission=await onStep({index,step:copy(step),template:copy(t),visit_id});
      if(permission?.proceed===false)return {status:'DEFERRED_AT_SAFE_BOUNDARY',visit_id,step:index,reason:permission.reason??'HOST_BUDGET_OR_USER_PAUSE'};
      if(step.kind==='INSTRUCTION'){
        const result=await this.instruction({visit_id,instruction_id:prefix+this.ids('attempt'),guidance_id:step.guidance_id});
        if(!result.ready)return {status:'INTERRUPTED',visit_id,step:index,reason:result.reason};
        contextPresented=true;
      }else if(step.kind==='TRIAL'){
        const result=await this.play({visit_id,slot_id:step.slot_id,trial_id:this.ids('trial')});
        if(!result.transport_complete)return {status:'INTERRUPTED',visit_id,step:index,reason:result.reason};
      }else if(step.kind==='WAIT'){
        const result=await this.wait({visit_id,step_id:step.step_id,wait_id:this.ids('wait')});
        if(result.complete!==true&&result.completed!==true&&result.transport_complete!==true)return {status:'INTERRUPTED',visit_id,step:index,reason:result.reason};
      }else if(step.kind==='RESULTS'){
        this.audio.phase?.('RESULTS');
        if(typeof onResults!=='function')return {status:'AWAITING_EXPLICIT_LEARNER_REPORT',visit_id};
        const response=await onResults({visit_id,template:copy(t),player:this,journal:this.journal});
        if(response?.defer)return {status:'AWAITING_EXPLICIT_LEARNER_REPORT',visit_id};
      }else fail('UNKNOWN_BOUND_STEP',step.kind);
    }
    await this.closeVisit(visit_id,'completed');return {status:'CLOSED',visit_id,success_inferred:false};
  }
}
