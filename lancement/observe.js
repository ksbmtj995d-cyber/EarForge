const observer=window.earforgeQALive={events:[],sources:[],appSpeech:[],tracks:[],gestes:[]};
const original=AudioNode.prototype.connect, inspected=new WeakSet();
AudioNode.prototype.connect=function(...args){
 const destination=args[0],returned=original.apply(this,args);
 if(destination!==this.context.destination || inspected.has(this))return returned;
 inspected.add(this);
 try{
  const ctx=this.context,track={rate:ctx.sampleRate,blocks:0,activeBlocks:0,peak:0,firstAbove:null,firstClock:null,buffer:[],totalFrames:0};observer.tracks.push(track);
  const tap=ctx.createScriptProcessor(1024,1,1), zero=ctx.createGain();zero.gain.value=0;
  original.call(this,tap);original.call(tap,zero);original.call(zero,ctx.destination);
  tap.onaudioprocess=e=>{
   const input=e.inputBuffer.getChannelData(0);
   track.blocks++;track.totalFrames+=input.length;
   let peak=0,power=0;
   for(let i=0;i<input.length;i++){peak=Math.max(peak,Math.abs(input[i]));power+=input[i]*input[i];}
   track.peak=Math.max(track.peak,peak);
   if(Math.sqrt(power/input.length)>.001){
    track.activeBlocks++;
    if(track.firstAbove===null){track.firstAbove=performance.now();track.firstClock=e.playbackTime;}
   }
   if(track.firstAbove!==null && track.buffer.length<Math.ceil(ctx.sampleRate*4/1024)){
    const chunk=new Int16Array(input.length);
    for(let i=0;i<input.length;i++)chunk[i]=Math.round(Math.max(-1,Math.min(1,input[i]))*32767);
    track.buffer.push(chunk);
   }
  };
 }catch(error){observer.events.push(String(error));}
 return returned;
};
for(const ctor of [window.AudioBufferSourceNode,window.OscillatorNode]){
 if(!ctor)continue;
 const start=ctor.prototype.start;
 ctor.prototype.start=function(...args){const result=start.apply(this,args);observer.sources.push({type:this.constructor.name,at:performance.now(),scheduled:args[0]||0,state:this.context.state,frames:this.buffer?.length||0});return result;};
}
if(window.SpeechSynthesis){const speak=SpeechSynthesis.prototype.speak;SpeechSynthesis.prototype.speak=function(u){const row={text:u.text,at:performance.now(),events:[]};observer.appSpeech.push(row);for(const name of ['start','end','error'])u.addEventListener(name,e=>row.events.push({type:name,time:performance.now(),elapsed:e.elapsedTime,reason:e.error||null}));return speak.call(this,u);};}
document.addEventListener('click',e=>{if(e.isTrusted)observer.gestes.push({id:e.target.closest('button')?.id||e.target.id,time:performance.now(),trusted:e.isTrusted});},true);
