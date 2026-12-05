function observeAudio(){
 const q=window.qaAudio={sources:[],appSpeech:[]};
 for(const proto of [window.AudioBufferSourceNode?.prototype,window.OscillatorNode?.prototype].filter(Boolean)){
  const original=proto.start;
  proto.start=function(...args){const value=original.apply(this,args);q.sources.push({at:performance.now(),scheduled:args[0]||0,clock:this.context.currentTime,state:this.context.state,frames:this.buffer?.length??null,type:this.constructor.name});return value;};
 }
 const p=window.SpeechSynthesis?.prototype;
 if(p){const speak=p.speak;p.speak=function(u){q.appSpeech.push({at:performance.now(),text:u?.text||''});return speak.call(this,u)};}
}
