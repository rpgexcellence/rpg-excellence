'use client';
import {useState} from "react";
import Link from "next/link";
import {DAYS,DEFAULT_CADENCE,cadenceDescription,nextScheduledCheck} from "../../../../lib/aviation-regulatory-cadence.mjs";
import c from "./setup.module.css";
import {SOURCES} from "../../../../lib/aviation-regulatory-sources.mjs";
const utc=value=>value?new Date(value).toISOString().slice(0,16).replace("T"," ")+" UTC":"Not recorded";
export default function RegulatorySchedule({site,schedule,saveCadence,live}){
 const saved=schedule?.cadence||DEFAULT_CADENCE;
 const [frequency,setFrequency]=useState(saved.frequency),[weekday,setWeekday]=useState(saved.weekday);
 const rows=schedule?.health||[],healthy=rows.filter(r=>r.status==="ok"&&r.last_success_at).length;
 const mostRecent=rows.map(r=>r.last_attempt_at).filter(Boolean).sort().at(-1);
 const complete=rows.length===SOURCES.length&&healthy===SOURCES.length&&rows.every(r=>r.last_attempt_at===mostRecent);
 const allSuccess=rows.length===SOURCES.length&&rows[0]?.last_success_at&&rows.every(r=>r.last_success_at===rows[0].last_success_at)?rows[0].last_success_at:null;
 const now=new Date();
 return <section id="regulatory-schedule" className={c.delivery}>
  <small>Regulatory monitoring</small>
  <div className={c.scheduleHeading}><h2>Monitoring frequency</h2><b>{schedule?.enabled?"Daily scanner enabled":"Scanner unavailable / disabled"}</b></div>
  <div className={c.scheduleStats}>
   <div><small>Shared source scan</small><strong>Daily · 06:30 UTC</strong></div>
   <div><small>Source health</small><strong>{schedule?.health?healthy+" / "+SOURCES.length+" sources OK":"Unavailable"}</strong></div>
   <div><small>Last complete scan</small><strong>{utc(allSuccess)}</strong></div>
   <div><small>Next nominal scan</small><strong>{schedule?.enabled?utc(nextScheduledCheck(DEFAULT_CADENCE,now)):"Not scheduled"}</strong></div>
  </div>
  {mostRecent&&!complete&&<p role="status">Latest source validation is incomplete ({utc(mostRecent)}); review source health before relying on the listing.</p>}
  <p>The registered public official-source indexes are shared and scanned daily. Site frequency controls when new matching changes trigger management notifications; the register itself remains updated daily.</p>
  {schedule?.message&&<aside role="status">{schedule.message}</aside>}
  <form action={saveCadence} className={c.regulatoryForm}>
   <label>Management notification frequency<select name="frequency" value={frequency} onChange={e=>setFrequency(e.target.value)} disabled={!schedule}>
    <option value="daily">Daily (recommended)</option><option value="weekly">Weekly</option>
    <option disabled>Every 12 hours — requires faster hosting schedule</option><option disabled>Every 6 hours — requires faster hosting schedule</option>
   </select></label>
   {frequency==="weekly"&&<label>Weekly review day (UTC)<select name="weekday" value={weekday} onChange={e=>setWeekday(Number(e.target.value))} disabled={!schedule}>{DAYS.map((day,i)=><option key={day} value={i}>{day}</option>)}</select></label>}
   {frequency==="weekly"&&<p className={c.cadenceWarning}>Weekly notifications can delay awareness by up to six days during normal operation. Existing queued alerts are not postponed. Daily monitoring is recommended for time-sensitive changes. Missed weekly notification checks are caught up on subsequent daily scans.</p>}
   <div className={c.people}><b>Saved: {cadenceDescription(saved)}</b><div>Next nominal notification check: {live==="Inactive"?"Routing inactive":!schedule?.enabled?"Scanner disabled":utc(nextScheduledCheck(saved,now))}</div></div>
   <input type="hidden" name="site" value={site.id}/><input type="hidden" name="schedule_revision" value={schedule?.revision||1}/>
   <label>Reason for schedule change<textarea name="schedule_reason" required maxLength={400} disabled={!schedule}/></label>
   <button disabled={!schedule} type="submit">Save monitoring frequency</button>
  </form>
  <Link href="/portal/aerospace/preview?workspace=2">View regulatory register and scan health →</Link>
  {!!schedule?.history?.length&&<details className={c.scheduleHistory}><summary>Schedule change history</summary>{schedule.history.map(r=><p key={r.revision}><b>v{r.revision} · {cadenceDescription(r.settings)}</b> · {utc(r.created_at)} · {r.reason}</p>)}</details>}
 </section>;
}
