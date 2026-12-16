'use client';
import {useState} from 'react';
import Link from 'next/link';
import {events,labels,resolve,groups} from '../../../../lib/communication-model.mjs';
import c from './setup.module.css';
export default function Setup({site,people,eventKey,initial,revision,save,live,message}){
 const [group,title,choices]=events[eventKey], [draft,set]=useState(initial||{first:eventKey==='finding_l1'?choices:choices.slice(0,2),follow:[choices.at(-1)],delay:30}),[sim,test]=useState(false);
 const href=k=>'?site='+site.id+'&event='+k;
 let blocked=false;
 const panels=['first','follow'].map((field,n)=>{
 const plan=resolve(draft[field],people,site);
 if(!plan.people.length||plan.missing.length)blocked=true;
 return <div key={field}><h3><span>0{n+1}</span>{n?'Escalate if unacknowledged':'Notify immediately'}</h3><div className={c.roles}>{choices.map(i=><label key={i}><input type="checkbox" name={field} value={i} checked={draft[field].includes(i)} onChange={e=>{test(false);set({...draft,[field]:e.target.checked?[...draft[field],i]:draft[field].filter(x=>x!==i)})}}/>{labels[i]}</label>)}</div>
 <div className={c.people}><b>{plan.people.length} eligible</b>{plan.people.map((p,i)=><div key={i}>{p.name} <span>· {p.matched.join(', ')}</span></div>)}</div>
 {!!plan.missing.length&&<aside>Missing coverage · {plan.missing.join(', ')}</aside>}</div>
 });
 return <><div className={c.routes}><nav aria-label="Communication category">{groups.map((g,i)=><Link key={g} aria-current={group===i} href={href(Object.keys(events).find(k=>events[k][0]===i))}>{g}</Link>)}</nav>
 <nav aria-label="Event type">{Object.keys(events).filter(k=>events[k][0]===group).map(k=><Link key={k} aria-current={k===eventKey} href={href(k)}>{events[k][1]}</Link>)}</nav></div>{eventKey==='finding_l1'&&<aside>Only Level 1 findings trigger immediate alerts. Choose authorised NC recipients for both stages. Level 2 remains in My Work.</aside>}{eventKey==='aviation'&&<aside>An active aviation rule replaces the default aviation email route for this site.</aside>}
 {message&&<aside role="status">{message}</aside>}
 <form action={save} className={c.cols}><section><div className={c.heading}><div><small>{site.site_name}</small><h2>{title}</h2></div><b data-live={live!=='Inactive'}>{live}</b></div>{panels}</section>
 <section className={c.delivery}><small>Email & portal</small><h2>Delivery settings</h2><label>Escalate after <select name="delay" value={draft.delay} onChange={e=>{test(false);set({...draft,delay:Number(e.target.value)})}}>{[15,30,60,240].map(x=><option value={x} key={x}>{x} minutes</option>)}</select></label>
 <p>Each address receives one notification per stage. Acknowledging the alert stops escalation and leaves the record open.</p>
 <button type="button" onClick={()=>test(true)}>Simulate notification</button>
 {sim&&<aside>{blocked?'Missing recipients. Review both stages.':'RPG Excellence | New alert · '+title+' — Sign in to review and acknowledge. Escalation after '+draft.delay+' min.'} No email sent.</aside>}
 <input type="hidden" name="site" value={site.id}/><input type="hidden" name="event" value={eventKey}/><input type="hidden" name="revision" value={revision}/>
 <p><label>Reason for change<textarea name="reason" required maxLength={400}/></label></p>
 <button name="state" value="draft">Save draft</button> <button disabled={blocked} name="state" value="active">Activate v{revision}</button> {live!=='Inactive'&&<button name="state" value="paused">Pause</button>}<p>Save a draft before switching rules. Activation applies to new internal reports only.</p></section></form></>
}