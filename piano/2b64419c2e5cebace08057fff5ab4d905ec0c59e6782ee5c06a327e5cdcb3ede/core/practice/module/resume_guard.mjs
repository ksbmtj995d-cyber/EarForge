

export function resumeStatus({state,visit_id,now_utc_ms,work_freshness_days,absence_recheck_days}){
  const v=state.visits[visit_id];if(!v||v.closed)throw Error('OPEN_VISIT_REQUIRED');
  for(const value of [work_freshness_days,absence_recheck_days])if(!Number.isFinite(value)||value<=0)throw Error('EXPLICIT_RESUME_FRESHNESS_POLICY_REQUIRED');
  const window_days=Math.min(work_freshness_days,absence_recheck_days),window_ms=window_days*86400000;
  const scored=v.template.slots.filter(s=>['CONTROL','HOLD','ORAL'].includes(s.kind)),required=scored.length?scored:v.template.slots.filter(s=>s.kind==='WARMUP');
  const completed=required.map(slot=>v.trials.map(id=>({id,...state.trials[id]})).find(t=>t.slot.slot_id===slot.slot_id&&t.status==='COMPLETE'&&
    t.covered_seconds+1e-7>=t.slot.transport_seconds&&!t.assistance_during_trial)).filter(Boolean);
  const first=completed.length?Math.min(...completed.map(t=>t.ended_at_utc_ms)):null,last=completed.length?Math.max(...completed.map(t=>t.ended_at_utc_ms)):null;
  if(!Number.isFinite(now_utc_ms)||first!==null&&now_utc_ms<last)throw Error('RESUME_CLOCK_BEFORE_COMPLETED_WORK');
  const allDone=required.length>0&&completed.length===required.length,stale=first!==null&&now_utc_ms-first>=window_ms;
  return {status:stale&&!allDone?'RESTART_WHOLE_CONTROL_REQUIRED':allDone?'RESULTS_ONLY_OR_CLOSE':'RESUMABLE',visit_id,
    required_slots:required.length,completed_required_slots:completed.length,old_trial_ids:completed.map(t=>t.id),
    first_completed_at_utc_ms:first,last_completed_at_utc_ms:last,configured_window_days:window_days,
    policy_sources:{work_freshness_days,absence_recheck_days},late_report:allDone&&stale,
    performance_time_reassigned:false,reason:stale&&!allDone?'OLD_AND_NEW_TRIALS_CANNOT_FORM_ONE_FRESH_CONTROL':allDone&&stale?'LATE_REPORT_KEEPS_ORIGINAL_PERFORMANCE_TIMES':null};
}
