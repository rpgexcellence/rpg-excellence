import {matchesFramework} from "./executive-metrics.mjs";
export const pretty=s=>String(s||"Not recorded").replaceAll("_"," ").replace(/^./,x=>x.toUpperCase());
export const frameworksOf=a=>(a.internal_audit_selected_standards||[]).map(s=>s.internal_audit_standard_catalogue?.display_name).filter(Boolean);
export const openFinding=f=>!["closed","withdrawn"].includes(f.status);
export const overdueAudit=(a,day)=>Boolean(day&&["scheduled","in_progress","fieldwork","execution"].includes(a.status)&&a.planned_end_at&&a.planned_end_at.slice(0,10)<day);
export const upcomingAudit=(a,day)=>Boolean(day&&["scheduled","in_progress","fieldwork","execution"].includes(a.status)&&a.planned_end_at&&a.planned_end_at.slice(0,10)>=day&&Date.parse(a.planned_end_at.slice(0,10))<=Date.parse(day)+30*86400000);
export function auditPortfolio(data,profile){
 const audits=(data?.audits||[]).filter(a=>profile==="Integrated"||frameworksOf(a).some(s=>matchesFramework(s,profile)));
 const ids=new Set(audits.map(a=>a.id)),findings=(data?.findings||[]).filter(f=>ids.has(f.audit_id));
 return {audits,findings};
}
export const groupCounts=(rows,value)=>Object.entries(rows.reduce((acc,r)=>{const k=value(r);acc[k]=(acc[k]||0)+1;return acc},Object.create(null)));
export const reviewLabel=r=>r.review?.decision||"Awaiting assessment";
export const matchChoices=(chosen,values)=>!chosen?.length||values.some(v=>chosen.includes(v));
export function auditMatches(row,filters,day){
 return matchChoices(filters.reference,[row.id])&&matchChoices(filters.framework,frameworksOf(row))&&matchChoices(filters.status,[pretty(row.status)])&&(!filters.attention||filters.attention==="overdue"&&overdueAudit(row,day)||filters.attention==="upcoming"&&upcomingAudit(row,day)||filters.attention==="undated"&&!row.planned_end_at);
}
export function observationMatches(row,filters){
 return matchChoices(filters.reference,[row.id])&&matchChoices(filters.authority,[row.authority])&&matchChoices(filters.kind,[row.publication_kind])&&matchChoices(filters.topic,row.tags?.length?row.tags:["Unclassified"])&&matchChoices(filters.review,[reviewLabel(row)])&&matchChoices(filters.change,[pretty(row.change_kind)]);
}
