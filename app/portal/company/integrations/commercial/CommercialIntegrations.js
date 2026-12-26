'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import styles from '../../../marketing/intelligence/intelligence.module.css';
const endpoint='/api/portal/company/integrations/commercial';
const labels={available:'Available',connected:'Authorised · status only',configuration_required:'Configuration required',authorised_configuration_required:'Existing authorisation · environment configuration required',configured_not_tested:'Configured · test required',storage_required:'Storage required',disconnected:'Disconnected',expired:'Authorisation expired',unavailable:'Unavailable',disabled:'Disabled · £0',manual_only:'Manual only',limited:'Limited',not_connected:'Not connected',identity_mismatch:'Profile identity mismatch'};
const providers=[
 ['microsoft','Microsoft 365 / Outlook','Existing shared mailbox authorisation; reviewed drafts only.','RPG_MS_CLIENT_ID · RPG_MS_TENANT_ID · RPG_MS_CLIENT_SECRET · RPG_MS_TOKEN_KEY','/portal/marketing?view=settings','Existing mailbox controls'],
 ['linkedin','LinkedIn','Existing authorisation for the signed-in RPG member. No test publication.','RPG_LINKEDIN_CLIENT_ID · RPG_LINKEDIN_CLIENT_SECRET · RPG_LINKEDIN_TOKEN_KEY','/portal/marketing?view=publication-discovery','Existing LinkedIn controls'],
 ['search','Google Search Console','Search visibility across the RPG website and all commercial products.','PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON · PUBLICATION_SEARCH_CONSOLE_PROPERTY'],
 ['analytics','Google Analytics (GA4)','Website visits, acquisition and tracked conversion events.','PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON · PUBLICATION_GA4_PROPERTY_ID'],
 ['stripe','Stripe','Read-only live checkout and invoice evidence, including platform membership, training and publications.','STRIPE_SECRET_KEY'],
 ['kdp','Amazon KDP','Manual sales and performance evidence. No sales API connected.'],
 ['scheduler','Daily scheduler','Simulation only; scheduled operation is not activated.'],
];
function Status({state}){return <span className={styles.status} data-state={state}>{labels[state]||'Not checked'}</span>;}
async function read(url){const res=await fetch(url,{cache:'no-store'});let payload;try{payload=await res.json();}catch{throw Error('Integration response unavailable. Refresh your session.');}if(!res.ok)throw Error(payload.error||'Diagnostics could not complete.');return payload;}
export default function CommercialIntegrations(){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[checking,setChecking]=useState(false),[checks,setChecks]=useState(null),[linkedInCheck,setLinkedInCheck]=useState(null),[linkedinBusy,setLinkedinBusy]=useState(false),[error,setError]=useState('');
 async function refresh(){setBusy(true);setError('');setChecks(null);setLinkedInCheck(null);try{setData((await read(endpoint)).integrations);}catch(e){setData(null);setError(e.message);}finally{setBusy(false);}}
 useEffect(()=>{refresh();},[]);
 async function check(){setChecking(true);setChecks(null);setError('');try{setChecks(await read(endpoint+'?check=read-only'));}catch(e){setError(e.message);}finally{setChecking(false);}}
 async function checkLinkedIn(){setLinkedinBusy(true);setLinkedInCheck(null);setError('');try{setLinkedInCheck(await read(endpoint+'?check=linkedin'));}catch(e){setError(e.message);}finally{setLinkedinBusy(false);}}
 return <div className={styles.layout}><main className={styles.main}>
  <div className={styles.heading}><div><p className={styles.kicker}>ADMINISTRATION / API &amp; INTEGRATIONS</p><h1>Commercial &amp; AI integrations</h1><p>RPG platform-owned connections, separate from customer API credentials.</p></div><div className={styles.actions}><button disabled={busy||checking||linkedinBusy} onClick={refresh}>{busy?'Refreshing…':'Refresh status'}</button><Link className={styles.link} href="/portal/company/integrations">Enterprise Integration</Link></div></div>
  <div className={styles.banner}><span className={styles.dot}/><strong>Restricted RPG platform administration</strong><span>Verified MFA · No credential values displayed · £0 authorised AI spend</span></div>
  {error&&<p className={styles.error} role="alert">{error}</p>}
  <section className={styles.panel}><h2>Commercial provider connections</h2><p>Stored authorisation and environment configuration are different from a successful live test. Existing connections are preserved. Configure missing settings securely in the relevant Vercel deployment environment; never copy secrets into a customer API key.</p>
   {providers.map(([id,name,description,variables,href,link])=><div className={styles.line} key={id}><div><strong>{name}</strong><small>{description}</small>{data?.[id]?.stored&&<small>Existing authorisation record found{data[id].expired?' (expired)':''}.</small>}{variables&&<small>Server configuration: {variables}</small>}{href&&<Link className={styles.link} href={href}>{link}</Link>}</div><Status state={data?.[id]?.state}/></div>)}
  </section>
  <section className={styles.panel}><div className={styles.sectionHead}><div><h2>Read-only connection tests</h2><p>Query the configured website and billing providers. No publication, email, invoice creation, charge or AI request is made.</p></div><button className={styles.primary} disabled={busy||checking||linkedinBusy||!data} onClick={check}>{checking?'Checking…':'Test Google & Stripe'}</button></div>
   {checks&&<><p role="status">Checked {new Date(checks.checkedAt).toLocaleString('en-GB',{timeZone:'Europe/London'})} (UK time)</p>{[['search','Search Console'],['analytics','Google Analytics'],['checkouts','Stripe checkouts'],['invoices','Stripe invoices']].map(([id,name])=><div className={styles.line} key={id}><strong>{name}</strong><Status state={checks.checks[id]?.state}/></div>)}</>}
   <div className={styles.line}><div><strong>LinkedIn profile access</strong><small>Verify the existing authorisation against the connected member profile. No post is created.</small></div><button disabled={busy||checking||linkedinBusy||!data} onClick={checkLinkedIn}>{linkedinBusy?'Checking…':'Test LinkedIn profile'}</button></div>
   {linkedInCheck&&<div className={styles.line} role="status"><div><strong>{linkedInCheck.checks.linkedin.state==='available'?'Profile access verified':'Profile access not verified'}</strong><small>Checked {new Date(linkedInCheck.checkedAt).toLocaleString('en-GB',{timeZone:'Europe/London'})} (UK time)</small></div><Status state={linkedInCheck.checks.linkedin.state}/></div>}
   <p>This confirms the current token and member identity, not permission to publish a post. Outlook mailbox checks remain available in the existing mailbox controls. No reconnect is necessary solely because preview environment configuration is missing.</p>
  </section>
  <section className={styles.panel}><div className={styles.sectionHead}><h2>AI provider management</h2><Status state="disabled"/></div><div className={styles.line}><div><strong>OpenAI API</strong><small>Live AI requests, API-key activation and automatic purchasing are not enabled.</small></div><strong>£0 permitted</strong></div><p>Provider credentials, cost controls and live activation require a separately authorised release. Adding an environment secret alone cannot activate AI.</p></section>
  <section className={styles.panel}><div className={styles.sectionHead}><div><h2>Commercial Intelligence Studio</h2><p>Review commercial performance, manage membership and product workflows, and run unpaid simulations.</p></div><Link className={styles.link} href="/portal/marketing/intelligence">Open Studio</Link></div></section>
 </main></div>;
}
