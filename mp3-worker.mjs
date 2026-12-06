let codec, encoder;
const rate = 44100;
function encodedBytes(length) {
if (length < 0) throw Error('Échec de l’encodage MP3.');
const address = codec.enc_get_out_buf(encoder);
return new Uint8Array(codec.memory.buffer,address,length).slice();
}
self.onmessage = async ({data}) => {
try {
if (data.type === 'open') {
const response = await fetch('./mp3-encoder.wasm',{integrity:'sha256-hegXGSULmmZ7ElgUP2id2nDj5Xp+fCmrC0zvZcj265o='});
if (!response.ok) throw Error('Encodeur MP3 local indisponible.');
const {instance} = await WebAssembly.instantiate(await response.arrayBuffer(), {
env:{emscripten_notify_memory_growth(){}},
wasi_snapshot_preview1:{proc_exit(){throw Error('Encodeur MP3 interrompu.');}}
});
codec = instance.exports;
codec._initialize();
const address = codec.malloc(20);
if (!address) throw Error('Mémoire insuffisante pour l’encodeur MP3.');
try {
const params = new DataView(codec.memory.buffer,address,20);
params.setUint32(0,2,true);
params.setUint32(4,rate,true);
params.setUint32(8,192,true);
params.setFloat32(12,-1,true);
params.setUint32(16,rate,true);
encoder = codec.enc_init(address);
} finally { codec.free(address); }
if (!encoder) throw Error('Impossible de préparer l’encodeur MP3.');
self.postMessage({ready:true});
return;
}
if (!encoder) throw Error('Encodeur MP3 indisponible.');
const blocks=[];
if (data.type === 'finish') {
blocks.push(encodedBytes(codec.enc_flush(encoder)));
codec.enc_free(encoder);
encoder=null;
} else if (data.type === 'samples') {
const [left,right]=data.channels;
if(left.length!==right.length)throw Error('Canaux stéréo de longueurs différentes.');
for(let start=0;start<left.length;start+=16384){
const count=Math.min(16384,left.length-start);
const address=codec.enc_get_pcm(encoder,count);
if(!address)throw Error('Mémoire insuffisante pour les échantillons.');
const pointers=new Uint32Array(codec.memory.buffer,address,2);
new Float32Array(codec.memory.buffer,pointers[0],count).set(left.subarray(start,start+count));
new Float32Array(codec.memory.buffer,pointers[1],count).set(right.subarray(start,start+count));
blocks.push(encodedBytes(codec.enc_encode(encoder,count)));
}
} else throw Error('Commande MP3 inconnue.');
self.postMessage({blocks},blocks.map(part=>part.buffer));
} catch (error) {self.postMessage({error:String(error.message||error)});}
};
