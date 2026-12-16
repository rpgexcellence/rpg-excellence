'use client';
import {useState} from 'react';
import Link from 'next/link';
import {events,labels,groups} from '../../../../lib/communication-model.mjs';
import c from './setup.module.css';
export default function Setup({site,coverage,eventKey,initial,revision,save,live,message}){
 const [group,title,choices]=events[eventKey], [draft,set]=useState(initial||{first:eventKey==='finding_l1'?choices:choices.slice(0,2),follow:[choices.at(-1)],delay:30}),[sim,test]=useState(false);
 const href=k=>'?site='+site.id+'&event='+k;
 const stages=['first','follow'].map(field=>{
   const roles=draft[field];
   const covered=roles.filter(i=>coverage[i]?.length);
   const missing=roles.filter(i=>!coverage[i]?.length);
   const count=new Set(covered.flatMap(i=>coverage[i])).size;
   return {field,covered,missing,count};
 });
 const blocked=stages.some(stage=>!stage.count||stage.missing.length);
 const panels=stages.map(({field,missing,count},n)=>{
 return <div key={field}><h3><span>0{n+1}</span>{n?'Escalate if unacknowledged':'Notify immediately'}</h3><div className={c.roles}>{choices.map(i=><label key={i} data-gap={missing.includes(i)}><input type="checkbox" name={field} value={i} checked={draft[field].includes(i)} onChange={e=>{test(false);set({...draft,[field]:e.target.checked?[...draft[field],i]:draft[field].filter(x=>x!==i)})}}/><span>{labels[i]}</span>{draft[field].includes(i)&&<small>{missing.includes(i)?'No coverage':'Covered'}</small>}</label>)}</div>
 <div className={c.people}><b>{count} eligible {count===1?'recipient':'recipients'}</b>{!draft[field].length&&' · Select at least one role.'}</div>
 {!!missing.length&&<aside><b>Missing coverage</b><ul>{missing.map(i=><li key={i}>{labels[i]} <Link target="_blank" rel="noopener noreferrer" href={i>=18?'/portal/aerospace/preview?workspace=7':i===1||i===2?'/portal/company/setup':'/portal/company/people'} aria-label={'Assign person for '+labels[i]+' in a new tab'}>Assign person ↗</Link></li>)}</ul>Check the appointment, site scope and module access. Reload after saving changes.</aside>}</div>
 });
 return <><div className={c.routes}><nav aria-label="Communication category">{groups.map((g,i)=><Link key={g} aria-current={group===i} href={href(Object.keys(events).find(k=>events[k][0]===i))}>{g}</Link>)}</nav>
 <nav aria-label="Event type">{Object.keys(events).filter(k=>events[k][0]===group).map(k=><Link key={k} aria-current={k===eventKey} href={href(k)}>{events[k][1]}</Link>)}</nav></div>{eventKey==='finding_l1'&&<aside>Only Level 1 findings trigger immediate alerts. Choose authorised NC recipients for both stages. Level 2 remains in My Work.</aside>}{eventKey==='aviation'&&<aside>An active aviation rule replaces the default aviation email route for this site.</aside>}
 {message&&<aside role="status">{message}</aside>}
 <form action={save} className={c.cols}><section><div className={c.heading}><div><small>{site.site_name}</small><h2>{title}</h2></div><b data-live={live!=='Inactive'}>{live}</b></div>{panels}</section>
 <section className={c.delivery}><small>Email & portal</small><h2>Delivery settings</h2><label>Escalate after <select name="delay" value={draft.delay} onChange={e=>{test(false);set({...draft,delay:Number(e.target.value)})}}>{[15,30,60,240].map(x=><option value={x} key={x}>{x} minutes</option>)}</select></label>
 <p>Each address receives one notification per stage. Acknowledging the alert stops escalation and leaves the record open.</p>
 <button type="button" onClick={()=>test(true)}>Simulate notification</button>
 {sim&&<div className={c.preview} role="status">
 <small>Simulation · No email sent</small>
 <h3>{blocked?'Incomplete coverage':'Both stages covered'}</h3>
 {stages.map(({field,covered,missing,count},n)=><div key={field}>
 <b>{n?'After '+draft.delay+' minutes if unacknowledged':'Immediately'} · {count} {count===1?'recipient':'recipients'}</b>
 <p>{covered.length?covered.map(i=>labels[i]).join(' · '):'No eligible roles selected.'}</p>
 {!!missing.length&&<p className={c.missing}>Missing coverage · {missing.map(i=>labels[i]).join(', ')}</p>}
 <strong>RPG Excellence | {n?'Escalation':'New alert'} · {title}</strong>
 </div>)}
 <p>Sign in to review and acknowledge this internal notification. No case details are included in email.</p>
 <Link href="/portal/tasks#alerts">My Tasks &amp; Approvals →</Link>
 {blocked&&<p className={c.missing}>Activation requires coverage for all selected roles in both stages.</p>}
 </div>}
 <input type="hidden" name="site" value={site.id}/><input type="hidden" name="event" value={eventKey}/><input type="hidden" name="revision" value={revision}/>
 <p><label>Reason for change<textarea name="reason" required maxLength={400}/></label></p>
 <button name="state" value="draft">Save draft</button> <button disabled={blocked} name="state" value="active">Activate v{revision}</button> {live!=='Inactive'&&<button name="state" value="paused">Pause</button>}<p>Save a draft before switching rules. Activation applies to new records only.</p></section></form></>
}