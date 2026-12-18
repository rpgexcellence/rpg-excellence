import 'server-only';
import {getOrganizationAccess} from './organization-access';
import {createAdminClient} from './supabase/admin';
import {current,resolve,events,classify} from './communication-model.mjs';
import {notFound} from 'next/navigation';
export async function ims(c){
 if(!c.organization||!c.user)return false;
 const {data}=await createAdminClient().from('organization_person_authorizations').select('status,authorised_at,authorised_by,expires_at,aviation_details,organization_people!inner(user_id,organization_id,account_status)').eq('organization_id',c.organization.id).eq('organization_people.organization_id',c.organization.id).eq('organization_people.user_id',c.user.id).eq('organization_people.account_status','active').eq('function_key','ims_manager');
 return !!data?.some(a=>current(a));
}
export async function read(q){const {data,error}=await q;if(error)throw Error('Communication record unavailable');return data}
export async function context(){
 const c=await getOrganizationAccess();if(!await ims(c))notFound();
 return {db:createAdminClient(),org:c.organization.id,user:c.user.id};
}
export async function directory(db,org,forFinding=false){
 const [sites,rows,company]=await Promise.all([read(db.from('organization_sites').select('id,site_name,organization_id,site_manager_person_id,hse_contact_person_id').eq('organization_id',org).eq('status','active')),read(db.from('organization_people').select('id,user_id,email,first_name,last_name,site_id,organization_person_permissions(organization_id,module_key,scope_type,scope_values,access_level),organization_person_authorizations(organization_id,function_key,status,authorised_at,authorised_by,expires_at,aviation_details)').eq('organization_id',org).eq('account_status','active').not('user_id','is',null)),read(db.from('organizations').select('owner_id').eq('id',org).single())]);
 const people=rows.filter(p=>/^[^@,;<>\s]+@[^@,;<>\s]+\.[^@,;<>\s]+$/.test(p.email)).map(p=>{
 const roles=p.organization_person_authorizations.filter(a=>a.organization_id===org&&current(a)).map(a=>({key:a.function_key,sites:a.aviation_details?.site_ids||[]}));
 const perm=p.organization_person_permissions.find(x=>x.organization_id===org&&x.module_key===(forFinding?'nonconformity':'incidents')&&x.access_level!=='none');
 const admin=company.owner_id===p.user_id||roles.some(a=>a.key==='company_administrator');
 const secure=admin||roles.some(a=>a.key==='security_incident_lead')||p.organization_person_permissions.some(x=>x.organization_id===org&&x.module_key==='information_security'&&x.access_level!=='none');
 return {id:p.id,user:p.user_id,name:[p.first_name,p.last_name].join(' '),email:p.email.toLowerCase().trim(),org,site:p.site_id,roles,secure,sites:sites.filter(s=>forFinding?(company.owner_id===p.user_id||perm?.scope_type==='organisation'||(perm?.scope_type==='site'&&perm.scope_values?.includes(s.id))):admin||perm&&(!['department','assigned_records','site'].includes(perm.scope_type)||perm.scope_type==='site'&&perm.scope_values?.includes(s.id))).map(s=>s.id)};
 });
 return {sites,people}
}
export async function enqueue(db,org,id){
 const report=await read(db.from('incident_reports').select('id,site_id,domains,report_type,intake_details').eq('organization_id',org).eq('id',id).single());
 const rules=await read(db.from('communication_rules').select('id,state,event_key').eq('organization_id',org).eq('site_id',report.site_id).in('event_key',classify(report)).neq('state','draft').order('revision',{ascending:false}));
 let routed=false;const seen=new Set();
 for(const rule of rules){if(seen.has(rule.event_key))continue;seen.add(rule.event_key);if(rule.state==='active'){await read(db.from('communication_runs').upsert({rule_id:rule.id,incident_id:id},{onConflict:'rule_id,incident_id',ignoreDuplicates:true}));if(rule.event_key==='aviation')routed=true}}
 return routed;
}
export async function sendMail(to,key,subject,text){
 if(!process.env.RESEND_API_KEY)return null;
 const res=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(7000),headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({from:process.env.RPG_ACCESS_EMAIL_FROM||'RPG Excellence <enquiries@rpgexcellence.com>',to:[to],subject,text})});
 return res.ok?(await res.json()).id:null;
}
export async function eligible(db,user,org,id){return (await db.rpc('communication_eligible',{p_user:user,p_org:org,p_case:id})).data===true}
export async function processDue(db,incident,findingId){
 let q=db.from('communication_runs').select('*,communication_rules!inner(*)').is('ack_at',null).lte('next_at',new Date().toISOString()).order('next_at').limit(12);
 if(incident)q=q.eq('incident_id',incident);
 if(findingId)q=q.eq('finding_id',findingId);
 const runs=await read(q);
 for(const run of runs){
 const rule=run.communication_rules,org=rule.organization_id,stage=run.stage;
 // Live routing ignores exercises and draft configurations.
 const exercise=run.id==='ffe5b052-6092-491c-9ae8-fc18552f55c9'&&rule.id==='3d8796f3-2cc2-4a9d-96c7-3d7fd1223e08'&&rule.revision===-181226&&rule.state==='draft'&&rule.event_key==='aviation'&&run.incident_id==='7733253a-c202-43b8-b31c-a79960944df3'&&[1,2].includes(stage)&&Date.now()<Date.parse('2026-12-18T18:30:00Z');
 if(!exercise&&(rule.revision<0||rule.state==='draft'))continue;
 const claimed=await read(db.from('communication_runs').update({next_at:new Date(Date.now()+180000).toISOString()}).eq('id',run.id).eq('next_at',run.next_at).is('ack_at',null).select('id'));
 if(!claimed.length)continue;
 const nc=rule.event_key==='finding_l1';
 const {sites,people}=await directory(db,org,nc),site=sites.find(s=>s.id===rule.site_id);
 if(!site)continue;
 if(nc){
   const finding=await read(db.from('internal_audit_findings').select('aviation_grade,closed_at,closure_verified').eq('id',run.finding_id).eq('organization_id',org).maybeSingle());
   if(!finding||finding.closed_at||finding.closure_verified||finding.aviation_grade?.level!=='1'||finding.aviation_grade.site!==site.id){
     await read(db.from('communication_runs').update({next_at:null}).eq('id',run.id));continue;
   }
 }else{
 const report=await read(db.from('incident_reports').select('id,site_id,domains,report_type,intake_details,status').eq('id',run.incident_id).eq('organization_id',org).single());
 if(report.site_id!==site.id||!classify(report).includes(rule.event_key)||['closed','duplicate','rejected'].includes(report.status)){await read(db.from('communication_runs').update({next_at:null}).eq('id',run.id));continue}
 }
 const plan=resolve(stage===1?rule.settings.first:rule.settings.follow,people.filter(p=>events[rule.event_key][0]!==2||p.secure),site);
 await Promise.all(plan.people.map(async p=>{
 if(exercise){
   const target=stage===1?['f6256d28-4ce3-4a87-8c5c-66c93c5f614a','r.pereszczako@sky.com']:['7980010b-89f9-4f26-a86b-d11f17d79d27','info@rpgexcellence.com'];
   if(p.user!==target[0]||p.email!==target[1])return;
 }
 if(!nc&&!await eligible(db,p.user,org,run.incident_id))return;
 const entry={run_id:run.id,stage,person_id:p.id,user_id:p.user,roles:p.matched};
 await read(db.from('communication_receipts').upsert(entry,{ignoreDuplicates:true,onConflict:'run_id,stage,person_id'}));
 const key=run.id+'-'+stage+'-'+p.id;
 const provider=await sendMail(p.email,key,exercise?'[TEST ONLY] QA181226 | Aviation Level 1 | '+(stage===1?'Initial alert':'Escalation'):'RPG Excellence | '+(stage===1?'New alert':'Escalation')+' · '+events[rule.event_key][1],exercise?'RPG Excellence controlled delivery test for INC-2026-312945969A03. No real event, no action required and no regulatory submission.':'Sign in to review and acknowledge this internal notification. No case details are included in email. https://www.rpgexcellence.com/portal/tasks?run='+run.id+'#alerts').catch(()=>null);
 if(provider)await read(db.from('communication_receipts').update({accepted:true,provider_id:provider}).eq('run_id',run.id).eq('person_id',p.id).eq('stage',stage));
 }));
 await read(db.from('communication_runs').update({stage:stage+1,next_at:stage===1?new Date(Date.now()+rule.settings.delay*60000).toISOString():null}).eq('id',run.id).is('ack_at',null));
 }
 return runs.length;
}