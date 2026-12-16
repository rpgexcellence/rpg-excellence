import {inbox} from './data';
import {read} from '../../../lib/communication-server';
import {notFound,redirect} from 'next/navigation';
import Link from 'next/link';
async function acknowledge(fd){
 'use server';
 const id=fd.get('id'),{rows,db,user}=await inbox(id);
 if(!id||!rows.length)notFound();
 await read(db.from('communication_runs').update({ack_at:new Date().toISOString(),ack_by:user.id,next_at:null}).eq('id',id).is('ack_at',null));
 redirect('/portal/communication-inbox');
}
export default async function Inbox({searchParams}){
 const {rows}=await inbox((await searchParams).run);
 return <section><h1>Communication inbox</h1>{!rows.length&&'No accessible notifications.'}{rows.map(r=><form key={r.run_id+r.stage} action={acknowledge}><input type="hidden" name="id" value={r.run_id}/><Link href={'/portal/incidents/'+r.communication_runs.incident_id}>{r.stage===1?'Alert':'Escalation'} · Open case {r.run_id.slice(0,8)}</Link> {r.communication_runs.ack_at?'Acknowledged':<button>Acknowledge</button>}</form>)}</section>
}