const TONICS=['do','ré bémol','ré','mi bémol','mi','fa','fa dièse','sol','la bémol','la','si bémol','si'];
const MODES={major:'majeur',natural_minor:'mineur naturel',harmonic_minor:'mineur harmonique',melodic_minor_classical:'mineur mélodique classique',melodic_minor_jazz:'mineur mélodique jazz',dorian:'dorien',mixolydian:'mixolydien',minor_blues:'blues mineur'};
const HANDS={RH:'main droite',LH:'main gauche',HT:'mains ensemble'};
const SUBDIVISIONS={quarter:'noires',eighth_straight:'croches égales',eighth_triplet:'triolets de croches',sixteenth:'doubles croches'};
const ARTICULATIONS={legato:'lié',staccato:'piqué',detached:'détaché'};
const decimal=value=>String(Math.round(value*1000)/1000).replace('.',',');
const unique=values=>[...new Set(values.filter(x=>typeof x==='string'&&x.trim()))];

export function scaleScopeLabel(spec){
  if(!spec||!MODES[spec.mode_id]||!TONICS[spec.tonic_pc]||!HANDS[spec.hand]||!SUBDIVISIONS[spec.subdivision]||!Number.isFinite(spec.bpm)||!Number.isInteger(spec.octaves))throw Error('OBJECTIVE_SCOPE_REQUIRED');
  return `${TONICS[spec.tonic_pc]} ${MODES[spec.mode_id]}, ${HANDS[spec.hand]}, ${spec.octaves} octave${spec.octaves>1?'s':''}, ${decimal(spec.bpm)} battements de noire par minute en ${SUBDIVISIONS[spec.subdivision]}, jeu ${ARTICULATIONS[spec.articulation]||spec.articulation}`;
}

export function objectiveLabel(node){
  if(!node||typeof node.node_id!=='string'||!node.node_id||typeof node.label_fr!=='string'||!node.label_fr.trim())throw Error('OBJECTIVE_NAME_REQUIRED');
  if(!node.spec)return node.label_fr;
  let label=node.label_fr;
  if(node.key==='new-context-probe')label='Situer une nouvelle gamme';
  else if(node.key==='new-context-local')label='Contrôler une nouvelle gamme';
  else if(node.role==='RHYTHM_BRIDGE')label='Vérifier le nouveau groupement au même débit';
  return `${label} : ${scaleScopeLabel(node.spec)}`;
}

export function objectiveAliasMap(graph){
  if(!Array.isArray(graph?.nodes))throw Error('BUILT_COURSE_GRAPH_REQUIRED');
  const seen=new Set();
  return graph.nodes.map(node=>{
    if(seen.has(node.node_id))throw Error('DUPLICATE_OBJECTIVE_ID');seen.add(node.node_id);
    const clear_name=objectiveLabel(node),aliases=unique([node.label_fr,node.spec?scaleScopeLabel(node.spec):null]);
    return {native_name:node.node_id,node_id:node.node_id,target_id:node.legacy_target_id??null,clear_name,aliases,
      search_terms:unique([node.node_id,node.legacy_target_id,node.key,node.strand,clear_name,...aliases,node.spec?.mode_id,node.spec?.hand,node.spec?.subdivision])};
  });
}
