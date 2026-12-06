const response=await fetch(new URL('./mp3-compatible.bin',import.meta.url),{integrity:'sha256-ExeYjaKkwzdjzT5WXMcmcfFuaZEqL27AXqk3R0AKXrw='});
if(!response.ok)throw Error('Le second encodeur local est indisponible.');
const code=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
if(code.byteLength!=169157)throw Error('Le second encodeur local est incomplet.');
const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));let encoder;
try{encoder=await import(url);}finally{URL.revokeObjectURL(url);}
export const Mp3Encoder=encoder.Mp3Encoder;
