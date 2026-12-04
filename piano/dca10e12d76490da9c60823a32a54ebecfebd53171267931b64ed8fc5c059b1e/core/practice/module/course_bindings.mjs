import {copy,stable,fail,validateTemplate} from "../../foundation/module/piano_journal.mjs";
import {createAdaptiveBindings,preparationOf} from "../../foundation/module/adaptive_bindings.mjs";
import {createProgramBindings} from "../../foundation/module/program_bindings.mjs";
import {loadScheduledResources,loadTargetResources,loadEntryResources} from "../../foundation/module/load_program_resources.mjs";
import * as oral from "../../foundation/module/oral_policy.mjs";
import {exposureDescriptor} from '../curriculum/proof_state.mjs';
import {hasResponseFollowup,isDerivedResponsePhase,sourcePhase,withResponseFollowupTarget,assertResponseSourceEquivalent} from '../curriculum/legacy_response_followup.mjs';
import {createFoundationBindings} from '../curriculum/foundation_path.mjs';

const equal=(a,b)=>stable(a)===stable(b),encoder=new TextEncoder();
export const LIMITS=Object.freeze({archive_bytes:32*1024*1024,definitions:2000,definition_bytes:32768,journal_events:150000,materialized_events:400000});
export function validDefinition(d){
  if(!d||!['ADAPTIVE_SCALE','TARGET','ENTRY','FOUNDATION'].includes(d.kind)||typeof d.template_id!=='string'||!/^[a-f0-9]{64}$/.test(d.binding_sha256)||!d.parameters||typeof d.parameters!=='object')fail('INVALID_TEMPLATE_DEFINITION');
  const keys=Object.keys(d).sort().join(',');if(keys!=='binding_sha256,kind,parameters,template_id'&&keys!=='binding_sha256,delivery,kind,parameters,template_id')fail('INVALID_DEFINITION_FIELDS');
  if(d.delivery&&(Object.keys(d.delivery).sort().join(',')!=='node_id,schema,transport'||!['piano.p6.delivery.v1','piano.p7.delivery.v1','piano.p8.delivery.v1','piano.p8.delivery.v2'].includes(d.delivery.schema)||d.delivery.transport!=='SEQUENTIAL'||typeof d.delivery.node_id!=='string'||!d.delivery.node_id||d.delivery.node_id.length>2048))fail('INVALID_DELIVERY_DEFINITION');
  if(encoder.encode(stable(d)).byteLength>LIMITS.definition_bytes)fail('DEFINITION_BYTES_LIMIT');return d;
}
export function parametersOf(b){return b.kind==='FOUNDATION'?{foundation_id:b.foundation_id,phase:b.phase}:b.kind==='ADAPTIVE_SCALE'?{generation_spec:copy(b.generation_spec),phase:b.phase,preparation:preparationOf(b),repair_epoch:b.repair_epoch??0}:
  Object.fromEntries(['kind','task_id','parent_target_id','phase','oral_variant','repair_epoch','preparation_epoch','preparation_guidance','clocks'].filter(k=>b[k]!==undefined).map(k=>[k,copy(b[k])]));}

export function createCourseBindings({loader,scheduler,generateScale,Events,digest}){
  const dynamic=createAdaptiveBindings({scheduler,generateScale,Events,oral,dosePolicy:'P7'}),dynamicP8=createAdaptiveBindings({scheduler,generateScale,Events,oral,dosePolicy:'P8'}),compact=createAdaptiveBindings({scheduler,generateScale,Events,oral,dosePolicy:'BRIEF'}),owners=new Map(),definitions=new Map(),blocks=new Map();
  const bindings={
    resolveTemplate(id){return owners.get(id)?.resolveTemplate(id)??fail('TEMPLATE_NOT_LOADED',id);},
    resolveInstruction(id,c){const o=owners.get(c?.template?.template_id);if(!o)fail('TEMPLATE_NOT_LOADED');return o.resolveInstruction(id,c);},
    resolvePlayback(id,c){const o=owners.get(c?.template?.template_id);if(!o)fail('TEMPLATE_NOT_LOADED');return o.resolvePlayback(id,c);},
    exportTemplate(id){return owners.get(id)?.exportTemplate(id)??fail('TEMPLATE_NOT_LOADED',id);}
  };
  async function materialize(kind,parameters,delivery=null){
    let owner,t,block;
    if(delivery?.schema==='piano.p8.delivery.v2'&&kind!=='ADAPTIVE_SCALE')fail('COMPACT_DELIVERY_REQUIRES_SCALE');
    if(kind==='FOUNDATION'){
      if(Object.keys(parameters).sort().join(',')!=='foundation_id,phase'||parameters.phase!=='POSITIONING')fail('INVALID_FOUNDATION_PARAMETERS');
      owner=createFoundationBindings(parameters.foundation_id,{Events,oral});t=owner.template;block=owner.block;
    }else if(kind==='ADAPTIVE_SCALE'){
      if(Object.keys(parameters).sort().join(',')!=='generation_spec,phase,preparation,repair_epoch')fail('INVALID_DYNAMIC_PARAMETERS');
      const p=parameters.preparation;
      if(!p||Object.keys(p).sort().join(',')!=='guided_repetitions,model_repetitions,neighbour_preparation,oral_variant')fail('INVALID_PREPARATION_ENVELOPE');
      const first=scheduler.candidateFromSpec(parameters.generation_spec,{phase:parameters.phase,repair_epoch:parameters.repair_epoch??0});
      if(!['FULL_NOTES','PARAMETERS_ONLY','COLD_QUESTION'].includes(p.oral_variant))fail('UNKNOWN_ORAL_VARIANT');
      block=scheduler.candidateFromSpec(parameters.generation_spec,{phase:parameters.phase,repair_epoch:parameters.repair_epoch??0,
        familiar_recipe_ids:p.oral_variant==='PARAMETERS_ONLY'?[first.recipe_id]:[],guided_repetitions:p.guided_repetitions,neighbour_preparation:p.neighbour_preparation});
      if(!equal(preparationOf(block),p))fail('INVALID_PHASE_PREPARATION');owner=delivery?.schema==='piano.p8.delivery.v2'?compact:delivery?.schema==='piano.p8.delivery.v1'?dynamicP8:dynamic;t=owner.compile(block);
    }else{
      if(parameters.kind!==kind)fail('DEFINITION_KIND_MISMATCH');const selection={status:'BLOCK',block:parameters};
      const planned=kind==='TARGET'?scheduler.targetFor(parameters.task_id):null;
      const derived=kind==='TARGET'&&isDerivedResponsePhase(planned,parameters.phase);
      const sourceSelection=derived?{...selection,block:{...parameters,phase:sourcePhase(planned,parameters.phase)}}:selection;
      const resources=await loadScheduledResources(loader,sourceSelection);
      if(kind==='TARGET'){
        resources.targets=resources.targets.map(withResponseFollowupTarget);
        if(hasResponseFollowup(planned))assertResponseSourceEquivalent(planned,resources.targets[0]);
        if(derived&&!isDerivedResponsePhase(resources.targets[0],parameters.phase))fail('P7_RESPONSE_MATERIALIZATION_NOT_OWNED');
      }
      owner=createProgramBindings(resources,{Events,oral});t=owner.compileScheduledBlock(selection);
      let helpOwner,helpTemplate;
      if(kind==='TARGET'){
        const target=resources.targets[0],responseHelp=parameters.phase==='X'||isDerivedResponsePhase(target,parameters.phase)||hasResponseFollowup(target)&&parameters.phase==='A_X_CORRECTIVE',
          preferred=responseHelp?'A_X_CORRECTIVE':parameters.phase==='LH_PRECHECK'?'A_LH_CORRECTIVE':'A';
        const phase=[preferred,'A','A_CORRECTIVE','A_LH_CORRECTIVE','A_X_CORRECTIVE'].find(p=>target.proof_formats[p]);
        if(!phase)fail('FULL_HELP_PHASE_NOT_OWNED');
        helpOwner=createProgramBindings(await loadTargetResources(loader,{target_id:target.target_id,phase,variant:'FULL_NOTES'}),{Events,oral});
        helpTemplate=helpOwner.compileTarget({target_id:target.target_id,phase,variant:'FULL_NOTES'});block={...copy(parameters),source_object:target};
      }else{
        const task=resources.entry_tasks[0],variant=task.modality==='ORAL'?'ENTRY_PROBE':'PREPARE_NOTES';
        helpOwner=createProgramBindings(await loadEntryResources(loader,{task_id:task.task_id,variant}),{Events,oral});
        helpTemplate=helpOwner.compileEntry({task_id:task.task_id,variant,parent_target_id:parameters.parent_target_id});block={...copy(parameters),source_object:task};
      }
      const helper=helpOwner.exportTemplate(helpTemplate.template_id),initialIds=[];
      for(const step of helpTemplate.steps){if(step.kind==='TRIAL')break;if(step.kind==='INSTRUCTION')initialIds.push(step.guidance_id);}
      const oralTask=kind==='ENTRY'&&resources.entry_tasks[0].modality==='ORAL',selected=helper.guidance.filter(g=>oralTask?g.reveals_answer:initialIds.includes(g.guidance_id));
      if(!selected.length)fail('FULL_HELP_CONTENT_NOT_AVAILABLE');
      const guide={guidance_id:t.template_id+':full-help',template_id:t.template_id,recipe_id:t.recipe_id,variant:'HELP_NOTES',chunks:selected.flatMap(g=>g.chunks),reveals_answer:true,
        exposure_scope_ids:[...new Set(selected.flatMap(g=>g.exposure_scope_ids))],answer_scope_ids:[...new Set(selected.flatMap(g=>g.answer_scope_ids))],after_control_slot_ids:[],source_guidance_ids:selected.map(g=>g.guidance_id)};
      const base=owner;t={...t,help_guidance_id:guide.guidance_id,guidance_ids:[...t.guidance_ids,guide.guidance_id]};
      owner={resolveTemplate:id=>id===t.template_id?copy(t):base.resolveTemplate(id),resolvePlayback:(id,c)=>base.resolvePlayback(id,c),
        resolveInstruction:(id,c)=>id===guide.guidance_id?(c?.template?.template_id===t.template_id?copy(guide):fail('GUIDANCE_TEMPLATE_MISMATCH')):base.resolveInstruction(id,c),
        exportTemplate:id=>{const b=base.exportTemplate(id);return {...b,template:copy(t),guidance:[...b.guidance,copy(guide)]};}};
    }
    if(delivery){
      if(!['piano.p7.delivery.v1','piano.p8.delivery.v1','piano.p8.delivery.v2'].includes(delivery.schema))fail('P6_DEFINITION_REQUIRES_HISTORICAL_BINDINGS');

      const baseBinding=owner.exportTemplate(t.template_id),old=t.template_id;
      const id='P7T:'+await digest(encoder.encode(stable({kind,parameters,delivery}))),rewrite=value=>{
        if(typeof value==='string')return value===old||value.startsWith(old+':')?id+value.slice(old.length):value;
        if(Array.isArray(value))return value.map(rewrite);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[rewrite(k),rewrite(v)]));return value;
      };
      const bound=rewrite(baseBinding);t=bound.template;
      t.p7_origin={schema:delivery.schema.replace('.delivery.','.template-origin.'),node_id:delivery.node_id,transport:delivery.transport,
        exposure_descriptor:exposureDescriptor(block,{kind:'MOTOR_ATTEMPT'}),source_template_id:old};
      t.curriculum_node_id=delivery.node_id;if(t.scheduling_context)t.scheduling_context.curriculum_node_id=delivery.node_id;
      validateTemplate(t);const guides=new Map(bound.guidance.map(g=>[g.guidance_id,g]));
      owner={resolveTemplate:id=>id===t.template_id?copy(t):fail('TEMPLATE_NOT_LOADED'),
        resolveInstruction:(id,c)=>{const g=guides.get(id);if(!g||c?.template?.template_id!==t.template_id)fail('GUIDANCE_TEMPLATE_MISMATCH');return copy(g);},
        resolvePlayback:(id,c)=>{const p=bound.playbacks[c?.slot?.playback_id];if(!p||p.atom_id!==id||c.template?.template_id!==t.template_id||p.mode!==c.mode)fail('PLAYBACK_BINDING_MISMATCH');return copy(p);},
        exportTemplate:id=>{if(id!==t.template_id)fail('TEMPLATE_NOT_LOADED');return copy(bound);}};
      block={...block,curriculum_node_id:delivery.node_id,p6_exposure_descriptor:copy(t.p7_origin.exposure_descriptor)};
    }
    const binding=owner.exportTemplate(t.template_id),sha=await digest(encoder.encode(stable(binding)));
    return {owner,template:t,block,definition:{kind,parameters:copy(parameters),template_id:t.template_id,binding_sha256:sha,...(delivery?{delivery:copy(delivery)}:{})}};
  }
  function register(built){const d=built.definition,prior=definitions.get(d.template_id);if(prior&&!equal(prior,d))fail('TEMPLATE_DEFINITION_CONFLICT');owners.set(d.template_id,built.owner);definitions.set(d.template_id,copy(d));blocks.set(d.template_id,built.block);return built;}
  async function restore(d){validDefinition(d);const built=await materialize(d.kind,d.parameters,d.delivery??null);if(!equal(d,built.definition))fail('IMPORTED_DEFINITION_DOES_NOT_MATCH_PINNED_GENERATOR');return register(built);}
  return {bindings,definitions,blocks,materialize,register,restore};
}
