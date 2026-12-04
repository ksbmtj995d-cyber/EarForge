

const SCHEMA='piano.p8.checkpoint-dictionary.v1';
const bad=()=>{throw Object.assign(new Error('INVALID_CHECKPOINT_ENCODING'),{code:'INVALID_CHECKPOINT_ENCODING'});};
export function packCheckpoint(value){
  const nodes=[],known=new Map(),active=new WeakSet();
  const node=record=>{const key=JSON.stringify(record);if(known.has(key))return ['r',known.get(key)];
    const id=nodes.length;if(id>=1000000)bad();nodes.push(record);known.set(key,id);return ['r',id];};
  function encode(v,depth=0){
    if(depth>128)bad();
    if(v===null||typeof v==='boolean')return v;
    if(typeof v==='number'){if(!Number.isFinite(v))bad();return v;}
    if(typeof v==='string')return v.length>16?node(['s',v]):v;
    if(!v||typeof v!=='object'||active.has(v))bad();active.add(v);
    const result=Array.isArray(v)?node(['a',v.map(x=>encode(x,depth+1))]):node(['o',Object.keys(v).sort().map(k=>[k,encode(v[k],depth+1)])]);
    active.delete(v);return result;
  }
  const root=encode(value);return {schema:SCHEMA,nodes,root};
}
export function unpackCheckpoint(encoded){
  if(!encoded||encoded.schema!==SCHEMA||Object.keys(encoded).sort().join(',')!=='nodes,root,schema'||!Array.isArray(encoded.nodes)||encoded.nodes.length>1000000)bad();
  const decoded=[],depths=[];
  function value(v,ceiling){
    if(v===null||typeof v==='boolean'||typeof v==='string')return [v,0];
    if(typeof v==='number'&&Number.isFinite(v))return [v,0];
    if(!Array.isArray(v)||v.length!==2||v[0]!=='r'||!Number.isInteger(v[1])||v[1]<0||v[1]>=ceiling)bad();
    return [decoded[v[1]],depths[v[1]]];
  }
  for(let i=0;i<encoded.nodes.length;i++){
    const row=encoded.nodes[i];if(!Array.isArray(row)||row.length!==2)bad();let out,depth=0;
    if(row[0]==='s'){if(typeof row[1]!=='string')bad();out=row[1];}
    else if(row[0]==='a'){
      if(!Array.isArray(row[1]))bad();out=[];for(const item of row[1]){const [v,d]=value(item,i);out.push(v);depth=Math.max(depth,d+1);}
    }else if(row[0]==='o'){
      if(!Array.isArray(row[1]))bad();out=Object.create(null);const keys=new Set();
      for(const pair of row[1]){if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||keys.has(pair[0]))bad();keys.add(pair[0]);
        const [v,d]=value(pair[1],i);Object.defineProperty(out,pair[0],{value:v,writable:true,enumerable:true,configurable:true});depth=Math.max(depth,d+1);}
    }else bad();
    if(depth>128)bad();decoded.push(out);depths.push(depth);
  }

  return JSON.parse(JSON.stringify(value(encoded.root,decoded.length)[0]));
}
