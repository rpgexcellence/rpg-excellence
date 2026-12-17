'use client';
import {useState} from 'react';
import QR from 'qrcode';
import styles from './security.module.css';

export default function Security({change,identity,email,strong,admin,rows,history,draft,factors,challenge,next}){
 const [tab,setTab]=useState('My security'),[busy,wait]=useState(false),[msg,say]=useState(''),[pending,setPending]=useState(null),[code,type]=useState(''),[id,select]=useState(factors[0]?.id||'');
 const [days,setDays]=useState(draft?.days??7),[reason,setReason]=useState(draft?.reason||''),[sim,simulate]=useState(false),[filter,show]=useState('');
 const requested=rows.find(x=>x.email===email)?.request;
 const groups={'Enrolled':rows.filter(x=>x.total),'Pending':rows.filter(x=>!x.total),'Restricted':[],'Recovery requests':rows.filter(x=>x.request)};
 async function run(op){
  if(busy)return;
  if(op==='remove'&&!confirm('Remove the selected authenticator? Check your backup device first.'))return;
  wait(true);say('');
  try{
   const result=await change({user:identity,op,id:pending?.id||id,code:code.replace(/[\s-]/g,''),days,reason});
   type('');
   if(result.error){say(result.error);return}
   if(op==='add'){
    const uri=new URL(result.uri);
    uri.pathname='/'+encodeURIComponent('RPG Excellence:'+email+(factors.length?' (backup)':''));
    uri.searchParams.set('issuer','RPG Excellence');
    setPending({id:result.id,secret:result.secret,image:await QR.toDataURL(uri.href,{width:270,margin:4})});
   }else if(op==='verify'){
    window.location.replace(challenge&&!pending?next:'/portal/security?verified=1');
   }else{
    setPending(null);say(({draft:'Draft saved. Enforcement remains off.',discard:'Setup cancelled.',request:'Recovery request recorded. No factor was removed.',cancel:'Request cancelled.',remove:'Device removed.'})[op]);
   }
  }catch{say('Could not confirm this action. Reload to check your account before retrying.')}
  finally{wait(false)}
 }
 return <main className={styles.wrap}>
 <header><small>RPG EXCELLENCE　 /　 LIVE PILOT</small><h1>Security &amp; Authentication</h1>Optional verification · Platform-wide enforcement is off</header>
 <nav>{['My security',...(admin?['Administration']:[]),'Activity'].map(x=><button key={x} disabled={!!pending||busy} aria-pressed={tab===x} onClick={()=>{setTab(x);say('')}}>{x}</button>)}</nav>
 {tab==='My security'&&<div className={styles.grid}>
 <section><small>SIGNED IN AS</small><h2>{email}</h2>
 <p>{strong?'✓ This session has passed MFA.':factors.length?'Verify this session with your authenticator.':'No verified authenticator yet.'}</p>
 {pending&&<><h3>Scan with your authenticator</h3>Choose Add account and scan this code once. Keep this page open and use the RPG Excellence entry for this email.
 <img src={pending.image} alt="Private authenticator enrolment QR code" width="270" height="270"/><details><summary>Manual setup key</summary><code>{pending.secret}</code></details></>}
 {!pending&&factors.length>0&&<label>Authenticator <select value={id} onChange={e=>select(e.target.value)}>{factors.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
 {(pending||factors.length>0)&&<form onSubmit={e=>{e.preventDefault();run('verify')}}><label>Six-digit code <input autoComplete="one-time-code" inputMode="numeric" value={code} onChange={e=>type(e.target.value)} /></label>
 <button disabled={busy}>Verify code</button></form>}
 {pending?<button disabled={busy} onClick={()=>run('discard')}>Cancel setup</button>:<>
 {factors.length<2&&(!factors.length||strong)&&<><aside>Verifying a new device can sign you out of other sessions for this account. Save any open work first.</aside><button disabled={busy} onClick={()=>run('add')}>{factors.length?'Add backup authenticator':'Set up authenticator'}</button></>}
 {strong&&factors.length>1&&<button disabled={busy} onClick={()=>run('remove')}>Remove selected device</button>}
 <p><a href={next}>{challenge?'Continue without verification during pilot':'Return to portal'} →</a></p></>}
 </section><section><h2>Account recovery</h2><p>{factors.length} verified devices</p>Register a second device after verification. If you lose access, record a request for administrator review. This pilot does not send email or reset devices.
 {factors.length>0&&<p><button disabled={busy||!!pending} onClick={()=>run(requested?'cancel':'request')}>{requested?'Cancel recovery request':'Request recovery'}</button></p>}
 <aside>Never share a QR code, setup key or sign-in code.</aside></section></div>}
 {tab==='Administration'&&<><section><h2>All users policy · Draft</h2>Impact preview covers the two pilot accounts only.
 <div className={styles.cards}>{Object.entries(groups).map(([k,v])=><button key={k} aria-pressed={filter===k} onClick={()=>show(k)}>{k}<b>{v.length}</b></button>)}</div>
 {filter&&(groups[filter].length?groups[filter].map(x=><p key={x.email}>{x.email} · {x.total} devices</p>):'No accounts')}</section>
 <section><h2>Authentication policy</h2>New users enrol at first login. Existing supplier invitation links remain unchanged.
 <label>Grace period <select value={days} onChange={e=>{setDays(Number(e.target.value));simulate(false)}}>{[0,1,3,7,14].map(d=><option key={d} value={d}>{d} days</option>)}</select></label>
 <label>Reason for change <input value={reason} maxLength={300} onChange={e=>setReason(e.target.value)}/></label>
 <button onClick={()=>simulate(true)}>Simulate impact</button><button disabled={busy||!strong||!reason.trim()} onClick={()=>run('draft')}>Save draft</button>
 {sim&&<aside>{groups.Pending.length} pilot accounts would be restricted after {days} days if still unenrolled. No access has changed.</aside>}
 <p>Verify your session before saving. Activation is unavailable during the pilot.</p></section></>}
 {tab==='Activity'&&<section><h2>My security activity</h2>{!history.length&&'No pilot events recorded.'}{history.map((x,i)=><p key={i}>{new Date(x.created_at).toUTCString()} · {({request:'Recovery requested',cancel:'Request cancelled',verified:'Code verified',enrolled:'Device enrolled',removed:'Device removed',draft:'Policy draft saved'})[x.kind]} {x.reason}</p>)}</section>}
 <div role="status">{busy?'Working…':msg}</div></main>
}