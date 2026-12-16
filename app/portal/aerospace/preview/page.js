"use client";
import {useState,useEffect} from "react";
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
 const [test,setTest]=useState(null);
 useEffect(()=>{setTest(new URLSearchParams(window.location.search).get("mode")==="test")},[]);
 return test===null?<p>Loading dashboard…</p>:<Portfolio test={test}/>;
}
function Portfolio({test}){
const [manager,setManager]=useState(null);
useEffect(()=>{
 if(test)getTestManager().then(setManager).catch(()=>setManager(null));
},[test]);
const sources=test?exampleSources:liveSources;
const [active,A]=useState(-1),[profile,P]=useState("Integrated"),[search,Q]=useState(""),[period,setPeriod]=useState("All");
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
useEffect(()=>{const sync=()=>{const n=Number(new URLSearchParams(window.location.search).get("workspace")??-1);if(Number.isInteger(n)&&n>=-1&&n<modules.length){A(n);Q("");setPeriod("All");setSources([]);setStatuses([])}};sync();window.addEventListener("popstate",sync);const timer=setInterval(()=>{const n=Number(new URLSearchParams(window.location.search).get("workspace")??-1);if(Number.isInteger(n)&&n>=-1&&n<modules.length&&n!==active)sync()},250);return()=>{clearInterval(timer);window.removeEventListener("popstate",sync)}},[active]);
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
const selectedAudits=(auditData?.audits||[]).filter(a=>!statuses.length||statuses.includes(a.status)).filter(a=>profile==="Integrated"||(a.internal_audit_selected_standards||[]).some(x=>{const norm=v=>String(v||"").toLowerCase().replace(/[^a-z0-9]/g,"");return norm(x.internal_audit_standard_catalogue?.display_name).includes(norm(profile));}));
const selectedIds=new Set(selectedAudits.map(a=>a.id));
const selectedFindings=(auditData?.findings||[]).filter(f=>selectedIds.has(f.audit_id));
const openFindings=selectedFindings.filter(f=>!["closed","withdrawn"].includes(f.status));
if(!test&&(active===2||active===10))return <div className={s.boardPage+" "+art.hub} style={{padding:"20px 24px 60px"}}>{back}<header className={s.hero+" "+art.banner} style={scene(imagery[active])}><div><span>AEROSPACE · LIVE AUDIT RECORDS</span><h1>{active===2?"Independent Compliance Monitoring":"Regulatory Findings & CAPA"}</h1><p>Filtered central audit register · signed-in owner portfolio</p></div></header><section className={s.panel}><label>Regulatory profile <select value={profile} onChange={e=>P(e.target.value)}>{[...profiles,"AS9110","AS9120","FAA Part 145","AQAP","MAA"].map(p=><option key={p}>{p}</option>)}</select></label><Checks label="Audit status" options={[...new Set((auditData?.audits||[]).map(a=>a.status))]} values={statuses} change={setStatuses}/><p>Profile matching uses recorded standard names. Findings follow the selected audits.</p><Link href="/portal/internal-audit">Open central Internal Audit Hub →</Link></section>{!auditData?<p role="status">{auditError?"Audit records unavailable":"Loading audit records…"}</p>:<><div className={s.cards} style={{gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))"}}>{(active===10?[["Open findings",openFindings.length],["Overdue open findings",openFindings.filter(f=>f.agreed_date&&f.agreed_date.slice(0,10)<auditData.asOf).length],["Linked CAPA",selectedFindings.filter(f=>f.linked_rca_case_id).length],["Closed without verified closure",selectedFindings.filter(f=>f.status==="closed"&&!f.closure_verified).length]]:[["Audits in scope",selectedAudits.length],["Overdue audits",selectedAudits.filter(a=>["scheduled","in_progress","fieldwork","execution"].includes(a.status)&&a.planned_end_at&&a.planned_end_at.slice(0,10)<auditData.asOf).length],["Open findings",openFindings.length],["Closed without verified closure",selectedFindings.filter(f=>f.status==="closed"&&!f.closure_verified).length]]).map(([label,n],index)=><div key={label} className={[s.card,art.tile,n>0&&/overdue|expired|without verified/i.test(label)?art.warning:""].join(" ")} style={cardScene(index)}><h3>{label}</h3><strong>{n}</strong></div>)}</div>{active===2&&<section className={s.panel}><h2>Audit register</h2>{selectedAudits.length===0?<p>No matching audits.</p>:selectedAudits.map(a=><p key={a.id}><Link href={"/portal/internal-audits/"+a.id}>{a.audit_reference} · {a.title}</Link> · {a.status}</p>)}</section>}<section className={s.panel}><h2>Findings and corrective action</h2>{selectedFindings.length===0?<p>No matching findings.</p>:selectedFindings.map(f=><p key={f.id}><Link href={"/portal/internal-audit-actions/"+f.id}>{f.finding_reference} · {f.title}</Link> · {f.status} · {f.closure_verified?"Verified closure":"Closure not verified"} · {f.linked_rca_case_id?"CAPA linked":"No linked CAPA"}</p>)}<Link href="/portal/rca">Open CAPA-8D →</Link></section></>}</div>;
const regulatoryRows=supplierSnapshot?.regulatoryApprovals;
if(!test&&active===9)return <div className={art.hub} style={{padding:"20px 24px 60px"}}>{back}<h1>Aviation Supplier Assurance</h1><p>Live aviation-classified supplier portfolio. Manage original records in Supplier Assurance.</p><Link href="/portal/suppliers?view=board">Original Supplier Management Board</Link> · <Link href="/portal/aerospace/preview/supplier-questionnaire">Preview supplier questionnaire →</Link>{supplierSnapshot?.declaredExpiries===null&&<p role="alert">Supplier declarations unavailable. Check the invitation register.</p>}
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
const matches=rows.filter(r=>(!sourcesChosen.length||sourcesChosen.includes(sources[r.source][6]))&&(!statuses.length||statuses.includes(r.status))&&[r.reference,r.title,r.status,sources[r.source][6]].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
const count=(list,key)=>list.filter(r=>key==="All"||bandFor(r)===key).length;
const filtered=matches.filter(r=>period==="All"||bandFor(r)===period);
const cards=dashboard?[
 ["Assessments",results[0]?.rows?.length,0],
 ["Risk reviews overdue",results[1]?.rows&&count(results[1].rows,"Overdue"),1],
 ["Open findings",auditData&&openFindings.length,10],
 ["Changes overdue",results[5]?.rows&&count(results[5].rows,"Overdue"),8],
 ["Verified supplier approvals",regulatoryRows&&liveCount,9],
 ["Authorisations due",peopleData&&duePersonnel.length,7]
]:periods.map(key=>[key,results.some(r=>r.rows)?count(matches,key):null,active]);
function go(i){window.history.pushState(null,"",(test?"?mode=test&workspace=":"?workspace=")+i);A(i);Q("");setPeriod("All");setSources([]);setStatuses([])}
return <div className={s.boardPage+" "+art.hub} style={{padding:"20px 24px 60px"}}>
<header className={s.hero+" "+art.banner} style={scene(imagery[active])}>
<div><span>Aerospace, Aviation & Defence Assurance Hub · ADMIN PILOT</span>
<h1>{modules[active]||"Accountable Manager Dashboard"}</h1>
<p>{data?.name} · {data?.today||"Current portfolio"} · Owner organisation</p></div>
<nav><a style={button} href={test?"?workspace=-1":"?mode=test"}>{test?"Return to live dashboard":"View test records"}</a>{back}<button style={button} onClick={()=>go(0)}>Regulatory Compliance</button>
<button style={button} onClick={()=>go(11)}>Management Review</button></nav></header>
{test&&<section className={s.panel} style={{borderLeft:"5px solid #d39a32"}}>
<h2>Test records · 14 December 2026 UTC</h2>
{manager&&<p><strong>{manager.site}</strong> · Accountable Manager (test) · {manager.email}</p>}
<p>Read-only examples. No live records, emails or external reports. Dates are measured against the fixed test date.</p>
{dashboard&&<p>With filters reset, each dashboard card should show 1. Of the two fictional suppliers, only one has a current verification. The six-source register should show 9 records including 2 overdue, 1 today, 2 within 30 days, 2 later and 2 undated. Open the specialist cards for audit, corrective action, personnel and supplier dates.</p>}
</section>}
<div className={s.filters}>
<label>Search evidence<input value={search} onChange={e=>Q(e.target.value)} placeholder="Reference, title or status"/></label>
<label>Due date<select value={period} onChange={e=>setPeriod(e.target.value)}>{periods.map(x=><option key={x}>{x}</option>)}</select></label>
{dashboard&&<label>Audit profile only<select value={profile} onChange={e=>P(e.target.value)}>{[...profiles,"AS9110","AS9120","FAA Part 145","AQAP","MAA"].map(x=><option key={x}>{x}</option>)}</select></label>}
<button onClick={()=>{P("Integrated");Q("");setPeriod("All");setSources([]);setStatuses([])}}>Reset filters</button>
{!test&&<button onClick={()=>refresh(x=>x+1)}>Refresh evidence</button>}</div>
{!test&&<><section className={s.panel}><h2>Connected operational workspaces</h2>
<div style={{display:"flex",flexWrap:"wrap",gap:8}}>{(sharedLinks[active]||[sharedLinks[9][0],sharedLinks[2][1],...sharedLinks[11]]).map(([label,href])=><Link key={href} href={href} style={button}>{label} →</Link>)}</div></section>
<section className={s.insight}><div className={s.insightHead}><h2>Evidence scope</h2><span className={s.signal+" "+s.amber}>No overall rating</span></div>
<p>Candidate records match aviation or defence terms in references, titles, standards, authorities or asset classifications. Confirm applicability in the original register. Dates use UTC.</p>
<p>{({3:"Expositions and manuals identified by MOE, POE, DOA, exposition or handbook.",4:"Approval and capability documents only. Review dates do not establish approval validity.",6:"Asset maintenance and product documents cannot establish release eligibility.",5:"Notification deadlines come from the incident register. Confirm reportability with the accountable person.",11:"Review exceptions across the six evidence sources and record decisions in the Executive workspace."})[active]}</p>
{dashboard&&<p>Dashboard cards cover the full portfolio. Search and due dates filter the evidence list. Supplier and personnel totals use their own classifications.</p>}
{!data?<p role="status">Loading evidence…</p>:data.error?<p role="alert">Evidence unavailable. Check access and organisation.</p>:results.filter(r=>r.error).map(r=><p role="alert" key={r.i}>{sources[r.i][6]} unavailable · excluded from totals</p>)}</section></>}
<div className={s.cards} style={{gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))"}}>{cards.map(([label,n,i],index)=><button key={label} className={[s.card,art.tile,n>0&&/overdue/i.test(label)?art.warning:"",!dashboard&&period===label?art.selected:""].join(" ")} style={{...cardScene(index),cursor:"pointer"}} onClick={()=>{if(dashboard)go(i);else setPeriod(label)}}><h3>{label}</h3><strong>{n??"—"}</strong><small>{dashboard?modules[i]+" →":period===label?"Selected":"Filter records"}</small></button>)}</div>
{dashboard&&<section className={s.panel}><h2>12 specialist workspaces</h2><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:8}}>{modules.map((name,i)=><button key={name} className={art.workspace} style={scene(imagery[i])} onClick={()=>go(i)}>{name}<span>→</span></button>)}</div></section>}
<div style={{display:"flex",gap:10,flexWrap:"wrap",marginBlock:12}}>
<Checks label="Evidence sources" options={results.filter(r=>!r.error).map(r=>sources[r.i][6])} values={sourcesChosen} change={setSources}/>
{rows.length>0&&<Checks label="Record status" options={[...new Set(rows.map(r=>r.status).filter(Boolean))]} values={statuses} change={setStatuses}/>}
</div><section className={s.panel}><h2>Due dates by source</h2><div className={s.queueScroll}><table style={{width:"100%",textAlign:"left"}}><thead><tr>{["Source",...periods].map(x=><th key={x}>{x}</th>)}</tr></thead>
<tbody>{results.filter(r=>!sourcesChosen.length||sourcesChosen.includes(sources[r.i][6])).map(({i,error})=><tr key={i}><td>{test?sources[i][6]:<Link href={sharedLinks[routes[i]][0][1]}>{sources[i][6]}</Link>}</td>{periods.map(key=><td key={key}>{error?"—":count(matches.filter(r=>r.source===i),key)}</td>)}</tr>)}</tbody></table></div></section>
<section className={s.panel}><h2>Evidence register · {period}</h2>
{results.some(r=>r.rows)&&!filtered.length&&<p>No matching records in available sources.</p>}
<ul className={s.records}>{filtered.sort((a,b)=>(a.due||"z").localeCompare(b.due||"z")).map(r=><li key={r.key}><span><strong>{r.reference} {r.title}</strong><br/>{sources[r.source][6]} · {r.status} · {r.due?.includes("T")?r.due.slice(0,19).replace("T"," ")+" UTC · "+bandFor(r):r.due||"No active due date"}</span>
{test?<strong>{bandFor(r)}</strong>:<Link style={button} href={r.source===3?"/portal/incidents/"+r.key.slice(2):sharedLinks[routes[r.source]][0][1]}>Open source →</Link>}</li>)}</ul></section></div>
}
