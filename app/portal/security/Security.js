'use client';
import {useState} from 'react';
import QR from 'qrcode';
import styles from './security.module.css';

/*ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const icons={
'fingerprint':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
  <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
  <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
  <path d="M2 12a10 10 0 0 1 18-6" />
  <path d="M2 16h.01" />
  <path d="M21.8 16c.2-2 .131-5.354 0-6" />
  <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
  <path d="M8.65 22c.21-.66.45-1.32.57-2" />
  <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
</svg>,
'smartphone':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <rect x="6" y="2" width="12" height="20" rx="2" ry="2" />
  <path d="M12 18h.01" />
</svg>,
'scan-qr-code':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d="M17 12v4a1 1 0 0 1-1 1h-4" />
  <path d="M17 3h2a2 2 0 0 1 2 2v2" />
  <path d="M17 8V7" />
  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
  <path d="M3 7V5a2 2 0 0 1 2-2h2" />
  <path d="M7 17h.01" />
  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
  <rect x="7" y="7" width="5" height="5" rx="1" />
</svg>,
'key-round':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />
  <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />
</svg>,
'shield':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
</svg>,
'shield-check':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
  <path d="m9 12 2 2 4-4" />
</svg>,
'life-buoy':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <circle cx="12" cy="12" r="10" />
  <path d="m4.93 4.93 4.24 4.24" />
  <path d="m14.83 9.17 4.24-4.24" />
  <path d="m14.83 14.83 4.24 4.24" />
  <path d="m9.17 14.83-4.24 4.24" />
  <circle cx="12" cy="12" r="4" />
</svg>,
'arrow-right':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d="M5 12h14" />
  <path d="m12 5 7 7-7 7" />
</svg>,
'info':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <circle cx="12" cy="12" r="10" />
  <path d="M12 16v-4" />
  <path d="M12 8h.01" />
</svg>,
'lock-keyhole':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <circle cx="12" cy="16" r="1" />
  <rect x="3" y="10" width="18" height="12" rx="2" />
  <path d="M7 10V7a5 5 0 0 1 10 0v3" />
</svg>,
'history':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
  <path d="M3 3v5h5" />
  <path d="M12 7v5l4 2" />
</svg>,
'sliders-horizontal':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d="M10 5H3" />
  <path d="M12 19H3" />
  <path d="M14 3v4" />
  <path d="M16 17v4" />
  <path d="M21 12h-9" />
  <path d="M21 19h-5" />
  <path d="M21 5h-7" />
  <path d="M8 10v4" />
  <path d="M8 12H3" />
</svg>,
'clock':
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <circle cx="12" cy="12" r="10" />
  <path d="M12 6v6l4 2" />
</svg>,
};

function Recovery({change,identity,recovery:r,strong,count,standalone}){
 const [address,email]=useState(''),[pin,setPin]=useState(''),[key,setKey]=useState(''),[issued,issue]=useState(''),[busy,wait]=useState(false),[msg,say]=useState(''),[mode,setMode]=useState('');
 async function act(op){
  if(busy)return;
  if(op==='finish'&&!confirm('Remove the lost authenticator, consume the emergency code and set up a replacement now?'))return;
  wait(true);say('');
  try{
   const result=await change({user:identity,op:'recovery',action:op,address,pin,key});
   if(result.error)return say(result.error);
   if(result.reset)return window.location.replace('/verify-mfa?next=%2Fportal%2Fsecurity');
   if(result.refresh)return window.location.reload();
   if(result.sent){setMode(op);setPin('');say('Check your recovery inbox. The code expires in 10 minutes.')}
   if(result.key){issue(result.key);setMode('');setPin('')}
  }catch{say('Could not confirm the action. Refresh and check your status.')}
  finally{wait(false)}
 }
 const button=(op,title)=><button className="createButton" type="button" disabled={busy} onClick={()=>act(op)}>{title}</button>;
 if(issued)return <div role="status"><strong>Recovery email verified</strong><p>Write down this single-use emergency code and store it safely offline. It will only be shown once. Previous codes no longer work.</p><code style={{overflowWrap:'anywhere',userSelect:'all'}}>{issued}</code><p><button onClick={()=>window.location.reload()}>I’ve saved my code</button></p></div>;
 if(!count)return <p>Verify an authenticator first, then register a recovery email in My security.</p>;
 if(r.phase==='resetting')return <p>Reset in progress. Contact support if this message persists.</p>;
 if(r.phase!=='idle')return <div>{r.phase==='review'?<><p>Another platform administrator must verify your identity and approve this request within one hour. Keep this session open.</p><button type="button" onClick={()=>window.location.reload()}>Check approval</button></>:<><p>Checks complete. Have your replacement authenticator ready. Register a new emergency code after setup.</p>{button('finish','Remove lost authenticator and replace')}</>}{button('stop','Cancel recovery')}<p role="status">{msg}</p></div>;
 return <div className="loginForm" style={{display:'grid',gap:12,minWidth:0}}>
 {strong&&!standalone&&<><p>{r.ready?'Verified recovery address · '+r.mask:'Add a separate email address you can access if your phone is lost.'}</p>
 <label>Recovery email<input type="email" autoComplete="off" style={{width:'100%',boxSizing:'border-box'}} value={address} onChange={e=>email(e.target.value)}/></label>
 {button('setup',r.ready?'Verify address and replace emergency code':'Send verification code')}</>}
 {count>1?<p>Use your backup authenticator to sign in, then remove the lost device in My security.</p>:r.ready?<details><summary>Lost your authenticator?</summary><p>Use your verified recovery email and saved emergency code. Platform administrators also need independent approval.</p>{button('send','Send recovery code')}</details>:(!strong||standalone)?<p>No recovery email and emergency code available. Contact your administrator for identity checks.</p>:null}
 {mode&&<><label>Eight-digit email code<input autoComplete="one-time-code" inputMode="numeric" value={pin} onChange={e=>setPin(e.target.value)}/></label>
 {mode==='send'&&<label>Saved emergency code<input type="password" autoComplete="off" value={key} onChange={e=>setKey(e.target.value)}/></label>}
 {button('confirm',mode==='setup'?'Verify recovery email':'Verify recovery details')}</>}
 <div role="status">{busy?'Working…':msg}</div></div>
}
export default function Security({directory=[],audit=[],activity,platform,companyName,local,members=[],recovery,change,identity,policy,email,strong,admin,rows,history,draft,factors,challenge,next,standalone=false,optional=true}){
 const [tab,setTab]=useState(admin?'Platform security':local?'Company security':activity?'Activity':'My security'),[busy,wait]=useState(false),[msg,say]=useState(''),[pending,setPending]=useState(null),[code,type]=useState(''),[id,select]=useState(factors[0]?.id||'');
 const [days,setDays]=useState(draft?.days??7),[reason,setReason]=useState(policy?.activated_at?'':draft?.reason||''),[sim,simulate]=useState(false),[filter,show]=useState('');
 const requested=rows.find(x=>x.email===email)?.request;
 const groups={'Enrolled':rows.filter(x=>x.total),'Pending':rows.filter(x=>!x.total&&!x.restricted),'Restricted':rows.filter(x=>x.restricted),'Recovery requests':rows.filter(x=>x.request)};
 const recoveryPanel=<Recovery {...{change,identity,recovery,strong,standalone}} count={factors.length}/>;
 async function review(action,item){
  if(busy||!confirm(action==='approve'?'Confirm you independently verified this person’s identity and approve replacement of their authenticator.':'Decline this request?'))return;
  wait(true);
  try{
   const result=await change({user:identity,op:'recovery',action,...item});
   if(result.error)say(result.error);else window.location.reload();
  }catch{say('Refresh and check the recovery queue.')}finally{wait(false)}
 }
 async function run(op){
  if(busy)return;
  if(op==='activate'&&!confirm('Require MFA for every account? Enrolled users must verify immediately. Existing unenrolled users have '+days+' days. New users must enrol at first sign-in.'))return;
  if(op==='rollback'&&!confirm('Return every account to optional MFA immediately? Registered devices will be retained.'))return;
  if(op==='remove'&&!confirm('Remove the selected authenticator? Check your backup device first.'))return;
  wait(true);say('');
  try{
   const result=await change({user:identity,op,expected:op==='activate'?draft?.id:policy?.activated_at,simulated:sim,id:pending?.id||id,code:code.replace(/[\s-]/g,''),days,reason});
   type('');
   if(result.error){say(result.error);return}
   if(op==='activate'||op==='rollback'){window.location.reload();return}
   if(op==='add'){
    const uri=new URL(result.uri);
    uri.pathname='/'+encodeURIComponent('RPG Excellence:'+email+(factors.length?' (backup)':''));
    uri.searchParams.set('issuer','RPG Excellence');
    setPending({id:result.id,secret:result.secret,image:await QR.toDataURL(uri.href,{width:270,margin:4})});
   }else if(op==='verify'){
    window.location.replace(challenge?next:'/portal/security?verified=1');
   }else{
    setPending(null);say(({draft:'Draft saved. Enforcement remains off.',discard:'Setup cancelled.',request:'Recovery request recorded. No factor was removed.',cancel:'Request cancelled.',remove:'Device removed.'})[op]);
   }
  }catch{say('Could not confirm this action. Reload to check your account before retrying.')}
  finally{wait(false)}
 }
 const [query,search]=useState('');
 const backupGaps=rows.filter(x=>x.total===1).length;
 const [scope,setScope]=useState('all'),[panel,pick]=useState('Overview');
 const matches=x=>scope==='all'||(scope==='none'?!x.companies.length:x.companies.includes(Number(scope)));
 const visible=(panel==='Recovery requests'?groups['Recovery requests']:groups[filter]||rows).filter(x=>matches(x)&&x.email.toLowerCase().includes(query.trim().toLowerCase()));
 const companyNames=x=>x.companies.map(i=>directory[i].name).join(' · ')||'No active company link';
 const navigate=x=>{pick(x);show('');search('');setScope('all');say('')};
 const steps=[['smartphone','Open your authenticator app','Use Microsoft Authenticator or Google Authenticator on your phone.'],['scan-qr-code','Scan your personal QR code','Select Add account in the app, then scan the code shown in the next step.'],['key-round','Verify the six-digit code','Enter the code from the RPG Excellence entry for this email address.']];
 if(standalone)return <div className="mfaStep">
  <div className="mfaAccount">Signing in as <strong>{email}</strong></div>
  {pending&&<div>
   <p>Scan this QR code with your authenticator app. Keep the code and setup key private.</p>
   <img src={pending.image} alt="Authenticator setup QR code" width="270"/>
   <details><summary>Enter a setup key manually</summary><p>On this phone, copy the key. In your authenticator app, add a time-based account manually, paste the key and return here with the six-digit code.</p><code style={{overflowWrap:'anywhere'}}>{pending.secret}</code> <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(pending.secret);say('Setup key copied. Clear your clipboard after setup.')}catch{say('Select the key and copy it manually.')}}}>Copy setup key</button></details>
  </div>}
  <div role="status">{msg}</div>
  {pending||factors.length>0?<form className="loginForm" onSubmit={e=>{e.preventDefault();run('verify')}}>
   {!pending&&(factors.length>1?<label>Authenticator<select value={id} disabled={busy} onChange={e=>{select(e.target.value);type('');say('')}}>{factors.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>:<span>Authenticator · {factors[0].name}</span>)}
   <label>Six-digit code<input required autoComplete="one-time-code" inputMode="numeric" value={code} disabled={busy} onChange={e=>type(e.target.value)}/></label>
   <button className="primaryButton" disabled={busy}>{busy?'Please wait…':'Verify and continue →'}</button>
   {pending&&<button type="button" className="createButton" disabled={busy} onClick={()=>run('discard')}>Cancel setup</button>}
  </form>:<><p>Save your work first. Verifying a new device may sign you out of other sessions.</p><button className="primaryButton" disabled={busy} onClick={()=>run('add')}>Set up authenticator →</button></>}
  {optional&&!pending&&<a href={next}>Continue without verification while MFA is optional →</a>}
  {factors.length>0&&!pending&&<details>
   <summary>{requested?'Recovery request pending':'Can’t access your authenticator?'}</summary>
   {recoveryPanel}
  </details>}
 </div>;
 return <main className={styles.wrap}>
 {!admin&&<>
 <header><div className={styles.art}>{icons.fingerprint}</div><small>ACCOUNT SECURITY　 /　 MULTI-FACTOR AUTHENTICATION</small><h1>{challenge?'Complete your sign-in':'Security & Authentication'}</h1>{challenge?'Use the authenticator for this account.':'Manage your sign-in methods, recovery options and security activity.'}</header>
 {!challenge&&<nav>{['My security',...(companyName?['Company security']:[]),...(strong?['Activity']:[])].map(x=><button key={x} disabled={!!pending||busy} aria-pressed={tab===x} onClick={()=>{
  if(tab===x)return;
  if(x==='Company security'||local){
   const suffix=x==='Company security'?'?scope=company':x==='Activity'?'?view=activity':'';
   window.location.assign('/portal/security'+suffix);
  }else{setTab(x);say('')}
 }}>{icons[{'My security':'shield-check','Company security':'sliders-horizontal','Platform security':'shield-check',Activity:'history'}[x]]}{x}</button>)}<span>Policy　<strong>{optional?'Optional MFA':'Mandatory MFA'}</strong></span></nav>}
 {!strong&&!challenge&&<aside>Verify your session to access security history and any administrator controls.</aside>}
 {tab==='My security'&&<div className={styles.grid} style={challenge?{display:'block'}:undefined}>
 <section><div className={styles.title}><i>{icons.smartphone}</i><h2>{pending?'Connect your authenticator':!factors.length?'Set up your authenticator':strong?'Manage authenticators':'Verify your sign-in'}</h2>
 <span data-ok={strong}>{icons[strong?'shield-check':'clock']}{strong?'Verified':factors.length?'Code required':pending?'In progress':'Not set up'}</span></div>
 <p>{!factors.length?'Add a second sign-in step for ':'Signed in as '}<strong>{email}</strong></p>
 {!pending&&!factors.length&&<div className={styles.steps}>{steps.map(([icon,title,detail],n)=><div key={icon}><i>{icons[icon]}</i><div><strong>{n+1}. {title}</strong><br/>{detail}</div></div>)}</div>}
 {pending&&<><h3>Scan with your authenticator</h3>Choose Add account and scan this code once. Keep this page open and use the RPG Excellence entry for this email.
 <img src={pending.image} alt="Private authenticator enrolment QR code" width="270" height="270"/><details><summary>Manual setup key</summary><p>On this phone, copy the key. In your authenticator app, add a time-based account manually, paste the key and return here with the six-digit code.</p><code style={{overflowWrap:'anywhere'}}>{pending.secret}</code> <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(pending.secret);say('Setup key copied. Clear your clipboard after setup.')}catch{say('Select the key and copy it manually.')}}}>Copy setup key</button></details></>}
 {!pending&&factors.length>0&&<label>Authenticator <select value={id} onChange={e=>select(e.target.value)}>{factors.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
 {(pending||factors.length>0)&&<form onSubmit={e=>{e.preventDefault();run('verify')}}><label>Six-digit code <input autoComplete="one-time-code" inputMode="numeric" value={code} onChange={e=>type(e.target.value)} /></label>
 <button disabled={busy}>Verify code</button></form>}
 {pending?<button disabled={busy} onClick={()=>run('discard')}>Cancel setup</button>:<>
 {factors.length<2&&(!factors.length||strong)&&<><button disabled={busy} onClick={()=>run('add')}>{factors.length?'Add backup authenticator':'Set up authenticator'}{icons['arrow-right']}</button><footer>{icons.info} Save your work first. Verification may sign you out on other devices.</footer></>}
 {strong&&factors.length>1&&<button disabled={busy} onClick={()=>run('remove')}>Remove selected device</button>}
 {(!challenge||optional)&&<p><a href={next}>{challenge?'Continue without verification while MFA is optional':'Return to portal'} →</a></p>}</>}
 </section><div className={styles.stack} style={challenge?{marginTop:16}:undefined}>{!challenge&&<section><h2>{icons.shield} Security overview</h2>
 {[[ 'smartphone','Verified authenticators',factors.length],['key-round','Current session',strong?'MFA verified':'MFA unverified'],['life-buoy','Backup authenticator',factors.length>1?'Registered':'Not set up']].map(([icon,label,value])=><div className={styles.row} key={icon}>{icons[icon]}{label}<strong>{value}</strong></div>)}
 <button className={styles.link} disabled={!strong||busy||!!pending} onClick={()=>{setTab('Activity');say('')}}>View security activity {icons['arrow-right']}</button></section>}
 <section><h2>{icons['life-buoy']} Account recovery</h2>{!pending&&recoveryPanel}
 </section></div></div>}
 {tab==='My security'&&<footer>{icons['lock-keyhole']} Keep your QR code, setup key and verification codes private.</footer>}
 {local&&tab==='Company security'&&<section>
 <h2>{companyName} · Company security</h2>
 <p>Company owner and active linked accounts only. RPG manages the sign-in policy across the platform.</p>
 <div className={styles.cards}>{['Company accounts','MFA enrolled','Not enrolled'].map((name,i)=><div key={name}>{name} <strong>{members.filter(m=>i===0||m.enrolled===(i===1)).length}</strong></div>)}</div>
 <label>Search company accounts <input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Company email"/></label>
 {members.filter(m=>m.email.toLowerCase().includes(query.trim().toLowerCase())).map((m,i)=><div className={styles.row} key={i}>{m.email}<strong>{m.enrolled?'MFA enrolled':'Not enrolled'}</strong></div>)}
 </section>}
 {platform&&<p><a href="/portal/platform-admin">Open RPG Platform Administration Centre →</a></p>}</>}
 {admin&&tab==='Platform security'&&<>
 <header className={styles.platform}>
 <small>PLATFORM MANAGEMENT　 /　 ALL ORGANISATIONS</small>
 <h1>RPG Platform Administration Centre</h1>
 <div>Multi-factor authentication · {optional?'Optional for all accounts':'Mandatory across RPG'}　·　<a href="/portal/security">My security →</a></div>
 </header>
 <nav>{['Overview','Companies & accounts','Recovery requests','Authentication policy','Security activity'].map(x=><button key={x} disabled={busy} aria-pressed={panel===x} onClick={()=>navigate(x)}>{x}{x==='Recovery requests'?' ('+groups[x].length+')':''}</button>)}</nav>
 {panel==='Overview'&&<section><h2>Enrolment across RPG</h2>
 <p>{directory.length} companies · {rows.length} registered accounts · {rows.filter(x=>!x.companies.length).length} without an active company link</p>
 <div className={styles.cards}>{Object.entries(groups).map(([k,v])=><button key={k} aria-pressed={false} onClick={()=>{navigate(k==='Recovery requests'?k:'Companies & accounts');show(k)}}>{k}<b>{v.length}</b></button>)}</div>
 <p>Single authenticator · {backupGaps}　 |　 Recovery email and emergency code configured · {rows.filter(x=>x.configured).length}</p>
 <aside>{optional?'Enforcement is off. Saving a draft or simulating impact leaves access unchanged.':'Enforcement is active. Enrolled users must verify their sign-in.'}</aside>
 <button onClick={()=>navigate('Authentication policy')}>Review authentication policy →</button></section>}
 {['Companies & accounts','Recovery requests'].includes(panel)&&<section>
 <h2>{panel}</h2>
 {panel==='Recovery requests'&&<aside>Verify identity independently before approving a replacement. You cannot approve your own request. Approval does not remove a device.</aside>}
 <div className={styles.filters}>
 <label>Company<select value={scope} onChange={e=>setScope(e.target.value)}><option value="all">All companies and accounts</option><option value="none">No active company link</option>{directory.map((d,i)=><option key={i} value={i}>{d.name} ({d.count})</option>)}</select></label>
 {panel!=='Recovery requests'&&<label>MFA status<select value={filter} onChange={e=>show(e.target.value)}><option value="">All statuses</option>{Object.keys(groups).map(k=><option key={k}>{k}</option>)}</select></label>}
 <label>Search accounts<input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Email address"/></label></div>
 <p>{visible.length} matching accounts</p>
 {visible.map(x=><div className={styles.entry} key={x.email}><div><b>{x.email}</b><div>{companyNames(x)}</div><div>Recovery email and emergency code · {x.configured?'Configured':'Not set up'}</div></div>
 <strong>{x.restricted?'Restricted':x.total?x.total+' verified '+(x.total===1?'device':'devices'):'Pending enrolment'}</strong>
 {x.request&&(panel!=='Recovery requests'?<button onClick={()=>navigate('Recovery requests')}>View request</button>:x.review?<div><button disabled={busy} onClick={()=>review('approve',x.review)}>Approve after identity check</button><button disabled={busy} onClick={()=>review('decline',x.review)}>Decline</button></div>:<span>Awaiting another administrator or user completion</span>)}</div>)}</section>}
 {panel==='Security activity'&&<section><h2>Recent MFA activity</h2><p>Latest 100 recorded events across RPG · UTC</p>
 {audit.length?audit.map((e,i)=><div className={styles.entry} key={i}><div><b>{e.account}</b><div>{new Date(e.at).toUTCString()}</div></div><div><b>{({request:'Recovery requested',cancel:'Recovery closed',recovery:'Recovery activity',verified:'Code verified',enrolled:'Device enrolled',removed:'Device removed',activate:'Mandatory MFA activated',rollback:'Optional MFA restored',draft:'Policy draft saved'})[e.kind]||e.kind}</b>{e.detail&&<div>{e.detail}</div>}</div></div>):'No events recorded.'}</section>}
 {panel==='Authentication policy'&&<section><h2>Authentication policy · {optional?'Draft':'Active'}</h2><aside>This policy applies to all {rows.length} registered accounts across RPG, including independent accounts. Company filters do not limit enforcement.</aside>{optional?'New users will enrol at first login once activated.':'Mandatory MFA since '+new Date(policy.activated_at).toUTCString()+'. Existing user grace period ends '+new Date(Date.parse(policy.activated_at)+86400000*policy.grace_days).toUTCString()+'.'}
 <label>Grace period <select disabled={!optional} value={optional?days:policy.grace_days} onChange={e=>{setDays(Number(e.target.value));simulate(false)}}>{[0,1,3,7,14].map(d=><option key={d} value={d}>{d} {d===1?'day':'days'}</option>)}</select></label>
 <label>Reason for change <textarea rows={3} style={{display:'block',width:'100%',boxSizing:'border-box',padding:12,borderRadius:8,border:'1px solid #baccdd',font:'inherit',marginTop:6}} value={reason} maxLength={300} onChange={e=>{setReason(e.target.value);simulate(false)}}/></label>
 {optional?<><button onClick={()=>simulate(true)}>Simulate impact</button><button disabled={busy||!optional||!strong||!reason.trim()} onClick={()=>run('draft')}>Save draft</button>
 {sim&&<aside>{groups.Pending.length} accounts would be restricted after {days} days if still unenrolled. No access has changed.</aside>}
 <p>Save the draft and simulate its impact before activating. Enrolled users must verify immediately.</p>
 {factors.length<2&&!recovery.ready&&<p>Verify a recovery email and save your emergency code or add a backup authenticator before activation.</p>}
 {groups['Recovery requests'].length>0&&<p>Resolve pending recovery requests before activation.</p>}
 <button disabled={busy||!sim||!draft?.id||draft.days!==days||draft.reason!==reason.trim()||(factors.length<2&&!recovery.ready)||!!groups['Recovery requests'].length} onClick={()=>run('activate')}>Activate mandatory MFA</button>
 </>:<button disabled={busy||!reason.trim()} onClick={()=>run('rollback')}>Restore optional MFA</button>}</section>}</>}
 {tab==='Activity'&&<section><h2>My security activity</h2>{!history.length&&'No security events recorded.'}{history.map((x,i)=><p key={i}>{new Date(x.created_at).toUTCString()} · {({recovery:'Recovery activity',request:'Recovery requested',cancel:'Request cancelled',verified:'Code verified',enrolled:'Device enrolled',removed:'Device removed',activate:'Mandatory MFA activated',rollback:'Optional MFA restored',draft:'Policy draft saved'})[x.kind]} {x.reason}</p>)}</section>}
 <div role="status">{busy?'Working…':msg}</div></main>
}