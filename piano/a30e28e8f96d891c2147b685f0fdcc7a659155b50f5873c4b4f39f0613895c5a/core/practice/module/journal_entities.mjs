

const IDENTITIES=Object.freeze({
  SESSION_OPENED:['sessions','session_id'],VISIT_OPENED:['visits','visit_id'],
  TRIAL_STARTED:['trials','trial_id'],INSTRUCTION_REQUESTED:['instructions','instruction_id'],
  WAIT_STARTED:['waits','wait_id'],DECLARATION_RECORDED:['declarations','declaration_id'],
  DELIVERY_STARTED:['deliveries','delivery_id'],GOALS_RECORDED:['goals','configuration_id'],
  SESSION_INTENT_RECORDED:['intents','intent_id']
});
export function entityIdentity(event){
  const rule=IDENTITIES[event?.type];if(!rule)return null;
  const id=event.payload?.[rule[1]];
  if(typeof id!=='string'||!id||id.length>2048)throw Object.assign(new Error('INVALID_ENTITY_ID'),{code:'INVALID_ENTITY_ID'});
  return {key:JSON.stringify([rule[0],id]),table:rule[0],id,event_id:event.id,sequence:event.sequence};
}

