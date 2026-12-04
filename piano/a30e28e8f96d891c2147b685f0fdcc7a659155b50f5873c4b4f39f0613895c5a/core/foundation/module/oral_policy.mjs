

const COLD = new Set(['R1', 'R2', 'MAINTENANCE', 'TRANSFER', 'X', 'PROBE', 'DELAYED_RECHECK', 'POSITIONING', 'POSITIONING_PROBE', 'RESPONSE_MAINTENANCE', 'RECOVERY_CHECK', 'ENTRY_PROBE', 'ENTRY_FLOOR', 'FLOOR']);
export function selectPrompt({recipe_id, familiar = false, degree_gate_passed = false,
  phase = 'ACQUISITION', help_requested = false, help_channel = 'notes',
  comprehension_failed = false, components_familiar = false} = {}) {
  if (typeof recipe_id !== 'string' || !recipe_id) throw new Error('RECIPE_ID_REQUIRED');
  if (![familiar, degree_gate_passed, help_requested, comprehension_failed, components_familiar].every(x => typeof x === 'boolean'))
    throw new Error('JOURNAL_DERIVED_BOOLEAN_REQUIRED');
  if (!['A','A_CORRECTIVE','A_X_CORRECTIVE','ACQUISITION','PRACTICE','CORRECTION','PREPARE','R1','R2','MAINTENANCE','TRANSFER','X','PROBE','POSITIONING','POSITIONING_PROBE','DELAYED_RECHECK','RESPONSE_MAINTENANCE','RECOVERY_CHECK','ENTRY_PROBE','ENTRY_FLOOR','FLOOR'].includes(phase))
    throw new Error('UNKNOWN_PHASE');
  if (!['notes','degrees'].includes(help_channel)) throw new Error('UNKNOWN_HELP_CHANNEL');
  const cold = COLD.has(phase);
  const help = help_requested || comprehension_failed;
  const degrees = degree_gate_passed && help_channel === 'degrees';
  let variant;
  if (help) variant = degrees ? 'HELP_DEGREES' : 'HELP_NOTES';
  else if (cold) variant = 'COLD_QUESTION';
  else if (familiar || components_familiar) variant = 'PARAMETERS_ONLY';
  else variant = degree_gate_passed ? 'FULL_DEGREES' : 'FULL_NOTES';
  const reveals = ['FULL_NOTES','FULL_DEGREES','HELP_NOTES','HELP_DEGREES'].includes(variant);
  return Object.freeze({
    recipe_id, variant,
    requires_abandon_current_assessment: cold && help,
    answer_exposure_on_actual_start: reveals,
    exposure_on_help_button_alone: false,
    counts_as_motor_success: false,
    component_familiarity_does_not_certify_hands_together: true,
    countin_voice: 'FIRST_IN_BLOCK_ONLY',
    model_policy: cold && !help ? 'FORBIDDEN_BEFORE_FIRST_RESPONSE' : reveals ? 'ONE_MODEL_IF_LEARNING_REQUIRES_IT' : 'OMITTED_UNLESS_REQUESTED',
    instruction_credit: 'ONLY_AFTER_SUCCESSFUL_SPEECH_COMPLETION',
    degree_gate_scope: 'CURRENT_REFERENCE_FRAME_AND_TASK_REQUIREMENTS',
    speech_clock: 'MEASURE_ACTUAL_COMPLETION_NOT_WORD_ESTIMATE',
    missing_degree_gate_fallback: help_channel === 'degrees' && !degree_gate_passed ? 'NOTES' : null
  });
}

export function familiarityFromEvents(events, recipe_id) {
  if (!Array.isArray(events) || !recipe_id) throw new Error('EVENTS_AND_RECIPE_REQUIRED');
  let described = false, completeSuccess = false, comprehensionFailed = false, verifiedMastery = false;
  for (const event of events) {
    if (event.recipe_id !== recipe_id) continue;
    if (event.type === 'INSTRUCTION_COMPLETED' && event.spoken === true &&
        ['FULL_NOTES','FULL_DEGREES','HELP_NOTES','HELP_DEGREES'].includes(event.instruction_variant)) described = true;
    if (event.type === 'SELF_REPORT_SINGLE' && event.outcome === 'SUCCESS' && event.complete_trial === true) completeSuccess = true;
    if (event.type === 'SELF_REPORT_BATCH_COUNT' && event.complete_trials === true &&
        Number.isInteger(event.successful_whole_trials) && Number.isInteger(event.total_whole_trials) &&
        event.total_whole_trials > 0 && event.successful_whole_trials > 0 &&
        event.successful_whole_trials <= event.total_whole_trials) completeSuccess = true;

    if (event.type === 'EXACT_RECIPE_MASTERY_VERIFIED' && event.validated === true) verifiedMastery = true;
    if (event.type === 'COMPREHENSION_FAILED') comprehensionFailed = true;
    if (event.type === 'COMPREHENSION_RESTORED') comprehensionFailed = false;
  }
  return Object.freeze({familiar: ((described && completeSuccess) || verifiedMastery) && !comprehensionFailed,
    described, complete_success: completeSuccess, comprehension_failed: comprehensionFailed,
    exact_recipe_mastery_verified: verifiedMastery,
    motor_credit_created: false});
}

export function assertSpeechText(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('EMPTY_SPEECH');
  if (/[0-9]/u.test(text)) throw new Error('RAW_DIGIT_IN_SPEECH');
  if (/[♭♯ø°#=<>_\/]|\b(?:I|II|III|IV|V|VI|VII|VIII|IX|X|ii|iii|iv|vi|vii)\b/u.test(text))
    throw new Error('UNSPOKEN_NOTATION_IN_SPEECH');
  if (/\b(?:MIDI|BPM|RH|LH|HT)\b|ATOM:|CAP:/u.test(text)) throw new Error('INTERNAL_ID_IN_SPEECH');
  return true;
}

export function exposureForSpeech({context_id,channel,clip_id,bindings} = {}) {
  if (!context_id || !channel || !clip_id || !Array.isArray(bindings?.contexts))
    throw new Error('CONTEXTUAL_EXPOSURE_REQUIRED');
  const context=bindings.contexts.find(x=>x.context_id===context_id);
  if (!context) throw new Error('UNKNOWN_EXPOSURE_CONTEXT');
  const binding=context.speech_channels?.[channel];
  if (!binding || !binding.clip_ids.includes(clip_id)) throw new Error('CLIP_NOT_BOUND_TO_CONTEXT_CHANNEL');
  return Object.freeze({context_id,clip_id,channel,
    exposure_scope_ids:[...binding.exposure_scope_ids],
    contains_answer_material:binding.contains_answer_material,
    record_only_on_actual_presentation_start:true,
    catalogue_union_is_not_evidence:true});
}
