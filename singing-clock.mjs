// Only analysis windows leave the audio thread. The output remains silent.
class SingingClock extends AudioWorkletProcessor {
  constructor(options){
    super();
    this.deviceCheck=options.processorOptions.deviceCheck===true;
    if(this.deviceCheck){
      this.capture=new Float32Array(Math.ceil(2*sampleRate));
      this.samplesRead=0;
      this.expectedFrame=null;
      this.interruptions=[];
      return;
    }
    const size=options.processorOptions.size;
    this.window=new Float32Array(size);
    this.position=0;
    this.seen=0;
    this.hop=Math.round(sampleRate*.05);
    this.next=size;
    this.expectedFrame=null;
    this.missingFrames=0;
  }
  process(inputs){
    const channel=inputs[0]?.[0];
    if(this.deviceCheck&&!this.capture)return false;
    if(!channel)return true;
    if(this.deviceCheck){
      if(this.expectedFrame!==null&&currentFrame!==this.expectedFrame)this.interruptions.push(this.samplesRead/sampleRate);
      this.expectedFrame=currentFrame+channel.length;
      const n=Math.min(channel.length,this.capture.length-this.samplesRead);
      this.capture.set(channel.subarray(0,n),this.samplesRead);
      this.samplesRead+=n;
      if(this.samplesRead<this.capture.length)return true;
      this.port.postMessage({pulseSignal:this.capture,interruptions:this.interruptions},[this.capture.buffer]);
      this.capture=null;
      return false;
    }
    if(this.expectedFrame!==null&&currentFrame!==this.expectedFrame){
      this.missingFrames+=Math.max(0,currentFrame-this.expectedFrame);
      this.seen=0;
      this.next=this.window.length;
      this.position=0;
    }
    this.expectedFrame=currentFrame+channel.length;
    const ring=this.window;
    for(let i=0;i<channel.length;i++){
      ring[this.position]=channel[i];
      this.position=(this.position+1)%ring.length;
      if(++this.seen!==this.next)continue;
      this.next+=this.hop;
      const window=new Float32Array(ring.length);
      window.set(ring.subarray(this.position));
      window.set(ring.subarray(0,this.position),ring.length-this.position);
      this.port.postMessage({end:(currentFrame+i+1)/sampleRate,missingSeconds:this.missingFrames/sampleRate,window},[window.buffer]);
      this.missingFrames=0;
    }
    return true;
  }
}
registerProcessor('earforge-singing-clock',SingingClock);
