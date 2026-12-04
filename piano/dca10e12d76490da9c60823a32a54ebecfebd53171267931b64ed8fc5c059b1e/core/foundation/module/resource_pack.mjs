import {fail,stable} from './piano_journal.mjs';
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const safePath=path=>{if(typeof path!=='string'||!path||path.startsWith('/')||path.split('/').some(x=>!x||x==='..'||x==='.')||!/^[A-Za-z0-9_./-]+$/.test(path))fail('UNSAFE_RESOURCE_PATH');return path;};
const asBytes=value=>value instanceof Uint8Array?value:value instanceof ArrayBuffer?new Uint8Array(value):fail('RESOURCE_BYTES_REQUIRED');
const groupName=row=>{
  if(typeof row.family==='string')return row.family;
  const id=row.target_id??row.task_id??row.context_id??row.atom_id;
  if(typeof id==='string'){const parts=id.split(':');return parts[0]==='ATOM'?parts[1]??'SHARED':parts[0];}
  return 'SHARED';
};
const recordId=(row,index)=>row.clip_id??(row.capsule_id?row.capsule_id+'|'+row.variant:null)??row.task_id??row.context_id??row.atom_id??row.target_id??row.recipe_id??String(index);

export async function buildResourcePack(catalogues,{digest}){
  if(typeof digest!=='function')fail('SHA256_IMPLEMENTATION_REQUIRED');
  const files=new Map(),manifest={schema:'piano.resources.v1',catalogues:{},identity:'SHA256_OF_CANONICAL_JSON_BYTES',
    semantics:'LAZY_RECORD_LOADING; programme size and heap usage are not zero'};
  async function put(path,bytes){safePath(path);const prior=files.get(path);if(prior&&decoder.decode(prior)!==decoder.decode(bytes))fail('RESOURCE_PATH_CONFLICT');files.set(path,bytes);}
  for(const c of catalogues){
    if(!c.name||!Array.isArray(c.value?.[c.array_key]))fail('RESOURCE_CATALOGUE_REQUIRED');
    const rows=c.value[c.array_key],header={...c.value};delete header[c.array_key];
    const groups=new Map(),ids=new Set();
    for(const [ordinal,row]of rows.entries()){
      const bytes=encoder.encode(stable(row)+'\n'),sha256=await digest(bytes);if(!/^[0-9a-f]{64}$/.test(sha256))fail('INVALID_SHA256');
      const path='objects/'+sha256.slice(0,2)+'/'+sha256+'.json';await put(path,bytes);
      const id=c.id_key?row[c.id_key]:recordId(row,ordinal);
      if(typeof id!=='string'||!id||ids.has(id))fail('RESOURCE_ID_CONFLICT',String(id));ids.add(id);
      const group=c.group_key?row[c.group_key]:groupName(row);if(typeof group!=='string'||!group)fail('RESOURCE_GROUP_REQUIRED');
      if(!groups.has(group))groups.set(group,[]);
      groups.get(group).push({id,ordinal,sha256,path,bytes:bytes.byteLength});
    }
    const indexes=[];
    for(const [group,records]of [...groups].sort(([a],[b])=>a.localeCompare(b))){
      const bytes=encoder.encode(stable({schema:'piano.resource-index.v1',catalogue:c.name,group,records})+'\n'),sha256=await digest(bytes);
      const path='indexes/'+c.name+'/'+group.replace(/[^A-Za-z0-9_-]/g,'_')+'-'+sha256.slice(0,16)+'.json';await put(path,bytes);
      indexes.push({group,path,sha256,bytes:bytes.byteLength,records:records.length});
    }
    manifest.catalogues[c.name]={array_key:c.array_key,header,records:rows.length,indexes,
      semantic_sha256:await digest(encoder.encode(stable(c.value))),source_file_sha256:c.source_file_sha256??null};
  }
  return{manifest,files};
}

export function createResourceLoader({manifest,readBytes,digest,maxResourceBytes,maxCachedBytes}){
  if(manifest?.schema!=='piano.resources.v1'||typeof readBytes!=='function'||typeof digest!=='function'||
    !Number.isSafeInteger(maxResourceBytes)||maxResourceBytes<=0||!Number.isSafeInteger(maxCachedBytes)||maxCachedBytes<=0)fail('RESOURCE_LOADER_CONTRACT_REQUIRED');
  const cache=new Map();let used=0;
  async function read(ref){
    safePath(ref.path);if(!Number.isSafeInteger(ref.bytes)||ref.bytes<=0||ref.bytes>maxResourceBytes)fail('RESOURCE_SIZE_ADMISSION_FAILED');
    const cached=cache.get(ref.path);
    if(cached){if(cached.bytes!==ref.bytes||cached.sha256!==ref.sha256)fail('RESOURCE_REFERENCE_CONFLICT');cache.delete(ref.path);cache.set(ref.path,cached);return JSON.parse(cached.text);}
    const bytes=asBytes(await readBytes(ref.path));if(bytes.byteLength!==ref.bytes||bytes.byteLength>maxResourceBytes)fail('RESOURCE_LENGTH_MISMATCH');
    if(await digest(bytes)!==ref.sha256)fail('RESOURCE_DIGEST_MISMATCH');
    const text=decoder.decode(bytes),value=JSON.parse(text);
    if(bytes.byteLength<=maxCachedBytes){while(used+bytes.byteLength>maxCachedBytes&&cache.size){const first=cache.keys().next().value;used-=cache.get(first).bytes;cache.delete(first);}cache.set(ref.path,{text,bytes:bytes.byteLength,sha256:ref.sha256});used+=bytes.byteLength;}
    return value;
  }
  return Object.freeze({
    async get(catalogue,id,group){
      const meta=manifest.catalogues[catalogue];if(!meta)fail('UNKNOWN_RESOURCE_CATALOGUE');
      const indexes=group===undefined?meta.indexes:meta.indexes.filter(x=>x.group===group);if(!indexes.length)fail('RESOURCE_GROUP_NOT_FOUND');
      let match=null;
      for(const ref of indexes){const index=await read(ref);if(index.catalogue!==catalogue||index.group!==ref.group)fail('RESOURCE_INDEX_IDENTITY_MISMATCH');
        for(const record of index.records.filter(x=>x.id===id)){if(match&&match.sha256!==record.sha256)fail('RESOURCE_ID_CONFLICT');match=record;}}
      if(!match)fail('RESOURCE_NOT_FOUND',id);return read(match);
    },
    async catalogue(name){
      const meta=manifest.catalogues[name];if(!meta)fail('UNKNOWN_RESOURCE_CATALOGUE');const records=[];
      for(const ref of meta.indexes){const index=await read(ref);if(index.catalogue!==name||index.group!==ref.group)fail('RESOURCE_INDEX_IDENTITY_MISMATCH');for(const record of index.records)records.push({...record,value:await read(record)});}
      records.sort((a,b)=>a.ordinal-b.ordinal);if(records.length!==meta.records||records.some((x,i)=>x.ordinal!==i))fail('RESOURCE_ARCHIVE_GAP');
      const value={...meta.header,[meta.array_key]:records.map(x=>x.value)};
      if(await digest(encoder.encode(stable(value)))!==meta.semantic_sha256)fail('RESOURCE_REASSEMBLY_MISMATCH');return value;
    },
    async verifyCanonical(value,sha256){if(await digest(encoder.encode(stable(value)))!==sha256)fail('RESOURCE_REASSEMBLY_MISMATCH');return true;},
    cacheStatus(){return{serialized_bytes:used,entries:cache.size,limit_serialized_bytes:maxCachedBytes,actual_heap_bytes:null};},
    clear(){cache.clear();used=0;}
  });
}
