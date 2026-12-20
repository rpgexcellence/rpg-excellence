import {baselineFor} from "./exposition-matrix.mjs";
import {readCover,coverValidated,emptyCover} from "./exposition-cover-model.mjs";

// Original, concise drafting prompts aligned to the top-level guidance headings.
// The EASA POE outline is an RPG suggested structure, not a prescribed EASA format.
const group=(prefix,titles,conditional=[])=>titles.map((title,i)=>({id:prefix+"."+ (i+1),title,conditional:conditional.includes(i+1)}));
const intro=[{id:"0.3",title:"Issue and amendment record"},{id:"0.4",title:"Controlled distribution"}];
const abbreviations={id:"0.5",title:"Definitions and abbreviations"};
const general=group("1",["Accountable manager commitment","Safety policy and targets","Management postholders","Responsibilities and authority interfaces","Organisation and reporting structure","Certifying and relevant support / review staff","Workforce planning","Approved facilities and locations","Approved maintenance scope","Changes requiring prior approval","Changes outside prior approval scope","Alternative means of compliance"],[12]);
const maintenance=group("2",["Supplier and subcontractor oversight","Incoming components, materials and eligibility","Stores, identification and issue to maintenance","Tool and equipment acceptance","Calibration and measurement control","Use of tools and alternative equipment","Working conditions and facilities","Maintenance data and amendments","Repair work control","Scheduled maintenance","Airworthiness directives","Modification work","Work packages and completion records","Technical records","Defect rectification","Return to service","Customer maintenance records","Occurrence reporting","Defective parts returned to stores","Defective parts sent to contractors","Electronic maintenance records","Staffing and workload planning","Critical tasks and error capture","Special procedure references","Prevention and correction of maintenance errors","Shift and task handover","Incorrect or ambiguous maintenance data","Maintenance activity planning","Airworthiness reviews","Fabrication of parts","Component work within aircraft or engine privileges","Maintenance away from approved locations","Line versus base maintenance classification"],[19,20,24,29,30,31,32,33]);
const line=group("L2",["Line maintenance tooling, components and equipment","Aircraft servicing and de-icing","Line defects and repeated defects","Technical log completion","Pooled and loaned parts","Removed defective parts","Critical tasks at line stations"],[1,2,3,4,5,6,7]);
const management=group("3",["Safety hazard identification and risk management","Internal reporting and investigations","Safety actions","Safety performance measures","Management of change","Safety and human factors training","Immediate safety action and emergency coordination","Independent compliance monitoring","Certifying and support staff training and authorisation","Certifying and support staff records","Airworthiness review staff competence and records","Monitoring and safety management personnel","Inspection staff qualifications","Mechanic competence and records","Deviation from maintenance instructions","Procedure deviations and concessions","Special-process personnel competence","External working teams","Staff competency assessment","On-the-job training","Licence recommendation procedure","Management system records"],[11,15,16,17,18,20,21]);
const customers=group("4",["Regular operator customers","Customer interfaces and records"],[1,2]);
const supporting=group("5",["Sample forms and records","Subcontracted organisations","Line maintenance stations","Contracted organisations","Approved alternative means list"],[2,3,4,5]);
const is=group("3A",["Information security risk assessment","Information security risk treatment","Internal information security reporting","Security incident detection, response and recovery","External information security reporting","Contracted security activities","Security personnel competence and trustworthiness","Security records","Security improvement","Protection of information received from others"],[1,2,3,4,5,6,7,8,9,10]);
const ukPoeGeneral=group("1",["Accountable manager commitment","Safety policy and targets","Management personnel","Responsibilities and regulator interfaces","Organisation and reporting lines","Certifying personnel","Workforce resources","Approved facilities","Production scope and significant changes","Exposition amendment and related documents","Production management system overview","Outside parties","Permit to fly arrangements"],[12,13]);
const ukPoeProduction=group("2",["Airworthiness coordination and design-production interface","Incoming items and equipment inspection","Stores controls","Identification and traceability","Tooling, jigs and test equipment","Production process control","Inspection and testing","Nonconforming items","Production and electronic records","Handling, storage and packing","Off-site work","Technical records","Critical parts","Release and conformity documentation","Occurrence reporting"],[11,13]);
const ukPoeManagement=[{id:"3.1",title:"Management system document control"},{id:"3.2",title:"Safety and compliance assurance"},...group("3.2.1",["Safety management documentation","Emergency response coordination","Safety actions","Safety risk assessment and treatment","Internal safety reporting and investigation","Safety performance","Management of change","Safety promotion"]),{id:"3.2.2",title:"System audits"},{id:"3.2.3",title:"Process and product audits"},{id:"3.2.4",title:"Corrective actions"},{id:"3.2.5",title:"Management system review"},{id:"3.3",title:"Supplier evaluation and control"},{id:"3.4",title:"Competency, qualifications and authorisations"}];
const ukPoeDocs=[{id:"4.0",title:"Approval certificate"},...group("4",["Form 1 specimen","Part 21 compliance checklist","NDT written practice","Flight operations manual","Sample documents","Significant subcontractors","Outside parties","Design-production arrangements"],[1,3,4,6,7,8])];
const euPoeGeneral=group("1",["Accountable manager commitment and senior management endorsement","Accepted managers","Duties, authority and responsibility","Organisation chart and accountability","Certifying staff","Workforce and resource planning","Approved facilities","Production scope and terms","Notification of organisation changes","POE amendment control","Production management system","Outside parties","Flight test operations manual"],[12,13]);
const euPoeSystem=group("2",["Safety policy, objectives and accountability","Safety hazards, risks and reporting","Safety performance, training and emergency arrangements","Independent monitoring and corrective action","Control of design and production interfaces","Supplier and subcontractor controls","Production processes and traceability","Conformity inspection and release","Nonconformance and occurrence reporting","Personnel competence and authorisations","Records and controlled documentation","Management of change"]);
const euPoeIS=group("3",["Information security management and applicability","Information security risks and treatment","Information security reporting, incident response and recovery","Security records, competence and improvement"],[1,2,3,4]);
const euPoeDocs=group("4",["Approval terms and supporting records","Release and conformity forms","External party register and design arrangements","Sample procedures and records"],[2,3]);
const moeMap={a1:["1.1"],a2:["1.2"],a3:["1.3"],a4:["1.4"],a5:["1.5"],a6:["1.6","3.9","3.10"],a7:["1.7","2.22"],a8:["1.8"],a9:["1.9"],a10:["1.11"],a11:["1.10","1.11"],a12:["2.","L2.","3."],a13:["4.1","4.2"],a14:["5.2","2.1"],a15:["1.8","5.3"],a16:["5.4"],a17:["1.12","5.5"],b:["1.10","1.11"],c:["1.10","1.11","3.5"],"amc-staff":["0.4","1.11"],"amc-pages":["0.3"],"part-is":["3A.","1.2","1.1"]};
const ukPoeMap={a1:["1.1"],a2:["1.3"],a3:["1.4"],a4:["1.5"],a5:["1.6"],a6:["1.7"],a7:["1.8"],a8:["1.9"],a9:["1.9","3.2.1.7"],a10:["1.10","3.1"],a11:["1.11","2.","3."],a12:["1.12","4.7"],a13:["1.13","4.4"],b:["1.10","4.0"],c:["1.10","3.1"],"amc-staff":["0.4","1.2"],"gm-xref":["1.10","3.1"]};
const euPoeMap=Object.fromEntries(Array.from({length:13},(_,i)=>["a"+(i+1),["1."+(i+1)]]));
Object.assign(euPoeMap,{a11:["1.11","2."],b:["1.10","4.1"],c:["1.9","1.10","2.12"],"amc-staff":["0.4","1.1","2.1"],"gm-xref":["1.9","1.10"],"part-is":["3."]});
const enriched=(base,chapters,map,extra={})=>({...base,...extra,templateId:base.id+"-author-v1",chapters:chapters.map(c=>({...c,conditional:!!c.conditional,clauses:base.rows.filter(r=>(map[r.id]||[]).some(k=>k.endsWith(".")?c.id.startsWith(k):c.id===k)).map(r=>r.clause)}))});
const euGeneral=general.map(c=>c.id==="1.2"?{...c,title:"Safety and information security policies and targets"}:c);
export const LEGACY_TEMPLATES={
 "UK CAA|MOE":enriched(baselineFor("UK CAA","MOE",{legacy:true}),[...intro,...general,...maintenance,{id:"2.34",title:"Critical parts handling, storage, maintenance and removal",conditional:true},...line,...management,...customers,...supporting],moeMap,{outline:"CAP2375 issue 04 – top-level outline"}),
 "EASA|MOE":enriched(baselineFor("EASA","MOE",{legacy:true}),[...intro,abbreviations,...euGeneral,...maintenance,...line,...management,...is,...customers,...supporting],moeMap,{outline:"UG.CAO.00024-010 – foreign Part-145 top-level outline; supplementary bilateral sections must be assessed separately"}),
 "UK CAA|POE":enriched(baselineFor("UK CAA","POE",{legacy:true}),[...intro,abbreviations,{id:"0.6",title:"Organisation introduction"},...ukPoeGeneral,...ukPoeProduction,...ukPoeManagement,...ukPoeDocs],ukPoeMap,{outline:"CAP2967 issue 03 – top-level outline with selected safety subtopics"}),
 "EASA|POE":enriched(baselineFor("EASA","POE",{legacy:true}),[...intro,abbreviations,...euPoeGeneral,...euPoeSystem,...euPoeIS,...euPoeDocs],euPoeMap,{outline:"RPG suggested structure mapped to EU 21.A.143 and applicable Part-IS; not a prescribed EASA chapter numbering"})
};
function currentTemplate(previous){
 const b=baselineFor(previous.authority,previous.kind);
 const moe=previous.kind==="MOE",uk=previous.authority==="UK CAA";
 const chapters=previous.chapters.map(c=>({...c,clauses:[...c.clauses]}));
 const prefix=uk?"4.4":"1.13";
 const extra=moe?[
  {id:"3.8.1",title:"Audit programme and audit procedures",after:"3.8",row:"cm-plan"},
  {id:"3.8.2",title:"Product audits and inspections",after:"3.8.1",row:"cm-product"},
  {id:"3.8.3",title:"Findings and corrective action",after:"3.8.2",row:"cm-corrective"}
 ]:b.rows.filter(r=>/^ft[1-6]$/.test(r.id)).map((r,i)=>({id:prefix+"."+(i+1),title:r.topic,after:i?prefix+"."+i:prefix,row:r.id,conditional:true}));
 for(const c of extra){const i=chapters.findIndex(x=>x.id===c.after);chapters.splice(i+1,0,{id:c.id,title:c.title,conditional:!!c.conditional,clauses:[b.rows.find(r=>r.id===c.row).clause]})}
 const link=(id,rows)=>{const c=chapters.find(x=>x.id===id);if(c)c.clauses=[...new Set([...c.clauses,...rows.map(r=>r.clause)])]};
 if(!moe)link(uk?"3.2.2":"2.4",b.rows.filter(r=>r.id==="prod-monitor"));
 if(!uk){
  const targets=moe?{"200":"1.2","205":"3A.1","210":"3A.2","215":"3A.3","220":"3A.4","225":"3.8.1","230":"3A.5","235":"3A.6","240":"3A.7","245":"3A.8","250":"3A.9","255":"1.10","260":"3A.9"}:{"200":"3.1","205":"3.2","210":"3.2","215":"3.3","220":"3.3","225":"2.4","230":"3.3","235":"3.4","240":"3.4","245":"3.4","250":"3.1","255":"2.12","260":"3.4"};
  for(const [n,id] of Object.entries(targets))link(id,b.rows.filter(r=>r.id==="is-"+n));
 }
 link("0.4",b.rows.filter(r=>r.id==="support-docs"));
 link(moe?"1.11":uk?"1.10":"1.10",b.rows.filter(r=>r.id==="scope-review"||r.id==="supplements"));
 return {...previous,...b,templateId:b.id+"-author-v2",chapters};
}
export const TEMPLATES=Object.fromEntries(Object.entries(LEGACY_TEMPLATES).map(([key,t])=>[key,currentTemplate(t)]));
export function templateFor(authority,kind,templateId){
 const key=authority+"|"+kind,current=TEMPLATES[key],old=LEGACY_TEMPLATES[key];
 return !templateId?current||null:current?.templateId===templateId?current:old?.templateId===templateId?old:null;
}
export function upgradeDraft(input){
 const current=templateFor(input.authority,input.kind),old=templateFor(input.authority,input.kind,input.templateId);
 if(!current||!old||current===old)throw Error("Only a supported historical template can be upgraded.");
 return {...input,templateId:current.templateId,cover:emptyCover(),validationComplete:false,change:"Upgrade to current regulatory template; revalidate all chapters and identity.",chapters:Object.fromEntries(Object.entries(input.chapters||{}).map(([id,c])=>[id,{...c,customerValidated:false}]))};
}
export function canUpgradeTemplate(previous,current){
 return !!(previous&&current&&previous.authority===current.authority&&previous.kind===current.kind&&previous.template_id===templateFor(previous.authority,previous.kind,previous.template_id)?.templateId&&previous.template_id!==current.templateId&&current.templateId===templateFor(current.authority,current.kind)?.templateId);
}
export function emptyChapter(){return {body:"",references:"",proposedNA:false,rationale:"",customerValidated:false}}
const plain=v=>v&&typeof v==="object"&&!Array.isArray(v);
const txt=(x,max,label,required=false)=>{
 if(x==null)x="";
 if(typeof x!=="string"||x.length>max)throw Error(label+" is invalid or exceeds "+max+" characters.");
 if(x.includes("\u0000"))throw Error(label+" contains invalid characters.");
 const s=x.trim();if(required&&!s)throw Error(label+" is required.");return s;
};
export function validUuid(x){return typeof x==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x)}
export function readDraft(input){
 if(!plain(input))throw Error("Invalid draft.");
 const template=templateFor(input.authority,input.kind);
 if(!template||input.templateId!==template.templateId)throw Error("Unknown or outdated chapter template. Reload the authoring workspace.");
 const cover=readCover(input.cover);
 const fields={title:txt(input.title,160,"Manual title",true),number:txt(input.number,60,"Document number",true),issue:txt(input.issue,20,"Issue",true),revision:txt(input.revision,20,"Revision",true),change:txt(input.change,500,"Snapshot change summary",true)};
 if(input.linkedDoc&&!validUuid(input.linkedDoc))throw Error("Invalid DMS reference.");
 const authorities=input.requiredAuthorities??[template.authority];
 if(!Array.isArray(authorities)||!authorities.includes(template.authority)||authorities.length!==new Set(authorities).size||authorities.some(a=>!["UK CAA","EASA"].includes(a)))throw Error("Select the applicable authority or both authorities.");
 const requiredAuthorities=["UK CAA","EASA"].filter(a=>authorities.includes(a));
 const incoming=plain(input.chapters)?input.chapters:{},chapters={};
 for(const c of template.chapters){
  const raw=Object.hasOwn(incoming,c.id)?incoming[c.id]:emptyChapter();
  if(!plain(raw))throw Error("Invalid chapter "+c.id);
  const body=txt(raw.body,12000,"Chapter "+c.id+" text"),references=txt(raw.references,1500,"Chapter "+c.id+" references"),rationale=txt(raw.rationale,1500,"Chapter "+c.id+" applicability rationale"),proposedNA=raw.proposedNA===true;
  if(proposedNA&&(!c.conditional||!rationale))throw Error("Chapter "+c.id+": proposed N/A requires an eligible topic and reason.");
  if(proposedNA&&body)throw Error("Chapter "+c.id+": remove the procedure text or clear proposed N/A.");
  const customerValidated=raw.customerValidated===true;
  if(customerValidated&&(!references||!(body||proposedNA&&rationale)))throw Error("Chapter "+c.id+": validation requires objective evidence and a drafted procedure or documented N/A rationale.");
  if(body||references||proposedNA||rationale||customerValidated)chapters[c.id]={body,references,proposedNA,rationale,customerValidated};
 }
 const result={...fields,kind:template.kind,authority:template.authority,templateId:template.templateId,linkedDoc:input.linkedDoc||null,requiredAuthorities,chapters,cover,validationComplete:coverValidated(cover)&&validationProgress(template,chapters).outstanding===0};
 if(new TextEncoder().encode(JSON.stringify(result)).length>300000)throw Error("Draft exceeds 300 KB. Use controlled DMS references for lengthy supporting procedures.");
 return result;
}
export function chapterState(chapter){
 return chapter?.proposedNA&&chapter.rationale?"proposed-na":chapter?.body?.trim()?"drafted":"unwritten";
}
export function draftProgress(template,chapters={}){
 const result={total:template?.chapters.length||0,drafted:0,proposedNA:0,unwritten:0};
 for(const c of template?.chapters||[]){const state=chapterState(chapters[c.id]);result[state==="proposed-na"?"proposedNA":state]++}
 return result;
}
export function chapterValidated(chapter){
 return chapter?.customerValidated===true&&!!chapter.references?.trim()&&(chapterState(chapter)!=="unwritten");
}
export function validationProgress(template,chapters={}){
 const total=template?.chapters.length||0;
 const validated=(template?.chapters||[]).filter(c=>chapterValidated(chapters[c.id])).length;
 return {total,validated,outstanding:total-validated};
}
export function nextSnapshotVersion(latest,expected){
 if(!Number.isSafeInteger(expected)||expected<0||expected>99999)throw Error("Invalid snapshot version.");
 if((latest?.snapshot_no||0)!==expected)throw Error("This draft has changed. Reopen the latest snapshot before saving.");
 return expected+1;
}
export function documentKind(d){
 const str=(d?.document_number||"")+" "+(d?.title||"");
 return /\b(MOE|maintenance orga[ns]isation exposition|maintenance organization exposition)\b/i.test(str)?"MOE":/\b(POE|production orga[ns]isation exposition|production organization exposition)\b/i.test(str)?"POE":"";
}
export function canLinkDraftDocument(doc,org,kind){return !!(doc&&doc.organization_id===org&&doc.status==="draft"&&documentKind(doc)===kind)}

