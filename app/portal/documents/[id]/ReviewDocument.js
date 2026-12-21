'use client';
import {useState,useRef} from 'react';
import {recordPeriodicReview} from '../actions';
import s from '../documents.module.css';

export default function ReviewDocument({organizationId,id,stamp,reference,reviewer,owner,today}) {
 const dialog=useRef(null);
 const [choice,setChoice]=useState(''),[months,setMonths]=useState('12'),[busy,setBusy]=useState(false);
 const date=new Date(today+'T00:00:00Z');
 const day=date.getUTCDate();
 date.setUTCMonth(date.getUTCMonth()+Number(months||0),1);
 date.setUTCDate(Math.min(day,new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()));
 const tomorrow=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
 return <>
 <button type="button" className={s.recordPrimary} onClick={()=>dialog.current.showModal()}>Review / Edit</button>
 <dialog ref={dialog} aria-labelledby="review-title" className={s.periodic}>
 <form action={recordPeriodicReview} onSubmit={()=>setBusy(true)}>
 <input type="hidden" name="organization_id" value={organizationId}/>
 <input type="hidden" name="id" value={id}/><input type="hidden" name="stamp" value={stamp}/>
 <header><strong>{reference}</strong><h2 id="review-title">Review controlled document</h2>
 <p>{reviewer} · {today} UTC</p></header>
 <label>Review decision<select name="outcome" required value={choice} onChange={e=>setChoice(e.target.value)}>
 <option value="">Select a decision</option>
 <option value="no_change">No change required</option>
 <option value="revision">New revision required</option>
 <option value="moc">Management of Change required</option>
 <option value="follow_up">Further review required</option>
 <option value="withdraw">Obsolete – withdraw document</option>
 </select></label>
 <label>{choice==='follow_up'?'Findings and actions for '+owner:'Review findings and justification'}<textarea name="reason" rows={3} required maxLength={4000}/></label>
 {choice==='revision'&&<><p>The current copy stays in force while you edit a new draft.</p><label>New revision<input required name="revision" maxLength={40}/></label><label>Impact and implementation<textarea required name="impact" rows={3}/></label></>}
 {choice==='no_change'&&<label>Review interval<select name="months" value={months} onChange={e=>setMonths(e.target.value)}>{[3,6,12,24,36].map(n=><option key={n} value={n}>{n} months</option>)}<option value="">Custom date</option></select></label>}
 {choice==='no_change'&&months&&<strong>Next review · {date.toLocaleDateString('en-GB',{timeZone:'UTC',dateStyle:'long'})}</strong>}
 {(choice==='follow_up'||(choice==='no_change'&&!months))&&<label>{choice==='follow_up'?'Follow-up date':'Next review date'}<input type="date" name="date" min={tomorrow} required/></label>}
 {choice==='moc'&&<p>Save the review and continue to the linked change form. Complete that form to create the change record.</p>}
 {choice==='withdraw'&&<label><span><input required type="checkbox" name="confirm" value="yes"/> I confirm immediate withdrawal of this current revision.</span></label>}
 <label>Supporting evidence (optional) · PDF, PNG or JPEG up to 3 MB<input type="file" name="evidence" accept=".pdf,.png,.jpg,.jpeg"/></label>
 <footer><button type="button" className={s.recordButton} onClick={()=>dialog.current.close()}>Cancel</button>
 <button disabled={busy} className={s.recordPrimary}>{busy?'Saving…':choice==='withdraw'?'Withdraw now':choice==='revision'?'Create revision draft':choice==='moc'?'Continue to MoC':'Record review'}</button></footer>
 </form></dialog></>
}