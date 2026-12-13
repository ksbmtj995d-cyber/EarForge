'use strict';
class EarForgeCanonicalControlV9 extends AudioWorkletProcessor {
constructor(options){
super();const config=options.processorOptions;
this.segments=config.segments;this.stopFrame=config.stopFrame;this.cursor=-1;this.started=false;this.finished=false;
this.port.onmessage=event=>{
const value=event.data;
if(value?.kind==='stop'&&Number.isSafeInteger(value.frame)&&value.frame>=0){this.stopFrame=Math.min(this.stopFrame,value.frame);if(this.stopFrame<=currentFrame)this.clear('stop',currentFrame);}
else if(value?.kind==='cancel')this.clear('cancel',currentFrame);
};
}
clear(reason,afterFrame){
if(this.finished)return;
this.segments=null;this.finished=true;this.port.onmessage=null;
this.port.postMessage({kind:'tables-cleared',reason,afterFrame});
}
process(inputs,outputs){
const channel=outputs[0][0];
if(!this.started){this.port.postMessage({kind:'first-process',frame:currentFrame,quantum:channel.length,sampleRate});this.started=true;}
if(this.finished){channel.fill(0);return false;}
const segments=this.segments,endFrame=Math.min(currentFrame+channel.length,this.stopFrame);
let offset=0;
while(currentFrame+offset<endFrame){
const frame=currentFrame+offset;
while(this.cursor+1<segments.length&&segments[this.cursor+1].firstFrame<=frame)this.cursor++;
const next=this.cursor+1<segments.length?segments[this.cursor+1].firstFrame:endFrame;
let until=Math.min(endFrame,next);
if(this.cursor<0){const limit=until-currentFrame;channel.fill(0,offset,limit);offset=limit;continue;}
const segment=segments[this.cursor],table=segment.table,last=table.length-1;
if(frame>=segment.lastExclusiveFrame){const limit=until-currentFrame;channel.fill(table[last],offset,limit);offset=limit;continue;}
until=Math.min(until,segment.lastExclusiveFrame);
const limit=until-currentFrame,firstFrame=segment.firstFrame,origin=segment.positionAtFirstFrame,step=segment.pointsPerFrame;
const firstPosition=origin+(frame-firstFrame)*step,lastPosition=origin+(until-1-firstFrame)*step;
if(firstPosition>=0&&lastPosition<last){
for(;offset<limit;offset++){
const position=origin+(currentFrame+offset-firstFrame)*step,left=Math.floor(position),fraction=position-left;
channel[offset]=table[left]+(table[left+1]-table[left])*fraction;
}
}else{
for(;offset<limit;offset++){
const position=Math.max(0,Math.min(last,origin+(currentFrame+offset-firstFrame)*step));
const left=Math.floor(position),right=Math.min(left+1,last),fraction=position-left;
channel[offset]=table[left]+(table[right]-table[left])*fraction;
}
}
}
if(offset<channel.length)channel.fill(0,offset);
if(currentFrame+channel.length>=this.stopFrame)this.clear('deadline',currentFrame+channel.length);
return !this.finished;
}
}
registerProcessor('earforge-canonical-control-v9',EarForgeCanonicalControlV9);
class EarForgePairedCanonicalB5V1 extends EarForgeCanonicalControlV9 {
constructor(options){
super(options);this.pair=options.processorOptions.pair;this.otherCursor=-1;
}
clear(reason,afterFrame){
this.pair=null;super.clear(reason,afterFrame);
}
fillAxis(channel,segments,cursor){
const endFrame=Math.min(currentFrame+channel.length,this.stopFrame);
let offset=0;
while(currentFrame+offset<endFrame){
const frame=currentFrame+offset;
while(cursor+1<segments.length&&segments[cursor+1].firstFrame<=frame)cursor++;
const next=cursor+1<segments.length?segments[cursor+1].firstFrame:endFrame;
let until=Math.min(endFrame,next);
if(cursor<0){const limit=until-currentFrame;channel.fill(0,offset,limit);offset=limit;continue;}
const segment=segments[cursor],table=segment.table,last=table.length-1;
if(frame>=segment.lastExclusiveFrame){const limit=until-currentFrame;channel.fill(table[last],offset,limit);offset=limit;continue;}
until=Math.min(until,segment.lastExclusiveFrame);
const limit=until-currentFrame,firstFrame=segment.firstFrame,origin=segment.positionAtFirstFrame,step=segment.pointsPerFrame;
const firstPosition=origin+(frame-firstFrame)*step,lastPosition=origin+(until-1-firstFrame)*step;
if(firstPosition>=0&&lastPosition<last){
for(;offset<limit;offset++){
const position=origin+(currentFrame+offset-firstFrame)*step,left=Math.floor(position),fraction=position-left;
channel[offset]=table[left]+(table[left+1]-table[left])*fraction;
}
}else{
for(;offset<limit;offset++){
const position=Math.max(0,Math.min(last,origin+(currentFrame+offset-firstFrame)*step));
const left=Math.floor(position),right=Math.min(left+1,last),fraction=position-left;
channel[offset]=table[left]+(table[right]-table[left])*fraction;
}
}
}
if(offset<channel.length)channel.fill(0,offset);
return cursor;
}
process(inputs,outputs){
const pitch=outputs[0][0],gain=outputs[1][0];
if(!this.started){
this.port.postMessage({kind:'first-process',frame:currentFrame,quantum:pitch.length,sampleRate});
this.started=true;
}
if(this.finished){pitch.fill(0);gain.fill(0);return false;}
this.cursor=this.fillAxis(pitch,this.segments,this.cursor);
this.otherCursor=this.fillAxis(gain,this.pair,this.otherCursor);
if(currentFrame+pitch.length>=this.stopFrame)this.clear('deadline',currentFrame+pitch.length);
return !this.finished;
}
}
registerProcessor('earforge-paired-canonical-b5-v1',EarForgePairedCanonicalB5V1);
