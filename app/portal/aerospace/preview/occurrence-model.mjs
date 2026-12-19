// Shared occurrence projection and dashboard analysis. No legal reportability is inferred from risk or findings.
const timestamp=value=>value&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():null;
const text=value=>typeof value==="string"?value.trim():"";
const validRef=value=>text(value).length>=3;
export const isExercise=r=>Boolean(r?.occurrence?.exercise||/\[(?:TEST(?: ONLY)?|UAT(?:-[^\]]+)?)\]|^(?:TEST|DEMO)-(?:OCC|AV-OCC)/i.test([r?.reference,r?.title].filter(Boolean).join(" ")));
export function projectOccurrence(r,{mine=false,owner=null,communication=null}={}){
 const a=r.intake_details?.aviation||{},reporter=r.intake_details?.reported_aviation||{};
 const assessed=r.regulatory_decision;
 const noReport=(assessed==="not_required"&&text(r.regulatory_reason).length>=5)||(assessed!=="required"&&assessed!=="not_required"&&a.decision==="Assessed as not reportable"&&text(a.reason).length>=5);
 const indicated=!noReport&&assessed!=="not_required"&&(assessed==="required"||["Already submitted","Will report within 72 hours","Reporting overdue"].includes(a.decision));
 const decision=noReport?"not_required":indicated?"required":"not_assessed";
 // Prefer a subsequently recorded formal assessment; never treat reporter-entered data as a submission.
 const formal=Boolean(r.regulatory_reported_at||text(r.regulatory_reference));
 const submittedAt=timestamp(formal?r.regulatory_reported_at:a.sent);
 const reference=text(formal?r.regulatory_reference:a.reference)||null;
 const receipt=Boolean(submittedAt&&validRef(reference));
 const deadline=timestamp(r.regulatory_due_at||a.due);
 return {
  exercise:isExercise(r),decision,decisionSource:assessed==="required"||assessed==="not_required"?"Triage assessment":a.decision?"Aviation checkpoint":"Not assessed",
  checkpoint:a.decision||null,deadline,submittedAt,reference,receipt,partialSubmission:Boolean(submittedAt||reference)&&!receipt,
  authority:text(r.regulatory_authority)||text(a.authority)||text(reporter.authority)||"To confirm",
  authoritySource:text(r.regulatory_authority)?"Triage":text(a.authority)?"Checkpoint":text(reporter.authority)?"Reporter supplied · unverified":"Not recorded",
  finding:text(a.finding)||text(reporter.finding)||null,
  risk:r.triaged_at&&["critical","high","medium","low"].includes(r.criticality)?r.criticality:"unassessed",
  reporterUrgency:r.immediate_danger?"Immediate danger reported":r.reported_criticality||null,
  type:r.report_type||"other",occurredAt:timestamp(r.occurred_at),owner,mine,linkedCapa:Boolean(r.linked_rca_case_id),
  communication,
 };
}
export function occurrenceState(row,now){
 const o=row.occurrence||{},due=Date.parse(o.deadline),submitted=Date.parse(o.submittedAt);
 const clock=Number.isFinite(now)?now:null;
 if(o.decision==="not_required")return {status:"Not required",tone:"blue",attention:null,late:false};
 if(o.receipt&&Number.isFinite(submitted)&&(clock===null||submitted<=clock)){
  const late=Number.isFinite(due)&&submitted>due;
  return {status:late?"Submitted late":"Submitted · recorded",tone:late?"amber":"green",attention:late?"late":o.decision==="not_assessed"?"assessment":null,late};
 }
 // Never silently remove a past deadline because the source case is rejected, duplicate or closed.
 const provisional=o.decision!=="required";
 if(clock!==null&&Number.isFinite(due)&&due<=clock)return {status:provisional?"Past deadline · review":"Overdue",tone:"red",attention:provisional?"past_review":"overdue",late:false};
 if(clock!==null&&Number.isFinite(due)&&due-clock<=86400000)return {status:provisional?"Due within 24h · review":"Due within 24h",tone:"amber",attention:provisional?"due_review":"due",late:false};
 if(o.partialSubmission||o.receipt)return {status:"Submission evidence incomplete",tone:"amber",attention:"evidence",late:false};
 if(o.decision==="required"&&!Number.isFinite(due))return {status:"Deadline not recorded",tone:"amber",attention:"deadline",late:false};
 if(o.decision==="required")return {status:"Notification pending",tone:"blue",attention:null,late:false};
 return {status:"Assessment pending",tone:"grey",attention:"assessment",late:false};
}
export const stageLabels={reported:"Report received",pending:"Report received",triaged:"Triage & assignment",investigating:"Investigation",actions_open:"Actions & CAPA",awaiting_verification:"Independent verification",director_approval:"Director approval",closed:"Closed",rejected:"Rejected",duplicate:"Duplicate"};
export const stageOf=r=>stageLabels[r.status]||r.status||"Not recorded";
export const scopeRows=(rows,scope)=>rows.filter(r=>scope==="all"||scope==="exercises"&&isExercise(r)||scope==="operations"&&!isExercise(r));
export const occurrenceFilterValue=(r,key,now)=>key==="status"?occurrenceState(r,now).status:r.occurrence?.[key]||(key==="authority"?"To confirm":key==="risk"?"unassessed":"Not recorded");
const matchesSelected=(value,selection)=>Array.isArray(selection)?selection.length===0||selection.includes(value):!selection||selection===value;
export function occurrenceStageSegments(stages){
 const total=stages.reduce((sum,[,n])=>sum+(n>0?n:0),0);
 let start=0;
 return stages.filter(([,n])=>n>0).map(([label,count])=>{const length=100*count/total;const segment={label,count,start,length};start+=length;return segment});
}
export function filtersMatch(r,filters,now){
 const o=r.occurrence||{};
 const q=(filters.search||"").toLowerCase().trim();
 return (!q||[r.reference,r.title,r.owner,o.owner,o.authority,o.reference,o.type].join(" ").toLowerCase().includes(q))&&
 matchesSelected(r.key,filters.references)&&["authority","risk","status"].every(key=>matchesSelected(occurrenceFilterValue(r,key,now),filters[key]))&&
 (!filters.stage||stageOf(r)===filters.stage)&&(!filters.mine||o.mine)&&
 (!filters.attention||matchesAttention(r,filters.attention,now));
}
export function matchesAttention(r,key,now){
 const s=occurrenceState(r,now),o=r.occurrence||{};
 if(key==="past")return ["overdue","past_review"].includes(s.attention);
 if(key==="soon")return ["due","due_review"].includes(s.attention);
 if(key==="assessment")return o.decision==="not_assessed";
 if(key==="submitted")return s.status.startsWith("Submitted");
 if(key==="gaps")return ["evidence","deadline","late"].includes(s.attention);
 return true;
}
export function occurrenceStats(rows,now){
 const states=rows.map(r=>({r,s:occurrenceState(r,now)}));
 const by=(key)=>rows.filter(r=>matchesAttention(r,key,now)).length;
 const required=states.filter(({r})=>r.occurrence?.decision==="required");
 const recorded=required.filter(({s})=>s.status.startsWith("Submitted"));
 const assessed=rows.filter(r=>r.occurrence?.decision&&r.occurrence.decision!=="not_assessed").length;
 const entries=new Map();
 for(const r of rows){const k=stageOf(r);entries.set(k,(entries.get(k)||0)+1)}
 return {total:rows.length,past:by("past"),soon:by("soon"),assessment:by("assessment"),submitted:by("submitted"),gaps:by("gaps"),required:required.length,recorded:recorded.length,assessed,stages:[...entries.entries()],notifications:states};
}
export function occurrenceTimeliness(rows,now,includeExercises=false){
 return rows.filter(r=>includeExercises||!isExercise(r)).flatMap(r=>{
  const o=r.occurrence;
  if(!o||o.decision!=="required"||!Number.isFinite(Date.parse(o.deadline)))return [];
  const s=occurrenceState(r,now);
  if(!s.status.startsWith("Submitted")&&Date.parse(o.deadline)>now)return [];
  return [{...r,when:o.deadline,pass:s.status==="Submitted · recorded"}];
 });
}
export function occurrenceTrend(rows,day,span=6){
 const end=new Date(day+"T00:00:00Z");
 if(!Number.isFinite(+end))return [];
 return Array.from({length:span},(_,i)=>{
  const month=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()-span+1+i,1)).toISOString().slice(0,7);
  const group=rows.filter(r=>r.occurrence?.occurredAt?.startsWith(month));
  const near=group.filter(r=>r.occurrence?.type==="near_miss").length;
  return {month,near,other:group.length-near};
 });
}
export function emailEvidence(receipts=[],legacy=[]){
 const out={accepted:0,unconfirmed:0,missing:0,available:true,records:0,roles:Object.create(null)};
 for(const r of receipts){
  out.records++;
  if(r.accepted===true)out.accepted++;else out.unconfirmed++;
  for(const role of Array.isArray(r.roles)?r.roles:[]){
   if(typeof role!=="string"||role.length>120||role.includes("@"))continue;
   const entry=out.roles[role]||{accepted:0,unconfirmed:0};
   if(r.accepted===true)entry.accepted++;else entry.unconfirmed++;
   out.roles[role]=entry;
  }
 }
 // Legacy alert audit is used only where no configured receipt rows exist.
 if(!out.records)for(const e of legacy){
  const a=e||{};if(a.error){out.available=false;continue}
  if(!Number.isInteger(a.accepted)||!Number.isInteger(a.failed))continue;
  out.records++;out.accepted+=Math.max(0,a.accepted);out.unconfirmed+=Math.max(0,a.failed)+Math.max(0,Number(a.invalid)||0);out.missing+=Array.isArray(a.missing)?a.missing.length:0;
  for(const r of Array.isArray(a.outcomes)?a.outcomes:[]){
   for(const role of Array.isArray(r.roles)?r.roles:[]){
    if(typeof role!=="string"||role.length>120||role.includes("@"))continue;
    const entry=out.roles[role]||{accepted:0,unconfirmed:0};if(r.accepted===true)entry.accepted++;else entry.unconfirmed++;out.roles[role]=entry;
   }
  }
 }
 return {...out,roles:Object.fromEntries(Object.entries(out.roles))};
}
