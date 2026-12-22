"use client";
import {useState} from "react";
import Link from "next/link";
import {roles,groups,lookup,frameworks,classify,due} from "../../../../lib/aviation-roles.mjs";
import {functionLabel} from "../../../../lib/people-access";

import s from "../../soa/management-board/board.module.css";

import c from "./personnel.module.css";

const tabs=["Roles & Responsibilities","Organisation Structure","Authorisation Register","Competence Matrix","Regulatory Appointments","Gaps & Actions"];
const toggle=(list,x)=>list.includes(x)?list.filter(y=>y!==x):[...list,x];
export function Checks({label,options,values,change}){
 return <details className={c.checks}><summary>{label} · {values.length||"All"}</summary>
 <div>{options.map(x=><label key={x}><input type="checkbox" checked={values.includes(x)} onChange={()=>change(toggle(values,x))}/>{x}</label>)}
 <button type="button" onClick={()=>change([])}>Clear selection</button></div></details>
}
export default function Personnel({data,refresh}){
 const [tab,T]=useState(0),[query,Q]=useState(""),[categories,C]=useState([]),[filters,F]=useState([]),[selected,S]=useState([]),[edit,E]=useState(null),[message,M]=useState(""),[busy,B]=useState(false),[metric,K]=useState("");
 const {people,authorizations,requirements,asOf,sites=[],documents=[],canAdmin=true}=data;
 const persons=new Map(people.map(p=>[p.id,p]));
 const name=id=>{const p=persons.get(id);return p?[p.first_name,p.last_name].join(" "):"Unassigned"};
 const preferred=typeof window==="undefined"?null:new URLSearchParams(window.location.search).get("person");
 const settings=k=>requirements.find(x=>x.role_key===k)||{applicability:"Review",requirement:""};
 const entries=authorizations.map(a=>{
  const person=persons.get(a.person_id),d=a.aviation_details||{},state=classify(a,person,asOf);
  return {...a,d,state,person,label:functionLabel(a.function_key),gap:!d.attachments?.length&&!a.competence_evidence?.trim()&&!documents.some(x=>x.status==="current"&&d.document_ids?.includes(x.id)),pending:["Pending","Review","Rejected"].includes(d.acceptance),soon:state==="current"&&due(a,asOf)};
 });
 const positions=roles.map(r=>{
  const list=entries.filter(a=>a.function_key===r.key);
  const {applicability,requirement}=settings(r.key);
  const filled=list.some(a=>a.state==="current");
  return {...r,list,applicability,requirement,status:applicability==="Applicable"?filled?"Filled":"Vacant":applicability==="Excluded"&&filled?"Conflict":applicability};
 });
 const applicable=positions.filter(r=>r.applicability==="Applicable");
 const pair=["aviation_accountable_manager","aviation_deputy_accountable_manager"];
 const currentIds=key=>entries.filter(a=>a.function_key===key&&a.state==="current"&&a.person_id).map(a=>a.person_id);
 const deputies=new Set(currentIds(pair[1]));
 const overlap=currentIds(pair[0]).some(id=>deputies.has(id));
 const cards=[
 ["Applicable positions",0,r=>r.applicability==="Applicable"],
 ["Filled positions",0,r=>r.status==="Filled"],
 ["Vacant positions",0,r=>r.status==="Vacant"],
 ["Current authorisations",2,a=>a.state==="current"],
 ["Due within 30 days",2,a=>a.soon],
 ["Expired authorisations",2,a=>a.state==="expired"],
 ["Evidence gaps",3,a=>a.gap&&a.state!=="withdrawn"],
 ["Acceptance to review",4,a=>a.pending&&a.state!=="withdrawn"],
 ["Awaiting review",0,r=>r.status==="Review"],["Continuity review",0,r=>pair.includes(r.key)],["Reviewed positions",0,r=>r.status!=="Review"],["Applicability conflicts",0,r=>r.status==="Conflict"]
 ];
 const counts=cards.map(([,i,test])=>(i===0?positions:entries).filter(test).length);
 const percent=positions.length?Math.round(100*counts[10]/positions.length):0;
 const inspect=j=>{
  open(cards[j][1],cards[j][0]);
  requestAnimationFrame(()=>document.getElementById("personnel-views")?.scrollIntoView({block:"start"}));
 };
 const attention=[5,11,2,6,7,4,8,9].filter(j=>j===9?overlap:counts[j]>0);
 const clear=()=>{Q("");C([]);F([]);K("");S([])};
 const open=(i,label="")=>{clear();T(i);K(label)};
 const matches=xs=>xs.join(" ").toLowerCase().includes(query.trim().toLowerCase());
 const predicate=cards.find(x=>x[0]===metric)?.[2]||(()=>true);
 const visible=positions.filter(r=>(!categories.length||categories.includes(groups[r.group]))&&(!filters.length||filters.includes(r.status))&&matches([r.name,r.duty,...r.list.map(a=>name(a.person_id))])&&(tab!==0||predicate(r)));
 const rows=entries.filter(a=>matches([a.label,name(a.person_id),...a.standards_scope||[]])&&(!categories.length||categories.includes(groups[lookup(a.function_key)?.group]||"Shared roles"))&&(!filters.length||filters.includes(a.state))&&(tab===0||predicate(a)));
 const launch=(key,a)=>{if(!canAdmin)return;M("");E({key,a,person:a?.person_id||preferred||""})};
 const change=async (e,markApplicable=false)=>{
  e.preventDefault();if(busy)return;
  B(true);M("");
  try{
   const payload=markApplicable?new FormData():new FormData(e.currentTarget);
   if(markApplicable){
    payload.set("mode","coverage");
    payload.set("role",edit.key);
    payload.set("applicability","Applicable");
   }
   const files=payload.getAll("attachment").filter(f=>f.name);
   if(files.length>10||files.reduce((n,f)=>n+f.size,0)>4000000){M("Choose up to 10 files totalling at most 4 MB per save.");return}
   const response=await fetch("/portal/aerospace/preview/coverage",{
    method:"POST",body:payload,headers:{"X-RPG-Coverage":"1"},credentials:"same-origin"
   });
   const result=await response.json().catch(()=>null);
   if(!response.ok||response.redirected||result?.error!==""){
    if(response.status===413)M("Evidence is too large. Reduce the file size and retry.");
    else if(response.redirected||response.status===401||result?.error==="MFA required")M("Sign in and verify your session again before saving.");
    else M(result?.error||"Save not confirmed (HTTP "+response.status+"). Check the register before retrying.");
    return;
   }
   if(markApplicable){
    try{await refresh();M("Position marked applicable. Review your entries and save the assignment.");}
    catch{M("Applicability saved. Reload the register before saving the assignment.");}
    return;
   }
   E(null);S([]);M("Saved. Updating coverage…");
   try{await refresh();M("Saved and refreshed.");}
   catch{M("Saved. Reload this page to see the changes. Do not submit again.")}
  }catch{M("Connection interrupted. Check the register before resubmitting.")}
  finally{B(false)}
 };
 const assign=(r,a)=>!canAdmin?null:lookup(r)?<button onClick={()=>launch(r,a)}>{a?"Review assignment":"Assign person"}</button>:<Link href={"/portal/company/people/"+a.person_id+"/edit"}>Edit shared function →</Link>;
 const pill=x=><span className={c.badge} data-state={x}>{x}</span>;
 const assignment=a=><div key={a.id} className={c.line}><b>{name(a.person_id)}</b>{pill(a.state)}{assign(a.function_key,a)}</div>;
 const goRole=(key)=>{open(0);Q(lookup(key).name)};
 return <div className={c.root}>
 <section className={s.panel}><div className={c.line}><strong>{data.organization.name}</strong><span>{applicable.length} applicable · {positions.filter(r=>r.status==="Review").length} awaiting applicability review</span><Link href="/portal/company/people">Central personnel register →</Link><button disabled={busy} onClick={()=>refresh().catch(()=>M("Refresh failed"))}>Refresh</button></div>
 <p>Roles record organisational responsibilities. They do not grant portal access, release privileges or regulatory acceptance.</p>
 {persons.has(preferred)&&<p>Assigning roles for <strong>{name(preferred)}</strong>. Choose an applicable position below.</p>}</section>
 <style>{`
 .rpgPeople{color:#112e48;margin:14px 0}
 .rpgPeople .boardGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
 .rpgPeople .boardGrid.panels{grid-template-columns:1fr 1fr;margin:14px 0}
 .rpgPeople article{background:white;border:1px solid #d6e2ea;padding:20px;border-radius:12px;min-width:0}
 .rpgPeople article h2{font:bold 21px Georgia;color:#112e48;margin:0 0 9px}
 .rpgPeople button.item{background:transparent;color:#153651;border:0;border-radius:0;display:flex;align-items:center;gap:12px;justify-content:space-between;width:100%;padding:11px 0;border-bottom:1px solid #e6edf3;text-align:left;font:14px Arial;white-space:normal}
 .rpgPeople button.item b{color:#006c68}
 .rpgPeople button.item:hover{background:#eef9f8}
 .rpgPeople button.kpi{display:block;width:100%;background:linear-gradient(115deg,#0d2846,#184861);color:white;border:0;border-radius:10px;border-left:5px solid var(--accent);padding:18px;text-align:left;font:bold 16px Arial;white-space:normal}
 .rpgPeople button.kpi:hover,.rpgPeople button[aria-pressed=true].kpi{outline:3px solid #19a7a2;outline-offset:1px}
 .rpgPeople button.kpi strong{display:block;color:white;font:bold 34px Arial;margin:10px 0 5px}
 .rpgPeople button.kpi small{color:#e4f3ff;font:14px Arial}
 .rpgPeople button.ring{width:138px;height:138px;flex:none;border-radius:50%;color:#123451;font:bold 26px Arial;border:0}
 .rpgPeople .track{height:8px;background:#e3edf4;border-radius:6px;overflow:hidden}
 #personnel-views{scroll-margin-top:120px}
 @media(max-width:1050px){.rpgPeople .boardGrid{grid-template-columns:1fr 1fr}.rpgPeople .boardGrid.panels{grid-template-columns:1fr}}
 @media(max-width:550px){.rpgPeople .boardGrid{gap:7px}.rpgPeople button.kpi{padding:12px;font-size:14px}.rpgPeople button.kpi strong{font-size:25px}.rpgPeople article{padding:12px}}
 `}</style>
 <div className="rpgPeople">
 <div className="boardGrid">{[
 [0,"Role coverage",counts[1]+" / "+applicable.length,"Applicable positions filled · "+counts[2]+" vacant",counts[2]?"#ff7373":"#48d1bd"],
 [3,"Current authorisations",counts[3],counts[4]+" expiring within 30 days","#6caaff"],
 [6,"Competence evidence",counts[6],"Evidence gaps to review",counts[6]?"#ffb444":"#48d1bd"],
 [7,"Acceptance reviews",counts[7],"Pending, in review or rejected",counts[7]?"#ffb444":"#48d1bd"]
 ].map(([j,label,value,caption,colour])=><button type="button" key={label} className="kpi" style={{"--accent":colour}} aria-pressed={metric===cards[j][0]} onClick={()=>inspect(j)}><span style={{float:"right"}}>↗</span>{label}<strong>{value}</strong><small>{caption}</small></button>)}</div>
 <div className="boardGrid panels">
 <article><h2>Organisational readiness</h2>{counts[10]} of {positions.length} positions reviewed for applicability
 <div style={{display:"flex",alignItems:"center",gap:20,flexWrap:"wrap",marginTop:12}}>
 <button type="button" className="ring" aria-label={percent+"% reviewed · View reviewed positions"} style={{background:"radial-gradient(white 55%,transparent 56%),conic-gradient(#00857f "+percent+"%,#dce7ef 0)"}} onClick={()=>inspect(10)}>{percent}%<div style={{fontSize:13}}>reviewed</div></button>
 <div style={{flex:"1 1 155px"}}>{[1,2,8].map(j=><button type="button" className="item" key={j} onClick={()=>inspect(j)}>{cards[j][0]}<b>{counts[j]} ↗</b></button>)}</div></div></article>
 <article><h2>Authorisation lifecycle</h2>Current records and renewal deadlines
 {[3,4,5].map(j=><div key={j}><button type="button" className="item" onClick={()=>inspect(j)}>{cards[j][0]}<b>{counts[j]} ↗</b></button><div className="track"><div style={{background:j===5?"#ba2539":j===4?"#df9118":"#00857f",height:"100%",width:100*counts[j]/Math.max(1,counts[3],counts[5])+"%"}}/></div></div>)}</article></div>
 <article><h2>Management attention</h2>{!attention.length&&"No outstanding items identified in these checks."}
 {attention.map(j=><button key={j} type="button" className="item" onClick={()=>inspect(j)}><span><strong style={{color:[5,11,2,6].includes(j)?"#ac2435":"#895200"}}>{j===9?"Continuity":counts[j]}</strong> &nbsp; {j===9?"One person holds both Accountable Manager and Deputy roles":j===8?"Positions awaiting applicability review":cards[j][0]}</span><b>Review →</b></button>)}</article>
 </div>
 <nav id="personnel-views" className={c.tabs} aria-label="Personnel views">{tabs.map((x,i)=><button key={x} onClick={()=>open(i)} aria-pressed={tab===i}>{x}</button>)}</nav>
 <section className={s.panel}>
 <div className={c.line}><h2>{tabs[tab]}</h2>{metric&&pill(metric)}<input aria-label="Search roles or people" placeholder="Search roles or people" value={query} onChange={e=>Q(e.target.value)}/>
 <Checks label="Role groups" options={tab===0?groups:[...groups,"Shared roles"]} values={categories} change={C}/>
 {tab!==5&&<Checks label="Status" options={tab===0?["Review","Filled","Vacant","Excluded","Conflict"]:["current","scheduled","proposed","inactive","suspended","expired","withdrawn"]} values={filters} change={F}/>}
 <button onClick={clear}>Reset</button></div>
 {!edit&&message&&<p role="status">{message}</p>}
 {tab===0&&<>
 <p>Review which positions apply before assigning staff. Only current assignments count as filled. Shared functions appear in the authorisation register.</p>
 <div className={c.line}><label><input type="checkbox" checked={!!visible.length&&visible.every(r=>selected.includes(r.key))} onChange={e=>S(e.target.checked?visible.map(r=>r.key):[])}/> Select visible ({visible.length})</label>
 <button disabled={!canAdmin||!selected.length} onClick={()=>{M("");E({keys:selected})}}>Review applicability ({selected.length})</button><button onClick={()=>S([])}>Clear selection</button></div>
 <div className={c.scroll}><table><thead><tr>{["Position","Coverage","People & authorisations","Actions"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
 {visible.map(r=><tr key={r.key}><td><label><input type="checkbox" checked={selected.includes(r.key)} onChange={()=>S(toggle(selected,r.key))}/><b>{r.name}</b></label><small>{groups[r.group]}</small><details><summary>Responsibilities</summary>{r.duty}<p>Competence required · {r.requirement||"To be defined"}</p></details></td>
 <td>{pill(r.status)}</td><td>{r.list.length?r.list.map(assignment):"Unassigned"}</td><td>{canAdmin&&<button onClick={()=>{M("");E({keys:[r.key]})}}>Applicability & criteria</button>} {r.applicability==="Applicable"&&assign(r.key)}</td></tr>)}
 </tbody></table></div>{!visible.length&&<p>No positions match these filters.</p>}</>}
 {tab===1&&<div className={c.grid}>{rows.map(a=><article key={a.id}><small>{a.label}</small><h3>{name(a.person_id)}</h3>{pill(a.state)}<p>Line manager · {name(a.person.manager_person_id)}</p><p>Functional manager · {name(a.person.functional_manager_person_id)}</p><p>Role deputy · {name(a.d.deputy)}</p><p>Profile escalation contact · {name(a.person.deputy_person_id)}</p><p>Independence · {a.d.independence||"Review required"}</p>{assign(a.function_key,a)} <Link href={"/portal/company/people/"+a.person_id+"/edit"}>Reporting lines →</Link></article>)}</div>}
 {[2,3,4].includes(tab)&&<div className={c.scroll}><table><thead><tr>{["Person & function","Status",...(tab===2?["Scope & limitations","Effective / expires"]:tab===3?["Requirement","Evidence & review"]:["Acceptance","Reference"]),"Actions"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
 {rows.map(a=><tr key={a.id}><td><b>{name(a.person_id)}</b><small>{a.label}</small></td><td>{pill(a.state)}</td>
 {tab===2?<><td>{a.standards_scope?.join(", ")||"Scope unspecified"}<small>{a.d.restrictions}</small><RecordLinks ids={a.d.site_ids} rows={sites} site/></td><td>{a.d.effective||a.authorised_at?.slice(0,10)||"—"} / {a.expires_at||"No expiry recorded"}</td></>:tab===3?<><td>{settings(a.function_key).requirement||"Not defined"}</td><td>{a.competence_evidence}{a.gap&&"No current evidence"}<SavedFiles a={a}/><RecordLinks ids={a.d.document_ids} rows={documents}/><small>Review · {a.d.review||"Unscheduled"}</small></td></>:<><td>{a.d.acceptance||"Not assessed"}</td><td>{a.d.reference||"Unrecorded"}</td></>}
 <td>{assign(a.function_key,a)}</td></tr>)}</tbody></table></div>}
 {tab>0&&tab<5&&!rows.length&&<p>No matching assignments. Review applicability and assign people in Roles & Responsibilities.</p>}
 {tab===5&&<>
 <h3>Coverage decisions</h3>{visible.filter(r=>["Vacant","Review","Conflict"].includes(r.status)).map(r=><div className={c.issue} key={r.key}>{pill(r.status)}<b>{r.name}</b><button onClick={()=>goRole(r.key)}>Review position →</button></div>)}
 <h3>Personnel follow-up</h3>{rows.filter(a=>a.state!=="withdrawn").map(a=>{
 const issues=[a.state!=="current"&&a.state,a.gap&&"Missing evidence",a.soon&&"Expiry approaching",a.pending&&"Review acceptance",a.d.review&&a.d.review<=asOf&&"Review due",!a.d.deputy&&"Check deputy coverage"].filter(Boolean);
 return issues.length?<div className={c.issue} key={a.id}><b>{name(a.person_id)} · {a.label}</b>{issues.join(" · ")}{assign(a.function_key,a)}</div>:null
 })}<Link href="/portal/rca">Open corrective actions →</Link></>}
 </section>
 {edit&&<dialog className={c.dialog} ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={e=>{e.preventDefault();if(!busy){E(null);M("")}}}>
 <form onSubmit={change}><h2>{edit.keys?"Review applicability":lookup(edit.key).name}</h2>
 {!edit.keys&&settings(edit.key).applicability!=="Applicable"&&<fieldset style={{background:"#fff7df",padding:14}}>
 <legend>Position applicability · {settings(edit.key).applicability}</legend>
 <p>To propose or authorise this appointment, confirm that {lookup(edit.key).name} applies to your organisation. This saves applicability separately and keeps your form open. You can still suspend, expire or withdraw an appointment.</p>
 <button type="button" disabled={busy} onClick={e=>change(e,true)}>Mark position applicable</button>
 </fieldset>}
 {edit.keys?<><input type="hidden" name="mode" value="coverage"/>{edit.keys.map(k=><div key={k}><input type="hidden" name="role" value={k}/>{lookup(k).name}</div>)}
 <label>Applicability<select name="applicability" required defaultValue={edit.keys.length===1?settings(edit.keys[0]).applicability:""}><option value="">Choose…</option>{["Review","Applicable","Excluded"].map(x=><option key={x}>{x}</option>)}</select></label>
 {edit.keys.length===1&&<label>Required competence<textarea name="requirement" maxLength={1000} defaultValue={settings(edit.keys[0]).requirement}/></label>}
 <p>Excluding a position does not withdraw an existing authorisation.</p></>:<Editor sites={sites} documents={documents} edit={edit} people={people} name={name} entries={entries}/>}
 {message&&<p role="alert">{message}</p>}<footer><button type="button" disabled={busy} onClick={()=>{E(null);M("")}}>Cancel</button><button type="submit" disabled={busy}>{busy?"Saving…":"Save changes"}</button></footer></form></dialog>}
 </div>
}
function Editor({sites,documents,edit,people,name,entries}){
 const a=edit.a,d=a?.d||{};
 const [person,P]=useState(edit.person);
 const available=people.filter(p=>p.account_status==="active"||p.id===a?.person_id);
 return <>
 <p>{lookup(edit.key).duty}</p>
 <input type="hidden" name="role" value={edit.key}/><input type="hidden" name="version" value={a?.updated_at||""}/>
 <label>Person<select disabled={!!a} required value={person} onChange={e=>P(e.target.value)}><option value="">Select person…</option>{available.map(p=><option key={p.id} value={p.id} disabled={!a&&entries.some(x=>x.function_key===edit.key&&x.person_id===p.id)}>{name(p.id)} · {p.position}</option>)}</select></label>
 <input type="hidden" name="person" value={person}/>
 <label>Role deputy<select name="deputy" defaultValue={d.deputy||""}><option value="">Unassigned</option>{available.filter(p=>p.id!==person&&p.account_status==="active").map(p=><option key={p.id} value={p.id}>{name(p.id)}</option>)}</select></label>
 <fieldset><legend>Regulatory frameworks · select all that apply</legend><div className={c.grid}>{frameworks.map(x=><label key={x}><input type="checkbox" name="framework" value={x} defaultChecked={a?.standards_scope?.includes(x)}/>{x}</label>)}</div></fieldset>
 <div className={c.grid}>
 <label>Status<select name="status" defaultValue={a?.status||"proposed"}>{["proposed","authorised","suspended","expired","withdrawn"].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Authority acceptance<select name="acceptance" defaultValue={d.acceptance||"Review"}>{["Review","Not required","Pending","Accepted","Rejected"].map(x=><option key={x}>{x}</option>)}</select></label>
 {[["effective","Effective date"],["expiry","Expiry date"],["review","Next review"]].map(([k,label])=><label key={k}>{label}<input type="date" name={k} defaultValue={(k==="expiry"?a?.expires_at:d[k])||""}/></label>)}
 </div>
 <input type="hidden" name="linksVersion" value="1"/>
 <label>Approval or appointment reference<input name="reference" maxLength={1000} defaultValue={d.reference||""}/></label>
 <label>Competence evidence and assessment notes<textarea name="evidence" rows={3} maxLength={1000} defaultValue={a?.competence_evidence||""} placeholder="Record the qualification, assessor, assessment date and outcome"/></label>
 <Uploads a={a}/>{(d.document_ids||[]).map(id=><input key={id} type="hidden" name="document" value={id}/>)}<RecordLinks ids={d.document_ids} rows={documents}/>
 <Picker rows={sites} initial={d.site_ids} site/>
 <label>Privileges and limitations<textarea name="restrictions" rows={3} maxLength={1000} defaultValue={d.restrictions||""} placeholder="Specify permitted activities, locations and exclusions"/></label>
 <label>Independence arrangements<textarea name="independence" rows={2} maxLength={1000} defaultValue={d.independence||""}/></label>
 </>
}
function caption(x,site){
 return site?[x.site_reference,x.site_name].filter(Boolean).join(" · "):x.document_number+" · Rev "+x.revision+" · "+x.title;
}
function RecordLinks({ids=[],rows,site=false}){
 return ids.map(id=>{
  const x=rows.find(r=>r.id===id);
  return <small key={id}>{x?<a target="_blank" rel="noopener noreferrer" href={site?"/portal/company/sites/"+id+"/zones":"/portal/documents/"+id}>{caption(x,site)} · {x.status} ↗</a>:"Record unavailable"}</small>
 });
}
function Picker({rows,initial=[],site=false}){
 const [ids,set]=useState(initial),[query,search]=useState("");
 const label=site?"Authorised sites":"Objective evidence",key=site?"site":"document";
 const options=rows.filter(x=>x.status===(site?"active":"current")&&caption(x,site).toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>caption(a,site).localeCompare(caption(b,site)));
 return <fieldset className={c.picker}><legend>{label} · {ids.length} selected</legend>
 <p>{site?"Select all applicable company sites. An empty list means site scope is unspecified.":"Link current controlled revisions, such as certificates, witnessed assessments or appointment letters."}</p>
 {ids.map(id=><div key={id} className={c.chosen}><input type="hidden" name={key} value={id}/><RecordLinks ids={[id]} rows={rows} site={site}/><button type="button" onClick={()=>set(toggle(ids,id))}>Remove</button></div>)}
 <label>Search {site?"sites":"Document Control"}<input type="search" value={query} onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}} onChange={e=>search(e.target.value)} placeholder={site?"Site name or reference":"Document number, revision or title"}/></label>
 <div className={c.results}>{options.map(x=><label key={x.id}><input type="checkbox" checked={ids.includes(x.id)} onChange={()=>set(toggle(ids,x.id))}/>{caption(x,site)}</label>)}
 {!options.length&&<p>No matching {site?"active sites":"current documents"}.</p>}</div>
 </fieldset>
}

function SavedFiles({a}){
 return a?.d?.attachments?.map(f=><small key={f.id}><a href={"/portal/aerospace/preview/evidence-file?record="+a.id+"&file="+f.id}>Download {f.name}</a> · {f.added.slice(0,10)}</small>);
}
function Uploads({a}){
 const [groups,set]=useState([0]);
 return <fieldset className={c.picker}><legend>Objective evidence</legend>
 <p>Attach training records, qualification certificates or practical assessment reports. Select multiple files together or add another selection.</p>
 <SavedFiles a={a}/>
 <p>PDF, JPEG or PNG · Up to 10 files and 4 MB combined per save. Files are added when you save changes.</p>
 {groups.map((g,i)=><div key={g}><label>Evidence files {i+1}<input type="file" name="attachment" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={e=>{const list=e.currentTarget.parentElement.nextElementSibling;list.textContent=Array.from(e.target.files,f=>f.name).join(" · ")}}/></label><p aria-live="polite"/><button type="button" onClick={()=>set(groups.length===1?[g+1]:groups.filter(n=>n!==g))}>Clear selection {i+1}</button></div>)}
 {groups.length<10&&<button type="button" onClick={()=>set([...groups,groups.at(-1)+1])}>+ Add more files</button>}
 </fieldset>
}