import {isExercise,occurrenceTimeliness} from "./occurrence-model.mjs";
export const closed=r=>/^(closed|completed|cancelled|withdrawn|archived|superseded|obsolete|retired)$/i.test(r.status);
export const grade=f=>String(f.aviation_grade||"").toLowerCase().match(/^(?:level[ _-]?|l)?([12])$/)?.[1];
const sum=(rows,key)=>rows.reduce((n,r)=>n+(r.executive?.[key]||0),0);
const date=x=>String(x||"").slice(0,10);
export function measures({rows,audits,findings,actions,people,suppliers,currentApproval,currentPerson,day,now,test=false}){
 const source=i=>rows.filter(r=>r.source===i);
 const assessments=source(0), risks=source(1).filter(r=>!closed(r)), incidents=source(3).filter(r=>test||!isExercise(r));
 const grades=findings.filter(f=>["1","2"].includes(grade(f)));
 const eligible=incidents.filter(r=>!r.occurrence).filter(r=>{const x=r.executive||{};return x.decision!=="not_required"&&x.checkpoint!=="Assessed as not reportable"&&Number.isFinite(Date.parse(x.deadline))&&(x.reported||Date.parse(x.deadline)<=now)});
 const reports=[...occurrenceTimeliness(incidents,now,test),...eligible.map(r=>({...r,when:r.executive.deadline,pass:Date.parse(r.executive.reported)<=Date.parse(r.executive.deadline)}))];
 const programme=audits.filter(a=>!/^(cancelled|withdrawn)$/i.test(a.status)&&a.planned_end_at&&(date(a.planned_end_at)<day||a.actual_end_at&&date(a.actual_end_at)<=day)).map(a=>({...a,when:a.planned_end_at,pass:!!a.actual_end_at&&date(a.actual_end_at)<=date(a.planned_end_at)}));
 const ids=new Set(findings.map(f=>f.linked_rca_case_id));
 const capa=(actions||[]).filter(a=>ids.has(a.case_id)&&a.selection_status!=="rejected"&&a.verified_at&&["effective","ineffective","partially_effective","not_effective"].includes(a.effectiveness_result)).map(a=>({...a,when:a.verified_at,pass:a.effectiveness_result==="effective"}));
 const staff=(people?.authorizations||[]).filter(a=>a.status!=="withdrawn").map(a=>({...a,pass:currentPerson(a)}));
 const approvals=suppliers?.regulatoryApprovals;
 const critical=(suppliers?.suppliers||[]).filter(s=>/^(critical|high|very high)$/i.test(s.criticality)).map(s=>({...s,reference:s.supplier_name||s.name,pass:approvals?.some(a=>a.supplier_id===s.id&&currentApproval(a))}));
 const changes=source(5).filter(r=>!closed(r)&&!/^(approved|implemented)$/i.test(r.status));
 const high=changes.filter(r=>/high|critical|extreme/i.test(r.executive?.risk||""));
 const product=incidents.filter(r=>/airworth|product safety|unsafe part|suspected unapproved/i.test(r.title+" "+r.reference));
 const expiry=(approvals||[]).filter(a=>!closed(a)&&(a.status==="suspended"||a.status==="expired"||a.expiry_date&&Date.parse(a.expiry_date)<=Date.parse(day)+30*86400000));
 const decisions=assessments.flatMap(a=>(a.executive?.actions||[]).map(d=>({...d,assessment:a.reference,owner:a.owner})));
 const cards=[];
 function metric(title,route,list,n,total,note,rate=false){
  const na=title==="Critical suppliers"&&suppliers?.suppliers?.length&&!critical.length&&suppliers.suppliers.every(s=>s.criticality);
  const state=na?"na":!total?(!rate&&n>0?"alert":"neutral"):rate?(n===total?"good":n===0?"alert":"watch"):n?"alert":"good";
  cards.push({title,route,list,state,n,total,rate,note,value:na?"Not applicable":!total?(!rate&&n>0?String(n)+"+":list.length?"Not assessed":"No data"):rate?Math.floor(n*100/total)+"%":String(n),target:rate?"100%":"0"});
 }
 function rate(title,route,list,note){metric(title,route,list,list.filter(x=>x.pass).length,list.length,note,true)}
 metric("Regulatory evidence",0,assessments,sum(assessments,"pass"),assessments.every(r=>r.executive?.total)?sum(assessments,"total"):0,"Applicable recorded answers scoring 5 with evidence. This is not a compliance determination.",true);
 metric("Residual safety risks",1,risks,sum(risks,"pass"),risks.every(r=>r.executive?.total&&!r.executive.unknown)?sum(risks,"total"):0,"High or unacceptable hazards in active aviation risk assessments.");
 metric("Level 1 & 2 findings",10,findings,grades.filter(f=>!closed(f)).length,findings.every(f=>closed(f)||grade(f))?findings.length:0,"Open graded findings · "+findings.filter(f=>!closed(f)&&grade(f)==="1").length+" level 1 · "+findings.filter(f=>!closed(f)&&grade(f)==="2").length+" level 2 · "+(findings.length-grades.length)+" ungraded");
 const reportingGaps=incidents.filter(r=>r.occurrence&&(r.occurrence.decision==="not_assessed"||r.occurrence.decision==="required"&&(!r.occurrence.deadline||r.occurrence.partialSubmission))).length;
 rate("Reporting on time",5,reports,"Recorded submission timestamp and reference by the recorded deadline, among elapsed or submitted obligations. Includes missed deadlines. "+reportingGaps+" occurrence(s) have unresolved reporting evidence. Explicit exercise tags excluded in live mode.");
 if(reportingGaps&&cards.at(-1).state==="good"){cards.at(-1).state="watch";cards.at(-1).value+="*";}
 rate("CAPA effectiveness",10,capa,"Verified effective among evaluated actions linked to audit findings.");
 rate("Audit delivery",2,programme,"Completed by planned end date among elapsed or finished audits.");
 rate("Current authorisations",7,staff,"Current share of recorded, non-withdrawn authorisations.");
 metric("Critical suppliers",9,critical,critical.filter(s=>s.pass).length,approvals&&suppliers.suppliers.every(s=>s.criticality)?critical.length:0,"High or critical suppliers with a current verified approval.",true);
 metric("High-risk changes",8,changes,high.length,changes.every(r=>r.executive?.risk)?changes.length:0,"High or critical changes still open, excluding approved and implemented records.");
 metric("Airworthiness concerns",6,product,product.filter(r=>!closed(r)).length,product.length,"Open occurrence candidates identified by product safety or airworthiness terms. Confirm classification.");
 metric("Supplier approval alerts",9,approvals||[],expiry.length,approvals?.length,"Suspended, expired or expiring in 30 days. Supplier approvals only.");
 metric("Management commitments",11,decisions.length?decisions:assessments,decisions.length,assessments.length&&assessments.every(a=>a.executive?.actions)?assessments.length:0,"Open resource decisions in linked assessment action plans.");
 return {cards,series:[programme,reports,capa],decisions};
}


export const frameworks=["UK Part 21G","UK Part 21J","UK Part 145","EASA Part 21G","EASA Part 21J","EASA Part 145","Part-IS","AS9100","AS9110","AS9120","FAA Part 145","AQAP","MAA"];
const normalize=v=>String(v||"").toLowerCase().replace(/[^a-z0-9]/g,"").replace(/ukcaa/g,"uk");
export function matchesFramework(value,profile){
 if(profile==="Integrated")return true;
 const v=normalize(value), p=normalize(profile);
 return v.includes(p);
}
export function regulatoryCoverage(rows,audits){
 return frameworks.map(name=>{
  const records=rows.filter(r=>r.source===0&&matchesFramework([r.rule,r.reference,r.title].join(" "),name));
  const relevantAudits=audits===null?null:(audits||[]).filter(a=>(a.internal_audit_selected_standards||[]).some(s=>matchesFramework(s.internal_audit_standard_catalogue?.display_name,name)));
  const total=records.length&&records.every(r=>r.executive?.total)?sum(records,"total"):0;
  const passed=sum(records,"pass");
  return {name,records,assessmentCount:records.length,audits:relevantAudits?.length??null,total,passed,coverage:total?Math.floor(100*passed/total):null};
 });
}
export const domains=[
 {title:"Aviation safety management",description:"Hazards, occurrence reporting and residual risk",measures:[1,3],route:1},
 {title:"Regulatory compliance & monitoring",description:"Evidence, findings, audit programme and CAPA",measures:[0,2,4,5],route:0},
 {title:"Product & airworthiness",description:"Product safety and airworthiness exceptions",measures:[9],route:6},
 {title:"Supplier & external provider assurance",description:"Critical providers and approval alerts",measures:[7,10],route:9},
 {title:"People, competence & resources",description:"Recorded personnel authorisations",measures:[6],route:7},
 {title:"Governance & change",description:"High-risk changes and resource decisions",measures:[8,11],route:11},
];
export function aggregatePosition(cards){
 const gaps=cards.filter(x=>x.state==="neutral"||(!x.total&&x.state!=="na"));
 const critical=cards.filter(x=>x.state==="alert");
 const attention=cards.filter(x=>x.state==="watch");
 const assessed=cards.filter(x=>x.total>0||x.state==="na").length;
 return {critical,attention,gaps,assessed,state:critical.length?"alert":attention.length?"watch":gaps.length?"neutral":"good",label:critical.length?"Critical attention required":attention.length?"Attention required":gaps.length?"Insufficient evidence":"Recorded targets met"};
}
export function trendMonths(points,day,span=12){
 const end=new Date(day+"T00:00:00Z");
 if(!Number.isFinite(end.getTime()))return [];
 return Array.from({length:span},(_,i)=>{
  const d=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()-span+1+i,1));
  const month=d.toISOString().slice(0,7);
  const records=points.filter(x=>String(x.when||"").startsWith(month));
  return {month,records,total:records.length,n:records.filter(x=>x.pass).length};
 });
}
