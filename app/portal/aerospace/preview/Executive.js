import {useState} from "react";
import c from "./aviation.module.css";

const label=r=>r.reference||r.title||r.audit_reference||r.finding_reference||r.function_key||r.name||r.approval_reference||r.scheme||"Record";
const closed=r=>/^(closed|completed|cancelled|withdrawn|archived|superseded|obsolete|retired)$/i.test(r.status);
const grade=f=>String(f.aviation_grade||"").toLowerCase().match(/^(?:level[ _-]?|l)?([12])$/)?.[1];
const sum=(rows,key)=>rows.reduce((n,r)=>n+(r.executive?.[key]||0),0);
const date=x=>String(x||"").slice(0,10);
export function measures({rows,audits,findings,actions,people,suppliers,currentApproval,currentPerson,day,now}){
 const source=i=>rows.filter(r=>r.source===i);
 const assessments=source(0), risks=source(1).filter(r=>!closed(r)), incidents=source(3);
 const grades=findings.filter(f=>["1","2"].includes(grade(f)));
 const eligible=incidents.filter(r=>{const x=r.executive||{};return x.decision!=="not_required"&&x.checkpoint!=="Assessed as not reportable"&&Number.isFinite(Date.parse(x.deadline))&&(x.reported||Date.parse(x.deadline)<=now)});
 const reports=eligible.map(r=>({...r,when:r.executive.deadline,pass:Date.parse(r.executive.reported)<=Date.parse(r.executive.deadline)}));
 const programme=audits.filter(a=>!/^cancelled|withdrawn$/i.test(a.status)&&a.planned_end_at&&(date(a.planned_end_at)<day||a.actual_end_at&&date(a.actual_end_at)<=day)).map(a=>({...a,when:a.planned_end_at,pass:!!a.actual_end_at&&date(a.actual_end_at)<=date(a.planned_end_at)}));
 const ids=new Set(findings.map(f=>f.linked_rca_case_id));
 const capa=(actions||[]).filter(a=>ids.has(a.case_id)&&a.selection_status!=="rejected"&&a.verified_at&&["effective","ineffective","partially_effective","not_effective"].includes(a.effectiveness_result)).map(a=>({...a,when:a.verified_at,pass:a.effectiveness_result==="effective"}));
 const staff=(people?.authorizations||[]).filter(a=>a.status!=="withdrawn").map(a=>({...a,pass:currentPerson(a)}));
 const approvals=suppliers?.regulatoryApprovals;
 const critical=(suppliers?.suppliers||[]).filter(s=>/^(critical|high|very high)$/i.test(s.criticality)).map(s=>({...s,reference:s.supplier_name||s.name,pass:approvals?.some(a=>a.supplier_id===s.id&&currentApproval(a))}));
 const changes=source(5).filter(r=>!closed(r)&&!/^approved|implemented$/i.test(r.status));
 const high=changes.filter(r=>/high|critical|extreme/i.test(r.executive?.risk||""));
 const product=incidents.filter(r=>/airworth|product safety|unsafe part|suspected unapproved/i.test(r.title+" "+r.reference));
 const expiry=(approvals||[]).filter(a=>a.status==="suspended"||a.expiry_date&&Date.parse(a.expiry_date)<=Date.parse(day)+30*86400000);
 const decisions=assessments.flatMap(a=>a.executive?.actions||[]);
 const cards=[];
 function metric(title,route,list,n,total,note,rate=false){
  const na=title==="Critical suppliers"&&suppliers?.suppliers?.length&&!critical.length&&suppliers.suppliers.every(s=>s.criticality);
  const state=!total?"neutral":rate?(n===total?"good":n===0?"alert":"watch"):n?"alert":"good";
  cards.push({title,route,list,state,n,total,rate,note,value:na?"Not applicable":!total?(list.length?"Not assessed":"No data"):rate?Math.floor(n*100/total)+"%":String(n),target:rate?"100%":"0"});
 }
 function rate(title,route,list,note){metric(title,route,list,list.filter(x=>x.pass).length,list.length,note,true)}
 metric("Regulatory evidence",0,assessments,sum(assessments,"pass"),assessments.every(r=>r.executive?.total)?sum(assessments,"total"):0,"Applicable recorded answers scoring 5 with evidence. This is not a compliance determination.",true);
 metric("Residual safety risks",1,risks,sum(risks,"pass"),risks.every(r=>r.executive?.total&&!r.executive.unknown)?sum(risks,"total"):0,"High or unacceptable hazards in active aviation risk assessments.");
 metric("Level 1 & 2 findings",10,findings,grades.filter(f=>!closed(f)).length,grades.some(f=>!closed(f))||grades.length===findings.length?findings.length:0,"Open graded findings · "+findings.filter(f=>!closed(f)&&grade(f)==="1").length+" level 1 · "+findings.filter(f=>!closed(f)&&grade(f)==="2").length+" level 2 · "+(findings.length-grades.length)+" ungraded");
 rate("Reporting on time",5,reports,"Reported by the recorded deadline. Includes missed deadlines.");
 rate("CAPA effectiveness",10,capa,"Verified effective among evaluated actions linked to audit findings.");
 rate("Audit delivery",2,programme,"Completed by planned end date among elapsed or finished audits.");
 rate("Current authorisations",7,staff,"Current share of recorded, non-withdrawn authorisations.");
 metric("Critical suppliers",9,critical,critical.filter(s=>s.pass).length,approvals?critical.length:0,"High or critical suppliers with a current verified approval.",true);
 metric("High-risk changes",8,changes,high.length,high.length||changes.every(r=>r.executive?.risk)?changes.length:0,"High or critical changes still open, excluding approved and implemented records.");
 metric("Airworthiness concerns",6,product,product.filter(r=>!closed(r)).length,product.length,"Open occurrence candidates identified by product safety or airworthiness terms. Confirm classification.");
 metric("Supplier approval alerts",9,approvals||[],expiry.length,approvals?.length,"Suspended, expired or expiring in 30 days. Supplier approvals only.");
 metric("Management commitments",11,decisions.length?decisions:assessments,decisions.length,assessments.length&&assessments.every(a=>a.executive?.actions)?assessments.length:0,"Open resource decisions in linked assessment action plans.");
 return {cards,series:[programme,reports,capa]};
}

export default function Executive({go,profile,...props}){
 const [chosen,pick]=useState(null),[seriesIndex,select]=useState(0),[month,setMonth]=useState("");
 const {cards,series}=measures(props);
 const issues=cards.filter(x=>["alert","watch"].includes(x.state));
 const focus=cards[chosen];
 const points=series[seriesIndex];
 const months=[...new Set(points.map(x=>x.when.slice(0,7)))].sort().slice(-8);
 function open(i){pick(i);requestAnimationFrame(()=>document.getElementById("metric-proof")?.focus())}
 const names=["Audit delivery","Reporting on time","CAPA effectiveness"];
 function records(list){return <ul className={c.proof}>{list.map((r,i)=><li key={i}><b>{label(r)}</b> {r.title!==label(r)&&r.title} · {r.pass===true?"Met":r.pass===false?"Missed":r.status||r.criticality||"Review"} {r.aviation_grade} {r.executive?.risk} {r.executive?.total>0&&(" · "+r.executive.pass+" / "+r.executive.total)} {date(r.when||r.due||r.expiry_date||r.expires_at)}</li>)}</ul>}
 return <>
 <div className={c.head}><h2>Executive assurance position</h2><b>{cards.filter(x=>x.total).length} of 12 measures assessed</b></div>
 <p>Suggested targets for review · Red indicates an exception or no successes, amber indicates partial attainment, green indicates target met. Grey measures lack evidence. Audit profile · {profile}</p>
 <div className={c.scoreboard}>{cards.map((x,i)=><button key={x.title} onClick={()=>open(i)} data-tone={x.state} aria-expanded={chosen===i}>
 <span>{x.title} ↗</span><strong>{x.value}</strong><small>{x.total?(x.rate?x.n+" of "+x.total+" · ":x.n?"Review · ":"Met · ")+"Target "+x.target:"Check coverage"}</small></button>)}</div>
 {focus&&<section id="metric-proof" tabIndex={-1} className={c.box}><div className={c.head}><h2>{focus.title} · {focus.value}</h2><button onClick={()=>pick(null)}>Close ×</button></div><p>{focus.note}</p>
 {focus.list.length?records(focus.list):<p>No eligible records available for this measure.</p>}<button className={c.jump} onClick={()=>go(focus.route)}>Open workspace →</button></section>}
 <div className={c.split}>
 <section className={c.box}><h2>Management attention</h2>
 {issues.length?issues.sort((a,b)=>Number(b.state==="alert")-Number(a.state==="alert")).map(x=><button className={c.issue} key={x.title} onClick={()=>open(cards.indexOf(x))}><b>{x.title}</b><span>{x.value} · Review →</span></button>):<p>No exceptions identified in assessed measures.</p>}
 <details><summary>Evidence gaps ({cards.filter(x=>!x.total).length})</summary>{cards.map((x,i)=>!x.total&&<button key={i} className={c.issue} onClick={()=>open(i)}>{x.title} · {x.value} →</button>)}</details></section>
 <section className={c.box}><h2>Performance by month</h2><select aria-label="Trend measure" value={seriesIndex} onChange={e=>{select(Number(e.target.value));setMonth("")}}>{names.map((name,i)=><option key={i} value={i}>{name}</option>)}</select>
 <p>{seriesIndex===2?"Grouped by verification date":"Grouped by deadline"} · latest eight recorded months</p>
 {!months.length&&<p>No dated evidence for this measure.</p>}
 {months.map(m=>{const group=points.filter(x=>x.when.startsWith(m)),n=group.filter(x=>x.pass).length;return <button key={m} className={c.issue} onClick={()=>setMonth(m)}><b>{m}</b><progress value={n} max={group.length}/>{n}/{group.length} met</button>})}
 {month&&records(points.filter(x=>x.when.startsWith(month)))}</section></div>
 </>
}
