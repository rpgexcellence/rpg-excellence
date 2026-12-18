"use client";
import Executive from "./Executive";
import {useSearchParams} from "next/navigation";
import {Suspense,useState,useEffect} from "react";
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
import {getOperations,getTestManager} from "./operations";
import {exampleSources,exampleSnapshot,testPeople,testSupplier,testAudit} from "./examples.mjs";
import {bucket,sources as liveSources} from "./evidence.mjs";
const modules=["Regulatory Compliance","Aviation Safety Management","Independent Monitoring","Exposition Management Studio","Approvals & Capability","Occurrence Reporting","Product & Airworthiness","People & Authorisations","Management of Change","Supplier Assurance","Findings & CAPA","Safety & Management Review"];
const imagery=["orbit","flight","inspection","engine","orbit","flight","engine","inspection","engine","inspection","inspection","orbit"];
const scene=name=>({"--scene":"var(--"+(name||"flight")+")"});
const cardScene=index=>scene(["inspection","flight","engine","orbit"][index%4]);
const routes=[0,1,3,5,6,8];
const periods=["All","Overdue","Today","Next 30 days","Later","Undated"];
const profiles=["Integrated","AS9100","UK Part 21G","UK Part 21J","UK Part 145","EASA Part 21G","EASA Part 21J","EASA Part 145","Part-IS"];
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
 getOperations(active).then(data=>{if(!cancelled)setSnapshot({...data,active})})
 .catch(()=>{if(!cancelled)setSnapshot({active,error:true})});
 return ()=>{cancelled=true};
},[active,revision]);
useEffect(()=>{Q("");setPeriod("All");setSources([]);setStatuses([])},[active]);
const [liveSupplierSnapshot,setSupplierSnapshot]=useState(null),[supplierError,setSupplierError]=useState(false);
useEffect(()=>{if(test)return;if(active!==9&&active!==-1)return;let cancelled=false;setSupplierSnapshot(null);setSupplierError(false);getAviationSuppliers().then(data=>{if(!cancelled)setSupplierSnapshot(data)}).catch(()=>{if(!cancelled)setSupplierError(true)});return()=>{cancelled=true}},[active]);
const [liveAuditData,setAuditData]=useState(null),[auditError,setAuditError]=useState(false);
useEffect(()=>{if(test)return;if(![-1,2,10].includes(active))return;let cancelled=false;setAuditData(null);setAuditError(false);getAviationAuditSnapshot().then(d=>{if(!cancelled)setAuditData(d)}).catch(()=>{if(!cancelled)setAuditError(true)});return()=>{cancelled=true}},[active]);
const [livePeopleData,setPeopleData]=useState(null),[peopleError,setPeopleError]=useState(false);
useEffect(()=>{if(test)return;if(![-1,7].includes(active))return;let cancelled=false;setPeopleData(null);setPeopleError(false);getAviationPeopleSnapshot().then(d=>{if(!cancelled)setPeopleData(d)}).catch(()=>{if(!cancelled)setPeopleError(true)});return()=>{cancelled=true}},[active]);
const supplierSnapshot=test?testSupplier:liveSupplierSnapshot;
const peopleData=test?testPeople:livePeopleData;
const auditData=test?testAudit:liveAuditData;
const personnelToday=peopleData?.asOf;
const personnel=new Map((peopleData?.people||[]).map(p=>[p.id,p]));
const duePersonnel=(peopleData?.authorizations||[]).filter(a=>classify(a,personnel.get(a.person_id),personnelToday)==="current"&&due(a,personnelToday));
const back=<button style={button} onClick={()=>go(-1)}>← Aerospace Hub</button>;
if(!test&&active===7)return <div className={s.boardPage+" "+art.hub} style={{padding:"20px 24px 60px"}}>{back}<header className={s.hero+" "+art.banner} style={scene(imagery[active])}><div><span>AEROSPACE · PERSONNEL ASSURANCE</span><h1>People &amp; Authorisations</h1><p>Review appointments, competence and coverage across aviation, aerospace and defence.</p></div></header>
{peopleData?<Personnel data={peopleData} refresh={async()=>setPeopleData(await getAviationPeopleSnapshot())}/>:<p role="status">{peopleError?"Personnel records unavailable":"Loading personnel records…"}</p>}</div>;
const selectedAudits=(auditData?.audits||[]).filter(a=>active===-1||!statuses.length||statuses.includes(a.status)).filter(a=>profile==="Integrated"||(a.internal_audit_selected_standards||[]).some(x=>{const norm=v=>String(v||"").toLowerCase().replace(/[^a-z0-9]/g,"");return norm(x.internal_audit_standard_catalogue?.display_name).includes(norm(profile));}));
const selectedIds=new Set(selectedAudits.map(a=>a.id));
const selectedFindings=(auditData?.findings||[]).filter(f=>selectedIds.has(f.audit_id));
const openFindings=selectedFindings.filter(f=>!["closed","withdrawn"].includes(f.status));
if(!test&&(active===2||active===10))return <div className={s.boardPage+" "+art.hub} style={{padding:"20px 24px 60px"}}>{back}<header className={s.hero+" "+art.banner} style={scene(imagery[active])}><div><span>AEROSPACE · LIVE AUDIT RECORDS</span><h1>{active===2?"Independent Compliance Monitoring":"Regulatory Findings & CAPA"}</h1><p>Filtered central audit register · signed-in owner portfolio</p></div></header><section className={s.panel}><label>Regulatory profile <select value={profile} onChange={e=>P(e.target.value)}>{[...profiles,"AS9110","AS9120","FAA Part 145","AQAP","MAA"].map(p=><option key={p}>{p}</option>)}</select></label><Checks label="Audit status" options={[...new Set((auditData?.audits||[]).map(a=>a.status))]} values={statuses} change={setStatuses}/><p>Profile matching uses recorded standard names. Findings follow the selected audits.</p><Link href="/portal/internal-audit">Open central Internal Audit Hub →</Link></section>{!auditData?<p role="status">{auditError?"Audit records unavailable":"Loading audit records…"}</p>:<><div className={s.cards} style={{gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))"}}>{(active===10?[["Open findings",openFindings.length],["Overdue open findings",openFindings.filter(f=>f.agreed_date&&f.agreed_date.slice(0,10)<auditData.asOf).length],["Linked CAPA",selectedFindings.filter(f=>f.linked_rca_case_id).length],["Closed without verified closure",selectedFindings.filter(f=>f.status==="closed"&&!f.closure_verified).length]]:[["Audits in scope",selectedAudits.length],["Overdue audits",selectedAudits.filter(a=>["scheduled","in_progress","fieldwork","execution"].includes(a.status)&&a.planned_end_at&&a.planned_end_at.slice(0,10)<auditData.asOf).length],["Open findings",openFindings.length],["Closed without verified closure",selectedFindings.filter(f=>f.status==="closed"&&!f.closure_verified).length]]).map(([label,n],index)=><div key={label} className={[s.card,art.tile,n>0&&/overdue|expired|without verified/i.test(label)?art.warning:""].join(" ")} style={cardScene(index)}><h3>{label}</h3><strong>{n}</strong></div>)}</div>{active===2&&<section className={s.panel}><h2>Audit register</h2>{selectedAudits.length===0?<p>No matching audits.</p>:selectedAudits.map(a=><p key={a.id}><Link href={"/portal/internal-audits/"+a.id}>{a.audit_reference} · {a.title}</Link> · {a.status}</p>)}</section>}<section className={s.panel}><h2>Findings and corrective action</h2>{selectedFindings.length===0?<p>No matching findings.</p>:selectedFindings.map(f=><p key={f.id}><Link href={"/portal/internal-audit-actions/"+f.id}>{f.finding_reference} · {f.title}</Link> · {f.status} · {f.closure_verified?"Verified closure":"Closure not verified"} · {f.linked_rca_case_id?"CAPA linked":"No linked CAPA"}</p>)}<Link href="/portal/rca">Open CAPA-8D →</Link></section></>}</div>;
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
const liveCount=regulatoryRows==null?"Not connected":regulatoryRows.filter(currentApproval).length;
const dashboard=active===-1;
const data=test?exampleSnapshot(active):snapshot?.active===active?snapshot:null;
const now=data?.asOf?Math.max(clock,data.asOf):null;
const reportingDay=now?new Date(now).toISOString().slice(0,10):data?.today;
const bandFor=row=>bucket(row.due,reportingDay,now);
const results=data?.results||[];
const rows=results.flatMap(r=>r.rows||[]);
const matches=rows.filter(r=>(!sourcesChosen.length||sourcesChosen.includes(sources[r.source][6]))&&(!statuses.length||statuses.includes(r.status))&&[r.reference,r.title,r.status,r.owner,r.rule,sources[r.source][6]].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
const count=(list,key)=>list.filter(r=>key==="All"||bandFor(r)===key).length;
const filtered=matches.filter(r=>!bands.length||bands.includes(bandFor(r)));
const cards=dashboard?[
 ["Assessments",results[0]?.rows?.length,0],
 ["Risk reviews overdue",results[1]?.rows&&count(results[1].rows,"Overdue"),1],
 ["Open findings",auditData&&openFindings.length,10],
 ["Changes overdue",results[5]?.rows&&count(results[5].rows,"Overdue"),8],
 ["Verified supplier approvals",regulatoryRows&&liveCount,9],
 ["Authorisations due",peopleData&&duePersonnel.length,7]
]:periods.map(key=>[key,results.some(r=>r.rows)?count(matches,key):null,active]);
function go(i){window.scrollTo(0,0);window.history.pushState(null,"",(test?"?mode=test&workspace=":"?workspace=")+i)}
const sorted=list=>[...list].sort((a,b)=>(a.due||"z").localeCompare(b.due||"z"));
const ready=results.some(r=>Array.isArray(r.rows));
function show(band){
 Q("");setPeriod(band);setSources([]);setStatuses([]);
 const el=document.getElementById("hub-register");el?.focus();el?.scrollIntoView();
}
function register(list,compact=false){
 return <div className={art.scroll}><table className={art.grid}>
 <thead><tr><th>Reference</th><th>{compact?"Action":"Evidence"}</th>{!compact&&<><th>Owner / assessor</th><th>Standard / reference</th><th>Status</th></>}<th>Due date</th><th>Timing</th>{!test&&<th>Source</th>}</tr></thead>
 <tbody>{list.map(r=><tr key={r.key}><th scope="row">{r.reference||"—"}</th><td>{r.title||sources[r.source][6]}{!compact&&<small>{sources[r.source][6]}</small>}</td>
 {!compact&&<><td>{r.owner||"—"}</td><td>{r.rule||"—"}</td><td>{r.status||"—"}</td></>}
 <td>{formatDate(r.due)}</td><td><span className={art.pill} data-band={bandFor(r)}>{bandFor(r)}</span></td>
 {!test&&<td><Link href={r.source===3?"/portal/incidents/"+r.key.slice(2):sharedLinks[routes[r.source]][0][1]}>Open ↗</Link></td>}</tr>)}</tbody></table></div>
}
return <div className={s.boardPage+" "+art.hub} style={{padding:"20px 24px 60px"}}>
<header className={s.hero+" "+art.banner} style={scene(imagery[active])}>
<div><span>Aerospace, Aviation &amp; Defence · {test?"Read-only test data · 14 Dec 2026 UTC":"Admin pilot · Live records"}</span>
<h1>{modules[active]||"Accountable Manager Dashboard"}</h1>
<p>{data?.name} · {data?.today||"Current portfolio"} · Owner organisation</p>
<nav><a href={test?"?workspace=-1":"?mode=test"}>{test?"Return to live dashboard":"View test records"}</a>{!dashboard&&back}</nav></div></header>
{test&&<details className={art.note}><summary>Read-only test data · 14 Dec 2026 UTC</summary>
{manager&&<p><strong>{manager.site}</strong> · Accountable Manager (test) · {manager.email}</p>}
<p>Read-only examples. No live records, emails or external reports. Dates are measured against the fixed test date.</p>
{dashboard&&<p>With filters reset, each operational performance card should show 1. Of the two fictional suppliers, only one has a current verification. The six-source register should show 9 records including 2 overdue, 1 today, 2 within 30 days, 2 later and 2 undated. Open the specialist cards for audit, corrective action, personnel and supplier dates.</p>}</details>}
{!test&&(!data?<p role="status">Loading evidence…</p>:data.error?<p role="alert">Evidence unavailable. Check access and organisation.</p>:results.filter(r=>r.error).map(r=><p role="alert" key={r.i}>{sources[r.i][6]} unavailable · excluded from totals</p>)) }
{dashboard&&<>
{dashboard&&(peopleError||auditError||supplierError)&&<p role="alert">Unavailable sources · {[peopleError&&"Personnel",auditError&&"Audits",supplierError&&"Suppliers"].filter(Boolean).join(", ")}</p>}
{data&&!data.error?<Executive key={profile} go={go} profile={profile} rows={rows} audits={selectedAudits} findings={selectedFindings} actions={auditData?.actions} people={peopleData} suppliers={supplierSnapshot} currentApproval={currentApproval} currentPerson={a=>classify(a,personnel.get(a.person_id),personnelToday)==="current"} day={reportingDay} now={now??Date.parse(reportingDay+"T00:00:00Z")}/>:null}
<section className={art.group}><h2>Specialist workspaces</h2><div className={art.launch}>{modules.map((name,i)=><button key={name} onClick={()=>go(i)}><Icon i={i+5}/>{name}<span>→</span></button>)}</div></section>
<div className={art.head}><h2>Operational performance</h2><label>Audit profile only<select value={profile} onChange={e=>P(e.target.value)}>{[...profiles,"AS9110","AS9120","FAA Part 145","AQAP","MAA"].map(x=><option key={x}>{x}</option>)}</select></label></div>
</>}
<div className={s.cards} style={{gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))"}}>{cards.map(([label,n,i],index)=><button key={label} className={[s.card,art.tile,n>0&&/overdue/i.test(label)?art.warning:"",!dashboard&&selected(label)?art.selected:""].join(" ")} style={{...cardScene(index),cursor:"pointer"}} onClick={()=>{if(dashboard)go(i);else setPeriod(label)}}><h3>{label}</h3><strong>{n??(dashboard?"Unavailable":"—")}</strong><small>{dashboard?modules[i]+" →":selected(label)?"Selected":"Filter records"}</small></button>)}</div>
{!test&&<><section className={s.panel}><h2>Connected operational workspaces</h2>
<div style={{display:"flex",flexWrap:"wrap",gap:8}}>{(sharedLinks[active]||[sharedLinks[9][0],sharedLinks[2][1],...sharedLinks[11]]).map(([label,href])=><Link key={href} href={href} style={button}>{label} →</Link>)}</div></section>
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

<button onClick={()=>{P("Integrated");Q("");setPeriod("All");setSources([]);setStatuses([])}}>Reset filters</button>
{!test&&<button onClick={()=>refresh(x=>x+1)}>Refresh evidence</button>}</div>
<div style={{display:"flex",gap:10,flexWrap:"wrap",marginBlock:12}}>
<Checks label="Evidence sources" options={results.filter(r=>!r.error).map(r=>sources[r.i][6])} values={sourcesChosen} change={setSources}/>
{rows.length>0&&<Checks label="Record status" options={[...new Set(rows.map(r=>r.status).filter(Boolean))]} values={statuses} change={setStatuses}/>}</div>
{results.some(r=>r.rows)&&!filtered.length&&<p>No matching records in available sources.</p>}
{filtered.length>0&&register(sorted(filtered))}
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
