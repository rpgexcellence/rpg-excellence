import {inbox} from '../communication-inbox/data';
import {read} from '../../../lib/communication-server';
import {events} from '../../../lib/communication-model.mjs';
import {notFound} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import Link from 'next/link';
import c from './alerts.module.css';
import SyncBadge from './SyncBadge';

async function acknowledge(fd){
 'use server';
 const id=fd.get('id');
 if(typeof id!=='string'||!id)notFound();
 const {rows,db,user,org}=await inbox(id);
 if(!rows.length)notFound();
 if(rows[0].regulatory){
  await read(db.from("aviation_regulatory_alerts").update({ack_at:new Date().toISOString()}).eq("id",id).eq("organization_id",org).eq("user_id",user.id).is("ack_at",null));
 }else await read(db.from('communication_runs').update({ack_at:new Date().toISOString(),ack_by:user.id,next_at:null}).eq('id',id).is('ack_at',null));
 revalidatePath('/portal/tasks');
}
function stamp(date){return new Date(date).toISOString().slice(0,16).replace('T',' ')+' UTC'}
export default async function TaskAlerts({run}){
 let rows;
 try{
   rows=(await inbox()).rows;
   if(run&&/^[a-f0-9-]{36}$/i.test(run)&&!rows.some(r=>r.run_id===run))rows.push(...(await inbox(run)).rows);
 }catch{return <section className={c.box} id="alerts" role="status">Task alerts unavailable. Refresh to retry.</section>}
 const pending=rows.filter(r=>!r.communication_runs.ack_at);
 const history=rows.filter(r=>r.communication_runs.ack_at);
 function flag(r){
   const x=r.communication_runs;
   return <article key={r.run_id} data-selected={run===r.run_id} data-state={x.ack_at?'done':(r.stage===2||x.finding_id)?'urgent':'pending'}>
    <strong>{x.communication_rules.revision<0?'TEST ONLY · ':''}{x.ack_at?'Acknowledged':r.stage===2?'Escalated':'Awaiting acknowledgement'} · {events[x.communication_rules.event_key]?.[1]||'Incident'}</strong>
    <div>{stamp(r.created_at)} · {r.run_id.slice(0,8)}</div>
    {x.ack_at&&<div>Acknowledged {stamp(x.ack_at)}</div>}
    {r.regulatory&&<><div><b>{r.publication.authority} · {r.publication.change}</b> · {r.publication.title}</div><small>Potential relevance only. Confirm applicability, retain objective evidence and notify the responsible assessor. Email: {r.delivery==='accepted'?'Provider accepted (not proof of delivery)':r.delivery}.</small></>}
    <form action={acknowledge}><input type="hidden" name="id" value={r.run_id}/>{r.regulatory?<a href={r.publication.url} target="_blank" rel="noreferrer">Official publication ↗</a>:x.finding_id?<Link href={'/portal/internal-audit-actions/'+x.finding_id}>Open finding →</Link>:<Link href={'/portal/incidents/'+x.incident_id}>Open case →</Link>}
    {!x.ack_at&&<button type="submit">Acknowledge</button>}</form>
   </article>
 }
 return <section id="alerts" className={c.box} data-pending={pending.length>0} aria-labelledby="flag-title">
   <SyncBadge count={pending.length}/>
   <h2 id="flag-title"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 22V3c5-4 9 4 15 0v11c-6 4-10-4-15 0"/></svg>My alerts <span data-active={pending.length>0}>{pending.length}</span>{pending.length>0&&<small>{pending.some(r=>r.stage===2)?'Escalated':'Action required'}</small>}</h2>
   {run&&!rows.some(r=>r.run_id===run)&&<p>This alert is unavailable to this account.</p>}
   {pending.length?<><p>Acknowledgement records receipt; for case alerts it stops escalation. It does not establish applicability, implementation or regulatory compliance.</p>{pending.sort((a,b)=>Number(b.run_id===run)-Number(a.run_id===run)||b.stage-a.stage).map(flag)}</>:<p>No alerts awaiting acknowledgement.</p>}
   {!!history.length&&<details open={history.some(r=>r.run_id===run)}><summary>Recently acknowledged ({history.length})</summary>{history.map(flag)}</details>}
 </section>
}