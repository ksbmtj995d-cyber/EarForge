import {copy,stable,fail,validateTemplate} from '../../foundation/module/piano_journal.mjs';
import {compileAtom} from '../../foundation/module/earforge_music_adapter.mjs';
import {generateScale} from '../portable/piano_runtime.mjs';
import {sha256} from '../audio/session_compiler.mjs';

const VERSION='earforge.piano.foundations.v1';
const RUBRICS=['notes_registre_doigte_exacts','pulsation_et_durees','aucun_arret_ni_reprise','geste_sans_crispation_ajoutee'];
const NUMBER=['une','deux','trois','quatre','cinq','six','sept'];
const fingerNames='Le pouce porte le numéro un, puis viennent l’index deux, le majeur trois, l’annulaire quatre et l’auriculaire cinq.';
const note=(part,midi,finger,onset,duration='3/4')=>({kind:'note',role:'LEARNER',part_id:part,onset_q:String(onset),duration_q:String(duration),
  pitches:[{midi,finger}],dynamic:'mp',articulation:String(duration)==='1'?'held':'detached',accent:false});
const fixed=(hand)=>{const left=hand==='LH',pitches=[0,2,4,5,7,5,4,2,0],fingers=left?[5,4,3,2,1,2,3,4,5]:[1,2,3,4,5,4,3,2,1];
  return pitches.map((p,i)=>note(hand,(left?48:60)+p,fingers[i],i));};
const descriptors=[
  {id:'keyboard',label:'Repérer le clavier et une note',hand:'RH',quarters:8,
    introduction:'Repère au toucher un groupe de deux touches noires, puis un groupe de trois. Le do est la touche blanche juste à gauche du groupe de deux. Trouve ce do dans la région centrale du clavier. Écoute le modèle de do, puis retrouve cette touche.',
    action:'Pose le pouce droit sur ce do. Après quatre clics de préparation, joue do sur le premier clic, relâche au suivant, puis joue le même do au cinquième clic et relâche au suivant. Les deux dernières pulsations restent silencieuses.',
    criterion:'Le do repéré et joué correspond au modèle, avec le pouce droit. Les deux attaques et les relâchements sont placés comme annoncé.',
    events:()=>[note('RH',60,1,0,1),note('RH',60,1,4,1)]},
  {id:'release',label:'Émettre et relâcher une note',hand:'RH',quarters:8,
    introduction:'Reste sur le même do avec le pouce droit. Chaque son dure une pulsation, suivie d’une pulsation de silence. Le silence fait partie du geste.',
    action:'Après quatre clics de préparation, joue do sur les clics un, trois, cinq et sept. Relâche sur les clics deux, quatre, six et huit. Garde la main confortable, sans appuyer plus fort pour tenir le tempo.',
    criterion:'Quatre attaques de la même touche, séparées par les quatre silences prévus, au rythme des clics.',
    events:()=>[0,2,4,6].map(q=>note('RH',60,1,q,1))},
  {id:'five_right',label:'Cinq doigts de la main droite',hand:'RH',quarters:12,
    introduction: fingerNames+' Pose la main droite sur do, ré, mi, fa et sol, un doigt par touche. La main reste dans cette position ; aucun passage du pouce.',
    action:'Après quatre clics, joue une note par clic : do avec un, ré avec deux, mi avec trois, fa avec quatre, sol avec cinq, puis fa avec quatre, mi avec trois, ré avec deux et do avec un. Relâche ensuite pendant les trois dernières pulsations.',
    criterion:'Les neuf notes et leurs doigts sont respectés, sans déplacement de la main ni passage du pouce ; le repos final reste complet.',
    events:()=>fixed('RH')},
  {id:'five_left',label:'Cinq doigts de la main gauche',hand:'LH',quarters:12,
    introduction: fingerNames+' Place la main gauche une octave plus bas : auriculaire sur do, annulaire sur ré, majeur sur mi, index sur fa et pouce sur sol. La main droite reste au repos.',
    action:'Après quatre clics, joue une note par clic : do avec cinq, ré avec quatre, mi avec trois, fa avec deux, sol avec un, puis fa avec deux, mi avec trois, ré avec quatre et do avec cinq. Garde trois pulsations de repos à la fin.',
    criterion:'Les neuf notes et les doigts de la main gauche sont respectés ; aucun résultat de la main droite ne remplace cet essai.',
    events:()=>fixed('LH')},
  {id:'alternate',label:'Alterner les deux mains',hand:'HT',quarters:8,
    introduction:'Place les deux mains dans leurs positions de cinq doigts. Les mains jouent à tour de rôle, jamais ensemble dans ce passage.',
    action:'Après quatre clics, joue une note par clic : do gauche avec cinq, do droit avec un, ré gauche avec quatre, ré droit avec deux, mi gauche avec trois, mi droit avec trois, do gauche avec cinq, puis do droit avec un.',
    criterion:'L’ordre gauche puis droite est conservé sur les huit pulsations ; chaque note utilise le doigt annoncé.',
    events:()=>[['LH',48,5],['RH',60,1],['LH',50,4],['RH',62,2],['LH',52,3],['RH',64,3],['LH',48,5],['RH',60,1]].map(([h,p,f],i)=>note(h,p,f,i))},
  {id:'together',label:'Coordonner les mains sur un motif simple',hand:'HT',quarters:16,
    introduction:'Garde les deux positions de cinq doigts. Cette fois, les deux mains attaquent et relâchent ensemble. Les réussites mains séparées ne remplacent pas ce passage.',
    action:'Après quatre clics, joue les deux do ensemble au premier puis au troisième clic. Au cinquième clic, commence le motif de cinq doigts des deux mains : do, ré, mi, fa, sol, fa, mi, ré, do, une paire par clic. Termine par trois pulsations de repos.',
    criterion:'Chaque paire de notes commence ensemble ; les doigtés propres aux deux mains et les repos sont conservés.',
    events:()=>[...['LH','RH'].flatMap(h=>[0,2].map(q=>note(h,h==='LH'?48:60,h==='LH'?5:1,q))),
      ...fixed('RH').map(e=>({...e,onset_q:String(Number(e.onset_q)+4)})),...fixed('LH').map(e=>({...e,onset_q:String(Number(e.onset_q)+4)}))]},
  {id:'thumb',label:'Préparer le passage du pouce',hand:'RH',quarters:8,
    introduction:'La main gauche reste au repos. La main droite quitte maintenant la position fixe. Le motif reprend le doigté contrôlé de la gamme de do majeur pour préparer son passage du pouce.',
    action:'Après quatre clics, joue do avec un, ré avec deux, mi avec trois, passe le pouce sur fa avec un, puis joue sol avec deux. Une note par clic, sans accélérer au passage du pouce. Relâche pendant les trois dernières pulsations.',
    criterion:'Le passage du majeur au pouce reste au tempo, avec les cinq notes et le doigté annoncé. Ce motif ne valide pas encore une gamme entière.',
    events:()=>generateScale({mode_id:'major',tonic_pc:0,hand:'RH',octaves:1,bpm:60,subdivision:'quarter',beat_unit:'quarter',pulse_quarters:1,
      variant:'cell',cell_index:0,cell_length:5,direction:'ascending',articulation:'detached',start_midi:{RH:60,LH:48},seed:'earforge-foundation-thumb-v1',include_click:false}).events
      .filter(e=>e.role==='LEARNER'&&e.kind==='note').map(e=>({...copy(e),duration_q:'3/4',articulation:'detached'}))}
];

const freeze=value=>{if(value&&typeof value==='object'){for(const x of Object.values(value))freeze(x);Object.freeze(value);}return value;};
const definitions=descriptors.map((d,index)=>{
  const events=d.events();
  for(let q=0;q<d.quarters;q++)events.push({kind:'percussion',role:'BACKING',part_id:'CLICK',onset_q:String(q),duration_q:'1/32',
    sound:q%4?'woodblock_high':'woodblock_low',dynamic:'p',articulation:'percussive',accent:q%4===0});
  const atom={atom_id:`EARFORGE:FOUNDATION_ATOM:v1:${d.id}`,events,signature:{bpm:60,beat_unit:'quarter',pulse_quarters:'1',meter:[4,4],duration_quarters:String(d.quarters)},transitions_after_q:[]};
  const material={version:VERSION,id:d.id,atom,introduction:d.introduction,action:d.action,criterion:d.criterion};
  const signature=sha256(stable(material)),target_id=`EARFORGE:FOUNDATION:v1:${d.id}`,scope=`earforge:foundation:${signature}`;
  const proof={control_trials:2,required_successes:2,minimum_scored_seconds:d.quarters*2,sustained_control_minimum_seconds:0,hold_minimum_seconds:0,cold_or_transfer:false,rubric_ids:RUBRICS};
  return freeze({...material,label:d.label,hand:d.hand,quarters:d.quarters,index,signature,target_id,node_id:`EARFORGE:FOUNDATION_NODE:v1:${d.id}`,
    target:{target_id,signature,family:'FOUNDATION',foundation_id:d.id,local_only:true,bpm:60,beat_unit:'quarter',pulse_quarters:'1',hand:d.hand,
      recipe_id:`EARFORGE:FOUNDATION_RECIPE:v1:${d.id}:${signature}`,sequence:[],proof_formats:{POSITIONING:proof},rubric_ids:RUBRICS,
      format_rubric_ids:{POSITIONING:RUBRICS},exposure_scope_ids:[scope],cold_scope_ids:[scope],answer_scope_ids:[],
      source_refs:[{path:'practice/curriculum/foundation_path.mjs',object_id:d.id,content_sha256:signature,origin:'EARFORGE_AUTHORED_FOUNDATION'}],
      title_fr:d.label,criterion:d.criterion,generated_music:atom,foundation: true,performance_inferred:false}});
});
export const FOUNDATION_STEPS=freeze(definitions.map(({id,label,node_id,target_id,index,hand,quarters})=>({id,label,node_id,target_id,index,hand,quarters})));
function definition(id){return definitions.find(d=>d.id===id||d.node_id===id||d.target_id===id)??fail('UNKNOWN_FOUNDATION_STEP');}
export const foundationTarget=id=>copy(definition(id).target);
export const isFoundationTarget=id=>typeof id==='string'&&definitions.some(d=>d.target_id===id);
export function foundationNodes(){return definitions.map((d,i)=>({node_id:d.node_id,role:'FOUNDATION',phase:'FOUNDATION',foundation_id:d.id,spec:null,
  label_fr:d.label,key:'foundation-'+d.id,strand:'foundations',requires:i?[{node_id:definitions[i-1].node_id,kind:'WORK'}]:[],work_successes:1,
  local_phase:'POSITIONING',retention_required:false,purpose_fr:d.criterion,omit_when:'EXACT_UNCONTRADICTED_FOUNDATION_COMPLETION',
  observable_exit:'TWO_COMPLETE_UNASSISTED_TRIALS_WITH_EXPLICIT_LEARNER_REPORT',reinvest_in:[],review_horizon:7}));}
export function foundationBlock(id){
  const d=definition(id),transport=(d.quarters+4)*4,rest=6;
  return {kind:'FOUNDATION',task_id:d.target_id,parent_target_id:d.target_id,foundation_id:d.id,phase:'POSITIONING',oral_variant:'FULL_NOTES',
    source_object:copy(d.target),signature:d.signature,recipe_id:d.target.recipe_id,ready:true,repair_epoch:0,preparation_epoch:0,
    clocks:{practice_seconds:d.quarters*3,oral_response_seconds:0,model_seconds:d.quarters,countin_seconds:16,rest_seconds:rest,
      non_speech_seconds:transport+rest,self_assessment_seconds:0,voice_seconds:null},
    source_refs:copy(d.target.source_refs),witness_refs:[],delivery_key:`${VERSION}:${d.id}:${d.signature}`,reason:'EXPLICIT_FOUNDATION_PREREQUISITES',
    no_performance_inferred:true};
}
function chunks(text){const rows=[];let current='';for(const word of text.split(/\s+/u)){if(current&&current.length+word.length+1>225){rows.push(current);current='';}current+=(current?' ':'')+word;}if(current)rows.push(current);return rows;}

export function createFoundationBindings(id,{Events,oral}){
  const d=definition(id),b=foundationBlock(id),target=d.target,template_id=`EFFT:${d.signature}`,guidance=[],playbacks={};
  const t={template_id,target_id:target.target_id,recipe_id:target.recipe_id,task_signature:target.signature,phase:'POSITIONING',tempo_bpm:60,
    rubric_ids:[...RUBRICS],proof_format:copy(target.proof_formats.POSITIONING),slots:[],waits:[],steps:[],guidance_ids:[],source_refs:copy(target.source_refs),
    foundation:{id:d.id,label:d.label,hand:d.hand,action:d.action,criterion:d.criterion,index:d.index,total:definitions.length},
    speech_duration_seconds:null,count_in_voice_policy:'SPOKEN_INSTRUCTION_THEN_SHARED_AUDIO_COUNT_IN',
    materialized_clocks:{practice_seconds:b.clocks.practice_seconds,oral_response_seconds:0,transport_and_authored_wait_seconds:b.clocks.non_speech_seconds,response_ui_reference_seconds:0,actual_response_ui_seconds:null}};
  const guide=(text,{reveal=true,step=true}={})=>{
    oral.assertSpeechText(text);const guidance_id=`${template_id}:guidance:${guidance.length}`,g={guidance_id,template_id,recipe_id:t.recipe_id,
      variant:reveal?'FULL_NOTES':'PARAMETERS_ONLY',chunks:chunks(text),reveals_answer:reveal,
      exposure_scope_ids:reveal?[...target.exposure_scope_ids]:[],answer_scope_ids:[],after_control_slot_ids:[]};
    guidance.push(g);t.guidance_ids.push(guidance_id);if(step)t.steps.push({kind:'INSTRUCTION',guidance_id});return guidance_id;
  };
  let activeGuide=guide(`Étape ${NUMBER[d.index]} sur sept. ${d.label}. ${d.introduction} ${d.action} Écoute d’abord le modèle ; cette écoute ne compte pas comme ton essai.`);
  const addSlot=(kind,index)=>{
    const mode=kind==='MODEL'?'MODEL':'SCORED',p=compileAtom(d.atom,{resolveAtom:()=>d.atom,Events,mode,count_in_pulses:4}),slot_id=`${template_id}:slot:${index}`,playback_id=`${template_id}:playback:${index}`;
    playbacks[playback_id]=p;t.slots.push({slot_id,atom_id:d.atom.atom_id,playback_id,kind,tempo_bpm:60,
      transport_seconds:p.timing.transport_seconds,musical_task_seconds:kind==='MODEL'?0:p.timing.musical_task_seconds,
      note_coverage_seconds:kind==='MODEL'?0:p.timing.note_coverage_seconds,practice_windows:kind==='MODEL'?[]:copy(p.practice_windows),
      exposure_scope_ids:[...target.exposure_scope_ids],answer_scope_ids:[],cues:[],foundation:copy(t.foundation),resume_guidance_id:activeGuide});
    t.steps.push({kind:'TRIAL',slot_id});
  };
  const rest=index=>{const step_id=`${template_id}:rest:${index}`;t.waits.push({step_id,category:'RELEASE_AND_PREPARATION',duration_seconds:2});t.steps.push({kind:'WAIT',step_id});};
  addSlot('MODEL',0);rest(0);
  activeGuide=guide(`À toi de préparer le geste. ${d.action} Ce premier passage sert à t’entraîner. Le piano modèle reste silencieux pendant ton jeu ; les clics gardent la pulsation.`);
  addSlot('WARMUP',1);rest(1);
  activeGuide=guide(`Chaque essai commence après quatre clics. ${d.action} ${d.criterion} Les deux essais du contrôle ont chacun leur résultat au bilan. Un essai déjà terminé reste conservé lors d’une reprise.`);
  addSlot('CONTROL',2);rest(2);addSlot('CONTROL',3);t.steps.push({kind:'RESULTS'});
  t.help_guidance_id=guide(`${d.introduction} ${d.action} ${d.criterion}`,{step:false});
  validateTemplate(t);
  const result={template:t,guidance,playbacks};
  return {resolveTemplate:key=>key===template_id?copy(t):fail('TEMPLATE_NOT_LOADED'),
    resolveInstruction:(key,c)=>{const g=guidance.find(x=>x.guidance_id===key);if(!g||c?.template?.template_id!==template_id)fail('GUIDANCE_TEMPLATE_MISMATCH');return copy(g);},
    resolvePlayback:(key,c)=>{const p=playbacks[c?.slot?.playback_id];if(!p||p.atom_id!==key||p.mode!==c.mode)fail('PLAYBACK_BINDING_MISMATCH');return copy(p);},
    exportTemplate:key=>key===template_id?copy(result):fail('TEMPLATE_NOT_LOADED'),template:copy(t),block:b};
}
