import {FEEDBACK_SCHEMA,validateLearnerFeedback} from '../module/learner_feedback.mjs';

export function freshFeedbackAnswers(){return {assessment:'',effort:'',readiness:'',failure_location:'',attempted:'',failed_rubric_ids:[]};}
export function feedbackFromAnswers(answers,template){
  if(!answers.assessment)throw Object.assign(new Error('CHOOSE_ASSESSMENT_STATUS'),{code:'CHOOSE_ASSESSMENT_STATUS'});
  return validateLearnerFeedback({schema:FEEDBACK_SCHEMA,assessment:answers.assessment,effort:answers.effort||'unreported',readiness:answers.readiness||'unreported',
    failed_rubric_ids:answers.assessment==='assessed'?[...answers.failed_rubric_ids]:[],failure_location:answers.failure_location||'unknown',
    attempted:answers.assessment==='not_performed'?false:answers.attempted==='yes'?true:answers.attempted==='no'?false:null,source:'LEARNER_DECLARATION'},template);
}
