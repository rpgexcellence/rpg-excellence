// RPG exposition starter baseline — clause-level summaries, not regulatory text.
// Each baseline is authority-specific. Change the identifier whenever the source
// or mapping changes; previously recorded assessments then require reassessment.
const moe=[
 ["a1","145.A.70(a)(1)","Accountable manager commitment and required countersignature","1.1"],
 ["a2","145.A.70(a)(2)","Safety policy and objectives","1.2"],
 ["a3","145.A.70(a)(3)","Nominated management personnel","1.3"],
 ["a4","145.A.70(a)(4)","Management duties and authority liaison","1.4"],
 ["a5","145.A.70(a)(5)","Accountability and reporting structure","1.5"],
 ["a6","145.A.70(a)(6)","Certifying staff and relevant support/review staff; scope of authorisation","1.6"],
 ["a7","145.A.70(a)(7)","Workforce and resource planning arrangements","1.7"],
 ["a8","145.A.70(a)(8)","Facilities at approved locations","1.8"],
 ["a9","145.A.70(a)(9)","Maintenance scope within approval terms","1.9"],
 ["a10","145.A.70(a)(10)","Changes not requiring prior approval and notification procedure","1.11"],
 ["a11","145.A.70(a)(11)","Exposition amendment control","1.10 / 1.11"],
 ["a12","145.A.70(a)(12)","Procedures demonstrating Part-145 implementation","Parts 2, L2 and 3, as applicable"],
 ["a13","145.A.70(a)(13)","Regular operator customers and associated procedures","4.1 / 4.2",true],
 ["a14","145.A.70(a)(14)","Subcontracted organisations, when used","5.2",true],
 ["a15","145.A.70(a)(15)","Approved locations and applicable line stations","1.8 / 5.3"],
 ["a16","145.A.70(a)(16)","Contracted organisations list","5.4",true],
 ["a17","145.A.70(a)(17)","Approved alternative means of compliance list","5.5",true],
 ["b","145.A.70(b)","Initial competent authority approval and continuing currency","1.10 / 1.11"],
 ["c","145.A.70(c)","Amendments assessed against approved change process and prior approval rules","1.10 / 1.11"],
 ["amc-staff","AMC1 145.A.70","Task-relevant staff familiarity, controlled dissemination and linked records","0.4 / 1.11"],
 ["amc-pages","AMC1 145.A.70(a)","Controlled chapter index, revision history and effective pages","Part 0"],
];
const poe=[
 ["a1","21.A.143(a)(1)","Accountable manager commitment and applicable AMC countersignature","Management commitment"],
 ["a2","21.A.143(a)(2)","Managers accepted by the competent authority","Management personnel"],
 ["a3","21.A.143(a)(3)","Management responsibilities and authority liaison","Responsibilities"],
 ["a4","21.A.143(a)(4)","Management accountability structure","Organisation chart"],
 ["a5","21.A.143(a)(5)","Certifying staff list","Personnel authorisations"],
 ["a6","21.A.143(a)(6)","Workforce resources","Resource planning"],
 ["a7","21.A.143(a)(7)","Facilities at approved certificate addresses","Facilities"],
 ["a8","21.A.143(a)(8)","Production scope within approval terms","Scope of work"],
 ["a9","21.A.143(a)(9)","Procedure for notifying organisational changes","Change management"],
 ["a10","21.A.143(a)(10)","POE amendment procedure","Document change control"],
 ["a11","21.A.143(a)(11)","Production management system, policies and procedures","Production management system"],
 ["a12","21.A.143(a)(12)","External parties under 21.A.139(d)(1)","External parties / suppliers",true],
 ["a13","21.A.143(a)(13)","Flight-test manual and arrangements where flight testing is conducted","Flight test operations manual",true],
 ["b","21.A.143(b)","Initial competent authority approval","Initial approval"],
 ["c","21.A.143(c)","Maintain currency and submit amendments to competent authority","Amendment and notification"],
 ["amc-staff","AMC1 21.A.143(a)(1)","Staff familiarity and safety policy/objectives","Distribution / safety policy"],
 ["gm-xref","GM1 21.A.143","Clear cross-references and significant-change approval assessment","Controlled references / change assessment"],
];
const partISMOE=["part-is","145.A.200A / IS.I.OR.250","Information security management arrangements and controlled ISMM or MOE references","Part 3A / linked ISMM (foreign MOE guidance)",true];
const partISPOE=["part-is","21.A.139A / IS.D.OR.250","Information security management arrangements and controlled ISMM or POE references","Information security management / linked ISMM",true];
const source={
 ukMoe:{id:"uk-moe-2026-10-cap2375-v4-r1",reg:"UK 1321/2014, Oct 2026, 145.A.70",guidance:"CAA CAP2375, Issue 04, Mar 2026",url:"https://www.caa.co.uk/data-and-publications/publications/documents/content/cap2375/"},
 euMoe:{id:"easa-moe-2025-09-ug010-r1",reg:"EU 1321/2014, EASA Easy Access Rules, Sep 2025, 145.A.70",guidance:"EASA UG.CAO.00024-010, 27 Aug 2025 (foreign Part-145; applicable from 22 Feb 2026)",url:"https://www.easa.europa.eu/en/domains/aircraft-products/continuing-airworthiness-organisations/foreign-part-145-organisations"},
 ukPoe:{id:"uk-poe-2026-06-cap2967-v3-r1",reg:"UK 748/2012, Jun 2026, 21.A.143",guidance:"CAA CAP2967, Issue 03, Mar 2026",url:"https://www.caa.co.uk/data-and-publications/publications/documents/content/cap2967/"},
 euPoe:{id:"easa-poe-2024-07-amc-r1",reg:"EU 748/2012, EASA Easy Access Rules, Jul 2024, 21.A.143",guidance:"AMC/GM to 21.A.143; Part-IS applicability from 16 Oct 2025",url:"https://www.easa.europa.eu/en/document-library/easy-access-rules/online-publications/easy-access-rules-initial-airworthiness-and?kw=307&page=0"}
};
const make=(authority,kind,meta,rows)=>({...meta,authority,kind,rows:rows.map(([id,clause,topic,section,conditional=false])=>({id,clause,topic,section,conditional}))});
export const LEGACY_BASELINES={
 "UK CAA|MOE":make("UK CAA","MOE",source.ukMoe,moe.map(row=>row[0]==="a3"||row[0]==="a4"||row[0]==="a5"?[...row.slice(0,2),row[2]+" (UK 145.A.30(b)(1)–(3), as applicable)",...row.slice(3)]:row)),
 "EASA|MOE":make("EASA","MOE",source.euMoe,[...moe.map(row=>row[0]==="a3"||row[0]==="a4"||row[0]==="a5"?[...row.slice(0,2),row[2]+" (EU 145.A.30(b), (c), (ca), as applicable)",...row.slice(3)]:row),partISMOE]),
 "UK CAA|POE":make("UK CAA","POE",source.ukPoe,poe.map(row=>row[0]==="a3"||row[0]==="a4"?[...row.slice(0,2),row[2]+" (UK 21.A.145(c)(4) also applies)",...row.slice(3)]:row)),
 "EASA|POE":make("EASA","POE",source.euPoe,[...poe,partISPOE]),
};
// Additive, versioned review rows. These are scoped prompts, not an exhaustive legal determination.
const ftom=[
 ["ft1","(i)","Flight-test process and permit-to-fly interface"],
 ["ft2","(ii)","Crew composition, competence, currency and flight-time policy"],
 ["ft3","(iii)","Non-crew carriage and flight-test training"],
 ["ft4","(iv)","Flight-test safety risk policy and method"],
 ["ft5","(v)","Identification of test instruments and equipment"],
 ["ft6","(vi)","Required test documents and configuration records"]
].map(([id,sub,topic])=>[id,"21.A.143(a)(13)"+sub,topic,"Flight-test manual / controlled supporting procedure",true]);
const compliance=[
 ["cm-plan","145.A.200(a)(6) / AMC1, AMC2, AMC3, AMC4","Independent audit programme, audit coverage and methods","3.8.1"],
 ["cm-product","145.A.200(a)(6) / AMC1","Product sampling, audits and inspections","3.8.2"],
 ["cm-corrective","145.A.200(a)(6) / AMC4; 145.A.95","Findings, corrective action, escalation and effectiveness","3.8.3"]
];
const isTopics=[
 ["200","ISMS governance, scope and applicability"],["205","Information security risk assessment"],["210","Information security risk treatment"],
 ["215","Internal reporting"],["220","Security event detection, response and recovery"],["225","Response to competent authority findings"],
 ["230","External reporting"],["235","Contracted security activities"],["240","Personnel requirements"],["245","Controlled records"],
 ["250","ISMS manual and controlled references"],["255","ISMS changes"],["260","Continual improvement"]
];
const detailRows=(b)=>{
 const rows=b.kind==="MOE"?[...compliance,["supplements","Applicable bilateral / authority supplements","Assess bilateral privileges, supplement requirements and accepted references","1.9 / 1.11 / supporting supplements",true]]:[...ftom,["prod-monitor","21.A.139(e) / AMC1 21.A.139(e)","Independent monitoring, impartiality, reporting and corrective action","Production management system / independent monitoring"]];
 if(b.authority==="EASA"){
  const prefix=b.kind==="MOE"?"IS.I.OR.":"IS.D.OR.";
  rows.push(...isTopics.map(([n,topic])=>["is-"+n,prefix+n,topic,b.kind==="MOE"?"Part 3A / linked ISMM":"Information security / linked ISMM",n!=="200"]));
 }
 rows.push(["support-docs","Controlled supporting documents / exposition guidance","Check actual documents, versions, summaries, authority acceptance where required and accessibility","0.4 / amendment control / supporting records"]);
 rows.push(["scope-review","Detailed applicability and source currency review","Reference a complete organisation-specific clause, AMC/GM and supplementary requirements checklist verified against current authority sources","Independent compliance review"]);
 return rows.map(([id,clause,topic,section,conditional=false])=>({id,clause,topic,section,conditional}));
};
export const BASELINES=Object.fromEntries(Object.entries(LEGACY_BASELINES).map(([key,b])=>[key,{...b,id:b.id.replace(/-r1$/,"-r2"),rows:[...b.rows,...detailRows(b)]}]));
export function baselineFor(authority,kind,{legacy=false}={}){return (legacy?LEGACY_BASELINES:BASELINES)[authority+"|"+kind]||null}
export const REVIEW_STATES=["unreviewed","gap","mapped","not_applicable"];
export const STATE_LABELS={unreviewed:"Not assessed",gap:"Gap identified",mapped:"Evidence mapped",not_applicable:"Not applicable"};
const clean=(value,max)=>typeof value==="string"?value.trim().slice(0,max):"";
export function readMatrix(input,baseline){
 if(!baseline)throw Error("Select an authority and manual type");
 if(input.matrixBaseline!==baseline.id)throw Error("Regulatory baseline changed; refresh");
 const rows={};
 for(const req of baseline.rows){
  const prefix="matrix:"+req.id+":";
  const status=input[prefix+"status"]||"unreviewed";
  if(!REVIEW_STATES.includes(status))throw Error("Invalid assessment status: "+req.clause);
  const section=clean(input[prefix+"section"],300),evidence=clean(input[prefix+"evidence"],600),rationale=clean(input[prefix+"rationale"],600);
  if(status==="mapped"&&(!section||!evidence))throw Error(req.clause+": enter manual section and evidence reference");
  if(status==="not_applicable"&&(!req.conditional||!rationale||!evidence))throw Error(req.clause+": non-applicability requires an eligible requirement, objective evidence and rationale");
  if(status==="gap"&&!rationale)throw Error(req.clause+": describe the gap or required action");
  rows[req.id]={status,section,evidence,rationale};
 }
 return {baseline:baseline.id,rows};
}
export function getMatrix(baseline,check){
 if(!baseline||!check?.match||check.authority!==baseline.authority||check.evidence?.matrix?.baseline!==baseline.id)return {};
 return check.evidence.matrix.rows||{};
}
export function coverage(baseline,rows={}){
 const counts={unreviewed:0,gap:0,mapped:0,not_applicable:0,total:baseline?.rows.length||0};
 for(const req of baseline?.rows||[]){
  const r=rows[req.id];let state=r?.status;
  if(state==="mapped"&&(!clean(r.section,300)||!clean(r.evidence,600)))state="unreviewed";
  if(state==="not_applicable"&&(!req.conditional||!clean(r.rationale,600)||!clean(r.evidence,600)))state="unreviewed";
  if(state==="gap"&&!clean(r.rationale,600))state="unreviewed";
  // A parent applicability decision cannot contradict its detailed FTOM rows.
  if(/^ft[1-6]$/.test(req.id)){
   if(rows.a13?.status==="not_applicable"&&state==="mapped")state="unreviewed";
   if(rows.a13?.status==="mapped"&&["ft1","ft4","ft5","ft6"].includes(req.id)&&state==="not_applicable")state="unreviewed";
  }
  counts[REVIEW_STATES.includes(state)?state:"unreviewed"]++;
 }
 return counts;
}

// Protect spreadsheet consumers against formula injection, including values
// beginning with whitespace/control characters followed by a formula prefix.
const csvCell=value=>{
 let s=String(value??"");
 if(/^[\s\uFEFF]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
};
export function matrixCsv(baseline,record,check){
 if(!baseline)throw Error("Authority required");
 const rows=getMatrix(baseline,check);
 const header=["Document","Revision","Authority","Baseline","Requirement","Topic","Suggested section","Status","Manual / DMS section","Evidence reference","Gap / applicability rationale","Assessment recorded UTC"];
 return [header,...baseline.rows.map(req=>{
 const r=rows[req.id]||{};
 return [record.document_number,record.revision,baseline.authority,baseline.id,req.clause,req.topic,req.section,STATE_LABELS[r.status]||STATE_LABELS.unreviewed,r.section,r.evidence,r.rationale,Object.keys(rows).length?check.checked_at:""];
 })].map(row=>row.map(csvCell).join(",")).join("\r\n");
}

// pilotContext intentionally selects only id/name on its owner-filtered query.
// Verify the separately resolved DMS context and its actual owner field.
export function isExpositionOwnerContext(org,user,ctx){
 return !!(user?.id&&org?.id&&ctx?.organization?.id===org.id&&ctx?.user?.id===user.id&&ctx.organization.owner_id===user.id);
}
