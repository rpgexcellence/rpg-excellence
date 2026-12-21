"use client";
import {useEffect,useState,useRef,useId} from "react";
import Link from "next/link";
import c from "./occurrence.module.css";
import {scopeRows,filtersMatch,occurrenceState,occurrenceStats,occurrenceTrend,stageOf,isExercise,occurrenceFilterValue,occurrenceStageSegments} from "./occurrence-model.mjs";
const pretty=s=>String(s||"Not recorded").replaceAll("_"," ").replace(/^./,x=>x.toUpperCase());
const fmt=s=>s?new Date(s).toLocaleString("en-GB",{timeZone:"UTC",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})+" UTC":"Not recorded";
const tones=["#548bb2","#d19a46","#c65564","#9978b2","#4b9d85","#8399ac","#2b8290","#526b91"];
const riskTone={critical:"red",high:"red",medium:"amber",low:"green",unassessed:"grey"};
const empty={references:[],authority:[],risk:[],status:[],stage:"",attention:"",mine:false};
const tabs=["Occurrence register","By authority","By safety risk","By status","Investigation & CAPA"];
function Tag({tone="grey",children}){return <span className={c.tag} data-tone={tone}>{children}</span>}
export function MultiFilter({label,placeholder,options,selected,onChange}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState("");
 const root=useRef(null),trigger=useRef(null),search=useRef(null),id=useId();
 const visible=options.filter(o=>o.label.toLowerCase().includes(query.trim().toLowerCase()));
 function close(returnFocus=false){setOpen(false);setQuery("");if(returnFocus)trigger.current?.focus()}
 useEffect(()=>{
  if(!open)return;
  search.current?.focus();
  const outside=e=>{if(root.current&&!root.current.contains(e.target))close()};
  const key=e=>{if(e.key==="Escape"){e.preventDefault();close(true)}};
  document.addEventListener("pointerdown",outside);document.addEventListener("keydown",key);
  return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key)};
 },[open]);
 const summary=selected.length===0?"All":selected.length===1?(options.find(o=>o.value===selected[0])?.label||"1 selected"):selected.length+" selected";
 return <div className={c.multiFilter} ref={root}>
  <label id={id+"-label"} htmlFor={id}>{label}</label>
  <button id={id} ref={trigger} type="button" className={c.multiTrigger} aria-expanded={open} aria-controls={open?id+"-panel":undefined} aria-labelledby={id+"-label "+id+"-value"} onClick={()=>open?close():setOpen(true)}><span id={id+"-value"} title={summary}>{summary}</span><span aria-hidden="true">⌄</span></button>
  {open&&<div className={c.multiPanel} id={id+"-panel"} role="group" aria-labelledby={id+"-label"}>
    <input ref={search} type="search" value={query} aria-label={"Search "+label.toLowerCase()+" options"} placeholder={placeholder} onChange={e=>setQuery(e.target.value)}/>
    <label className={c.checkOption}><input type="checkbox" checked={!selected.length} onChange={()=>onChange([])}/><span>All options</span></label>
    <div className={c.optionList}>{visible.length?visible.map(o=><label key={o.value} className={c.checkOption}><input type="checkbox" checked={selected.includes(o.value)} onChange={e=>onChange(e.target.checked?[...selected,o.value]:selected.filter(v=>v!==o.value))}/><span>{o.label}</span></label>):<p className={c.note}>No matching options.</p>}</div>
    <div className={c.multiActions}><span aria-live="polite">{selected.length?selected.length+" selected":"All options"}</span><button type="button" onClick={()=>close(true)}>Done</button></div>
  </div>}
 </div>
}
function arcPath(start,length){
 const point=p=>[55+43*Math.cos((p/100*360-90)*Math.PI/180),55+43*Math.sin((p/100*360-90)*Math.PI/180)].join(" ");
 if(length>=100-1e-9)return "M "+point(start)+" A 43 43 0 0 1 "+point(start+50)+" A 43 43 0 0 1 "+point(start+100);
 return "M "+point(start)+" A 43 43 0 "+(length>50?1:0)+" 1 "+point(start+length);
}
export function StatusChart({stats,selected,onSelect,subject="Occurrence",colors={}}){
 const segments=occurrenceStageSegments(stats.stages);
 return <><div className={c.donutrow}>
  <div className={c.interactiveRing}>
    <svg viewBox="0 0 110 110" aria-label={subject+" status breakdown"}>
      <circle cx="55" cy="55" r="43" fill="none" stroke="#e3ecf3" strokeWidth="12"/>
      {segments.map(({label,count,start,length},i)=><path key={label} className={c.segment} d={arcPath(start,length)} fill="none" stroke={colors[label]||tones[i%tones.length]} strokeWidth="12" role="button" tabIndex={0} aria-label={label+": "+count+" of "+stats.total+" records ("+Math.round(length)+"%). View records"} aria-pressed={selected===label} data-muted={Boolean(selected&&selected!==label)} onClick={()=>onSelect(label)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(label)}}}><title>{label}: {count} ({Math.round(length)}%) · View records</title></path>)}
    </svg>
    <button type="button" className={c.ringCentre} aria-label={"View all "+stats.total+" "+subject.toLowerCase()+" records"} title="View all records" onClick={()=>onSelect("")}><strong>{stats.total}</strong><small>records</small></button>
  </div>
  <ul className={c.drillLegend}>{segments.length?segments.map(({label,count,length},i)=><li key={label}><button type="button" aria-pressed={selected===label} title={label+": "+Math.round(length)+"% · View records"} onClick={()=>onSelect(label)}><i style={{background:colors[label]||tones[i%tones.length]}}/><span>{label}</span><b>{count}</b><span aria-hidden="true">→</span></button></li>):<li>No records in scope</li>}</ul>
 </div><p className={c.chartHint}>{selected?"Filtered: "+selected+" · Select centre for all records":"Select a segment or status to view matching records."}</p></>
}
function exportReport(lines,day,scope){const url=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="RPG-Occurrence-Register-"+day+"-"+scope+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export default function Occurrence({data,rows,test,go,onRefresh}){
 const [scope,setScope]=useState(test?"all":"operations"),[filters,setFilters]=useState(empty),[tab,setTab]=useState(tabs[0]),[view,setView]=useState("operational"),[selected,select]=useState(null),[month,setMonth]=useState("");
 const [now,setNow]=useState(data?.asOf||Date.parse((data?.today||"")+"T00:00:00Z"));
 useEffect(()=>{
  if(!data)return;
  const base=data.asOf||Date.parse(data.today+"T00:00:00Z");
  if(!Number.isFinite(base))return;
  if(test){setNow(base);return}
  const start=performance.now();let timer;
  const deadlines=rows.map(r=>Date.parse(r.occurrence?.deadline)).filter(Number.isFinite);
  function tick(){const stamp=base+performance.now()-start;setNow(stamp);const next=Math.min(stamp+60000,...deadlines.flatMap(d=>[d,d-86400000]).filter(d=>d>stamp));timer=setTimeout(tick,Math.max(1,Math.ceil(next-stamp)))}
  tick();return ()=>clearTimeout(timer);
 },[data,test]);
 const available=!!data&&!data.error&&data.results?.some(r=>r.i===3&&Array.isArray(r.rows));
 const day=Number.isFinite(now)?new Date(now).toISOString().slice(0,10):data?.today||"";
 const scoped=scopeRows(rows,scope),stats=occurrenceStats(scoped,now);
 const filtered=scoped.filter(r=>filtersMatch(r,filters,now)).filter(r=>tab!==tabs[4]||["investigating","actions_open","awaiting_verification","director_approval"].includes(r.status)||r.occurrence?.linkedCapa);
 const ordered=[...filtered].sort((a,b)=>(a.occurrence?.deadline||"z").localeCompare(b.occurrence?.deadline||"z"));
 const focus=scoped.find(r=>r.key===selected);
 const roleNames={aviation_accountable_manager:"Accountable Manager",aviation_safety_manager:"Safety Manager",aviation_compliance_monitoring_manager:"Compliance Monitoring Manager",incident_director:"Incident Director Approver",site_director:"Site Director"};
 const evidenceRoles=Object.entries(focus?.occurrence?.communication?.roles||{}).filter(([key])=>Object.hasOwn(roleNames,key)||Object.values(roleNames).includes(key));
 const trend=occurrenceTrend(scoped,day,6),peak=Math.max(1,...trend.map(x=>x.near+x.other));
 const knownDates=scoped.filter(r=>r.occurrence?.occurredAt).length;
 const comm=scoped.map(r=>r.occurrence?.communication).filter(Boolean);
 const accepted=comm.reduce((n,r)=>n+r.accepted,0),unconfirmed=comm.reduce((n,r)=>n+r.unconfirmed,0),missing=comm.reduce((n,r)=>n+r.missing,0);
 const logged=comm.filter(x=>x.records>0).length,completeComm=comm.length===scoped.length&&comm.every(x=>x.available);
 const counts={investigations:scoped.filter(r=>r.status==="investigating").length,actions:scoped.filter(r=>["actions_open","awaiting_verification","director_approval"].includes(r.status)).length,capa:scoped.filter(r=>r.occurrence?.linkedCapa).length,closed:scoped.filter(r=>r.status==="closed").length};
 const coverage=stats.required?Math.round(stats.recorded*100/stats.required):null;
 const filterOptions=key=>[...new Set(scoped.map(r=>occurrenceFilterValue(r,key,now)))].sort().map(value=>({value,label:pretty(value)}));
 const referenceOptions=scoped.map(r=>({value:r.key,label:[r.reference,r.title].filter(Boolean).join(" · ")||r.key})).sort((a,b)=>a.label.localeCompare(b.label));
 function drillStage(stage){setFilters({...empty,stage});setTab(tabs[0]);select(null);requestAnimationFrame(()=>document.getElementById("occ-register")?.scrollIntoView({block:"start"}))}
 function reset(){setFilters(empty);setTab(tabs[0]);select(null)}
 function attention(key){setFilters({...empty,attention:key});setTab(tabs[0]);select(null);requestAnimationFrame(()=>document.getElementById("occ-register")?.scrollIntoView({block:"start"}))}
 function update(k,v){setFilters(f=>({...f,[k]:v,attention:""}));select(null)}
 function open(r){select(r.key);requestAnimationFrame(()=>document.getElementById("occ-detail")?.focus())}
 function grouped(){const col=tab===tabs[1]?"authority":tab===tabs[2]?"risk":"status";const entries=new Map();for(const r of filtered){const key=occurrenceFilterValue(r,col,now);entries.set(key,(entries.get(key)||0)+1)}return <table><thead><tr><th>{col==="risk"?"Assessed safety risk":pretty(col)}</th><th>Occurrences</th><th>Review</th></tr></thead><tbody>{[...entries].map(([k,n])=><tr key={k}><td>{pretty(k)}</td><td>{n}</td><td><button className={c.textButton} onClick={()=>{setFilters({...empty,[col]:[k]});setTab(tabs[0]);select(null)}}>View records →</button></td></tr>)}</tbody></table>}
 const kpis=[["Total occurrences",stats.total,"Accessible records in scope","#5397c9",""],["Awaiting assessment",stats.assessment,"Reportability unresolved","#d49c45","assessment"],["Past notification deadline",stats.past,"Overdue or provisional review","#ce646c","past"],["Due within 24 hours",stats.soon,"Recorded deadline approaching","#916bb4","soon"],["Recorded as submitted",stats.submitted,"Timestamp and reference recorded","#48a88c","submitted"]];
 return <div className={c.page}>
 <header className={c.hero}><div><span>RPG EXCELLENCE / AEROSPACE, AVIATION &amp; DEFENCE</span><h1>Aviation Occurrence Control Centre</h1><p>Report, assess, notify, investigate and close aviation occurrences.</p></div><nav>
 <button onClick={()=>{setFilters({...empty,mine:true});setTab(tabs[0])}} disabled={!available}>My tasks</button>
 <button onClick={()=>exportReport(["RPG Excellence · Aviation occurrence register",test?"READ-ONLY DEMONSTRATION":"Live owner portfolio · "+data.name,"Scope: "+scope+" · "+day+" UTC","Filtered authorised records · submission shown as recorded, not independently verified",...ordered.map(r=>[r.reference,r.title,pretty(r.occurrence?.risk),r.occurrence?.authority,occurrenceState(r,now).status,stageOf(r),fmt(r.occurrence?.deadline)].join(" | "))],day,scope)} disabled={!available}>Export register</button>
 <button onClick={()=>setView("management")}>Management view</button>
 <Link href={test?"?workspace=5":"?mode=test&workspace=5"}>{test?"Live records":"Test records"}</Link><button type="button" onClick={()=>go(-1)}>Aerospace Hub</button>
 </nav></header>
 <div className={c.scope}><span>{test?"Read-only test records · no submissions or emails":data?.name||"Owner organisation"} · {day||"Loading"} UTC</span><label>Record scope <select value={scope} onChange={e=>{setScope(e.target.value);reset()}}>{test?<option value="all">Fictional examples</option>:<><option value="operations">Operational candidates</option><option value="exercises">Explicitly tagged exercises</option><option value="all">All authorised records</option></>}</select></label>{!test&&<button onClick={onRefresh}>Refresh</button>}</div>
 {!available?<section className={c.panel} role={data?"alert":"status"}>{data?"Occurrence records unavailable. No assurance figures can be calculated.":"Loading authorised occurrence records…"}</section>:<>
 <div className={c.kpis}>{kpis.map(([title,n,description,color,key])=><button key={title} onClick={()=>attention(key)} className={c.kpi} aria-pressed={filters.attention===key} style={{"--accent":color}}><strong>{n}</strong><b>{title}</b><small>{description}</small></button>)}</div>
 <div className={c.three}>
 <section className={c.panel}><h2>Occurrence status</h2><StatusChart stats={stats} selected={filters.stage} onSelect={drillStage}/></section>
 <section className={c.panel}><h2>Regulatory reporting</h2><strong className={c.big}>{stats.required?stats.recorded+" / "+stats.required:"—"}</strong><p>Recorded submissions among cases with reporting indicated.</p>{coverage!==null?<meter min="0" max="100" value={coverage} aria-label="Recorded submitted share"/>:<p>No assessed reporting obligations in scope.</p>}<div className={c.note}>{stats.assessed} of {stats.total} cases have a reporting decision. Submission is not independent authority confirmation.</div></section>
 <section className={c.panel}><h2>Occurrences requiring attention</h2>{[["past",stats.past,"past notification deadline","#ce646c"],["soon",stats.soon,"due within 24 hours","#d49c45"],["assessment",stats.assessment,"awaiting reportability assessment","#5397c9"],["gaps",stats.gaps,"late or missing notification evidence","#916bb4"]].map(([key,n,label,color])=><button className={c.attention} key={key} style={{"--accent":color}} onClick={()=>attention(key)}><span><b>{n}</b> {label}</span><b>View →</b></button>)}</section>
 </div>
 <section className={c.panel} id="occ-register"><div className={c.heading}><h2>Aviation occurrence register</h2><div className={c.tabs}><button aria-pressed={view==="operational"} onClick={()=>setView("operational")}>Operational view</button><button aria-pressed={view==="management"} onClick={()=>setView("management")}>Management view</button></div></div>
 <div className={c.tabs}>{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{setTab(t);select(null)}}>{t}</button>)}</div>
 <div className={c.filters}><MultiFilter label="Search occurrences" placeholder="Occurrence number or title" options={referenceOptions} selected={filters.references} onChange={v=>update("references",v)}/>
 {["authority","risk","status"].map(k=><MultiFilter key={k} label={k==="risk"?"Assessed safety risk":k==="status"?"Notification status":"Authority"} placeholder={"Find "+(k==="status"?"notification status":k==="risk"?"safety risk":"authority")} options={filterOptions(k)} selected={filters[k]} onChange={v=>update(k,v)}/>)}
 <button onClick={reset}>Reset</button>{test?<span className={c.note}>Read-only example</span>:<Link className={c.primary} href="/portal/incidents/new">+ Report occurrence</Link>}</div>
 {(filters.mine||filters.attention||filters.stage)&&<p className={c.note}>Active filter: {filters.mine?"My assigned occurrences":filters.stage||pretty(filters.attention)} <button className={c.textButton} onClick={reset}>Clear ×</button></p>}
 <p className={c.note} aria-live="polite">{ordered.length} of {scoped.length} accessible records · {rows.length-scoped.length} outside selected scope</p>
 <div className={c.scroll}>{tab===tabs[0]||tab===tabs[4]?<table><thead><tr><th>Reference</th><th>Occurrence title</th><th>Risk</th><th>Authority</th><th>Notification</th><th>{view==="management"?"Investigator":"Investigation"}</th><th>Deadline UTC</th><th>Actions</th></tr></thead><tbody>{ordered.length?ordered.map(r=>{const o=r.occurrence||{},s=occurrenceState(r,now);return <tr key={r.key}><th scope="row">{r.reference}</th><td>{r.title}{isExercise(r)&&<small>Exercise / test tag</small>}</td><td><Tag tone={riskTone[o.risk]||"grey"}>{pretty(o.risk)}</Tag>{o.reporterUrgency&&o.risk==="unassessed"&&<small>{pretty(o.reporterUrgency)} · unassessed</small>}</td><td>{o.authority||"To confirm"}<small>{o.authoritySource}</small></td><td><Tag tone={s.tone}>{s.status}</Tag></td><td>{view==="management"?o.owner||"Not recorded":stageOf(r)}</td><td>{fmt(o.deadline)}</td><td><button className={c.textButton} onClick={()=>open(r)}>Open →</button></td></tr>}):<tr><td colSpan={8}>No matching authorised records.</td></tr>}</tbody></table>:grouped()}</div>
 {focus&&<div id="occ-detail" tabIndex={-1} className={c.detail}><div className={c.heading}><h2>{focus.title||focus.reference}</h2><button className={c.textButton} onClick={()=>select(null)}>Close ×</button></div><p className={c.note}>{focus.reference} · {isExercise(focus)?"Exercise / test tag":"Operational candidate"}</p>
 <div className={c.details}>{[["Occurrence type",pretty(focus.occurrence?.type)],["Safety risk",pretty(focus.occurrence?.risk)],["Authority",focus.occurrence?.authority||"To confirm"],["Reporting decision",pretty(focus.occurrence?.decision)+" · "+(focus.occurrence?.decisionSource||"Not recorded")],["Deadline",fmt(focus.occurrence?.deadline)],["External submission time",fmt(focus.occurrence?.submittedAt)],["External reference",focus.occurrence?.reference||"Not recorded"],["Investigator",focus.occurrence?.owner||"Not recorded"],["Investigation stage",stageOf(focus)],["Linked CAPA",focus.occurrence?.linkedCapa?"Linked":"Not recorded"],["Internal email evidence",focus.occurrence?.communication?.available?(focus.occurrence.communication.records?focus.occurrence.communication.accepted+" accepted; "+focus.occurrence.communication.unconfirmed+" unconfirmed":"No receipt evidence"):"Unavailable"]].map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
 {evidenceRoles.length>0&&<details><summary>Recorded role notification evidence</summary>{evidenceRoles.map(([key,value])=><div key={key} className={c.line}><b>{roleNames[key]||key}</b><span>{value.accepted} provider accepted · {value.unconfirmed} unconfirmed</span></div>)}</details>}
 <p className={c.note}>Reported submission details and email provider acceptance are separate. Confirm any necessary authority follow-up through the controlled case.</p>{!test&&<div className={c.tabs}><Link className={c.primary} href={"/portal/incidents/"+focus.key.slice(2)}>Open controlled occurrence →</Link><Link href={"/portal/incidents/"+focus.key.slice(2)+"#case-links"}>Linked records</Link><Link href={"/portal/incidents/"+focus.key.slice(2)+"#case-audit"}>Audit trail</Link></div>}</div>}
 </section>
 <div className={c.three}>
 <section className={c.panel}><h2>Regulatory notification deadlines</h2>{stats.notifications.filter(x=>["overdue","past_review","due","due_review"].includes(x.s.attention)).sort((a,b)=>a.r.occurrence.deadline.localeCompare(b.r.occurrence.deadline)).slice(0,5).map(({r,s})=><button key={r.key} className={c.deadline} onClick={()=>{setTab(tabs[0]);open(r)}}><span><b>{r.occurrence.authority}</b><small>{r.reference}</small></span><span><Tag tone={s.tone}>{s.status}</Tag><small>{fmt(r.occurrence.deadline)}</small></span></button>)}{!stats.past&&!stats.soon&&<p>No recorded active past or next-24-hour deadline flags in this scope.</p>}</section>
 <section className={c.panel}><h2>Investigation &amp; CAPA</h2>{[["Open investigations",counts.investigations],["Actions / verification",counts.actions],["Linked CAPA cases",counts.capa],["Closed records",counts.closed]].map(([label,n])=><div className={c.line} key={label}><span>{label}</span><b>{n}</b></div>)}<button className={c.textButton} onClick={()=>{reset();setTab(tabs[4]);document.getElementById("occ-register")?.scrollIntoView()}}>View investigation register →</button></section>
 <section className={c.panel}><h2>Communication assurance</h2><div className={c.line}><span>Provider-accepted internal alerts</span><b>{completeComm?accepted:accepted?accepted+"+":"—"}</b></div><div className={c.line}><span>Unconfirmed alert attempts</span><b>{completeComm?unconfirmed:unconfirmed?unconfirmed+"+":"—"}</b></div><div className={c.line}><span>Known missing role coverage</span><b>{completeComm?missing:missing?missing+"+":"—"}</b></div><p className={c.note}>{logged} of {scoped.length} occurrences have recorded internal notification evidence. Provider acceptance does not establish delivery. {test&&"Fictional notification evidence only. "}{!completeComm&&"Some communication data unavailable."}</p>{!test&&<Link href="/portal/communication-inbox">Communication inbox →</Link>}</section></div>
 <section className={c.panel}><div className={c.heading}><h2>Safety performance trends</h2><small className={c.note}>Occurrence date · last 6 months</small></div><div className={c.muted}>■ Near misses　<span style={{color:"#224d73"}}>■ Other occurrence records</span></div><div className={c.bars}>{trend.map(m=><button key={m.month} aria-pressed={month===m.month} onClick={()=>setMonth(m.month)}><div><i style={{height:100*m.near/peak+"%"}}/><i style={{height:100*m.other/peak+"%"}}/></div><b>{m.near+m.other}</b><small>{m.month}</small></button>)}</div><p className={c.note}>{knownDates} of {scoped.length} scoped cases have a recorded occurrence date. Counts are not exposure-adjusted safety rates.</p>{month&&<div className={c.line}><b>{month}</b><span>{scoped.filter(r=>r.occurrence?.occurredAt?.startsWith(month)).length} dated occurrence records</span><button className={c.textButton} onClick={()=>setMonth("")}>Clear ×</button></div>}</section>
 </>}
 <details className={c.panel}><summary>Connected workspaces &amp; evidence scope</summary><p>Aviation candidate records are sourced from the authorised central Incident Management register. Explicitly tagged exercises are excluded from the default operational scope; untagged records are candidates and require confirmation. Deadlines use recorded authority assessment or aviation checkpoint; no legal requirement is inferred from risk or finding grade. One authority field per incident is currently available: confirm additional authorities and required follow-up through the controlled case.</p>{!test&&<div className={c.tabs}><Link href="/portal/incidents?view=register">Incident register</Link><Link href="/portal/rca">CAPA-8D</Link><button onClick={()=>go(1)}>Aviation safety management</button><button onClick={()=>go(-1)}>Accountable Manager dashboard</button></div>}</details>
 </div>
}
