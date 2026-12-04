

const COLD=new Set(['R1','R2','MAINTENANCE','RESPONSE_MAINTENANCE','RECOVERY_CHECK','DELAYED_RECHECK','X']);
const num=(x,d=0)=>Number.isFinite(x)?x:d;
const active=x=>Math.max(0,num(x.practice_seconds))+Math.max(0,num(x.oral_response_seconds));
const canonicalNeed=id=>typeof id==='string'&&id.startsWith('P6:NODE:')?id.replace(/:(?:approach-|direct-position-|repair-after-|residual-|chosen-capacity-).*$/,''):id;
const SERVICE_INDEXES=new WeakSet();
export function createServiceIndex(rows){
  const index={rows,by_strand:Object.create(null),by_need:Object.create(null),last_utc_ms:0,last_appointment:0,count:0,ordered:true};
  index.add=row=>{if(!Number.isFinite(row.closed_at_utc_ms)||!Number.isInteger(row.appointment_index))throw Error('SERVICE_REQUIRES_COMMITTED_BLOCK_CLOCK');
    if(row.closed_at_utc_ms<index.last_utc_ms||row.appointment_index<index.last_appointment)index.ordered=false;
    const strand=row.curriculum_strand||row.strand||'construction',need=canonicalNeed(row.curriculum_parent_node_id||row.curriculum_node_id||row.parent_target_id);
    index.by_strand[strand]=(index.by_strand[strand]||0)+active(row);if(need)index.by_need[need]=(index.by_need[need]||0)+active(row);
    index.last_utc_ms=Math.max(index.last_utc_ms,row.closed_at_utc_ms);index.last_appointment=Math.max(index.last_appointment,row.appointment_index);index.count++;};
  index.snapshot=()=>({by_strand:{...index.by_strand},by_need:{...index.by_need},last_utc_ms:index.last_utc_ms,last_appointment:index.last_appointment,count:index.count,ordered:index.ordered});
  index.restore=s=>{if(s.count!==rows.length||!Number.isSafeInteger(s.count)||s.count<0||typeof s.ordered!=='boolean'||!Number.isFinite(s.last_utc_ms)||!Number.isInteger(s.last_appointment)||Object.values(s.by_strand??{}).concat(Object.values(s.by_need??{})).some(n=>!Number.isFinite(n)||n<0))throw Error('INVALID_SERVICE_CHECKPOINT');
    Object.assign(index,{...s,by_strand:{...s.by_strand},by_need:{...s.by_need}});};
  SERVICE_INDEXES.add(index);return index;
}
function lowerBound(rows,time){let lo=0,hi=rows.length;while(lo<hi){const mid=(lo+hi)>>>1;if(rows[mid].closed_at_utc_ms<time)lo=mid+1;else hi=mid;}return lo;}
export function recentHistory(state,context,{window_days=28,window_appointments=12}={}){
  const source=state.scheduler_history?.recent_blocks||[],index=state.service_index;
  const current=SERVICE_INDEXES.has(index)&&index.rows===source&&index.count===source.length&&index.ordered&&context.now_utc_ms>=index.last_utc_ms&&context.appointment_index>=index.last_appointment;
  const all=current?null:source.filter(r=>Number.isFinite(r.closed_at_utc_ms)&&r.closed_at_utc_ms<=context.now_utc_ms&&r.appointment_index<=context.appointment_index);
  const rows=current?source.slice(lowerBound(source,context.now_utc_ms-window_days*86400000)).filter(r=>r.appointment_index>=context.appointment_index-window_appointments):all.filter(r=>r.closed_at_utc_ms>=context.now_utc_ms-window_days*86400000&&r.appointment_index>=context.appointment_index-window_appointments);
  const strand_practice_seconds={};for(const r of rows){const s=r.curriculum_strand||r.strand||'construction';strand_practice_seconds[s]=(strand_practice_seconds[s]||0)+Math.max(0,num(r.practice_seconds));}
  const service_totals_by_strand=current?{...index.by_strand}:{},service_totals_by_need=current?{...index.by_need}:{};
  if(!current)for(const r of all){const strand=r.curriculum_strand||r.strand||'construction',need=canonicalNeed(r.curriculum_parent_node_id||r.curriculum_node_id||r.parent_target_id);service_totals_by_strand[strand]=(service_totals_by_strand[strand]||0)+active(r);if(need)service_totals_by_need[need]=(service_totals_by_need[need]||0)+active(r);}
  return {...state.scheduler_history,appointment_index:context.appointment_index,recent_blocks:rows,strand_practice_seconds,service_totals_by_strand,service_totals_by_need,
    service_basis:'ALL_COMMITTED_COMPLETE_BLOCKS_KEYBOARD_PLUS_ORAL_RESPONSE',service_does_not_expire_with_display_window:true,
    last_parent_target_id:rows.at(-1)?.parent_target_id||null,window_days,window_appointments,window_is_authoring_policy:true};
}
export function serviceProfile(candidates,history={},options={}){
  const groups=new Map();for(const c of candidates){if(c.ready===false||!(active(c.clocks)>0))continue;const s=c.selection_strand||c.strand||'construction';if(!groups.has(s))groups.set(s,new Map());const p=c.planning_annotation?.node_id||canonicalNeed(c.curriculum_node_id)||c.parent_target_id||c.task_id;groups.get(s).set(p,Math.min(groups.get(s).get(p)??Infinity,active(c.clocks)));}
  const by_strand={},served=history.service_totals_by_strand||history.strand_practice_seconds||{};let totalWeight=0;
  for(const [s,parents] of groups){const weight=options.goal_weights?.[s]??1;if(!Number.isFinite(weight)||weight<=0)throw Error('ACTIVE_SERVICE_GOAL_WEIGHT_MUST_BE_POSITIVE');totalWeight+=weight;by_strand[s]={goal_weight:weight,distinct_parent_needs:parents.size,served_seconds:Math.max(0,num(served[s])),weight_source:options.goal_weights?.[s]===undefined?'EQUAL_ACTIVE_GOAL_DEFAULT':'DECLARED_GOAL_WEIGHT'};}
  const total=Object.values(by_strand).reduce((sum,s)=>sum+s.served_seconds,0);
  for(const row of Object.values(by_strand)){row.desired_share=row.goal_weight/totalWeight;row.received_share=total?row.served_seconds/total:0;row.deficit_seconds=total*row.desired_share-row.served_seconds;row.virtual_service_seconds=row.served_seconds/row.goal_weight;}
  return {by_strand,eligible_strands_committed_active_seconds:total,entitlement_depends_on_exercise_cost:false,entitlement_depends_on_bank_size:false,hard_time_quotas:false,heuristic_not_measured_learning_probability:true};
}
export function rankCandidates(candidates,history={},options={}){
  for(const c of candidates)if(c.ready!==true||!Number.isFinite(c.clocks?.practice_seconds)||!Number.isFinite(c.clocks?.non_speech_seconds)||c.clocks.practice_seconds<0||
    c.clocks.oral_response_seconds!==undefined&&(!Number.isFinite(c.clocks.oral_response_seconds)||c.clocks.oral_response_seconds<0)||
    c.clocks.non_speech_seconds+1e-7<active(c.clocks))throw Error('RANK_REQUIRES_ALREADY_ELIGIBLE_COMPLETE_CANDIDATES');
  const profile=serviceProfile(candidates,history,options);
  const needSeconds=new Map(Object.entries(history.service_totals_by_need||{}));if(!history.service_totals_by_need)for(const r of history.recent_blocks||[]){const id=canonicalNeed(r.curriculum_parent_node_id||r.curriculum_node_id||r.parent_target_id);if(id)needSeconds.set(id,(needSeconds.get(id)||0)+active(r));}
  return candidates.map(c=>{
    const strand=c.selection_strand||c.strand||'construction',service=profile.by_strand[strand],cold=COLD.has(c.phase),reserved=c.planning_annotation?.cold_conflict_node_ids||[],need=c.planning_annotation?.node_id||canonicalNeed(c.curriculum_node_id)||c.parent_target_id||c.task_id;
    return {...c,utility_assessment:{policy:'P7_CONSTRAINTS_THEN_WEIGHTED_FAIR_SERVICE_V1',cold_check_before_warm_work:cold,
      protects_pending_cold_window:reserved.length===0,cold_conflict_node_ids:reserved,
      strand_virtual_service_seconds:service?.virtual_service_seconds||0,
      need_virtual_finish_seconds:(needSeconds.get(need)||0)+active(c.clocks),need_id:need,service_cost_active_seconds:active(c.clocks),
      service:service||null,cost_seconds:Math.max(0,num(c.clocks.non_speech_seconds)),cost_is_lower_bound:!Number.isFinite(c.clocks.total_seconds),
      newly_unlocked_required_goals:c.planning_annotation?.newly_unlocked_required_goal_ids?.length||0,
      actual_prerequisites_checked:true,heuristic_not_measured_learning_probability:true,global_optimum_claimed:false}};
  }).sort((a,b)=>{
    const x=a.utility_assessment,y=b.utility_assessment;
    return Number(y.cold_check_before_warm_work)-Number(x.cold_check_before_warm_work)||
      (x.cold_check_before_warm_work&&y.cold_check_before_warm_work?(b.overdue_days||0)-(a.overdue_days||0):0)||
      Number(y.protects_pending_cold_window)-Number(x.protects_pending_cold_window)||
      x.strand_virtual_service_seconds-y.strand_virtual_service_seconds||
      x.need_virtual_finish_seconds-y.need_virtual_finish_seconds||
      y.newly_unlocked_required_goals-x.newly_unlocked_required_goals||
      x.cost_seconds-y.cost_seconds||
      (a.curriculum_order??99999)-(b.curriculum_order??99999)||String(a.task_id).localeCompare(String(b.task_id));
  });
}
