"use client";
import {useState} from "react";
import Link from "next/link";
import c from "./aviation.module.css";
import {measures,aggregatePosition,domains,regulatoryCoverage,trendMonths} from "./executive-metrics.mjs";
export {measures} from "./executive-metrics.mjs";

const label=r=>r.reference||r.title||r.audit_reference||r.finding_reference||r.function_key||r.name||r.approval_reference||r.scheme||"Record";
const date=x=>String(x||"").slice(0,10);
const stateLabel={good:"Target met",watch:"Attention",alert:"Exception",neutral:"Not assessed",na:"Not applicable"};
const names=["Audit delivery","Occurrence reporting timeliness","CAPA effectiveness"];
const measureOwners=["Compliance Monitoring Manager","Safety Manager","Compliance Monitoring Manager","Safety Manager","CAPA owner","Compliance Monitoring Manager","Personnel manager","Supplier Assurance Manager","Change owner","Product safety lead","Supplier Assurance Manager","Accountable Manager"];
function State({state,children}){return <span className={c.amState} data-tone={state}>{children||stateLabel[state]}</span>}
export default function Executive({go,profile,onProfile,profiles,organization,test,allAudits,refresh,onRefresh, ...props}){
 const [chosen,pick]=useState(null),[seriesIndex,select]=useState(1),[month,setMonth]=useState(""),[span,setSpan]=useState(12);
 const {cards,series,decisions}=measures({...props,test});
 const position=aggregatePosition(cards);
 const issues=[...position.critical,...position.attention];
 const focus=cards[chosen],points=series[seriesIndex];
 const months=trendMonths(points,props.day,span);
 const matrix=regulatoryCoverage(props.rows,allAudits);
 const approvalDocuments=props.rows.filter(r=>r.source===2&&/approv|capabilit|licen[cs]|certificate|authoris|authoriz/i.test(r.title+" "+r.reference));
 const pastDue=approvalDocuments.filter(r=>r.due&&r.due.slice(0,10)<props.day);
 function open(i){pick(i);requestAnimationFrame(()=>{const el=document.getElementById("metric-proof");el?.focus();el?.scrollIntoView({block:"nearest"})})}
 function records(list){return <ul className={c.proof}>{list.map((r,i)=><li key={i}><b>{label(r)}</b>{r.title&&r.title!==label(r)?" · "+r.title:""} · {r.pass===true?"Met":r.pass===false?"Missed":r.status||r.criticality||"Review"} {r.aviation_grade} {r.executive?.risk} {r.executive?.total>0&&(" · "+r.executive.pass+" / "+r.executive.total)} {date(r.when||r.due||r.expiry_date||r.expires_at)}</li>)}</ul>}
 function exportBriefing(){
  const lines=["RPG Excellence | Accountable Manager briefing",test?"DEMONSTRATION RECORDS — NOT LIVE":"Administrator pilot · Live owner portfolio",organization||"Owner organisation","As of "+props.day+" UTC","Audit and findings profile: "+profile+" (other measures: full owner portfolio)",position.label,"Evidence gaps: "+position.gaps.length,"","EXECUTIVE MEASURES",...cards.map(x=>x.title+": "+x.value+" | "+stateLabel[x.state]+" | Target "+x.target+" | "+x.note),"","APPROVAL DOCUMENT CANDIDATES: "+approvalDocuments.length+"; review overdue: "+pastDue.length+" (not approval validity)","","REGULATORY EVIDENCE (not a compliance determination)",...matrix.map(x=>x.name+": "+(x.coverage===null?"Not assessed":x.coverage+"%")+" | assessments "+x.assessmentCount+" | audits "+(x.audits??"unavailable")),"","PENDING RESOURCE DECISIONS",...decisions.map(d=>label(d)+" | "+(d.status||"Review")+" | "+(d.due||"No due date"))];
  const url=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="RPG-AM-Briefing-"+props.day+(test?"-DEMO":"")+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <div className={c.amDashboard}>
 <div className={c.amToolbar}>
 <label><span>Audit &amp; findings framework</span><select value={profile} onChange={e=>onProfile(e.target.value)}>{profiles.map(p=><option key={p}>{p}</option>)}</select></label>
 <div><span>Organisation</span><strong>{organization||"Owner organisation"}</strong></div>
 <div><span>Reporting date (UTC)</span><strong>{props.day}</strong></div>
 <div className={c.amToolbarActions}>{!test&&<button onClick={onRefresh}>Refresh registers</button>}<button className={c.amPrimary} onClick={exportBriefing}>↓ Export briefing</button></div>
 </div>
 <section className={c.amSummary} data-tone={position.state}>
 <div><span className={c.amEyebrow}>Executive assurance position</span><h2>{position.label}</h2><p>{position.assessed} of {cards.length} indicators assessed or confirmed not applicable. Recorded indicators do not establish regulatory compliance.</p></div>
 <div className={c.amCounters}>{[{v:position.critical.length,n:"Exceptions",tone:"alert"},{v:position.attention.length,n:"Attention",tone:"watch"},{v:position.gaps.length,n:"Evidence gaps",tone:"neutral"}].map(x=><div key={x.n} data-tone={x.tone}><b>{x.v}</b><span>{x.n}</span></div>)}</div>
 </section>
 <div className={c.amSectionHead}><h2>Executive measures</h2><span>Full portfolio · audit and findings filter applies to audit-related measures</span></div>
 <div className={c.scoreboard}>{cards.map((x,i)=><button key={x.title} onClick={()=>open(i)} data-tone={x.state} aria-expanded={chosen===i}>
 <span className={c.amMetricTitle}>{x.title}<span aria-hidden="true">↗</span></span><strong>{x.value}</strong><State state={x.state}/><small>{x.state==="na"?"No recorded critical suppliers":x.total?(x.rate?x.n+" of "+x.total+" · ":"")+"Target "+x.target:x.n>0&&!x.rate?"Known minimum · check coverage":"Check evidence coverage"}</small></button>)}</div>
 {focus&&<section id="metric-proof" tabIndex={-1} className={c.box}><div className={c.head}><h2>{focus.title} · {focus.value}</h2><button onClick={()=>pick(null)}>Close ×</button></div><p>{focus.note}</p>{focus.list.length?records(focus.list):<p>No eligible records available for this measure.</p>}<button className={c.jump} onClick={()=>go(focus.route)}>Open source workspace →</button></section>}
 <div className={c.amTwo}>
 <section className={c.amPanel}><div className={c.amSectionHead}><h2>Executive attention required</h2><State state={issues.length?"watch":"neutral"}>{issues.length} priorities</State></div>
 {issues.length?issues.map(x=><button data-tone={x.state} className={c.amAlert} key={x.title} onClick={()=>open(cards.indexOf(x))}><div><b>{x.title}</b><small>Suggested owner: {measureOwners[cards.indexOf(x)]}</small></div><strong>{x.value} →</strong></button>):<p>{position.gaps.length?"No exceptions identified in assessed measures; evidence gaps remain.":"No recorded target exceptions."}</p>}
 <details className={c.amGap}><summary>Evidence gaps ({position.gaps.length})</summary>{position.gaps.map(x=><button key={x.title} className={c.issue} onClick={()=>open(cards.indexOf(x))}>{x.title} · {x.value} →</button>)}</details></section>
 <section className={c.amPanel}><div className={c.amSectionHead}><h2>Performance trends</h2></div><div className={c.amTrendControls}><select aria-label="Trend measure" value={seriesIndex} onChange={e=>{select(Number(e.target.value));setMonth("")}}>{names.map((name,i)=><option key={i} value={i}>{name}</option>)}</select><select aria-label="Trend period" value={span} onChange={e=>{setSpan(Number(e.target.value));setMonth("")}}><option value={6}>6 months</option><option value={12}>12 months</option></select></div>
 <p className={c.amMuted}>{seriesIndex===2?"Verification date":"Recorded deadline"} · Met / eligible records · select a month</p>
 <div className={c.amTrend} style={{gridTemplateColumns:"repeat("+span+", minmax(29px,1fr))"}}>{months.map(m=><button key={m.month} onClick={()=>setMonth(m.month)} aria-pressed={month===m.month} title={m.month+" · "+(m.total?m.n+" of "+m.total+" met":"No eligible records")}><span className={c.amBar}>{m.total?<i style={{height:(100*m.n/m.total)+"%"}}/>:<i className={c.amMissing}/>}</span><b>{m.total?Math.round(m.n/m.total*100)+"%":"—"}</b><small>{new Date(m.month+"-01T00:00Z").toLocaleDateString("en-GB",{month:"short",timeZone:"UTC"})}</small></button>)}</div>
 <p className={c.amMuted}>— = no eligible dated record, not zero performance.</p>{month&&<><b>{month}</b>{points.some(x=>x.when.startsWith(month))?records(points.filter(x=>x.when.startsWith(month))):<p>No eligible dated records.</p>}</>}</section></div>
 <div className={c.amSectionHead}><h2>Integrated assurance intelligence</h2><span>Expand a section to inspect its measures</span></div>
 <div className={c.amDomains}>{domains.map(d=>{const p=aggregatePosition(d.measures.map(i=>cards[i]));return <details key={d.title} className={c.amDomain}>
 <summary><span><b>{d.title}</b><small>{d.description}</small></span><State state={p.state}/><span aria-hidden="true">⌄</span></summary>
 <div>{d.measures.map(i=><button key={i} className={c.issue} onClick={()=>open(i)}><b>{cards[i].title}</b><span>{cards[i].value} →</span></button>)}<button className={c.jump} onClick={()=>go(d.route)}>Open workspace →</button></div></details>})}</div>
 <div className={c.amTwo}>
 <section className={c.amPanel}><div className={c.amSectionHead}><h2>Regulatory assurance matrix</h2></div>
 <p className={c.amMuted}>Explicit framework evidence only. No recorded assessment does not mean not applicable. UK and EASA baselines remain separate.</p>
 <div className={c.amMatrix}><table><thead><tr><th>Framework</th><th>Evidence</th><th>Audits</th></tr></thead><tbody>{matrix.map(r=><tr key={r.name}><th scope="row">{r.name}</th><td>{r.coverage===null?<State state="neutral"/>:<div><b>{r.coverage}%</b><progress aria-label={r.name+" recorded evidence"} value={r.coverage} max={100}/><small>{r.passed}/{r.total} answers</small></div>}</td><td>{r.audits??"—"}</td></tr>)}</tbody></table></div>
 <p className={c.amMuted}>Evidence percentage is not a compliance or certification decision.</p></section>
 <section className={c.amPanel}><div className={c.amSectionHead}><h2>Accountable Manager decision centre</h2></div><p className={c.amMuted}>Open resource decisions identified in linked assessment action plans.</p>
 <div className={c.amDecisionCount}><strong>{cards[11].total?decisions.length:decisions.length?decisions.length+"+":"—"}</strong><span>{cards[11].total?"Pending resource decisions":"Incomplete decision evidence"}</span></div>
 {decisions.slice(0,8).map((d,i)=><div key={i} className={c.amDecision}><b>{label(d)}</b><small>{d.assessment||"Assessment"} · {d.status||"Review"} · {d.due||"No due date"}</small>{d.owner&&<small>{d.owner}</small>}</div>)}
 {test?<p>Read-only example. No decision can be saved.</p>:<Link className={c.amLink} href="/portal/executive-workspace">Review and record decisions in Executive workspace →</Link>}
 <hr/><h3>Organisation approvals &amp; capability</h3><p className={c.amMuted}>Approval-related document candidates, not validated approval status.</p>
 <div className={c.amApproval}><b>{approvalDocuments.length?approvalDocuments.length:"—"}</b><span>Document candidates</span><b>{approvalDocuments.length?pastDue.length:"—"}</b><span>Review overdue</span></div>
 <button className={c.jump} onClick={()=>go(4)}>Review approval evidence →</button></section></div>
 <div className={c.amLegend}>{Object.entries(stateLabel).map(([state,text])=><State key={state} state={state}>{text}</State>)}<span>Management targets are proposed defaults. Grey denotes unavailable or insufficient evidence.</span></div>
 </div>
}
