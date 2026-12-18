export const sources = [
  ["assessments","assessments","standard","standard","status",null,"Assessments"],
  ["health","hs_risk_assessments","assessment_reference","title","status","review_date","Risk reviews"],
  ["evidence","company_documents","document_number","title","status","review_date","Document reviews"],
  ["incidents","incident_reports","reference","title","status","regulatory_due_at","Regulatory notifications"],
  ["assets","organization_assets","asset_reference","asset_name","operational_status","next_maintenance_date","Asset maintenance"],
  ["health","hs_moc_changes","moc_reference","title","status","target_date","Change targets"]
];
export const scope = {0:[0,2],1:[1,3],3:[2],4:[2],5:[3],6:[4,2],8:[5]};
export const aviation = /\b(?:aviation|aircraft|aerospace|airworthiness|avionics|defen[cs]e|easa|faa|uk caa|maa|daos|maos|aqap\d*|moe|poe|as[ -]?91(?:00|10|20)[a-z]?|part[ -]?(?:145|21[gj]?|is))\b/i;
export function selectEvidence(rows,index,workspace) {
  const [, ,ref,title,status,date]=sources[index];
  return rows.flatMap(r=>{
    const tags=[r[ref],r[title],r.standard,r.regulatory_authority,r.asset_type,r.asset_categories].join(" ").replaceAll("_"," ");
    const checkpoint=index===3&&r.intake_details?.aviation;
    if(!checkpoint&&!(index===3&&r.intake_details?.reported_aviation)&&!aviation.test(tags))return [];
    if(workspace===3&&!/\b(moe|poe|doa|exposition|handbook)\b/i.test(tags))return [];
    if(workspace===4&&!/approv|capabilit|licen[cs]|certificate|authoris|authoriz/i.test(tags))return [];
    if(workspace===6&&index===2&&r.document_type!=="Drawing"&&!/drawing|product|conform|release|traceab|airworth|inspection|configuration/i.test(tags))return [];
    if(checkpoint&&!r.regulatory_due_at&&!checkpoint.sent&&checkpoint.decision!=="Assessed as not reportable"&&!r.regulatory_reported_at&&r.regulatory_decision!=="not_required"){
      r={...r,regulatory_due_at:checkpoint.due};
    }
    const complete= /^(closed|cancelled|archived|obsolete|withdrawn|superseded|retired|completed)$/i.test(r[status]) ||
      (index===3 && (r.regulatory_reported_at || r.closed_at));
    return [{key:index+"-"+r.id,source:index,reference:r[ref],title:title===ref?"":r[title],status:r[status],
      due:!complete&&date&&r[date]?deadline(r[date],index===3):null}];
  });
}
function deadline(value,timed){
  const raw=String(value);
  if(timed && /T/.test(raw) && Number.isFinite(Date.parse(raw)))return new Date(raw).toISOString();
  return raw.slice(0,10);
}
export function bucket(date,today,asOf){
  if(date?.includes("T")){
    if(asOf!=null && Date.parse(date)<=asOf)return "Overdue";
    date=date.slice(0,10);
  }
  if(!date)return "Undated";
  if(date<today)return "Overdue";
  if(date===today)return "Today";
  return Date.parse(date)-Date.parse(today)<=30*86400000?"Next 30 days":"Later";
}
