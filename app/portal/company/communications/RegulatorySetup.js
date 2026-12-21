'use client';
import {useState} from "react";
import Link from "next/link";
import {events,groups,labels} from "../../../../lib/communication-model.mjs";
import {AUTHORITIES,TOPICS,MANAGEMENT_ROLES,REGULATORY_EVENT} from "../../../../lib/aviation-regulatory-notifications.mjs";
import c from "./setup.module.css";
import RegulatorySchedule from "./RegulatorySchedule";
import FrameworkCoverage from "./FrameworkCoverage";
import ManualRegulatoryChecks from "./ManualRegulatoryChecks";
import {coverageFor,frameworkFor} from "../../../../lib/aviation-global-frameworks.mjs";
export default function RegulatorySetup({site,coverage,initial,revision,save,live,message,storage,summary,schedule,saveCadence,activeSettings,manualChecks,saveManualCheck,manualMessage}){
 const [authorities,setAuthorities]=useState(initial?.authorities||[]),[topics,setTopics]=useState(initial?.topics||[]),[sim,setSim]=useState(false);
 const [byAuthority,setByAuthority]=useState(()=>Object.fromEntries((initial?.authorities||[]).filter(k=>frameworkFor(k)).map(k=>[k,coverageFor(k,initial)])));
 const missing=MANAGEMENT_ROLES.filter(i=>!coverage[i]?.length),count=new Set(MANAGEMENT_ROLES.flatMap(i=>coverage[i]||[])).size;
 const blocked=!authorities.length||!topics.length||authorities.some(k=>!byAuthority[k]?.length)||missing.length>0||!storage;
 const href=k=>"?site="+site.id+"&event="+k;
 function toggle(values,set,v){setSim(false);set(values.includes(v)?values.filter(x=>x!==v):[...values,v])}
 return <><div className={c.routes}><nav aria-label="Communication category">{groups.map((g,i)=><Link key={g} aria-current={i===3} href={href(Object.keys(events).find(k=>events[k][0]===i))}>{g}</Link>)}</nav><nav aria-label="Event type">{Object.keys(events).filter(k=>events[k][0]===3).map(k=><Link key={k} aria-current={k===REGULATORY_EVENT} href={href(k)}>{events[k][1]}</Link>)}</nav></div>
 <aside>Advisory only. Notify the three nominated management roles after new or revised publication metadata matches this site's recorded screening scope. The members of the management team determine applicability and evidence; acknowledgement is not compliance approval.</aside>
 {message&&<aside role="status">{message}</aside>}
 {!storage&&<aside role="status">Notification storage not available. Drafts only; activation blocked.</aside>}
 <div className={c.cols}><section><div className={c.heading}><div><small>{site.site_name}</small><h2>Regulatory change assessment</h2></div><b data-live={live!=='Inactive'}>{live}</b></div>
 <FrameworkCoverage {...{authorities,setAuthorities,byAuthority,setByAuthority,health:schedule?.health,enabled:schedule?.enabled,onChange:()=>setSim(false)}}/>
 <h3>Potentially applicable topics</h3><p>Topic names are cross-framework screening labels only; similar part numbers do not establish equivalence. Choose against approved activities. Include Unclassified for manual screening of notices without a recognised topic. This is not a final applicability determination.</p>
 <div className={c.roles}>{TOPICS.map(v=><label key={v}><input type="checkbox" form="regulatory-routing" name="topics" value={v} checked={topics.includes(v)} onChange={()=>toggle(topics,setTopics,v)}/><span>{v}</span></label>)}</div>
 <h3>Required management recipients</h3><div className={c.roles}>{MANAGEMENT_ROLES.map(i=><label key={i} data-gap={!coverage[i]?.length}><input type="checkbox" checked disabled/><span>{labels[i]}</span><small>{coverage[i]?.length?"Covered":"No coverage"}</small></label>)}</div>
 <p>{count} distinct eligible recipients. {missing.length>0&&<>Missing appointments must be resolved before activation. <Link href="/portal/aerospace/preview?workspace=7">People &amp; Authorisations →</Link></>}</p>
 </section><div className={c.regulatoryStack}><section className={c.delivery}><small>Email &amp; portal · shared daily scan</small><h2>Notification delivery</h2><p>No baseline notifications. Only new/revised observations detected after activation. One alert per organisation, observation and account, including where a manager covers multiple roles or sites.</p>
 <p>Individual acknowledgement records receipt only. No automatic compliance approval, authority submission or closure. Unconfirmed email attempts remain visible for manual follow-up.</p>
 {summary?.available&&<p>Organisation delivery: {summary.pending} unacknowledged · {summary.accepted} provider accepted · {summary.failed} failed / uncertain / suppressed ({summary.loaded} records shown). {summary.health?"Last dispatch: "+summary.health.last_attempt_at.slice(0,16)+" UTC · "+summary.health.status+". "+summary.health.detail:"Awaiting first scheduled delivery check."}</p>}
 <form id="regulatory-routing" action={save} className={c.regulatoryForm}><button type="button" onClick={()=>setSim(true)}>Simulate notification</button>{sim&&<div className={c.preview} role="status"><small>Simulation only · No email sent</small><h3>{blocked?"Incomplete configuration":"Ready for controlled activation"}</h3><p>{authorities.join(" · ")||"No authorities"} — {topics.join(" · ")||"No topics"}</p><p>{count} recipients · {missing.length} missing roles · {Object.values(byAuthority).flat().length} coverage selections</p><p>Automatic emails apply only to successfully detected changes from matching official indexes. Manual checks require explicit management handoff.</p><strong>RPG Excellence | Regulatory change for assessment</strong><p>Sign in to assess the official publication and record objective evidence.</p></div>}
 <input type="hidden" name="site" value={site.id}/><input type="hidden" name="event" value={REGULATORY_EVENT}/><input type="hidden" name="revision" value={revision}/>
 <label>Reason for change<textarea name="reason" required maxLength={400}/></label>
 <button name="state" value="draft">Save draft</button> <button disabled={blocked} name="state" value="active">Activate v{revision}</button> {live!=="Inactive"&&<button name="state" value="paused">Pause</button>}
 </form></section><RegulatorySchedule key={schedule?.revision} {...{site,schedule,saveCadence,live}}/><ManualRegulatoryChecks {...{site,activeSettings,manualChecks,saveManualCheck,manualMessage,schedule}}/></div></div></>
}
