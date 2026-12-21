'use client';
import {useState} from "react";
import {frameworkFor,coverageFor,levelLabel,MANUAL_OUTCOMES,manualFollowups} from "../../../../lib/aviation-global-frameworks.mjs";
import c from "./setup.module.css";
export default function ManualRegulatoryChecks({site,activeSettings,manualChecks=[],saveManualCheck,manualMessage,schedule}){
 const authorities=activeSettings?.authorities||[];
 const [key,setKey]=useState(authorities[0]||""),f=frameworkFor(key),levels=coverageFor(key,activeSettings);
 const [outcome,setOutcome]=useState(MANUAL_OUTCOMES[0]);
 const followups=manualFollowups(activeSettings,manualChecks,schedule?.health,schedule?.enabled);
 return <section className={c.delivery} id="regulatory-manual">
  <small>Authorised source review</small><h2>Manual monitoring &amp; evidence</h2>
  <p>For unindexed, inaccessible or licensed sources, check the authorised publication and record only the reference, evidence location and outcome. Potential changes require management handoff; this manual entry does not send an automatic email.</p>
  {!!followups.length&&<div className={c.people}><b>Manual follow-up required · {followups.length} selected coverage levels</b>{followups.map(x=><div key={x.authority+":"+x.level}><strong>{frameworkFor(x.authority)?.label} · {levelLabel(x.level)}</strong><p>{x.status} · {x.check?`Recent recorded check: ${x.check.created_at.slice(0,16)} UTC — ${x.check.settings.outcome}`:"No recent check recorded"}</p></div>)}<p>Use authorised sources, record the outcome and notify management manually. A recorded check does not establish ongoing compliance.</p></div>}
 {manualMessage&&<aside role="status">{manualMessage}</aside>}
  {!authorities.length?<p>Activate a monitoring scope first.</p>:<form action={saveManualCheck} className={c.regulatoryForm}>
   <input type="hidden" name="site" value={site.id}/>
   <label>Framework<select name="authority" value={key} onChange={e=>setKey(e.target.value)}>{authorities.map(k=><option key={k} value={k}>{frameworkFor(k)?.label||k}</option>)}</select></label>
   {f?.url&&<a href={f.url} target="_blank" rel="noreferrer">Open official source ↗</a>}
   <label>Coverage checked<select name="level" key={key} required>{levels.map(v=><option value={v} key={v}>{levelLabel(v)}</option>)}</select></label>
   <label>Outcome<select name="outcome" value={outcome} onChange={e=>setOutcome(e.target.value)}>{MANUAL_OUTCOMES.map(v=><option key={v}>{v}</option>)}</select></label>
   <label>Publication / authority reference<input name="reference" required maxLength={200} placeholder="Document ID, edition or official publication reference"/></label>
   <label>Objective evidence reference and check notes<textarea name="evidence" required minLength={10} maxLength={400} placeholder="Controlled evidence location, review summary or source access issue"/></label>
   <label>Management handoff / action reference<input name="handoff" maxLength={200} required={outcome===MANUAL_OUTCOMES[1]} placeholder="Assigned assessment, CAPA, MOC or other record"/></label>
   <button type="submit">Record manual source check</button>
  </form>}
  <div className={c.people}><b>Recent manual checks</b>{!manualChecks.length?<p>No manual checks recorded for this site.</p>:manualChecks.slice(0,8).map(r=><div key={r.id}><strong>{frameworkFor(r.settings?.authority)?.label||r.settings?.authority} · {levelLabel(r.settings?.level)}</strong><p>{r.settings?.outcome} · {r.created_at?.slice(0,16)} UTC</p><p>{r.settings?.reference} — {r.settings?.evidence}{r.settings?.handoff?" · Handoff: "+r.settings.handoff:""}</p></div>)}</div>
 </section>;
}
