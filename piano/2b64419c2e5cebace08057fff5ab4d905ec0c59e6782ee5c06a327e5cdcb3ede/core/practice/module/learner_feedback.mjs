
export const FEEDBACK_SCHEMA='piano.p7.learner-feedback.v1';
export const ASSESSMENTS=Object.freeze(['assessed','uncertain','not_performed','instruction_issue','technical_issue']);
export const EFFORTS=Object.freeze(['comfortable','difficult','unreported']);
export const READINESS=Object.freeze(['ready','fatigued','tension','unreported']);
export const FAILURE_LOCATIONS=Object.freeze(['crossing','turnaround','ascending','descending','start','ending','unknown']);
const required=['schema','assessment','effort','readiness','failed_rubric_ids','failure_location','attempted','source'].sort().join(',');
const reject=code=>{throw Object.assign(new Error(code),{code});};
export function validateLearnerFeedback(raw,template){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!==required||raw.schema!==FEEDBACK_SCHEMA||raw.source!=='LEARNER_DECLARATION')reject('INVALID_LEARNER_FEEDBACK_FIELDS');
  if(!ASSESSMENTS.includes(raw.assessment)||!EFFORTS.includes(raw.effort)||!READINESS.includes(raw.readiness)||!FAILURE_LOCATIONS.includes(raw.failure_location)||![true,false,null].includes(raw.attempted))reject('INVALID_LEARNER_FEEDBACK_VALUE');
  if(!Array.isArray(raw.failed_rubric_ids)||new Set(raw.failed_rubric_ids).size!==raw.failed_rubric_ids.length||raw.failed_rubric_ids.some(id=>!template.rubric_ids.includes(id)))reject('FEEDBACK_RUBRIC_OUTSIDE_CONTRACT');
  if(raw.assessment==='assessed'&&raw.attempted===false||raw.assessment==='not_performed'&&raw.attempted!==false)reject('CONTRADICTORY_ATTEMPT_DECLARATION');
  if(raw.assessment!=='assessed'&&raw.failed_rubric_ids.length)reject('UNASSESSED_FEEDBACK_CANNOT_DECLARE_FAILED_RUBRIC');
  return {...raw,failed_rubric_ids:[...raw.failed_rubric_ids]};
}
export function legacyFeedback(difficulty=null,{assessed=false}={}){
  return {schema:FEEDBACK_SCHEMA,assessment:assessed?'assessed':'uncertain',effort:EFFORTS.includes(difficulty)?difficulty:'unreported',readiness:'unreported',
    failed_rubric_ids:[],failure_location:'unknown',attempted:null,source:'LEGACY_LEARNER_REPORT',provenance:'NO_NEW_OPTIONAL_RESPONSE_INFERRED'};
}
