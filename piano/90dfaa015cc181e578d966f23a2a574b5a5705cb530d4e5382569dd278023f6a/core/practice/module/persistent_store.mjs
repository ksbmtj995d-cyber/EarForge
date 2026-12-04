import {copy,stable,fail,JOURNAL_SCHEMA} from './indexed_journal.mjs';
import {entityIdentity} from './journal_entities.mjs';
import {packCheckpoint,unpackCheckpoint} from './checkpoint_codec.mjs';
const same=(a,b)=>stable(a)===stable(b),encoded=new TextEncoder();
const defaultId=()=>{if(!globalThis.crypto?.randomUUID)fail('SECURE_UNIQUE_ID_UNAVAILABLE');return globalThis.crypto.randomUUID();};
const defaultDigest=async bytes=>[...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
const hash=(digest,value)=>digest(encoded.encode(stable(value)));
const identity=(a,b)=>{if(!same(a,b))fail('STORE_PROGRAM_CONFLICT');};
const expected=(actual,wanted)=>{if(!actual||!wanted||!same(actual,wanted))fail('CONCURRENT_WRITER_OR_IMPORTED_GENERATION');};
const importAbort=signal=>{if(signal?.aborted)fail('OPEN_ABORTED');};
const genesis=generation=>({generation,sequence:0,event_id:null,event_sha256:null});
const metrics=()=>({events_read:0,anchor_events_read:0,archive_reads:0,pages_read:0,configuration_events_read:0,checkpoint_reads:0});
const bound=(after,limit,head)=>{if(!head||!Number.isSafeInteger(after)||after<0||after>head.sequence||!Number.isInteger(limit)||limit<1||limit>1000)fail('INVALID_EVENT_PAGE');};
const anchor=(head,event,sha)=>event?{generation:head.generation,sequence:event.sequence,event_id:event.id,event_sha256:sha}:genesis(head.generation);
async function verifyRow(row,sha,digest){if(!row||typeof sha!=='string'||await hash(digest,row)!==sha)fail('EVENT_HASH_OR_ARCHIVE_GAP');return row;}
async function checkpointResult(record,current,digest){
  if(!record)return {checkpoint:null,checkpoint_status:'ABSENT'};
  try{
    const {checksum,...material}=record;
    if(material.schema!=='piano.p8.store-checkpoint.v1'||await hash(digest,material)!==checksum||!same(material.manifest,current.manifest)||!same(material.policy,current.policy)||material.generation!==current.head.generation||material.sequence!==material.anchor?.sequence||material.sequence<0||material.sequence>current.head.sequence)fail('CHECKPOINT_BINDING_OR_CHECKSUM_MISMATCH');
    if(!same(material.anchor,current.checkpoint_anchor))fail('CHECKPOINT_PREFIX_ANCHOR_MISMATCH');
    if(material.sequence===current.head.sequence&&!same(material.anchor,current.head))fail('CHECKPOINT_HEAD_MISMATCH');
    const payload=unpackCheckpoint(material.payload);if(payload.reducer?.roots?.sequence!==material.sequence)fail('CHECKPOINT_SEQUENCE_MISMATCH');
    return {checkpoint:{sequence:material.sequence,anchor:copy(material.anchor),payload},checkpoint_status:'VERIFIED_PREFIX_AND_SUFFIX_REQUIRED'};
  }catch(error){return {checkpoint:null,checkpoint_status:'REBUILD_REQUIRED',checkpoint_error:error.code??error.message};}
}
async function checkpointRecord(wanted,manifest,policy,payload,prefix,digest){
  if(!prefix||prefix.generation!==wanted.generation||prefix.sequence>wanted.sequence||payload.reducer?.roots?.sequence!==prefix.sequence)fail('INVALID_CHECKPOINT_PREFIX');
  const material={schema:'piano.p8.store-checkpoint.v1',manifest:copy(manifest),policy:copy(policy),generation:wanted.generation,sequence:prefix.sequence,anchor:copy(prefix),payload:packCheckpoint(payload)};
  return {...material,checksum:await hash(digest,material)};
}
async function importedRows(raw,{manifest,validateArchive,digest,generation,signal}){
  importAbort(signal);
  if(typeof validateArchive!=='function')fail('ARCHIVE_VALIDATOR_REQUIRED');const checked=await validateArchive(raw);
  if(checked.validated_only!==true||!same(checked.journal.manifest,manifest))fail('ARCHIVE_VALIDATION_REQUIRED');
  const events=copy(checked.journal.journal),hashes=[],entities=[],ids=new Set(),keys=new Set();
  for(let i=0;i<events.length;i++){
    importAbort(signal);
    const e=events[i];if(e.sequence!==i+1||ids.has(e.id))fail('NONCONTIGUOUS_OR_DUPLICATE_IMPORTED_EVENT');ids.add(e.id);
    hashes.push({sequence:e.sequence,sha256:await hash(digest,e)});const entity=entityIdentity(e);
    if(entity){if(keys.has(entity.key))fail('ENTITY_ID_CONFLICT');keys.add(entity.key);entities.push(entity);}
  }
  return {checked,events,hashes,entities,head:anchor({generation},events.at(-1),hashes.at(-1)?.sha256)};
}

export class IndexedP7Store {
  constructor({indexedDB=globalThis.indexedDB,keyRange=globalThis.IDBKeyRange,name='earforge.piano.1',digest=defaultDigest,ids=defaultId}={}){
    if(!indexedDB?.open||!keyRange)fail('INDEXED_DB_UNAVAILABLE');Object.assign(this,{indexedDB,keyRange,name,digest,ids});this.connection=null;this.openPromise=null;this.metrics=metrics();
  }
  resetMetrics(){this.metrics=metrics();}
  open(){
    if(this.connection)return Promise.resolve(this.connection);if(this.openPromise)return this.openPromise;
    this.openPromise=new Promise((resolve,reject)=>{
      const request=this.indexedDB.open(this.name,2);let settled=false;
      const rejectOnce=error=>{if(!settled){settled=true;this.openPromise=null;reject(error);}};
      request.onupgradeneeded=()=>{const db=request.result,tx=request.transaction;
        const es=db.objectStoreNames.contains('events')?tx.objectStore('events'):db.createObjectStore('events',{keyPath:'sequence'});
        if(!es.indexNames.contains('id'))es.createIndex('id','id',{unique:true});if(!es.indexNames.contains('type'))es.createIndex('type','type');
        for(const [name,keyPath]of [['meta','key'],['definitions','template_id'],['event_hashes','sequence'],['entities','key']])if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath});
      };
      request.onerror=()=>rejectOnce(request.error);request.onblocked=()=>rejectOnce(Object.assign(new Error('Fermez l’autre onglet avant de reprendre.'),{code:'PIANO_DATABASE_BLOCKED'}));
      request.onsuccess=()=>{const db=request.result;if(settled){db.close();return;}db.onversionchange=()=>{db.close();this.connection=null;this.openPromise=null;};db.onclose=()=>{this.connection=null;this.openPromise=null;};settled=true;this.connection=db;resolve(db);};
    });return this.openPromise;
  }
  async transaction(names,mode,body){const db=await this.open();return new Promise((resolve,reject)=>{
    const tx=db.transaction(names,mode);let result,error;tx.oncomplete=()=>resolve(result);tx.onerror=()=>{};tx.onabort=()=>reject(error??tx.error??new Error('PIANO_TRANSACTION_ABORTED'));
    const abort=e=>{error=e;try{tx.abort();}catch{reject(e);}},request=(r,done)=>{r.onsuccess=()=>{try{done(r.result);}catch(e){abort(e);}};};
    const read=(name,key,done)=>request(tx.objectStore(name).get(key),done);
    try{body({tx,request,read,abort,finish:x=>{result=x;}});}catch(e){abort(e);}
  });}
  async initialize(manifest){const generation=this.ids('generation');return this.transaction(['meta'],'readwrite',({tx,read,finish})=>read('meta','program',prior=>{
    if(prior){identity(prior.manifest,manifest);read('meta','head',h=>{if(!h)fail('STORE_HEAD_MISSING');finish(copy(h.value));});}
    else{const head=genesis(generation);tx.objectStore('meta').put({key:'program',manifest:copy(manifest)});tx.objectStore('meta').put({key:'head',value:head});finish(head);}
  }));}
  async bindPolicy(policy){return this.transaction(['meta'],'readwrite',({tx,read,finish})=>read('meta','p8_policy',p=>{
    if(p&&!same(p.value,policy))fail('P8_STORED_POLICY_MISMATCH');if(!p)tx.objectStore('meta').put({key:'p8_policy',value:copy(policy)});finish(copy(policy));
  }));}
  async loadCurrent(manifest){
    await this.initialize(manifest);
    const data=await this.transaction(['events','event_hashes','definitions','meta'],'readonly',({tx,read,request,finish})=>{
      const out={manifest:copy(manifest),configuration_events:[],configuration_hashes:[],checkpoint_anchor:null};let waiting=11;
      const done=()=>{if(--waiting===0)finish(out);};
      read('meta','program',p=>{identity(p?.manifest,manifest);done();});
      read('meta','head',h=>{if(!h)fail('STORE_HEAD_MISSING');out.head=h.value;if(h.value.sequence){waiting+=2;read('events',h.value.sequence,e=>{out.last_event=e;done();});read('event_hashes',h.value.sequence,d=>{out.last_sha=d?.sha256;done();});}done();});
      read('meta','p8_policy',p=>{out.policy=p?.value??null;done();});read('meta','source_import',s=>{out.source_import=s?.value??null;done();});
      read('meta','source_archive_info',s=>{out.source_archive_info=s?.value??null;done();});
      read('meta','checkpoint',c=>{out.record=c?.value??null;
        if(c?.value?.sequence>0){waiting+=2;read('events',c.value.sequence,e=>{out.prefix_event=e;done();});read('event_hashes',c.value.sequence,h=>{out.prefix_sha=h?.sha256;done();});}done();});
      request(tx.objectStore('events').count(),n=>{out.event_count=n;done();});request(tx.objectStore('definitions').getAll(),d=>{out.definitions=d;done();});
      for(const type of ['DECLARATION_RECORDED','GOALS_RECORDED'])request(tx.objectStore('events').index('type').openCursor(this.keyRange.only(type),'prev'),cursor=>{
        if(cursor){const e=cursor.value;out.configuration_events.push(e);waiting++;read('event_hashes',e.sequence,h=>{out.configuration_hashes.push([e,h?.sha256]);done();});}done();});
      request(tx.objectStore('events').index('type').openCursor(this.keyRange.only('SESSION_CLOSED'),'prev'),cursor=>{out.last_closed_sequence=cursor?.value.sequence??0;done();});
    });
    if(data.head.sequence!==data.event_count)fail('PIANO_ARCHIVE_GAP');
    if(data.head.sequence){this.metrics.anchor_events_read++;await verifyRow(data.last_event,data.last_sha,this.digest);if(!same(anchor(data.head,data.last_event,data.last_sha),data.head))fail('STORE_HEAD_HASH_MISMATCH');}
    for(const [e,sha]of data.configuration_hashes)await verifyRow(e,sha,this.digest);
    this.metrics.configuration_events_read+=data.configuration_events.length;this.metrics.events_read+=data.configuration_events.length;
    if(data.record){this.metrics.checkpoint_reads++;data.checkpoint_anchor=data.record.sequence===0?genesis(data.head.generation):data.prefix_event?anchor(data.head,data.prefix_event,data.prefix_sha):null;
      if(data.prefix_event){this.metrics.anchor_events_read++;try{await verifyRow(data.prefix_event,data.prefix_sha,this.digest);}catch{data.checkpoint_anchor=null;}}}
    return {head:copy(data.head),definitions:copy(data.definitions),policy:copy(data.policy),source_import:copy(data.source_import),source_archive_info:copy(data.source_archive_info),configuration_events:copy(data.configuration_events.sort((a,b)=>a.sequence-b.sequence)),last_closed_sequence:data.last_closed_sequence,...await checkpointResult(data.record,data,this.digest)};
  }
  async readEvents({after=0,limit=192,head}={}){
    bound(after,limit,head);const result=await this.transaction(['meta','events','event_hashes'],'readonly',({tx,read,request,finish})=>read('meta','head',h=>{
      expected(h?.value,head);request(tx.objectStore('events').getAll(this.keyRange.lowerBound(after,true),limit),rows=>{
        if(rows.length!==Math.min(limit,head.sequence-after))fail('PIANO_ARCHIVE_GAP');let pending=rows.length;const hashes=new Map();if(!pending){finish({rows,hashes});return;}
        for(const e of rows)read('event_hashes',e.sequence,h=>{hashes.set(e.sequence,h?.sha256);if(--pending===0)finish({rows,hashes});});
      });
    }));
    for(let i=0;i<result.rows.length;i++){const e=result.rows[i];if(e.sequence!==after+i+1)fail('NONCONTIGUOUS_SEQUENCE');await verifyRow(e,result.hashes.get(e.sequence),this.digest);}
    const last=result.rows.at(-1);if(last?.sequence===head.sequence&&!same(anchor(head,last,result.hashes.get(last.sequence)),head))fail('STORE_HEAD_HASH_MISMATCH');
    this.metrics.pages_read++;this.metrics.events_read+=result.rows.length;return copy(result.rows);
  }
  async snapshot(manifest,{expectedHead=null}={}){
    const current=await this.loadCurrent(manifest);if(expectedHead)expected(current.head,expectedHead);this.metrics.archive_reads++;const events=[];
    while(events.length<current.head.sequence)events.push(...await this.readEvents({after:events.length,limit:1000,head:current.head}));
    return {...current,journal:{schema:JOURNAL_SCHEMA,manifest:copy(manifest),journal:events}};
  }
  async getEventById(id,head){const row=await this.transaction(['meta','events','event_hashes'],'readonly',({tx,read,request,finish})=>read('meta','head',h=>{
    expected(h?.value,head);request(tx.objectStore('events').index('id').get(id),event=>{if(!event){finish(null);return;}read('event_hashes',event.sequence,h=>finish({event,sha:h?.sha256}));});
  }));if(!row)return null;this.metrics.events_read++;await verifyRow(row.event,row.sha,this.digest);return copy(row.event);}
  async putDefinition(head,manifest,definition){return this.transaction(['meta','definitions'],'readwrite',({tx,read,finish})=>read('meta','head',h=>{
    if(!h||h.value.generation!==head.generation)fail('STALE_DEFINITION_GENERATION');read('meta','program',p=>{identity(p?.manifest,manifest);read('definitions',definition.template_id,prior=>{
      if(prior&&!same(prior,definition))fail('TEMPLATE_DEFINITION_CONFLICT');if(!prior)tx.objectStore('definitions').add(copy(definition));finish(copy(h.value));});});
  }));}
  async commit(wanted,event,manifest){const sha=await hash(this.digest,event),entity=entityIdentity(event);
    return this.transaction(['events','event_hashes','entities','definitions','meta'],'readwrite',({tx,read,request,finish})=>read('meta','program',p=>{
      identity(p?.manifest,manifest);read('meta','head',h=>{if(!h)fail('STORE_HEAD_MISSING');const actual=h.value;
        request(tx.objectStore('events').index('id').get(event.id),prior=>{
          if(prior){if(!same(prior,event))fail('EVENT_ID_CONFLICT');if(actual.generation!==wanted?.generation||actual.sequence!==event.sequence||actual.event_sha256!==sha)fail('CONCURRENT_WRITER_OR_IMPORTED_GENERATION');finish(copy(actual));return;}
          expected(actual,wanted);if(event.sequence!==actual.sequence+1)fail('NONCONTIGUOUS_SEQUENCE');
          const write=()=>{const head=anchor(actual,event,sha);tx.objectStore('events').add(copy(event));tx.objectStore('event_hashes').add({sequence:event.sequence,sha256:sha});if(entity)tx.objectStore('entities').add(entity);tx.objectStore('meta').put({key:'head',value:head});finish(head);};
          const definition=()=>event.type==='VISIT_OPENED'?read('definitions',event.payload.template_id,d=>{if(!d)fail('DURABLE_DEFINITION_MISSING');write();}):write();
          if(entity)read('entities',entity.key,prior=>{if(prior)fail('ENTITY_ID_CONFLICT');definition();});else definition();
        });
      });
    }));
  }
  async saveCheckpoint(wanted,manifest,payload,{prefix=wanted,policy}={}){
    const record=await checkpointRecord(wanted,manifest,policy??null,payload,prefix,this.digest);
    return this.transaction(['meta','events','event_hashes'],'readwrite',({tx,read,finish})=>read('meta','head',h=>{
      expected(h?.value,wanted);read('meta','program',p=>{identity(p?.manifest,manifest);read('meta','p8_policy',stored=>{
        if(!same(stored?.value??null,policy??null))fail('CHECKPOINT_POLICY_MISMATCH');
        const write=()=>{tx.objectStore('meta').put({key:'checkpoint',value:record});finish({sequence:prefix.sequence,bytes:encoded.encode(stable(record)).byteLength});};
        if(prefix.sequence===0){if(!same(prefix,genesis(wanted.generation)))fail('CHECKPOINT_PREFIX_ANCHOR_MISMATCH');write();}
        else read('events',prefix.sequence,e=>{this.metrics.anchor_events_read++;read('event_hashes',prefix.sequence,s=>{if(!e||!same(anchor(wanted,e,s?.sha256),prefix))fail('CHECKPOINT_PREFIX_ANCHOR_MISMATCH');write();});});
      });});
    }));
  }
  async replaceAdaptive(raw,{manifest,expectedHead,validateArchive,signal=null}){
    const imported=await importedRows(raw,{manifest,validateArchive,digest:this.digest,generation:this.ids('generation'),signal});importAbort(signal);
    return this.transaction(['events','event_hashes','entities','definitions','meta'],'readwrite',({tx,read,finish,abort})=>{
      const cancel=()=>abort(Object.assign(new Error('OPEN_ABORTED'),{code:'OPEN_ABORTED'})),cleanup=()=>signal?.removeEventListener('abort',cancel);
      signal?.addEventListener('abort',cancel,{once:true});tx.addEventListener('complete',cleanup,{once:true});tx.addEventListener('abort',cleanup,{once:true});
      if(signal?.aborted){cancel();return;}
      read('meta','head',h=>{
      expected(h?.value,expectedHead);for(const name of ['events','event_hashes','entities','definitions'])tx.objectStore(name).clear();
      for(const e of imported.events)tx.objectStore('events').add(e);for(const h of imported.hashes)tx.objectStore('event_hashes').add(h);for(const e of imported.entities)tx.objectStore('entities').add(e);for(const d of imported.checked.definitions)tx.objectStore('definitions').add(copy(d));
      const original=imported.checked.source_archive;
      if(original){tx.objectStore('meta').put({key:'source_archive',value:original.bytes});tx.objectStore('meta').put({key:'source_archive_info',value:{sha256:original.sha256,byte_length:original.byte_length}});}
      else{tx.objectStore('meta').delete('source_archive');tx.objectStore('meta').delete('source_archive_info');}
      tx.objectStore('meta').put({key:'program',manifest:copy(manifest)});tx.objectStore('meta').put({key:'head',value:imported.head});tx.objectStore('meta').put({key:'source_import',value:copy(imported.checked.source_import??null)});tx.objectStore('meta').delete('checkpoint');finish({reopen_program_required:true,head:copy(imported.head)});
    });});
  }
  async getSourceArchive({expectedHead=null}={}){
    const record=await this.transaction(['meta'],'readonly',({read,finish})=>read('meta','head',h=>{
      if(expectedHead)expected(h?.value,expectedHead);
      read('meta','source_archive_info',info=>{if(!info){finish(null);return;}read('meta','source_archive',source=>finish({info:info.value,bytes:source?.value}));});
    }));
    if(!record)return null;const {bytes,info}=record;
    if(!(bytes instanceof Uint8Array)||bytes.byteLength!==info.byte_length||await this.digest(bytes)!==info.sha256)fail('ORIGINAL_ARCHIVE_INTEGRITY_MISMATCH');
    return {...copy(info),bytes:bytes.slice()};
  }
  async close(){this.connection?.close();this.connection=null;this.openPromise=null;}
}

export class MemoryP7Store {
  constructor({digest=defaultDigest,ids=defaultId}={}){Object.assign(this,{digest,ids});this.head=null;this.manifest=null;this.policy=null;this.source_import=null;this.source_archive=null;this.events=[];this.byId=new Map();this.hashes=new Map();this.entities=new Map();this.definitions=new Map();this.lastByType=new Map();this.checkpointRecord=null;this.failBeforeCommit=false;this.failAfterCommit=false;this.failCheckpoint=false;this.metrics=metrics();}
  resetMetrics(){this.metrics=metrics();}
  async initialize(manifest){if(this.manifest)identity(this.manifest,manifest);else{this.manifest=copy(manifest);this.head=genesis(this.ids('generation'));}return copy(this.head);}
  async bindPolicy(policy){if(this.policy&&!same(this.policy,policy))fail('P8_STORED_POLICY_MISMATCH');this.policy=copy(policy);return copy(policy);}
  async loadCurrent(manifest){
    await this.initialize(manifest);if(this.head.sequence!==this.events.length)fail('PIANO_ARCHIVE_GAP');
    const last=this.events.at(-1);if(last){this.metrics.anchor_events_read++;await verifyRow(last,this.hashes.get(last.sequence),this.digest);if(!same(anchor(this.head,last,this.hashes.get(last.sequence)),this.head))fail('STORE_HEAD_HASH_MISMATCH');}
    const configuration_events=['DECLARATION_RECORDED','GOALS_RECORDED'].map(t=>this.lastByType.get(t)).filter(Boolean).sort((a,b)=>a.sequence-b.sequence);
    for(const e of configuration_events)await verifyRow(e,this.hashes.get(e.sequence),this.digest);
    this.metrics.configuration_events_read+=configuration_events.length;this.metrics.events_read+=configuration_events.length;
    const data={manifest:this.manifest,policy:this.policy,head:this.head,checkpoint_anchor:null},cp=this.checkpointRecord;
    if(cp){this.metrics.checkpoint_reads++;const e=this.events[cp.sequence-1];data.checkpoint_anchor=cp.sequence===0?genesis(this.head.generation):e?anchor(this.head,e,this.hashes.get(e.sequence)):null;
      if(e){this.metrics.anchor_events_read++;try{await verifyRow(e,this.hashes.get(e.sequence),this.digest);}catch{data.checkpoint_anchor=null;}}}
    return {head:copy(this.head),policy:copy(this.policy),source_import:copy(this.source_import),source_archive_info:this.source_archive?{sha256:this.source_archive.sha256,byte_length:this.source_archive.byte_length}:null,definitions:[...this.definitions.values()].map(copy),configuration_events:copy(configuration_events),last_closed_sequence:this.lastByType.get('SESSION_CLOSED')?.sequence??0,...await checkpointResult(cp,data,this.digest)};
  }
  async readEvents({after=0,limit=192,head}={}){
    expected(this.head,head);bound(after,limit,head);const rows=this.events.slice(after,after+limit);if(rows.length!==Math.min(limit,head.sequence-after))fail('PIANO_ARCHIVE_GAP');
    for(let i=0;i<rows.length;i++){const e=rows[i];if(e.sequence!==after+i+1)fail('NONCONTIGUOUS_SEQUENCE');await verifyRow(e,this.hashes.get(e.sequence),this.digest);}
    expected(this.head,head);const last=rows.at(-1);if(last?.sequence===head.sequence&&!same(anchor(head,last,this.hashes.get(last.sequence)),head))fail('STORE_HEAD_HASH_MISMATCH');this.metrics.pages_read++;this.metrics.events_read+=rows.length;return copy(rows);
  }
  async snapshot(manifest,{expectedHead=null}={}){const current=await this.loadCurrent(manifest);if(expectedHead)expected(current.head,expectedHead);this.metrics.archive_reads++;const events=[];while(events.length<current.head.sequence)events.push(...await this.readEvents({after:events.length,limit:1000,head:current.head}));return {...current,journal:{schema:JOURNAL_SCHEMA,manifest:copy(manifest),journal:events}};}
  async getEventById(id,head){expected(this.head,head);const e=this.byId.get(id);if(!e)return null;await verifyRow(e,this.hashes.get(e.sequence),this.digest);expected(this.head,head);this.metrics.events_read++;return copy(e);}
  async putDefinition(head,manifest,d){identity(this.manifest,manifest);if(head.generation!==this.head.generation)fail('STALE_DEFINITION_GENERATION');const prior=this.definitions.get(d.template_id);if(prior&&!same(prior,d))fail('TEMPLATE_DEFINITION_CONFLICT');this.definitions.set(d.template_id,copy(d));return copy(this.head);}
  async commit(wanted,event,manifest){
    identity(this.manifest,manifest);if(this.failBeforeCommit){this.failBeforeCommit=false;fail('INJECTED_STORAGE_FAILURE_BEFORE_COMMIT');}
    const prior=this.byId.get(event.id);if(prior){if(!same(prior,event))fail('EVENT_ID_CONFLICT');if(this.head.generation!==wanted?.generation||this.head.sequence!==event.sequence)fail('CONCURRENT_WRITER_OR_IMPORTED_GENERATION');await verifyRow(prior,this.hashes.get(event.sequence),this.digest);return copy(this.head);}
    expected(this.head,wanted);if(event.sequence!==this.head.sequence+1)fail('NONCONTIGUOUS_SEQUENCE');const entity=entityIdentity(event);if(entity&&this.entities.has(entity.key))fail('ENTITY_ID_CONFLICT');if(event.type==='VISIT_OPENED'&&!this.definitions.has(event.payload.template_id))fail('DURABLE_DEFINITION_MISSING');
    const sha=await hash(this.digest,event);expected(this.head,wanted);const e=copy(event);this.events.push(e);this.byId.set(e.id,e);this.hashes.set(e.sequence,sha);if(entity)this.entities.set(entity.key,copy(entity));this.lastByType.set(e.type,e);this.head=anchor(wanted,e,sha);
    if(this.failAfterCommit){this.failAfterCommit=false;fail('INJECTED_ACKNOWLEDGEMENT_LOSS');}return copy(this.head);
  }
  async saveCheckpoint(wanted,manifest,payload,{prefix=wanted,policy}={}){
    if(this.failCheckpoint){this.failCheckpoint=false;fail('INJECTED_CHECKPOINT_FAILURE');}identity(this.manifest,manifest);expected(this.head,wanted);if(!same(this.policy,policy??null))fail('CHECKPOINT_POLICY_MISMATCH');
    const record=await checkpointRecord(wanted,manifest,policy??null,payload,prefix,this.digest);expected(this.head,wanted);const e=this.events[prefix.sequence-1],actual=prefix.sequence===0?genesis(wanted.generation):e?anchor(wanted,e,this.hashes.get(e.sequence)):null;
    if(prefix.sequence>0)this.metrics.anchor_events_read++;if(!same(actual,prefix))fail('CHECKPOINT_PREFIX_ANCHOR_MISMATCH');this.checkpointRecord=copy(record);return {sequence:prefix.sequence,bytes:encoded.encode(stable(record)).byteLength};
  }
  async replaceAdaptive(raw,{manifest,expectedHead,validateArchive,signal=null}){
    const x=await importedRows(raw,{manifest,validateArchive,digest:this.digest,generation:this.ids('generation'),signal});expected(this.head,expectedHead);importAbort(signal);
    if(this.failReplace){this.failReplace=false;fail('INJECTED_IMPORT_STORAGE_FAILURE');}
    this.events=x.events;this.byId=new Map(x.events.map(e=>[e.id,e]));this.hashes=new Map(x.hashes.map(h=>[h.sequence,h.sha256]));this.entities=new Map(x.entities.map(e=>[e.key,e]));this.definitions=new Map(x.checked.definitions.map(d=>[d.template_id,copy(d)]));this.lastByType=new Map();for(const e of x.events)this.lastByType.set(e.type,e);
    this.manifest=copy(manifest);this.head=x.head;this.source_import=copy(x.checked.source_import??null);this.source_archive=x.checked.source_archive?{...x.checked.source_archive,bytes:x.checked.source_archive.bytes.slice()}:null;this.checkpointRecord=null;return {head:copy(x.head),reopen_program_required:true};
  }
  async getSourceArchive({expectedHead=null}={}){if(expectedHead)expected(this.head,expectedHead);const source=this.source_archive;if(!source)return null;
    if(source.bytes.byteLength!==source.byte_length||await this.digest(source.bytes)!==source.sha256)fail('ORIGINAL_ARCHIVE_INTEGRITY_MISMATCH');
    return {...source,bytes:source.bytes.slice()};}
  async close(){}
}
export {IndexedP7Store as IndexedP8Store,MemoryP7Store as MemoryP8Store,IndexedP7Store as IndexedP6Store,MemoryP7Store as MemoryP6Store};
