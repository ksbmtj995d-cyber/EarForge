import {fail} from './piano_journal.mjs';
const family=id=>{const p=id.split(':');return p[0]==='ATOM'?p[1]:p[0];};
const unique=items=>[...new Set(items)];
function clipIds(sequence){return unique(sequence.flatMap(s=>[...(s.clip_id?[s.clip_id]:[]),...(s.clip_ids||[]),...(s.transitions||[]).map(t=>t.voice_clip_id).filter(Boolean)]));}

export async function loadTargetResources(loader,{target_id,phase,variant}){
  const target=await loader.get('targets',target_id,family(target_id)),proof=target.proof_formats?.[phase];if(!proof?.source_capsule_id)fail('UNKNOWN_TARGET_PHASE');
  const capsule=await loader.get('capsule_guidance',proof.source_capsule_id+'|'+variant,family(target_id));
  const requested=unique([capsule.bank_atom_id,...capsule.sequence.filter(s=>s.kind==='MUSIC').map(s=>s.atom_id)]),atoms=new Map();
  async function addAtom(id){if(atoms.has(id))return;const a=await loader.get('atoms',id,family(id));atoms.set(id,a);if(a.realization_atom_id)await addAtom(a.realization_atom_id);}
  for(const id of requested)await addAtom(id);
  const exposures=[],contexts=[],clips=[];
  for(const id of requested){exposures.push(await loader.get('atom_exposures',id,family(id)));contexts.push(await loader.get('contextual_exposures',id,family(id)));}
  for(const id of clipIds(capsule.sequence))clips.push(await loader.get('clips',id,'SHARED'));
  return{targets:[target],atoms:[...atoms.values()],atom_exposures:exposures,contextual_exposures:contexts,capsule_guidance:[capsule],clips};
}

export async function loadEntryResources(loader,{task_id,variant='ENTRY_PROBE'}){

  const task=await loader.get('entry_tasks',task_id,family(task_id));
  let row,optional=false;
  try{row=await loader.get('entry_guidance',task_id,family(task_id));}
  catch(e){if(!['RESOURCE_NOT_FOUND','RESOURCE_GROUP_NOT_FOUND'].includes(e.code))throw e;row=await loader.get('optional_degree_guidance',task_id,family(task_id));optional=true;}
  const selected=task.modality==='ORAL'?row:variant==='HELP_THEN_ENTRY'?
    {sequence:[...(row.variants?.find(v=>v.variant==='PREPARE_NOTES')?.sequence||[]),...(row.variants?.find(v=>v.variant==='ENTRY_PROBE')?.sequence||[])]}:
    row.variants?.find(v=>v.variant===variant);if(!selected?.sequence?.length)fail('ENTRY_VARIANT_NOT_FOUND');
  const clips=[];
  for(const id of clipIds(selected.sequence)){
    if(optional){
      try{clips.push(await loader.get('optional_degree_clips',id,'SHARED'));continue;}
      catch(e){
        if(e.code!=='UNKNOWN_RESOURCE_CATALOGUE')throw e;

        const catalogue=await loader.catalogue('optional_degree_guidance'),clip=catalogue.clips?.find(c=>c.clip_id===id);
        if(!clip)fail('OPTIONAL_DEGREE_CLIP_NOT_FOUND',id);clips.push(clip);continue;
      }
    }
    try{clips.push(await loader.get('entry_clips',id,'SHARED'));}
    catch(e){if(e.code!=='RESOURCE_NOT_FOUND')throw e;clips.push(await loader.get('clips',id,'SHARED'));}
  }
  const contexts=task.modality==='KEYBOARD'?[await loader.get('contextual_exposures',task.atom_id,family(task.atom_id))]:[];
  return{entry_tasks:[task],entry_guidance:[row],clips,contextual_exposures:contexts,atoms:[],atom_exposures:[]};
}

export async function loadScheduledResources(loader,selection){
  if(selection?.status!=='BLOCK'||!selection.block)fail('SCHEDULER_BLOCK_REQUIRED');
  const b=selection.block;
  if(b.kind==='TARGET')return loadTargetResources(loader,{target_id:b.task_id,phase:b.phase,variant:b.oral_variant});
  if(b.kind==='ENTRY')return loadEntryResources(loader,{task_id:b.task_id,variant:b.oral_variant==='HELP_THEN_ENTRY'?'HELP_THEN_ENTRY':'ENTRY_PROBE'});
  fail('UNKNOWN_SCHEDULED_BLOCK_KIND');
}

export async function loadSchedulerResources(loader){
  const config=await loader.get('planner_config','ACTIVE','SHARED');
  if(config.schema!=='piano.planner-pages.v1')fail('PLANNER_RESOURCE_VERSION_MISMATCH');
  const bundle={...config.header};
  for(const name of ['targets','entry_tasks','visits','entry_visits']){
    const c=config.collections[name];if(!c||!Array.isArray(c.page_ids))fail('PLANNER_COLLECTION_MISSING');
    const items=[];
    for(const [ordinal,id]of c.page_ids.entries()){
      const page=await loader.get('planner_pages',id,name);
      if(page.collection!==name||page.page_ordinal!==ordinal||!Array.isArray(page.items))fail('PLANNER_PAGE_IDENTITY_MISMATCH');
      items.push(...page.items);
    }
    if(items.length!==c.records)fail('PLANNER_ARCHIVE_GAP');bundle[name]=items;
  }
  await loader.verifyCanonical(bundle,config.semantic_sha256);
  return bundle;
}
