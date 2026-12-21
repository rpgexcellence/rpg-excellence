import {context,read,directory} from '../../../../lib/communication-server';
import {REGULATORY_EVENT,validateScope,recipients} from "../../../../lib/aviation-regulatory-notifications.mjs";
import {regulatoryAlertSummary,regulatoryPilot} from "../../../../lib/aviation-regulatory-notification-server";
import RegulatorySetup from "./RegulatorySetup";
import {MANUAL_EVENT_PREFIX,MANUAL_EVENTS,validateManualCheck} from "../../../../lib/aviation-global-frameworks.mjs";
import {CADENCE_EVENT,validateCadence,cadenceForRow} from "../../../../lib/aviation-regulatory-cadence.mjs";
import {events,resolve,labels} from '../../../../lib/communication-model.mjs';
import {redirect} from 'next/navigation';
import Link from 'next/link';
import css from './setup.module.css';
const root='/portal/company/communications';
async function saveReview(fd){
 'use server';
 const {db,org,user}=await context(),days=Number(fd.get('days'));
 if(!Number.isInteger(days)||days<1||days>30)throw Error('Choose 1 to 30 days');
 await read(db.from('supplier_review_rules').insert({organization_id:org,actor:user,days,mail:fd.has('mail')}));
 redirect(root+'?review=saved#supplier-settings');
}
async function saveCadence(fd){
 'use server';
 const {db,org,user}=await context(),siteId=String(fd.get('site')||''),reason=String(fd.get('schedule_reason')||'').trim();
 const {sites}=await directory(db,org,'regulatory');
 const site=sites.find(s=>s.id===siteId);
 if(!site||!await regulatoryPilot(db,org))throw Error('Regulatory schedule not available');
 const url=root+'?site='+site.id+'&event='+REGULATORY_EVENT;
 let settings;
 try{settings=validateCadence({frequency:fd.get('frequency'),weekday:fd.get('weekday')})}catch{redirect(url+'&schedule=invalid#regulatory-schedule')}
 if(!reason||reason.length>400)redirect(url+'&schedule=invalid#regulatory-schedule');
 const latest=await read(db.from('communication_rules').select('revision').eq('organization_id',org).eq('site_id',site.id).eq('event_key',CADENCE_EVENT).gte('revision',0).order('revision',{ascending:false}).limit(1));
 const revision=(latest[0]?.revision||0)+1;
 if(revision!==Number(fd.get('schedule_revision')))redirect(url+'&schedule=conflict#regulatory-schedule');
 const {error}=await db.from('communication_rules').insert({organization_id:org,site_id:site.id,event_key:CADENCE_EVENT,revision,state:'active',settings,actor:user,reason});
 redirect(url+'&schedule='+(error?'conflict':'saved')+'#regulatory-schedule');
}
async function saveManualCheck(fd){
 'use server';
 const {db,org,user}=await context(),{sites}=await directory(db,org,'regulatory');
 const site=sites.find(s=>s.id===fd.get('site'));
 if(!site||!await regulatoryPilot(db,org))throw Error('Manual monitoring unavailable');
 const url=root+'?site='+site.id+'&event='+REGULATORY_EVENT;
 const live=await read(db.from('communication_rules').select('settings,state').eq('organization_id',org).eq('site_id',site.id).eq('event_key',REGULATORY_EVENT).neq('state','draft').gt('revision',0).order('revision',{ascending:false}).limit(1).maybeSingle());
 let settings;
 try{if(live?.state!=='active')throw Error('Routing inactive');settings=validateManualCheck({authority:fd.get('authority'),level:fd.get('level'),outcome:fd.get('outcome'),reference:fd.get('reference'),evidence:fd.get('evidence'),handoff:fd.get('handoff')},live.settings)}catch{redirect(url+'&manual=invalid#regulatory-manual')}
 const event_key=MANUAL_EVENT_PREFIX+settings.authority;
 const latest=await read(db.from('communication_rules').select('revision').eq('organization_id',org).eq('site_id',site.id).eq('event_key',event_key).order('revision',{ascending:false}).limit(1));
 const {error}=await db.from('communication_rules').insert({organization_id:org,site_id:site.id,event_key,revision:(latest[0]?.revision||0)+1,state:'active',settings,actor:user,reason:'Manual regulatory source check'});
 redirect(url+'&manual='+(error?'conflict':'saved')+'#regulatory-manual');
}
async function save(fd){
 'use server';
 const {db,org,user}=await context(),{sites,people}=await directory(db,org,fd.get('event')===REGULATORY_EVENT?'regulatory':fd.get('event')==='finding_l1');
 const site=sites.find(s=>s.id===fd.get('site')),key=fd.get('event'),state=fd.get('state'),reason=String(fd.get('reason')||'').trim();
 if(!site||!Object.hasOwn(events,key)||!['draft','active','paused'].includes(state)||!reason||reason.length>400)throw Error('Invalid rule');
 const url=root+'?site='+site.id+'&event='+key;
 let settings;
 if(key===REGULATORY_EVENT){
  if(!await regulatoryPilot(db,org))throw Error('Regulatory monitoring is not available under this organisation's subscription');
  // Pausing must work even when the screen contains an incomplete unsaved draft.
  if(state==='paused'){
   const active=await read(db.from('communication_rules').select('state,settings').eq('organization_id',org).eq('site_id',site.id).eq('event_key',key).neq('state','draft').gt('revision',0).order('revision',{ascending:false}).limit(1).maybeSingle());
   if(active?.state!=='active')redirect(url+'&msg=conflict');
   settings=active.settings;
  }else try{settings=validateScope({authorities:fd.getAll('authorities'),topics:fd.getAll('topics'),coverageByAuthority:JSON.parse(String(fd.get('coverage_json')||'null'))})}catch{redirect(url+'&msg=scope')}
  if(state==='active'){
   const health=await regulatoryAlertSummary(db,org);
   if(!health.available||recipients(people,site).missing.length)redirect(url+'&msg=coverage');
  }
 }else{
 settings={delay:Number(fd.get('delay'))};
 if(![15,30,60,240].includes(settings.delay))throw Error('Invalid delay');
 for(const field of ['first','follow']){
 const ids=[...new Set(fd.getAll(field).map(Number))];
 if(ids.some(i=>!events[key][2].includes(i)))throw Error('Invalid role');
 const plan=resolve(ids,people.filter(p=>events[key][0]!==2||p.secure),site);
 if(state==='active'&&(!ids.length||plan.missing.length))redirect(url+'&msg=coverage');
 settings[field]=ids;
 }
 }
 const latest=await read(db.from('communication_rules').select('revision').eq('organization_id',org).eq('site_id',site.id).eq('event_key',key).gte('revision',0).order('revision',{ascending:false}).limit(1));
 const revision=(latest[0]?.revision||0)+1;
 if(revision!==Number(fd.get('revision')))redirect(url+'&msg=conflict');
 const {error}=await db.from('communication_rules').insert({organization_id:org,site_id:site.id,event_key:key,revision,state,settings,actor:user,reason});
 redirect(url+'&msg='+(error?'conflict':state));
}
export default async function Page({searchParams}){
 const s=await searchParams,{db,org}=await context(),{sites,people}=await directory(db,org,s.event===REGULATORY_EVENT?'regulatory':s.event==='finding_l1');
 const review=await read(db.from('supplier_review_rules').select('days,mail').eq('organization_id',org).order('created_at',{ascending:false}).limit(1).maybeSingle());
 if(!sites.length)return <p>Create an active site in Company Setup first.</p>;
 const site=sites.find(x=>x.id===s.site)||sites[0],key=Object.hasOwn(events,s.event)?s.event:'incident';
 const rules=await read(db.from('communication_rules').select('id,settings,revision,created_at,state,reason,communication_runs(ack_at,stage,communication_receipts(accepted))').eq('organization_id',org).eq('site_id',site.id).eq('event_key',key).gte('revision',0).order('revision',{ascending:false}).limit(30));
 const live=await read(db.from('communication_rules').select('state,revision,settings').eq('organization_id',org).eq('site_id',site.id).eq('event_key',key).neq('state','draft').order('revision',{ascending:false}).limit(1));
 const eligiblePeople=people.filter(p=>events[key][0]!==2||p.secure);
 const slots=new Map();
 const regulatoryPlan=key===REGULATORY_EVENT?recipients(eligiblePeople,site):null;
 const coverage=Object.fromEntries(events[key][2].map(i=>[i,(regulatoryPlan?regulatoryPlan.people.filter(p=>p.matched.includes(labels[i])):resolve([i],eligiblePeople,site).people).map(p=>{
   const identity=regulatoryPlan?p.user:p.email;if(!slots.has(identity))slots.set(identity,slots.size);
   return slots.get(identity);
 })]));
 const summary=key===REGULATORY_EVENT?await regulatoryAlertSummary(db,org):null;
 let schedule=null,manualChecks=[];
 if(key===REGULATORY_EVENT&&summary?.available){
  const [history,health,checks]=await Promise.all([
   read(db.from('communication_rules').select('revision,settings,created_at,reason').eq('organization_id',org).eq('site_id',site.id).eq('event_key',CADENCE_EVENT).eq('state','active').gt('revision',0).order('revision',{ascending:false}).limit(10)),
   db.from('aviation_regulatory_scan_state').select('source_id,last_success_at,last_attempt_at,status'),
   read(db.from('communication_rules').select('id,settings,created_at').eq('organization_id',org).eq('site_id',site.id).in('event_key',MANUAL_EVENTS).eq('state','active').order('created_at',{ascending:false}).limit(30))
  ]);
  manualChecks=checks;
  schedule={cadence:cadenceForRow(history[0]),history,revision:(history[0]?.revision||0)+1,health:health.error?null:health.data,enabled:process.env.AVIATION_REGULATORY_MONITOR_ENABLED==="true",message:({saved:'Monitoring cadence saved. Routing version unchanged.',invalid:'Choose a supported frequency and enter a reason.',conflict:'Version conflict. Reload and retry.'})[s.schedule]};
 }
 const picked=rules.find(x=>String(x.revision)===s.restore)||rules[0];
 return <div className={css.box}><header className={css.hero}>
 <div><small>Administration　 /　 IMS Manager only</small>
 <h1>Communication Setup</h1><p>Choose who receives each site alert and who to notify if it goes unacknowledged.</p></div>
 <Link href="/portal/tasks#alerts">My task alerts　→</Link></header>
 <details id="supplier-settings" className={css.history} open={s.review==='saved'}>
 <summary style={{cursor:'pointer'}}><strong>Supplier submission reviews · Company-wide</strong> · {review?.days??3} days · Email {review?.mail?'on':'off'}</summary>
 {s.review==='saved'&&<p role="status">Supplier review settings saved.</p>}
 <p>New invitations use this deadline from submission. The invitation owner reviews responses in My Tasks &amp; Approvals.</p>
 <form action={saveReview} className={css.site}>
 <label>Review within (days) <input name="days" type="number" min="1" max="30" required defaultValue={review?.days??3}/></label>
 <label><input type="checkbox" name="mail" defaultChecked={review?.mail}/> Email the owner on submission and escalate overdue reviews to me as IMS Manager</label>
 <button>Save review settings</button></form>
 <small>Switching email off pauses all outstanding reminders. When enabled, the last IMS Manager to save receives escalations while authorised.</small>
 </details>
 <form className={css.site} method="get"><label>Site <select name="site" defaultValue={site.id}>{sites.map(x=><option key={x.id} value={x.id}>{x.site_name}</option>)}</select></label> <input type="hidden" name="event" value={key}/><button>Switch site</button></form>
 {key===REGULATORY_EVENT?<RegulatorySetup key={site.id+picked?.revision+s.restore} {...{site:{id:site.id,site_name:site.site_name},coverage,initial:picked?.settings,revision:(rules[0]?.revision||0)+1,save,summary,storage:summary?.available,schedule,saveCadence,manualChecks,saveManualCheck,activeSettings:live[0]?.state==='active'?live[0].settings:null,manualMessage:({saved:'Manual source check recorded. Complete any management handoff separately.',invalid:'Select active site coverage and record evidence and any required management handoff.',conflict:'Check not saved. Reload and retry.'})[s.manual]}} live={live[0]?.state==='active'?'Active v'+live[0].revision:'Inactive'} message={({coverage:'Activation blocked. Check all three appointments and notification storage.',scope:'Select at least one framework, coverage level for every selected framework, and topic.',conflict:'Version conflict. Reload the latest rule.',draft:'Draft saved.',active:'Rule activated for future observations.',paused:'New notifications paused.'})[s.msg]}/>:<Setup key={site.id+key+picked?.revision+s.restore} {...{site:{id:site.id,site_name:site.site_name},coverage,eventKey:key,initial:picked?.settings,revision:(rules[0]?.revision||0)+1,save}} live={live[0]?.state==='active'?'Active v'+live[0].revision:'Inactive'} message={({coverage:'Activation blocked. Check coverage for both stages.',conflict:'Version conflict. Reload the latest rule.',draft:'Draft saved.',active:'Rule activated.',paused:'New notifications paused. Existing cases retain their rules.'})[s.msg]}/>}
 <section className={css.history}><h2>Version history & delivery</h2>{!rules.length&&'No saved versions.'}{rules.map(r=><p key={r.id}><b>v{r.revision} · {r.state}</b> · {r.created_at.slice(0,16)} UTC · {r.reason} <Link href={root+'?site='+site.id+'&event='+key+'&restore='+r.revision}>Load version</Link>{r.communication_runs.map((x,i)=><small key={i}> · {x.ack_at?'Acknowledged':'Unacknowledged'} · {x.communication_receipts.filter(a=>a.accepted).length}/{x.communication_receipts.length} accepted by provider</small>)}</p>)}</section></div>
}
import Setup from './Setup';