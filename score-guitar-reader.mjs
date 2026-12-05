function createBinaryVerifier(){
    const hex=bytes=>[...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('');
    async function readBounded(stream,limit){
      const reader=stream.getReader(),chunks=[];let length=0;
      try{for(;;){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>limit)throw new Error('Ressource trop volumineuse');chunks.push(value);}}
      catch(error){try{await reader.cancel();}catch{}throw error;}finally{reader.releaseLock();}
      const result=new Uint8Array(length);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.byteLength;}return result;
    }
    async function fetchBytes(file,limit,cache){
      const response=await fetch('./'+file,{cache});if(!response.ok)throw new Error('Ressource indisponible : '+file);
      if(response.body)return readBounded(response.body,limit);
      const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.byteLength>limit)throw new Error('Ressource trop volumineuse');return bytes;
    }
    function sha256Fallback(bytes){
      const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
      const H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],padded=new Uint8Array(Math.ceil((bytes.length+9)/64)*64),w=new Uint32Array(64),rotate=(x,n)=>(x>>>n)|(x<<(32-n));
      padded.set(bytes);padded[bytes.length]=128;const view=new DataView(padded.buffer);view.setUint32(padded.length-8,Math.floor(bytes.length/0x20000000));view.setUint32(padded.length-4,(bytes.length*8)>>>0);
      for(let offset=0;offset<padded.length;offset+=64){
        for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4);
        for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2],s0=rotate(x,7)^rotate(x,18)^(x>>>3),s1=rotate(y,17)^rotate(y,19)^(y>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;}
        let[a,b,c,d,e,f,g,h]=H;
        for(let i=0;i<64;i++){const t1=(h+(rotate(e,6)^rotate(e,11)^rotate(e,25))+((e&f)^(~e&g))+K[i]+w[i])>>>0,t2=((rotate(a,2)^rotate(a,13)^rotate(a,22))+((a&b)^(a&c)^(b&c)))>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
        for(const [i,x]of [a,b,c,d,e,f,g,h].entries())H[i]=(H[i]+x)>>>0;
      }
      return H.map(x=>x.toString(16).padStart(8,'0')).join('');
    }
    const digest=async bytes=>globalThis.crypto?.subtle?hex(await crypto.subtle.digest('SHA-256',bytes)):sha256Fallback(bytes);
    async function verifiedText(item,name){
      if(!item||!/^payload\/[A-Za-z][A-Za-z0-9]*\.[a-f0-9]{64}\.bin$/.test(item.file)||!Number.isInteger(item.bytes)||item.bytes<1||item.bytes>1048576||!Number.isInteger(item.sourceBytes)||item.sourceBytes<1||item.sourceBytes>4194304)throw new Error('Module inconnu ou invalide : '+name);
      let bytes;
      for(let attempt=0;attempt<2;attempt++){
        try{bytes=await fetchBytes(item.file,item.bytes,attempt?'reload':'force-cache');if(bytes.byteLength!==item.bytes||await digest(bytes)!==item.sha256)throw new Error('Intégrité compressée invalide : '+name);break;}
        catch(error){if(attempt)throw error;}
      }
      if(typeof DecompressionStream!=='function')throw new Error('Décompression navigateur indisponible');
      const source=await readBounded(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),item.sourceBytes);
      if(source.byteLength!==item.sourceBytes||await digest(source)!==item.sourceSha256)throw new Error('Intégrité source invalide : '+name);
      return new TextDecoder('utf-8',{fatal:true}).decode(source);
    }
    return {fetchBytes,digest,verifiedText};
  }
const {verifiedText}=createBinaryVerifier();
const notation={"file":"payload/scoreGuitarReader.0605aea821dfdd222f57d2ed357614f282de6106a879e87b83945dd99269ad74.bin","sha256":"0605aea821dfdd222f57d2ed357614f282de6106a879e87b83945dd99269ad74","bytes":79496,"sourceSha256":"599966bcee836da7e5d9d48af17223be9bb6314691dcd995542d3d7f3fb56122","sourceBytes":375226};
const source = await verifiedText(notation,"Guitar Pro");
const url = URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
let reader;
try {reader = await import(url);} finally {URL.revokeObjectURL(url); }
const {MidiUtils, Gp3To5Importer, Gp7To8Importer, GpxImporter, ByteBuffer, ImporterSettings, NotationSettings} = reader;
export {MidiUtils, Gp3To5Importer, Gp7To8Importer, GpxImporter, ByteBuffer, ImporterSettings, NotationSettings};
