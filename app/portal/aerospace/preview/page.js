"use client";
import Expositions from "./Expositions";
import {getExpositions} from "./exposition-actions";
import Executive from "./Executive";
import Occurrence from "./Occurrence";
import Approvals from "./Approvals";
import {getApprovalCapabilitySnapshot} from "./approval-actions";
import {demoApprovals} from "./approvals-demo.mjs";
import Findings from "./Findings";
import {demoFindings} from "./findings-demo.mjs";
import {matchesFramework,frameworks} from "./executive-metrics.mjs";
import {useSearchParams} from "next/navigation";
import {Suspense,useState,useEffect,useRef} from "react";
import art from "./aviation.module.css";
import Personnel,{Checks} from "./Personnel";
import {classify,due} from "../../../../lib/aviation-roles.mjs";
import Link from "next/link";
import {getAviationPeopleSnapshot} from "./people-actions";
import {getAviationAuditSnapshot} from "./audit-actions";
import SupplierManagementBoard from "../../../../components/SupplierManagementBoard";
import {getAviationSuppliers} from "./supplier-actions";
const sharedLinks=[[["Assessments","/portal/history"],["Document register","/portal/documents?section=register"]],[["Risk assessments","/portal/health-safety/risk-assessment"],["Incidents","/portal/incidents"]],[["Audit programme","/portal/internal-audit-programme"],["Audit hub","/portal/internal-audit"]],[["Document register","/portal/documents?section=register"],["Approvals","/portal/documents?section=approvals"]],[["Company setup","/portal/company/setup"],["Documents","/portal/documents"]],[["Incident register","/portal/incidents?view=register"],["New report","/portal/incidents/new"]],[["Asset register","/portal/asset-management/register"],["Documents","/portal/documents"]],[["People and roles","/portal/company/people"],["Training","/portal/health-safety/training"]],[["Management of Change","/portal/health-safety/moc"]],[["Supplier register","/portal/suppliers"],["Supplier management board","/portal/suppliers?view=board"]],[["NC register","/portal/internal-audit-actions"],["CAPA-8D","/portal/rca"]],[["Executive workspace","/portal/executive-workspace"],["Reports","/portal/reports"]]];
import s from "../../soa/management-board/board.module.css";
import MocRegister from "../../health-safety/moc/MocRegister";
import {getAviationChanges,getOperations,getTestManager} from "./operations";
import {exampleSources,exampleSnapshot,testPeople,testSupplier,testAudit} from "./examples.mjs";
import {bucket,sources as liveSources} from "./evidence.mjs";
const modules=["Regulatory Compliance","Aviation Safety Management","Independent Monitoring","Expositions & Manuals","Approvals & Capability","Occurrence Reporting","Product & Airworthiness","People & Authorisations","Management of Change","Supplier Assurance","Findings & CAPA","Safety & Management Review"];
const imagery=["orbit","flight","inspection","engine","orbit","flight","engine","inspection","engine","inspection","inspection","orbit"];
const scene=name=>({"--scene":"var(--"+(name||"flight")+")"});
const cardScene=index=>scene(["inspection","flight","engine","orbit"][index%4]);
const routes=[0,1,3,5,6,8];
const periods=["All","Overdue","Today","Next 30 days","Later","Undated"];
const profiles=["Integrated",...frameworks];
const button={padding:"8px 12px",border:"1px solid #bcd0e2",background:"#f5f9fc",color:"#183e62",cursor:"pointer",borderRadius:4,fontWeight:700};
export default function Preview(){
 return <Suspense fallback={<p>Loading dashboard…</p>}><HubRoute/></Suspense>;
}
function HubRoute(){
 const params=useSearchParams();
 const test=params.get("mode")==="test";
 const index=Number(params.get("workspace")??-1);
 const active=Number.isInteger(index)&&index>=0&&index<modules.length?index:-1;
 return <Portfolio key={test?"test":"live"} test={test} active={active}/>;
}
function Portfolio({test,active}){
const [manager,setManager]=useState(null);
useEffect(()=>{
 if(test)getTestManager().then(setManager).catch(()=>setManager(null));
},[test]);
const sources=test?exampleSources:liveSources;
const [profile,P]=useState("Integrated"),[search,Q]=useState(""),[bands,setBands]=useState([]);
const setPeriod=band=>setBands(band==="All"?[]:[band]);
const selected=band=>band==="All"?!bands.length:bands.includes(band);
function toggleBand(band){
 if(band==="All")return setBands([]);
 setBands(previous=>previous.includes(band)?previous.filter(x=>x!==band):[...previous,band]);
}
const [sourcesChosen,setSources]=useState([]),[statuses,setStatuses]=useState([]);
const [clock,setClock]=useState(0);
const [snapshot,setSnapshot]=useState(null),[revision,refresh]=useState(0);
useEffect(()=>{
 if(!snapshot?.asOf || test || !snapshot.results?.some(x=>x.i===3))return;
 const start=performance.now();
 let timer;
 const deadlines=snapshot.results.flatMap(x=>x.i===3?(x.rows||[]).map(r=>Date.parse(r.due)):[]);
 function update(){
   const stamp=snapshot.asOf+performance.now()-start;
   setClock(stamp);
   let next=(Math.floor(stamp/86400000)+1)*86400000;
   for(const due of deadlines)if(due>stamp&&due<next)next=due;
   timer=setTimeout(update,Math.max(1,Math.ceil(next-stamp)));
 }
 update();
 return ()=>clearTimeout(timer);
},[snapshot,test]);
useEffect(()=>{
 if(test||[2,7,9,10].includes(active))return;
 let cancelled=false;
 setSnapshot(null);
 (active===3?getExpositions():active===8?getAviationChanges():active===4?getApprovalCapabilitySnapshot():getOperations(active)).then(data=>{if(!cancelled)setSnapshot({...data,active})})
 .catch(()=>{if(!cancelled)setSnapshot({active,error:true})});
 return ()=>{cancelled=true};
},[active,revision]);
useEffect(()=>{Q("");setPeriod("All");setSources([]);setStatuses([]);setColumns({});setPicker(null)},[active]);
const [liveSupplierSnapshot,setSupplierSnapshot]=useState(null),[supplierError,setSupplierError]=useState(false);
useEffect(()=>{if(test)return;if(active!==9&&active!==-1)return;let cancelled=false;setSupplierSnapshot(null);setSupplierError(false);getAviationSuppliers().then(data=>{if(!cancelled)setSupplierSnapshot(data)}).catch(()=>{if(!cancelled)setSupplierError(true)});return()=>{cancelled=true}},[active,revision]);
const [liveAuditData,setAuditData]=useState(null),[auditError,setAuditError]=useState(false);
useEffect(()=>{if(test)return;if(![-1,2,10].includes(active))return;let cancelled=false;setAuditData(null);setAuditError(false);getAviationAuditSnapshot(active===10).then(d=>{if(!cancelled)setAuditData(d)}).catch(()=>{if(!cancelled)setAuditError(true)});return()=>{cancelled=true}},[active,revision]);
const [livePeopleData,setPeopleData]=useState(null),[peopleError,setPeopleError]=useState(false);
useEffect(()=>{if(test)return;if(![-1,7].includes(active))return;let cancelled=false;setPeopleData(null);setPeopleError(false);getAviationPeopleSnapshot().then(d=>{if(!cancelled)setPeopleData(d)}).catch(()=>{if(!cancelled)setPeopleError(true)});return()=>{cancelled=true}},[active,revision]);
const supplierSnapshot=test?testSupplier:liveSupplierSnapshot;
const peopleData=test?testPeople:livePeopleData;
const auditData=test?testAudit:liveAuditData;
const personnelToday=peopleData?.asOf;
const personnel=new Map((peopleData?.people||[]).map(p=>[p.id,p]));
const duePersonnel=(peopleData?.authorizations||[]).filter(a=>classify(a,personnel.get(a.person_id),personnelToday)==="current"&&due(a,personnelToday));
const [columns,setColumns]=useState({}),[picker,setPicker]=useState(null);
const back=<button style={button} onClick={()=>go(-1)}>← Aerospace Hub</button>;
if(!test&&active===3)return <div style={{padding:"18px 3% 60px",background:"#edf3f8"}}>{back}<header className={s.hero+" "+art.banner} style={scene("engine")}><div><span>Aerospace · Regulatory Compliance Intelligence</span><h1>Expositions &amp; Manuals</h1><p>Approval scope, signed commitments and staff access · Admin pilot</p></div></header><Expositions data={snapshot?.active===3?snapshot:null} go={go} refresh={()=>refresh(x=>x+1)}/></div>;
if(!test&&active===7)return <div className={s.boardPage+" "+art.hub} style={{padding:"20px 24px 60px"}}>{back}<header className={s.hero+" "+art.banner} style={scene(imagery[active])}><div><span>AEROSPACE · PERSONNEL ASSURANCE</span><h1>People &amp; Authorisations</h1><p>Review appointments, competence and coverage across aviation, aerospace and defence.</p></div></header>
{peopleData?<Personnel data={peopleData} refresh={async()=>setPeopleData(await getAviationPeopleSnapshot())}/>:<p role="status">{peopleError?"Personnel records unavailable":"Loading personnel records…"}</p>}</div>;
const selectedAudits=(auditData?.audits||[]).filter(a=>active===-1||!statuses.length||statuses.includes(a.status)).filter(a=>profile==="Integrated"||(a.internal_audit_selected_standards||[]).some(x=>{return matchesFramework(x.internal_audit_standard_catalogue?.display_name,profile);}));
const selectedIds=new Set(selectedAudits.map(a=>a.id));
const selectedFindings=(auditData?.findings||[]).filter(f=>selectedIds.has(f.audit_id));
const openFindings=selectedFindings.filter(f=>!["closed","withdrawn"].includes(f.status));
if(active===10)return <Findings key={test?"test-findings":"live-findings"} data={test?demoFindings:auditData} error={auditError} test={test} go={go} profile={profile} profiles={profiles} onProfile={P} onRefresh={()=>refresh(x=>x+1)}/>;
if(!test&&active===2)return <div className={s.boardPage+" "+art.hub} style={{padding:"20px 24px 60px"}}>{back}<header className={s.hero+" "+art.banner} style={scene(imagery[active])}><div><span>AEROSPACE · LIVE AUDIT RECORDS</span><h1>{active===2?"Independent Compliance Monitoring":"Regulatory Findings & CAPA"}</h1><p>Filtered central audit register · signed-in owner portfolio</p></div></header><section className={s.panel}><label>Regulatory profile <select value={profile} onChange={e=>P(e.target.value)}>{profiles.map(p=><option key={p}>{p}</option>)}</select></label><Checks label="Audit status" options={[...new Set((auditData?.audits||[]).map(a=>a.status))]} values={statuses} change={setStatuses}/><p>Profile matching uses recorded standard names. Findings follow the selected audits.</p><Link href="/portal/internal-audit">Open central Internal Audit Hub →</Link></section>{!auditData?<p role="status">{auditError?"Audit records unavailable":"Loading audit records…"}</p>:<><div className={s.cards} style={{gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))"}}>{(active===10?[["Open findings",openFindings.length],["Overdue open findings",openFindings.filter(f=>f.agreed_date&&f.agreed_date.slice(0,10)<auditData.asOf).length],["Linked CAPA",selectedFindings.filter(f=>f.linked_rca_case_id).length],["Closed without verified closure",selectedFindings.filter(f=>f.status==="closed"&&!f.closure_verified).length]]:[["Audits in scope",selectedAudits.length],["Overdue audits",selectedAudits.filter(a=>["scheduled","in_progress","fieldwork","execution"].includes(a.status)&&a.planned_end_at&&a.planned_end_at.slice(0,10)<auditData.asOf).length],["Open findings",openFindings.length],["Closed without verified closure",selectedFindings.filter(f=>f.status==="closed"&&!f.closure_verified).length]]).map(([label,n],index)=><div key={label} className={[s.card,art.tile,n>0&&/overdue|expired|without verified/i.test(label)?art.warning:""].join(" ")} style={cardScene(index)}><h3>{label}</h3><strong>{n}</strong></div>)}</div>{active===2&&<section className={s.panel}><h2>Audit register</h2>{selectedAudits.length===0?<p>No matching audits.</p>:selectedAudits.map(a=><p key={a.id}><Link href={"/portal/internal-audits/"+a.id}>{a.audit_reference} · {a.title}</Link> · {a.status}</p>)}</section>}<section className={s.panel}><h2>Findings and corrective action</h2>{selectedFindings.length===0?<p>No matching findings.</p>:selectedFindings.map(f=><p key={f.id}><Link href={"/portal/internal-audit-actions/"+f.id}>{f.finding_reference} · {f.title}</Link> · {f.status} · {f.closure_verified?"Verified closure":"Closure not verified"} · {f.linked_rca_case_id?"CAPA linked":"No linked CAPA"}</p>)}<Link href="/portal/rca">Open CAPA-8D →</Link></section></>}</div>;
const regulatoryRows=supplierSnapshot?.regulatoryApprovals;
if(!test&&active===9)return <div className={art.hub} style={{padding:"20px 24px 60px"}}>{back}<header className={art.banner} style={scene("flight")}><div><h1>Aviation Supplier Assurance</h1><p>Live aviation-classified supplier portfolio. Manage original records in Supplier Assurance.</p></div></header><Link href="/portal/suppliers?view=board">Original Supplier Management Board</Link> · <Link href="/portal/aerospace/preview/supplier-questionnaire">Preview supplier questionnaire →</Link>{supplierSnapshot?.declaredExpiries===null&&<p role="alert">Supplier declarations unavailable. Check the invitation register.</p>}
{supplierSnapshot?.declaredExpiries?.length>0&&<section className={s.panel}>
  <h2>Supplier declarations · expiry review</h2>
  <p>Latest supplier submissions. Confirm the scope and evidence in Supplier Assurance before recording verification.</p>
  <ul className={s.records}>{supplierSnapshot.declaredExpiries.map((a,i)=>{
    const band=bucket(a.expiry,supplierSnapshot.asOf||new Date().toISOString().slice(0,10));
    return <li key={i}><span>{a.supplier} · {a.scheme} · {a.reference}</span><strong style={{color:["Overdue","Today"].includes(band)?"#982e16":"#104961"}}>{a.expiry||"No fixed expiry"} · {band==="Overdue"?"Expired · escalate for review":band==="Undated"?"Verify scope":band}</strong></li>
  })}</ul>
</section>}
{supplierSnapshot?<SupplierManagementBoard snapshot={supplierSnapshot}/>:<p role="status">{supplierError?"Supplier records unavailable.":"Loading authorised supplier records…"}</p>}</div>;
const today=supplierSnapshot?.asOf||new Date().toISOString().slice(0,10);
const currentApproval=x=>x.status==="valid"&&(!x.expiry_date||x.expiry_date>=today)&&(!x.issue_date||x.issue_date<=today)&&x.next_verification>=today&&[...(x.supplier_regulatory_verifications||[])].sort((a,b)=>String(b.verified_at).localeCompare(String(a.verified_at)))[0]?.outcome==="verified";

if(active===4)return <Approvals key={test?"test-approvals":"live-approvals"} data={test?demoApprovals:snapshot?.active===4?snapshot:null} test={test} go={go} profile={profile} profiles={profiles} onProfile={P} onRefresh={()=>refresh(x=>x+1)}/>;
if(!test&&active===8){
 const register=snapshot?.active===8?snapshot:null;
 if(!register||register.error)return <div style={{padding:24}}>{back}{register?<p role="alert">Unable to load the aviation change register. Check your H&S access. <button style={button} onClick={()=>refresh(x=>x+1)}>Retry</button></p>:<p role="status">Loading aviation changes…</p>}</div>;
 return <MocRegister aviation rows={register.rows} today={register.today} canCreate={register.canCreate} onBack={()=>go(-1)} onRefresh={()=>refresh(x=>x+1)}/>;
}
const dashboard=active===-1;
const sourcesSettled=Boolean((auditData||auditError)&&(peopleData||peopleError)&&(supplierSnapshot||supplierError));
const data=test?exampleSnapshot(active):snapshot?.active===active?snapshot:null;
const now=data?.asOf?Math.max(clock,data.asOf):null;
const reportingDay=now?new Date(now).toISOString().slice(0,10):data?.today;
const bandFor=row=>bucket(row.due,reportingDay,now);
const results=data?.results||[];
const rows=results.flatMap(r=>r.rows||[]);
const headings=["Reference","Evidence","Owner / assessor","Standard / reference","Status","Due date","Timing","Source"];
const colSelections={...columns,4:statuses,6:bands,7:sourcesChosen};
function cell(r,i){
 const source=sources[r.source][6];
 return String([r.reference,r.title||source,r.owner,r.rule,r.status,i===5&&formatDate(r.due),i===6&&bandFor(r),source][i]||"—");
}
function applyColumn(i,values){
 if(i===4)setStatuses(values);
 else if(i===6)setBands(values);
 else if(i===7)setSources(values);
 else setColumns(prev=>({...prev,[i]:values}));
 setPicker(null);
}
const restrictions=headings.map((_,i)=>new Set(colSelections[i]));
const matches=rows.filter(r=>restrictions.every((set,i)=>i===6||!set.size||set.has(cell(r,i)))&&
 [r.reference,r.title,r.status,r.owner,r.rule,sources[r.source][6]].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
const count=(list,key)=>list.filter(r=>key==="All"||bandFor(r)===key).length;
const filtered=matches.filter(r=>!bands.length||bands.includes(bandFor(r)));
const cards=periods.map(key=>[key,results.some(r=>r.rows)?count(matches,key):null,active]);
function go(i){window.scrollTo(0,0);window.history.pushState(null,"",(test?"?mode=test&workspace=":"?workspace=")+i)}
const sorted=list=>[...list].sort((a,b)=>(a.due||"z").localeCompare(b.due||"z"));
const ready=results.some(r=>Array.isArray(r.rows));
if(active===5)return <Occurrence key={test?"test-occurrences":"live-occurrences"} data={data} rows={rows} test={test} go={go} onRefresh={()=>refresh(x=>x+1)}/>;
function show(band){
 Q("");setPeriod(band);setSources([]);setStatuses([]);setColumns({});setPicker(null);
 const el=document.getElementById("hub-register");el?.focus();el?.scrollIntoView();
}
function register(list,compact=false){
 return <div className={art.scroll}><table className={art.grid}>
 <thead><tr>{compact?<><th>Reference</th><th>Action</th><th>Due date</th><th>Timing</th>{!test&&<th>Source</th>}</>:headings.map((name,i)=>
 <th key={name} scope="col"><button type="button" className={art.colButton} aria-haspopup="dialog" data-active={!!colSelections[i]?.length} onClick={()=>setPicker(i)}>
 {name}{colSelections[i]?.length?" ("+colSelections[i].length+")":""}
 <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 2h14L10 8v5l-4 2V8Z" fill="currentColor"/></svg>
 </button></th>)}</tr></thead>
 <tbody>{list.map(r=><tr key={r.key}><th scope="row">{r.reference||"—"}</th><td>{r.title||sources[r.source][6]}</td>
 {!compact&&<><td>{r.owner||"—"}</td><td>{r.rule||"—"}</td><td>{r.status||"—"}</td></>}
 <td>{formatDate(r.due)}</td><td><span className={art.pill} data-band={bandFor(r)}>{bandFor(r)}</span></td>
 {!test&&<td><Link href={r.source===3?"/portal/incidents/"+r.key.slice(2):sharedLinks[routes[r.source]][0][1]}>{compact?"Open":cell(r,7)} ↗</Link></td>}{test&&!compact&&<td>{cell(r,7)}</td>}</tr>)}</tbody></table></div>
}
return <div className={s.boardPage+" "+art.hub} style={{padding:"20px 24px 60px"}}>
<header className={s.hero+" "+art.banner} style={scene(imagery[active])}>
<div><span>Aerospace, Aviation &amp; Defence · {test?"Read-only test data · 14 Dec 2026 UTC":"Admin pilot · Live records"}</span>
<h1>{modules[active]||"Accountable Manager Dashboard"}</h1>
<p>{data?.name} · {data?.today||"Current portfolio"} · Owner organisation</p>
<nav><a href={test?"?workspace=-1":"?mode=test"}>{test?"Return to live dashboard":"View test records"}</a>{!dashboard&&back}{active===0&&!test&&<button style={button} onClick={()=>go(3)}>Expositions &amp; Manuals →</button>}</nav></div></header>
{test&&<details className={art.note}><summary>Read-only test data · 14 Dec 2026 UTC</summary>
{manager&&<p><strong>{manager.site}</strong> · Accountable Manager (test) · {manager.email}</p>}
<p>Read-only examples. No live records, emails or external reports. Dates are measured against the fixed test date.</p>
{dashboard&&<p>Of the two fictional suppliers, only one has a current verification. The six-source register should show 9 records including 2 overdue, 1 today, 2 within 30 days, 2 later and 2 undated. Use the left menu for audit, corrective action, personnel and supplier dates.</p>}</details>}
{!test&&(!data?<p role="status">Loading evidence…</p>:data.error?<p role="alert">Evidence unavailable. Check access and organisation.</p>:results.filter(r=>r.error).map(r=><p role="alert" key={r.i}>{sources[r.i][6]} unavailable · excluded from totals</p>)) }
{dashboard&&<>

{dashboard&&(peopleError||auditError||supplierError)&&<p role="alert">Unavailable sources · {[peopleError&&"Personnel",auditError&&"Audits",supplierError&&"Suppliers"].filter(Boolean).join(", ")}</p>}
{data&&!data.error&&!sourcesSettled&&<p role="status">Loading audit, personnel and supplier records…</p>}
{data&&!data.error&&sourcesSettled?<Executive key={"executive-"+profile} go={go} profile={profile} profiles={profiles} onProfile={P} organization={data.name} test={test} allAudits={auditData?.audits??null} onRefresh={()=>refresh(x=>x+1)} rows={rows} audits={selectedAudits} findings={selectedFindings} actions={auditData?.actions} people={peopleData} suppliers={supplierSnapshot} currentApproval={currentApproval} currentPerson={a=>classify(a,personnel.get(a.person_id),personnelToday)==="current"} day={reportingDay} now={now??Date.parse(reportingDay+"T00:00:00Z")}/>:null}
{data&&!data.error&&sourcesSettled&&<details className={art.amDrilldown}><summary>Detailed audit, personnel and supplier analytics</summary><RegisterBoard key={"registers-"+profile} audits={auditData?selectedAudits:null} findings={auditData?selectedFindings:null} day={reportingDay||today} sources={sources} results={results} people={peopleData?personnel:null} duePeople={duePersonnel} approvals={regulatoryRows} currentApproval={currentApproval} suppliers={supplierSnapshot?.suppliers} test={test}/></details>}

</>}
{!dashboard&&<div className={s.cards} style={{gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))"}}>{cards.map(([label,n,i],index)=><button key={label} className={[s.card,art.tile,n>0&&/overdue/i.test(label)?art.warning:"",!dashboard&&selected(label)?art.selected:""].join(" ")} style={{...cardScene(index),cursor:"pointer"}} onClick={()=>{if(dashboard)go(i);else setPeriod(label)}}><h3>{label}</h3><strong>{n??(dashboard?"Unavailable":"—")}</strong><small>{dashboard?modules[i]+" →":selected(label)?"Selected":"Filter records"}</small></button>)}</div>}
{!test&&<>{!dashboard&&<section className={s.panel}><h2>Connected operational workspaces</h2>
<div style={{display:"flex",flexWrap:"wrap",gap:8}}>{(sharedLinks[active]||[sharedLinks[9][0],sharedLinks[2][1],...sharedLinks[11]]).map(([label,href])=><Link key={href} href={href} style={button}>{label} →</Link>)}</div></section>}
<section className={s.insight}><div className={s.insightHead}><h2>Evidence scope</h2><span className={s.signal+" "+s.amber}>Source coverage</span></div>
<p>Candidate records match aviation or defence terms in references, titles, standards, authorities or asset classifications. Confirm applicability in the original register. Dates use UTC.</p>
<p>{({3:"Expositions and manuals identified by MOE, POE, DOA, exposition or handbook.",4:"Approval and capability documents only. Review dates do not establish approval validity.",6:"Asset maintenance and product documents cannot establish release eligibility.",5:"Notification deadlines come from the incident register. Confirm reportability with the accountable person.",11:"Review exceptions across the six evidence sources and record decisions in the Executive workspace."})[active]}</p>
{dashboard&&<p>Dashboard cards cover the full portfolio. Search and due dates filter the evidence list. Supplier and personnel totals use their own classifications.</p>}</section></>}
{dashboard&&<><h2>Operational deadlines</h2><div className={art.metrics}>{periods.slice(1).map((band,i)=><button key={band} disabled={!ready} data-band={band} onClick={()=>show(band)}><Icon i={i}/><span><strong>{ready?count(rows,band):"—"}</strong>{i===1?"Due today":band}</span></button>)}</div>
<section className={art.box}><div className={art.head}><h2>Upcoming and overdue records</h2><button onClick={()=>show("All")}>View all {rows.length} records →</button></div>
{rows.length?register(sorted(rows).slice(0,4),true):ready?<p>No matching evidence in available registers.</p>:null}</section>
</>}
<section id="hub-register" tabIndex={-1} className={art.box}><h2>Evidence register · {bands.length?periods.filter(selected).join(", "):"All"}</h2>
<fieldset style={{display:"flex",flexWrap:"wrap",gap:8,border:0,padding:0,margin:"0 0 14px",minWidth:0}}>
<legend style={{fontWeight:700,fontSize:14,marginBottom:6}}>Due date</legend>
{periods.map(band=><label key={band} style={{display:"inline-flex",alignItems:"center",gap:8,minHeight:44,padding:"0 12px",borderRadius:8,cursor:"pointer",fontWeight:600,fontSize:14,color:"#103754",background:selected(band)?"#e0f6f3":"#fff",border:selected(band)?"1px solid #087871":"1px solid #b9cddd"}}>
<input type="checkbox" style={{width:18,height:18,margin:0,accentColor:"#087871"}} checked={selected(band)} onChange={()=>toggleBand(band)}/>{band}
</label>)}
</fieldset>
<div className={art.tools}>
<label>Search evidence<input value={search} onChange={e=>Q(e.target.value)} placeholder="Reference, title or status"/></label>

<button onClick={()=>{P("Integrated");Q("");setPeriod("All");setSources([]);setStatuses([]);setColumns({});setPicker(null)}}>Reset filters</button>
{!test&&<button onClick={()=>refresh(x=>x+1)}>Refresh evidence</button>}</div>
<div style={{display:"flex",gap:10,flexWrap:"wrap",marginBlock:12}}>
<span role="status">{filtered.length} of {rows.length} records</span>
{headings.map((name,i)=>colSelections[i]?.length?<button type="button" key={name} aria-label={"Clear "+name} onClick={()=>applyColumn(i,[])}>{name} ({colSelections[i].length}) ×</button>:null)}</div>
{picker!==null&&<ColumnPicker title={headings[picker]} values={colSelections[picker]||[]} options={[...new Set([...(picker===6?periods.slice(1):picker===5?sorted(rows).map(r=>cell(r,5)):rows.map(r=>cell(r,picker)).sort((a,b)=>a.localeCompare(b,"en",{numeric:true}))),...(colSelections[picker]||[])])]} onApply={v=>applyColumn(picker,v)} cancel={()=>setPicker(null)}/>}
{results.some(r=>r.rows)&&!filtered.length&&<p>No matching records in available sources.</p>}
{register(sorted(filtered))}
<p>Dates use UTC. A dash means the detail is unavailable in this view.</p></section>
<section className={s.panel}><h2>Due dates by source</h2><div className={art.scroll}><table className={art.grid} style={{width:"100%",textAlign:"left"}}><thead><tr>{["Source",...periods].map(x=><th key={x}>{x}</th>)}</tr></thead>
<tbody>{results.filter(r=>!sourcesChosen.length||sourcesChosen.includes(sources[r.i][6])).map(({i,error})=><tr key={i}><td>{test?sources[i][6]:<Link href={sharedLinks[routes[i]][0][1]}>{sources[i][6]}</Link>}</td>{periods.map(key=><td key={key}>{error?"—":count(matches.filter(r=>r.source===i),key)}</td>)}</tr>)}</tbody></table></div></section>
</div>
}
function formatDate(value){
 if(!value)return "No due date";
 const stamp=new Date(value);
 if(!Number.isFinite(stamp.getTime()))return value;
 return stamp.toLocaleDateString("en-GB",{timeZone:"UTC",day:"numeric",month:"short",year:"numeric"})+(value.includes("T")?" · "+stamp.toISOString().slice(11,16)+" UTC":"");
}
const paths=[
"M12 3 2 21h20L12 3Zm0 6v5m0 3v1",
"M3 6h18v15H3zM7 3v5m10-5v5M3 11h18",
"M3 6h18v15H3zM7 3v5m10-5v5M3 11h18M8 16h8",
"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2",
"M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
"M12 3v18M5 21h14M3 6h18M5 6l-3 8h6zM19 6l-3 8h6z",
"M3 10l7-1 7-6q5-2 3 3l-6 7-1 8-3-6-5 3 1-4z",
"M10 6h4M3 11l3-8h3l1 12H2zm18 0-3-8h-3l-1 12h8zM2 15a4 4 0 0 0 8 0m4 0a4 4 0 0 0 8 0",
"M4 4h16v16H4zM8 4v16m4-11h5m-5 4h5",
"M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M8 15l-1 7 5-3 5 3-1-7M9 9l2 2 4-4",
"M5 2h10l4 4v16H5zM9 10h6m-6 4h6m-6 4h4",
"M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10",
"M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 21v-2q0-4 7-4t7 4v2M16 4q7 4 0 8m1 3q6 0 6 6",
"M3 7h18l-4-4M21 17H3l4 4",
"M2 17V5h12v12H8m6-9h4l4 5v4h-2M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 7 7",
"M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6"];
function Icon({i}){return <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[i]}/></svg>}

function RegisterBoard({audits,findings,day,suppliers,sources,results,people,duePeople,approvals,currentApproval,test}){
 const [choice,choose]=useState("Open findings");
 const [filter,narrow]=useState("");
 const [all,expand]=useState(false);
 const closed=x=>["closed","withdrawn","cancelled","completed"].includes(x.status);
 const valid=audits?.filter(a=>!["withdrawn","cancelled"].includes(a.status))||[];
 const dueDate=a=>a.planned_end_at||a.planned_start_at;
 const quarter=a=>{const d=dueDate(a);return d?d.slice(0,4)+" Q"+Math.ceil(Number(d.slice(5,7))/3):"Undated"};
 const quarters=[...new Set(valid.map(quarter))].filter(q=>q!=="Undated").sort().slice(-6);
 const peak=Math.max(1,...quarters.map(q=>valid.filter(a=>quarter(a)===q).length));
 const active=(findings||[]).filter(x=>!closed(x));
 const processOf=x=>x.process_area?.trim()||"Process not recorded";
 const processes=[...new Set(active.map(processOf))].map(name=>[name,active.filter(x=>processOf(x)===name).length]).sort((a,b)=>b[1]-a[1]);
 const verified=(findings||[]).filter(f=>f.status==="closed"&&f.closure_verified);
 const rate=findings?.length?Math.round(100*verified.length/findings.length):null;
 const upcoming=valid.filter(a=>!closed(a)&&a.planned_start_at?.slice(0,10)>=day).sort((a,b)=>a.planned_start_at.localeCompare(b.planned_start_at));
 const record=(ref,title,status,date,url)=>({ref,title,status,date,url});
 const auditRow=a=>record(a.audit_reference,a.title,a.status,dueDate(a),"/portal/internal-audits/"+a.id);
 const findingRow=f=>record(f.finding_reference,f.title||processOf(f),f.status,f.agreed_date,"/portal/internal-audit-actions/"+f.id);
 const lists={
 "Open findings":findings&&active.filter(x=>choice!=="Open findings"||!filter||processOf(x)===filter).map(findingRow),
 "Audit programme":audits&&valid.filter(a=>choice!=="Audit programme"||!filter||quarter(a)===filter).map(auditRow),
 "Verified closures":findings&&verified.map(findingRow),
 "Upcoming audits":audits&&upcoming.map(a=>({...auditRow(a),date:a.planned_start_at})),
 "Authorisations due":people&&duePeople.map(a=>{const p=people.get(a.person_id);return record(a.function_key?.replaceAll("_"," "),[p?.first_name,p?.last_name].filter(Boolean).join(" "),a.status,a.expires_at,"/portal/aerospace/preview?workspace=7")}),
 "Supplier approvals":approvals?.map(a=>record(a.approval_reference||a.reference||a.scheme||"Supplier approval",[suppliers?.find(s=>s.id===a.supplier_id)?.name,a.authority,a.framework].filter(Boolean).join(" · "),currentApproval(a)?"Verified":"Review",a.expiry_date,"/portal/aerospace/preview?workspace=9")),
 };
 for(const r of results)lists[sources[r.i][6]]=r.rows?.map(x=>record(x.reference,x.title,x.status,x.due,r.i===3?"/portal/incidents/"+x.key.slice(2):sharedLinks[routes[r.i]][0][1]));
 const entries=lists[choice];
 function inspect(name,key=""){
  choose(name);narrow(key);expand(false);
  requestAnimationFrame(()=>document.getElementById("register-view")?.focus());
 }
 return <>
 <div className={art.charts}>
 <section><h2>Audit programme delivery</h2><p>By planned end quarter, using start date where no end is set. Cancelled and withdrawn audits excluded.</p>
 {quarters.length?<><div className={art.columns}>{quarters.map(q=>{
 const cohort=valid.filter(a=>quarter(a)===q),done=cohort.filter(a=>closed(a)).length;
 return <button key={q} onClick={()=>inspect("Audit programme",q)} aria-label={q+" · "+cohort.length+" planned, "+done+" completed"}>
 <span><i data-count={cohort.length} style={{height:100*cohort.length/peak+"%"}}>{cohort.length}</i><i data-count={done} style={{height:100*done/peak+"%"}}>{done}</i></span>{q}</button>})}</div>
 <small>■ Planned &nbsp; <b style={{color:"#077e7d"}}>■ Completed</b> · Select a quarter to inspect audits</small></>:<p>{audits?"No dated audits in this profile.":"Audit data unavailable"}</p>}</section>
 <section><h2>Open findings by process</h2><p>Select a process to see its findings and agreed dates.</p>
 {processes.slice(0,5).map(([name,n])=><button key={name} className={art.barRow} onClick={()=>inspect("Open findings",name)}><span>{name}</span><i><b style={{width:100*n/processes[0][1]+"%"}}/></i>{n}</button>)}
 {!active.length&&<p>{findings?"No open findings in this profile.":"Finding data unavailable"}</p>}
 {active.length>0&&<button className={art.more} onClick={()=>inspect("Open findings")}>All {active.length} open findings →</button>}</section>
 </div>
 <div className={art.trio}>
 <section><h2>Verified finding closure</h2>{rate!==null?<button className={art.ringBtn} onClick={()=>inspect("Verified closures")}><span style={{background:"conic-gradient(#10878b "+rate+"%,#e5eef3 0)"}}><b>{rate}%</b></span>{verified.length} of {findings.length} findings closed and verified →</button>:<p>{findings?"No findings to assess.":"Finding data unavailable"}</p>}</section>
 <section><h2>Upcoming audits</h2>{upcoming.slice(0,3).map((a,i)=><div key={i} className={art.line}><b>{a.title||a.audit_reference}</b>{formatDate(a.planned_start_at)}</div>)}{upcoming.length?<button className={art.more} onClick={()=>inspect("Upcoming audits")}>View schedule →</button>:<p>{audits?"No upcoming start dates recorded.":"Audit data unavailable"}</p>}</section>
 <section><h2>People and supplier assurance</h2>
 <button className={art.line} onClick={()=>inspect("Authorisations due")}>Authorisations due within 30 days <b>{people?duePeople.length:"Unavailable"}</b></button>
 <button className={art.line} onClick={()=>inspect("Supplier approvals")}>Verified supplier approvals <b>{approvals?approvals.filter(currentApproval).length+" / "+approvals.length:"Unavailable"}</b></button></section></div>
 <section id="register-view" tabIndex={-1} className={art.box}><h2>Operational registers</h2>
 <div className={art.tabs}>{Object.keys(lists).map(name=><button key={name} aria-pressed={choice===name} onClick={()=>inspect(name)}>{name}</button>)}</div>
 <div className={art.head}><b>{choice} · {entries?.length??"Unavailable"} {filter&&" · "+filter}</b>{filter&&<button onClick={()=>inspect(choice)}>Clear selection ×</button>}</div>
 {entries?.length?<><div className={art.scroll}><table className={art.grid}><thead><tr><th>Reference</th><th>Record</th><th>Status</th><th>{choice==="Upcoming audits"?"Start date":choice==="Supplier approvals"||choice==="Authorisations due"?"Expiry":"Due date"}</th></tr></thead><tbody>
 {entries.slice(0,all?entries.length:5).map((r,i)=><tr key={i}><th scope="row">{test?r.ref||"Example":<Link href={r.url}>{r.ref||"Open source"} ↗</Link>}</th><td>{r.title||"—"}</td><td>{r.status||"—"}</td><td>{formatDate(r.date)}</td></tr>)}</tbody></table></div>
 {entries.length>5&&<button className={art.more} onClick={()=>expand(!all)}>{all?"Show fewer":"View all "+entries.length}</button>}</>:<p>{entries?"No matching records.":"Register unavailable."}</p>}</section>
 </>
}

function ColumnPicker({title,values,options,onApply,cancel}){
 const ref=useRef(null);
 const [query,search]=useState(""),[draft,change]=useState(values);
 useEffect(()=>{const d=ref.current;d.showModal();d.querySelector("input").focus();return ()=>d.close()},[]);
 const visible=options.filter(x=>x.toLowerCase().includes(query.trim().toLowerCase()));
 const ticks=new Set(draft);
 return <dialog ref={ref} className={art.columnDialog} aria-label={"Filter "+title} onCancel={cancel}>
 <h3>{title}</h3>
 <input type="search" aria-label={"Search "+title} placeholder="Search values…" value={query} onChange={e=>search(e.target.value)}/>
 <div><button type="button" disabled={!visible.length} onClick={()=>change([...new Set([...draft,...visible])])}>Select matching</button>
 <button type="button" onClick={()=>change([])}>Clear selection</button></div>
 <section>{!visible.length&&<p>No matching values</p>}
 {visible.map(x=><label key={x}><input type="checkbox" checked={ticks.has(x)} onChange={()=>change(ticks.has(x)?draft.filter(v=>v!==x):[...draft,x])}/>{x}</label>)}</section>
 <div><span role="status">{draft.length?draft.length+" selected":"All values"}</span>
 <button type="button" onClick={cancel}>Cancel</button><button type="button" onClick={()=>onApply(draft)}>Apply</button></div>
 </dialog>
}
