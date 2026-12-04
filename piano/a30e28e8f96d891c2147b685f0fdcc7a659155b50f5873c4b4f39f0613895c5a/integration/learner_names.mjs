import {objectiveLabel} from "../core/practice/curriculum/objective_labels.mjs";

export const MODES=Object.freeze([
  ['major','Majeure'],['natural_minor','Mineure naturelle'],['harmonic_minor','Mineure harmonique'],
  ['melodic_minor_classical','Mineure mélodique classique'],['melodic_minor_jazz','Mineure mélodique jazz'],['minor_blues','Blues mineure']
]);
export const TONICS=Object.freeze(['Do','Ré bémol','Ré','Mi bémol','Mi','Fa','Fa dièse','Sol','La bémol','La','Si bémol','Si']);
export const HANDS=Object.freeze([['RH','Main droite'],['LH','Main gauche'],['HT','Mains ensemble']]);
export const SUBDIVISIONS=Object.freeze([['quarter','Noires : une note par battement'],['eighth_straight','Croches : deux notes par battement'],['eighth_triplet','Triolets : trois notes par battement'],['sixteenth','Doubles croches : quatre notes par battement']]);
export const FACTORS=Object.freeze({quarter:1,eighth_straight:2,eighth_triplet:3,sixteenth:4});
const MODE_NAMES={...Object.fromEntries(MODES),dorian:'Dorienne',mixolydian:'Mixolydienne',major_pentatonic:'Pentatonique majeure',minor_pentatonic:'Pentatonique mineure'};
export function exerciseName(spec){
  if(!spec)return '';
  return `${TONICS[spec.tonic_pc]} ${String(MODE_NAMES[spec.mode_id]??'gamme').toLowerCase()}, ${Object.fromEntries(HANDS)[spec.hand]?.toLowerCase()??'main choisie'}, ${spec.octaves} octave${spec.octaves>1?'s':''}, ${spec.bpm} battements de noire par minute, ${FACTORS[spec.subdivision]} note${FACTORS[spec.subdivision]>1?'s':''} par battement`;
}
const STRANDS={RHYTHM:'Rythme',HARMONY:'Cadence et harmonie',TRIAD_VL:'Conduite des triades',STYLE:'Réemploi musical',MODAL:'Réponse modale',CAN:'Gamme',CLASSICAL_DIRECTION:'Direction mélodique classique',FORMULA:'Construction d’une gamme',BURST:'Rafale technique',TECH_TRANSFER:'Transfert technique'};
export function learnerName(row){
  if(row?.node_id&&row?.label_fr)return objectiveLabel(row);
  if(row?.spec)return exerciseName(row.spec);
  if(row?.label_fr&&!/P[567]:|ENTRY:|ATOM:|pc\d|_/.test(row.label_fr))return row.label_fr;
  if(row?.title_fr)return row.title_fr;
  if(row?.label_fr&&!/ENTRY:|ATOM:|pc\d/.test(row.label_fr))return row.label_fr.replaceAll('_',' ');
  const id=String(row?.task_id??row?.target_id??row?.id??''),parts=id.split(':'),family=row?.family??(parts[0]==='ENTRY'?parts[2]:parts[0]);
  if(parts[0]==='ENTRY'){
    if(parts[1]==='RULE'){
      const subject=parts[2],detail=parts[3],chords={dominant7:'accord de septième de dominante',half_diminished7:'accord demi-diminué',major_triad:'triade majeure',major7:'accord majeur avec septième majeure',minor_major7:'accord mineur avec septième majeure',minor_triad:'triade mineure',minor7:'accord mineur avec septième mineure'};
      if(subject==='CHORD')return 'Construire un '+(chords[detail]??'accord');
      if(subject==='SCALE')return 'Construire la gamme '+String(MODE_NAMES[detail]??'choisie').toLowerCase();
      if(subject==='RHYTHM')return detail==='compound_eighth'?'Comprendre la pulsation composée et les croches':'Comprendre la pulsation de noire et les doubles croches';
      if(subject==='TRIAD_INVERSION')return 'Reconnaître les renversements des triades';
    }
    if(parts[1]==='ORAL'&&parts[2]==='DEGREE_GRAMMAR')return 'Distinguer les degrés de gamme et les numéros de doigts';
    const source=row?.source_target_id??row?.degree_target_ids?.[0]??parts.slice(2).join(':'),context=source&&source!==id?learnerName({target_id:source}):'contexte musical annoncé';
    const prefixes={EXACT_HAND_PROJECTION:'Contrôle de la partie exacte',LOCAL_LH:'Accompagnement de main gauche',LOCAL_RH_PHRASE:'Phrase de main droite',LOCAL_VOICING_ROUTE:'Conduite locale des voix'};
    if(parts[1]in prefixes)return prefixes[parts[1]]+' — '+context;
    if(parts[1]==='ORAL'&&parts[2]==='DEGREE_REFERENCE')return 'Nommer les degrés — '+context;
  }
  let text=STRANDS[family]??(parts[0]==='ENTRY'?'Préalable ciblé':'Objectif musical');
  if(id.includes('BLUES'))text+=' blues';else if(id.includes('POP'))text+=' pop';else if(id.includes('JAZZ'))text+=' jazz';
  if(id.includes('major_ii_V_I'))text='Cadence majeure deux–cinq–un';else if(id.includes('minor_ii_halfdim_V_i'))text='Cadence mineure deux demi-diminué–cinq–un';
  if(id.includes('compound_eighth'))text+=' en pulsation composée';else if(id.includes('sixteenth'))text+=' en doubles croches';
  const tonic=Number.isInteger(row?.tonic_pc)?row.tonic_pc:Number(id.match(/(?:^|:)(\d{2})(?=:|$)/)?.[1]);
  if(Number.isInteger(tonic)&&TONICS[tonic])text+=' en '+TONICS[tonic];
  const hand=row?.hand??parts.find(p=>Object.fromEntries(HANDS)[p]);
  if(hand&&Object.fromEntries(HANDS)[hand])text+=', '+Object.fromEntries(HANDS)[hand].toLowerCase();
  if(id.includes('TRANSFER'))text+=' dans le contexte réservé';
  if(row?.modality==='ORAL')text+=' : réponse orale';
  if(parts[1]==='FLOOR')text+=' : exécution d’entrée';
  if(parts[1]==='RULE')text+=' : règle et construction';
  if(parts[1]==='DEGREE')text+=' : degrés';
  return text;
}
