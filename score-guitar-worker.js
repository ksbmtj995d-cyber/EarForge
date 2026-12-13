
import {MidiUtils,ByteBuffer,Gp3To5Importer,Gp7To8Importer,GpxImporter,ImporterSettings,NotationSettings} from './score-guitar-reader.mjs';
const ppq = 960;
const rhythmTypes = new Map([[-4,'long'],[-2,'breve'],[1,'whole'],[2,'half'],[4,'quarter'],[8,'eighth'],[16,'16th'],[32,'32nd'],[64,'64th'],[128,'128th'],[256,'256th']]);
const labels = {bend:'bends et pré-bends',slide:'glissés',vibrato:'vibrato',ornament:'ornements',picking:'gestes de jeu',pedal:'pédales',letRing:'laisser sonner',palmMute:'palm mute',harmonic:'timbre harmonique',grace:'notes d’agrément',tremolo:'trémolo',dead:'notes mortes',brush:'arpèges balayés',swing:'swing',tempoRamp:'rampes de tempo',dynamics:'graduations de nuance',program:'changements de son ou de mixage',fermata:'points d’orgue'};
function snap(t) {
if (!Number.isFinite(t) || Math.abs(t-Math.round(t))>0.00001) throw new Error('Position Guitar Pro hors de la résolution prise en charge.');
return Math.round(t);
}
export function readGuitar(bytes,format) {
if(!['GP3','GP4','GP5','GPX','GP7','GP8','GP7/8'].includes(format))throw new Error('Signature MIDI ou Guitar Pro non reconnue.');
const reader = format==='GPX' ? new GpxImporter():/^GP[345]$/.test(format) ? new Gp3To5Importer():new Gp7To8Importer();
const importer = new ImporterSettings();
importer.maxDecodingBufferSize = 16*1024*1024;
reader.init(ByteBuffer.fromBuffer(bytes),{importer,notation:new NotationSettings(),display:{},player:{}});
const score = reader.readScore();
if (!score.tracks.length || score.tracks.length>64 || !score.masterBars.length || score.tracks.length*score.masterBars.length>50000) throw new Error('Nombre de parties ou de mesures Guitar Pro hors limites.');
const effects = new Set(),warnings = new Set(),bars=[],tempos=[];
let tick=0,count=0,ambiguousForm=false;
const writtenExtent=score.masterBars.map(()=>0);
for(const track of score.tracks)for(const staff of track.staves)for(const bar of staff.bars)
for(const voice of bar.voices)for(const beat of voice.beats)if(!beat.isEmpty && !beat.graceType) {
const end=snap(beat.displayStart+beat.displayDuration);
writtenExtent[bar.index]=Math.max(writtenExtent[bar.index],end);
}
for(const m of score.masterBars) {
const nominal=snap(m.calculateDuration()),duration=Math.max(nominal,writtenExtent[m.index]);
if(duration!==nominal)warnings.add('Une mesure Guitar Pro dépasse sa capacité annoncée. Les durées écrites de toutes les voix sont conservées et déterminent le début de la mesure suivante.');
if(duration<=0 || !Number.isInteger(m.timeSignatureNumerator) || !Number.isInteger(m.timeSignatureDenominator)) throw new Error('Durée de mesure Guitar Pro incompatible.');
bars.push({tick,duration,n:m.timeSignatureNumerator,d:m.timeSignatureDenominator,implicit:m.isAnacrusis||m.isFreeTime,pickup:m.isAnacrusis,free:m.isFreeTime,repeatStart:m.isRepeatStart,repeatCount:m.repeatCount});
if (m.alternateEndings || m.directions?.size) ambiguousForm=true;
if(m.tripletFeel)effects.add('swing');
if(m.fermata?.size)effects.add('fermata');
for(const a of m.tempoAutomations) {
if (!(a.value>0) || !Number.isFinite(a.ratioPosition) || a.ratioPosition<0 || a.ratioPosition>1)throw new Error('Tempo Guitar Pro incompatible.');
const at=tick+snap(m.calculateDuration(false)*a.ratioPosition)- (a.ratioPosition>0 ? snap(m.anacrusisOffset||0):0);
if(at<tick || at>tick+duration)throw new Error('Changement de tempo Guitar Pro hors mesure.');
const entry={tick:at,bpm:a.value};
if(tempos.at(-1)?.tick===at)tempos.pop();
tempos.push(entry);if(a.isLinear)effects.add('tempoRamp');
}
tick+=duration;
}
if (!tempos.length || tempos[0].tick>0)tempos.unshift({tick:0,bpm:score.tempo});
if(ambiguousForm) {
for(const b of bars){b.repeatStart=false;b.repeatCount=0;}
warnings.add('Voltas ou renvois Guitar Pro. Lecture dans l’ordre écrit, sans déroulement des reprises.');
}
const parts=score.tracks.map((track,ti)=>{
const info=track.playbackInfo,notes=[],rest=[],harmonies=[],seen=new Set(),programAtTick=new Map([[0,info.program]]);
for(const staff of track.staves)for(const bar of staff.bars)for(const voice of bar.voices)for(const beat of voice.beats){
const at=bars[bar.index].tick+snap(beat.displayStart);
if(beat.hasChord){
const local=at-bars[bar.index].tick;
if(beat.graceType||local<0||local>=bars[bar.index].duration){
warnings.add('Un accord Guitar Pro figure sur un agrément ou à une position hors mesure. Sa position harmonique est indéterminée.');
}else{
const chord=beat.chord;
harmonies.push({kind:'guitar-harmony',tick:at,staff:staff.index+1,name:chord?.name||'',
...(chord?.strings?.some(fret=>Number.isInteger(fret)&&fret>=0)?{strings:[...chord.strings],firstFret:chord.firstFret}:{})});
}
}
for(const a of beat.automations||[]){
if(a.type===2&&Number.isInteger(a.value)&&a.value>=0&&a.value<=127)programAtTick.set(at,a.value);
else if(a.type!==0 && !(a.type===5 && a.value===0))effects.add('program');
}
}
const programs=[...programAtTick].sort((a,b)=>a[0]-b[0]);
function programAt(at){let low=0,high=programs.length;while(low+1<high){const mid=(low+high)>>1;if(programs[mid][0]<=at)low=mid;else high=mid;}return programs[low][1];}
for(const staff of track.staves) for(const bar of staff.bars) for(const voice of bar.voices) for(const beat of voice.beats) {
if(beat.isEmpty)continue;
if(beat.graceType){effects.add('grace');continue;}
const local=snap(beat.displayStart),duration=snap(beat.displayDuration);
if(local<0 || duration<=0 || local+duration>bars[bar.index].duration)throw new Error('Rythme Guitar Pro hors des limites de sa mesure.');
const common={tick:bars[bar.index].tick+local,duration,voice:voice.index+1,staff:staff.index+1,type:rhythmTypes.get(beat.duration),dots:beat.dots||0,tuplet:beat.tupletNumerator>0?[beat.tupletNumerator,beat.tupletDenominator]:null};
if(beat.isRest){rest.push(common);continue;}
for(const [condition,label] of [[beat.isLetRing,'letRing'],[beat.isPalmMute,'palmMute'],[beat.whammyBarType||beat.vibrato,'vibrato'],[beat.brushType,'brush'],[beat.tremoloPicking,'tremolo'],[beat.tap||beat.slap||beat.pop||beat.rasgueado,'picking'],[beat.crescendo||beat.fade,'dynamics']])if(condition)effects.add(label);
const brushCourses=[...new Set(beat.notes.filter(n=>n.isStringed&&!n.isTieDestination).map(n=>n.string))];
brushCourses.sort((a,b)=>[2,4].includes(beat.brushType)?a-b:b-a);
const brushIncrement=brushCourses.length>1&&Number.isFinite(beat.brushDuration)&&beat.brushDuration>0?Math.floor(beat.brushDuration/(brushCourses.length-1)):0;
for(const n of beat.notes) {
if(++count>60000)throw new Error('Trop de notes Guitar Pro.');
const id=n.realValue;
if(!Number.isInteger(id) || id<0 || id>127)throw new Error('Hauteur Guitar Pro hors du domaine MIDI.');
const key=[common.tick,common.voice,common.staff,id].join('/');
if(seen.has(key) && (n.isTieOrigin||n.isTieDestination))warnings.add('Certaines liaisons entre notes à l’unisson peuvent être ambiguës.');
seen.add(key);
for(const [condition,label] of [[n.hasBend,'bend'],[n.slideInType||n.slideOutType,'slide'],[n.vibrato,'vibrato'],[n.ornament||n.trillValue>=0,'ornament'],[n.isLetRing,'letRing'],[n.isPalmMute&&(staff.isPercussion||programAt(common.tick)<24||programAt(common.tick)>31),'palmMute'],[n.harmonicType,'harmonic'],[n.isDead,'dead'],[n.isHammerPullOrigin||n.isHammerPullDestination||n.isStaccato||n.accentuated,'picking']])if(condition)effects.add(label);
const markings={};
const techniques=[];
if(n.isDead||beat.deadSlapped)techniques.push('dead');
for(const name of ['tap','slap','pop'])if(beat[name])techniques.push(name);
if(beat.rasgueado)techniques.push('rasgueado');
if(n.isLetRing||beat.isLetRing)techniques.push('let-ring');
if(techniques.length||n.harmonicType||beat.tremoloPicking||beat.brushType){
const source={version:1,techniques};
if(n.isStringed){
const geometry={course:staff.tuning.length+1-n.string,tuning:[...staff.tuning],capo:staff.capo||0,fret:n.fret};
if(geometry.tuning.length>=1&&geometry.tuning.length<=12&&geometry.tuning.every(p=>Number.isInteger(p)&&p>=0&&p<=127)&&
Number.isInteger(geometry.course)&&geometry.course>=1&&geometry.course<=geometry.tuning.length&&Number.isInteger(geometry.capo)&&geometry.capo>=0&&geometry.capo<=24&&
Number.isInteger(geometry.fret)&&geometry.fret>= -1&&geometry.fret<=36&&geometry.tuning[geometry.course-1]+geometry.capo<=127)source.string=geometry;
else warnings.add('Géométrie de corde Guitar Pro incomplète : hauteur notée conservée sans déduire une corde.');
}
if(n.harmonicType){source.harmonicType=n.harmonicType;source.harmonicValue=n.harmonicValue;}
if(beat.tremoloPicking){source.tremoloMarks=beat.tremoloPicking.marks;source.tremoloStyle=beat.tremoloPicking.style;}
if(beat.brushType){source.brushType=beat.brushType;source.brushQuarters=beat.brushDuration/ppq;}
markings.guitarSource=source;
}
if(brushIncrement&&!n.isTieDestination&&n.isStringed){
const delay=brushCourses.indexOf(n.string)*brushIncrement;
if(delay>=0&&delay<common.duration)markings.attack=delay;
else warnings.add('Balayage Guitar Pro dépassant la durée de sa note ; attaque écrite conservée.');
}
if([1,2].includes(n.vibrato)||[1,2].includes(beat.vibrato)){
const value=n.vibrato||beat.vibrato;
markings.vibratoStyle=(n.vibrato?'note-':'beat-')+(value===2?'wide':'slight');
}
if(n.isPalmMute&&!staff.isPercussion)markings.palmMute=true;
if(n.isStaccato||n.accentuated)markings.articulations=[...(n.isStaccato?['staccato']:[]),...(n.accentuated===2?['strong-accent']:n.accentuated===1?['accent']:[])];
if(n.slideTarget&&n.isStringed&&n.string<=16)markings.slideStart=n.string;
if(n.slideOrigin&&n.isStringed&&n.string<=16)markings.slideStop=n.string;
if(n.hammerPullOrigin||n.hammerPullDestination){
markings.hammerPull=[];
if(n.hammerPullOrigin)markings.hammerPull.push([n.realValue>=n.hammerPullOrigin.realValue?'hammer-on':'pull-off','stop']);
if(n.hammerPullDestination)markings.hammerPull.push([n.hammerPullDestination.realValue>=n.realValue?'hammer-on':'pull-off','start']);
}
if(n.hasBend&&n.bendPoints?.length){
const points=[];
for(const point of n.bendPoints){
const t=point.offset/60,half=point.value/2;
if(points.length&&points.at(-1)[0]===t)points.pop();
points.push([t,half]);
}
if(points[0][0]>0)points.unshift([0,points[0][1]]);
if(points.at(-1)[0]<1)points.push([1,points.at(-1)[1]]);
if(!n.isTieOrigin&&!n.isTieDestination&&points.length>=2&&points.length<=129&&points.every(([t,v],i)=>Number.isFinite(t)&&t>=0&&t<=1&&Number.isFinite(v)&&Math.abs(v)<=48&&(!i||t>points[i-1][0]))){
markings.pitchOffsets=points;
const first=points[0][1],last=points.at(-1)[1];
if(first===last&&points.every(p=>p[1]===first))markings.standardBend={amount:first,pre:true};
else if(first===0&&points.every((p,i)=>!i||Math.sign(last)*(p[1]-points[i-1][1])>=0))markings.standardBend={amount:last};
}
}
const adjustment=(n.accentuated===2?2:n.accentuated===1?1:0)-(n.isGhost?1:0)-(!staff.isPercussion && n.hammerPullOrigin?1:0);
notes.push({...common,...markings,key:id,program:programAt(common.tick),channel:staff.isPercussion?9:info.primaryChannel,drum:staff.isPercussion,start:n.isTieOrigin,stop:n.isTieDestination,string:n.isStringed?staff.tuning.length+1-n.string:null,fret:n.isStringed?n.fret:null,velocity:MidiUtils.dynamicToVelocity(n.dynamics,adjustment)});
}
}
if(info.bank>0 || info.isMute || info.isSolo)effects.add('program');
const stringStaves=track.staves.flatMap((staff,index)=>{
if(staff.isPercussion || !staff.tuning.length)return [];
return [{number:index+1,open:[...staff.tuning],capo:staff.capo||0,
tablatureOnly:staff.showTablature && !staff.showStandardNotation}];
});
return {name:track.name||'Piste '+(ti+1),notes,rest,...(stringStaves.length?{stringStaves}:{}),...(harmonies.length?{harmonies}:{})};
});
if (!count)throw new Error('Partition Guitar Pro sans notes jouables.');
if(effects.size)warnings.add('Interprétation partielle de '+[...effects].map(k=>labels[k]).join(', ')+'. Les gestes liés à deux hauteurs lisibles, les inflexions simples et les détachés peuvent être restitués.');
return {format,ppq,title:score.title,bars,tempos,parts,warnings:[...warnings]};
}
if (typeof self!=='undefined' && typeof document==='undefined'){
self.onmessage=({data})=>{
try{self.postMessage({score:readGuitar(new Uint8Array(data.bytes),data.format)});}
catch(error){self.postMessage({error:String(error?.message||'Partition Guitar Pro invalide.').slice(0,500)});}
};
self.postMessage({ready:true});
}
