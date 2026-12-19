import {matchesFramework} from "./executive-metrics.mjs";
export const prettyFinding=value=>String(value||"Not recorded").replaceAll("_"," ").replace(/^./,x=>x.toUpperCase());
const clean=v=>typeof v==="string"?v.trim():"";
const day=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}/.test(v)?v.slice(0,10):"";
export function classification(raw){
 const record=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{};
 const level=String(record.level??record.grade??record.classification??raw??"").trim().match(/^(?:level[ _-]?|l)?([12])$/i)?.[1]||null;
 const framework=clean(record.framework)||null;
 const origin=["Authority-issued","Internal provisional"].includes(record.origin)?record.origin:null;
 return {level,framework,origin,reference:clean(record.reference)||null};
}
export const explicitAviation=c=>Boolean(c?.level&&["EASA Part-145","UK CAA Part-145"].includes(c.framework));
export function selectAviationFindings(findings,auditIds,orgId){
 return findings.filter(f=>auditIds.has(f.audit_id)||(Boolean(orgId)&&f.organization_id===orgId&&(auditIds.has(f.source_audit_id)||explicitAviation(classification(f.aviation_grade)))));
}
export const isOpen=f=>!["closed","withdrawn"].includes(f.status);
export const isClosed=f=>f.status==="closed";
export const verifiedClosure=f=>isClosed(f)&&f.closure_verified===true;
const gradeName={major_nc:"Major NC",minor_nc:"Minor NC",observation:"Observation",ofi:"Opportunity for improvement"};
export function findingClassification(f){
 const g=f.regulatory;
 if(g?.level)return "Level "+g.level+" · "+(g.origin||"Origin unconfirmed");
 return gradeName[f.finding_type]||prettyFinding(f.finding_type);
}
export function findingSource(f){
 if(f.regulatory?.framework)return f.regulatory.framework;
 return f.standards?.length?f.standards.join(" / "):"Framework not recorded";
}
export function findingStatus(f){return prettyFinding(f.status)}
export function caseStage(f){
 if(!f.linked_rca_case_id)return "Not linked";
 if(!f.capa)return "Linked · case unavailable";
 if(f.capa.status==="closed")return "Closed · recorded case status";
 if(f.capa.case_type==="capa")return "CAPA · "+prettyFinding(f.capa.capa_current_stage||f.capa.status);
 const d=f.capa.current_discipline;
 const names=["Initial response","Team","Problem definition","Containment","Root cause","Corrective action","Implementation & effectiveness","Prevention","Closure & learning"];
 return d!==null&&d!==undefined&&Number.isInteger(Number(d))&&Number(d)>=0&&Number(d)<=8?"D"+d+" · "+names[Number(d)]:"Case stage not recorded";
}
export function projectFindings(data){
 if(!data)return [];
 const audits=new Map((data.audits||[]).map(a=>[a.id,a]));
 const cases=new Map((data.findingCapa||[]).map(c=>[c.id,c]));
 return (data.regulatoryFindings||data.findings||[]).map(f=>{
  const audit=audits.get(f.audit_id)||audits.get(f.source_audit_id)||null;
  return {...f,regulatory:f.regulatory||classification(f.aviation_grade),audit,
    standards:[...new Set((audit?.internal_audit_selected_standards||[]).map(s=>s.internal_audit_standard_catalogue?.display_name).filter(Boolean))],
    capa:cases.get(f.linked_rca_case_id)||null};
 });
}
export function findingScope(rows,{profile="Integrated",auditStatuses=[],scope="all"}={}){
 return rows.filter(f=>(profile==="Integrated"||[f.regulatory?.framework,...f.standards].some(s=>matchesFramework(s,profile)))&&
  (!auditStatuses.length||auditStatuses.includes(f.audit?.status||"No linked audit"))&&
  (scope==="all"||scope==="authority"&&f.regulatory?.level&&f.regulatory?.origin==="Authority-issued"||scope==="provisional"&&f.regulatory?.level&&f.regulatory?.origin==="Internal provisional"||scope==="other"&&(!f.regulatory?.level||!f.regulatory?.origin)));
}
const addDays=(d,n)=>{if(!day(d))return "";const t=Date.parse(day(d)+"T00:00:00Z");return Number.isFinite(t)?new Date(t+n*86400000).toISOString().slice(0,10):""};
export function findingAttention(f,key,today){
 const due=day(f.agreed_date),end=addDays(today,7),open=isOpen(f);
 switch(key){
 case "open":return open;
 case "overdue":return open&&Boolean(due&&today&&due<today);
 case "due7":return open&&Boolean(due&&today&&end&&due>=today&&due<=end);
 case "level1":return open&&f.regulatory?.level==="1"&&f.regulatory?.origin==="Authority-issued";
 case "linked":return Boolean(f.linked_rca_case_id);
 case "unlinked":return open&&!f.linked_rca_case_id;
 case "verification":return open&&(f.capa?.status==="effectiveness_review"||f.status==="verification_requested"||f.status==="awaiting_verification"||f.capa?.case_type!=="capa"&&Number(f.capa?.current_discipline)===6);
 case "unverified":return isClosed(f)&&!verifiedClosure(f);
 case "undated":return open&&!due;
 case "verified":return verifiedClosure(f);
 case "closed":return isClosed(f);
 case "my":return f.mine===true;
 default:return true;
 }
}
export function findingValue(f,key){
 if(key==="reference")return f.id;
 if(key==="source")return findingSource(f);
 if(key==="grade")return findingClassification(f);
 if(key==="status")return findingStatus(f);
 if(key==="auditStatus")return f.audit?.status||"No linked audit";
 if(key==="stage")return caseStage(f);
 if(key==="owner")return f.responsible_owner_name||"Not recorded";
 return "";
}
export function matchFinding(f,filters,today){
 return Object.entries(filters.choices||{}).every(([key,values])=>!values.length||values.includes(findingValue(f,key)))&&
 (!filters.attention||findingAttention(f,filters.attention,today))&&
 (!filters.group||findingValue(f,filters.group.key)===filters.group.value)&&
 (!filters.month||day(f[filters.month.key]).startsWith(filters.month.value));
}
export function groupFindings(rows,key){const entries=new Map();for(const f of rows){const v=findingValue(f,key);entries.set(v,(entries.get(v)||0)+1)}return [...entries].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))}
export function findingStats(rows,today){
 const keys=["open","overdue","due7","level1","linked","unlinked","verification","unverified","undated","verified","closed","my"];
 return {total:rows.length,...Object.fromEntries(keys.map(k=>[k,rows.filter(f=>findingAttention(f,k,today)).length])),linkedOpen:rows.filter(f=>isOpen(f)&&f.linked_rca_case_id).length,stages:groupFindings(rows,"status")};
}
export function findingTrend(rows,today){
 const end=new Date(today+"T00:00:00Z");if(!Number.isFinite(+end))return [];
 return Array.from({length:6},(_,i)=>{const month=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()-5+i,1)).toISOString().slice(0,7);
 return {month,raised:rows.filter(f=>day(f.created_at).startsWith(month)).length,closed:rows.filter(f=>isClosed(f)&&day(f.closed_at).startsWith(month)).length}});
}
export function evaluatedActions(rows,actions){
 if(!Array.isArray(actions))return null;
 const linked=new Set(rows.map(f=>f.linked_rca_case_id).filter(Boolean));
 const checked=actions.filter(a=>linked.has(a.case_id)&&a.selection_status!=="rejected"&&a.verified_at&&["effective","ineffective","partially_effective","not_effective"].includes(a.effectiveness_result));
 return {total:checked.length,effective:checked.filter(a=>a.effectiveness_result==="effective").length};
}
