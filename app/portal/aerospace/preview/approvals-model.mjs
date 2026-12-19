import {aviation} from "./evidence.mjs";
import {matchesFramework} from "./executive-metrics.mjs";
const text=v=>typeof v==="string"?v.trim():"";
const approval=/approv|capabilit|licen[cs]|certificate|authoris|authoriz/i;
export const isApprovalCandidate=d=>{
 const fields=[d.document_number,d.title,d.standard,d.legacy_standard_text,...(d.classifications||[]),d.document_type].filter(Boolean).join(" ").replaceAll("_"," ");
 return aviation.test(fields)&&approval.test(fields);
};
export function evidenceCategory(d){
 const subject=[d.document_number,d.title,d.document_type].filter(Boolean).join(" ");
 if(/capabilit/i.test(subject))return "Capability evidence";
 if(/licen[cs]|authoris|authoriz/i.test(subject))return "Licence / authorisation evidence";
 if(/certificate/i.test(subject))return "Certificate evidence";
 if(/approv/i.test(subject))return "Approval-related evidence";
 return "Other candidate evidence";
}
export const statusLabel=d=>({current:"Current document",draft:"Draft",in_review:"In review",approved:"Approved for release",superseded:"Superseded",withdrawn:"Withdrawn"}[d.status]||"Status not recorded");
export const isHistorical=d=>["superseded","withdrawn"].includes(d.status);
export const isWorking=d=>["draft","in_review","approved"].includes(d.status);
export const validDay=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
export const plusDays=(day,n)=>validDay(day)?new Date(Date.parse(day+"T00:00:00Z")+n*86400000).toISOString().slice(0,10):"";
export function reviewBand(d,today){
 if(d.status!=="current")return "Not current";
 if(!validDay(d.review_date))return "No review date";
 if(!validDay(today))return "Date unavailable";
 if(d.review_date<today)return "Overdue review";
 if(d.review_date===today)return "Due today";
 if(d.review_date<=plusDays(today,30))return "Next 30 days";
 if(d.review_date<=plusDays(today,60))return "31–60 days";
 if(d.review_date<=plusDays(today,90))return "61–90 days";
 return "Later";
}
export const recordedFrameworks=d=>[...new Set([...(d.standardLabels||[]),text(d.legacy_standard_text||d.standard)].filter(Boolean))];
export const frameworkLabel=d=>recordedFrameworks(d).join(" / ")||"Not recorded";
export const ownerLabel=d=>d.ownerName||(d.owner_person_id?"Assigned · name unavailable":"Not assigned");
export const siteLabel=d=>d.applicability==="company"?"Company-wide document":d.sitesKnown===false?"Document site evidence unavailable":d.sites?.length?d.sites.join(" / "):"Document site not recorded";
export function awaitingApproval(d,assignments){
 if(d.status!=="in_review"||!Array.isArray(assignments))return false;
 const verifiers=assignments.filter(r=>r.role==="verifier");
 return verifiers.length>0&&verifiers.every(r=>r.decision==="confirmed"&&r.accepted_at)&&assignments.some(r=>r.role==="approver"&&!r.decision);
}
export function approvalScope(rows,{profile="Integrated",scope="all"}={}){
 return rows.filter(d=>(profile==="Integrated"||recordedFrameworks(d).some(s=>matchesFramework(s,profile)))&&(scope==="all"||scope==="active"&&!isHistorical(d)||scope==="current"&&d.status==="current"||scope==="working"&&isWorking(d)||scope==="historical"&&isHistorical(d)));
}
export function approvalValue(d,key,today){
 if(key==="reference")return d.id;
 if(key==="category")return evidenceCategory(d);
 if(key==="framework")return frameworkLabel(d);
 if(key==="status")return statusLabel(d);
 if(key==="owner")return ownerLabel(d);
 if(key==="site")return siteLabel(d);
 if(key==="timing")return reviewBand(d,today);
 return "";
}
export function matchesApprovalAttention(d,key,today){
 const band=reviewBand(d,today);
 switch(key){
 case "current":return d.status==="current";
 case "overdue":return band==="Overdue review";
 case "upcoming":return ["Due today","Next 30 days"].includes(band);
 case "undated":return band==="No review date";
 case "working":return isWorking(d);
 case "approved":return d.status==="approved";
 case "in_review":return d.status==="in_review";
 case "awaiting":return d.awaitingApproval===true;
 case "ownerGap":return d.status==="current"&&!d.owner_person_id;
 case "historical":return isHistorical(d);
 default:return true;
 }
}
export function approvalMatches(d,filters,today){
 return Object.entries(filters.choices||{}).every(([key,values])=>!values.length||values.includes(approvalValue(d,key,today)))&&
 (!filters.attention||matchesApprovalAttention(d,filters.attention,today))&&
 (!filters.group||approvalValue(d,filters.group.key,today)===filters.group.value);
}
export function approvalGroups(rows,key,today){
 const groups=new Map();for(const d of rows){const v=approvalValue(d,key,today);groups.set(v,(groups.get(v)||0)+1)}
 return [...groups].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
export function approvalStats(rows,today){
 const keys=["current","overdue","upcoming","undated","working","approved","in_review","awaiting","ownerGap","historical"];
 const stats=Object.fromEntries(keys.map(k=>[k,rows.filter(d=>matchesApprovalAttention(d,k,today)).length]));
 const stages=approvalGroups(rows,"status",today);
 return {...stats,total:rows.length,series:new Set(rows.map(d=>d.series_id||d.id)).size,dated:rows.filter(d=>d.status==="current"&&validDay(d.review_date)).length,stages};
}
export const reviewBands=["Overdue review","Due today","Next 30 days","31–60 days","61–90 days","Later","No review date"];
