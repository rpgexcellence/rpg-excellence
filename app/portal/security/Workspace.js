import {platformData} from './platformData';
import {recover} from './recovery';
import RpgSignInFrame from '../../../components/RpgSignInFrame';
import {redirect,notFound} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {createClient} from '../../../lib/supabase/server';
import {createAdminClient} from '../../../lib/supabase/admin';
import {getPortalAccess} from '../../../lib/portal-access';
import {safeDestination,verified} from '../../../lib/mfa-pilot';
import {getOrganizationAccess} from '../../../lib/organization-access';
import Security from './Security';

export const dynamic='force-dynamic';
const table='rpg_mfa_pilot_events';
async function session(){
 const client=await createClient();
 const {data:{user}}=await client.auth.getUser();
 if(!user)redirect('/portal/login?next=%2Fportal%2Fsecurity');
 const {data:state,error}=await client.rpc('rpg_mfa_state');
 if(error||!['optional','grace','verified','challenge','enrol'].includes(state))throw Error('Unable to check verification status');
 const {data}=await client.auth.mfa.getAuthenticatorAssuranceLevel();
 return {client,user,state,strong:data?.currentLevel==='aal2',db:createAdminClient()};
}
async function change(input){
 'use server';
 const {client,user,strong,db,state}=await session();
 if(user.id!==input?.user)return {error:'Your account changed. Reload this page.'};
 const {op,id,code,days,reason}=input;
 const factors=verified(user);
 const mfa=client.auth.mfa;
 const fail=error=>({error});
 if(op==='recovery'){
  try{
   const admin=strong&&!!user.email_confirmed_at&&['approve','decline'].includes(input.action)&&!!(await getPortalAccess(user)).platformAdministrator;
   const result=await recover({client,user,db,strong,factors,admin},{...input,op:input.action});
   revalidatePath('/portal/security');revalidatePath('/portal/platform-admin');
   return result;
  }catch{return fail('Unable to confirm recovery. Check your inbox or refresh before retrying.')}
 }
 async function record(kind,extra={}){
  const {error}=await db.from(table).insert({actor:user.id,kind,...extra});
  revalidatePath('/portal/security');revalidatePath('/portal/platform-admin');
  return error?fail('Activity could not be recorded. Reload to check the current status.'):{ok:true};
 }
 if(op==='activate'||op==='rollback'){
  if(!strong||!user.email_confirmed_at||!(await getPortalAccess(user)).platformAdministrator||typeof reason!=='string'||!reason.trim()||reason.length>300||typeof input.expected!=='string')return fail('Verify your administrator session and enter a reason.');
  if(op==='activate'&&(state!=='optional'||!factors.length||input.simulated!==true))return fail('Check the impact and register a backup authenticator first.');
  if(op==='activate'&&factors.length<2){
   const {data:backup}=await db.from('rpg_recovery').select('emergency,address,phase').eq('account',user.id).maybeSingle();
   if(!backup?.address||!backup.emergency||backup.phase!=='idle'||backup.address===user.email.toLowerCase())return fail('Verify a recovery email and save your emergency code.');
  }
  const {error}=await db.rpc('rpg_manage_mfa_policy',{operation:op,administrator:user.id,expected:input.expected,justification:reason.trim()});
  if(error)return fail('Could not confirm the policy change. Reload and check the draft and recovery requests.');
  revalidatePath('/portal/security');revalidatePath('/portal/platform-admin');
  return {ok:true};
 }
 if(op==='draft'){
  if(state!=='optional'||!strong||!user.email_confirmed_at||!(await getPortalAccess(user)).platformAdministrator||![0,1,3,7,14].includes(days)||typeof reason!=='string'||!reason.trim()||reason.length>300)return fail('Verify your session and enter a reason to save a draft.');
  return record('draft',{days,reason:reason.trim()});
 }

 if(op==='add'){
  if(factors.length>=2||(!strong&&factors.length))return fail('Verify an existing authenticator first.');
  const {data,error}=await mfa.enroll({factorType:'totp',issuer:'RPG Excellence',friendlyName:'RPG '+crypto.randomUUID().slice(0,8)});
  if(error)return fail('Unable to start enrolment. Check your session and retry.');
  return {id:data.id,uri:data.totp.uri,secret:data.totp.secret};
 }
 const factor=user.factors?.find(x=>x.id===id&&x.factor_type==='totp');
 if(op==='discard'||op==='remove'){
  if(!factor|| (op==='discard'?factor.status!=='unverified':(!strong||factor.status!=='verified'||factors.length<2)))return fail('Keep a verified backup before removing a device.');
  const {error}=await mfa.unenroll({factorId:id});
  if(error)return fail('Unable to remove this device. Verify again.');
  return op==='remove'?record('removed'):{ok:true};
 }
 if(op==='verify'&&typeof id==='string'&&typeof code==='string'&&/^[0-9]{6}$/.test(code)){
  if(!strong&&factors.length&&!factors.some(f=>f.id===id))return fail('Verify an existing authenticator first.');
  const {error}=await mfa.challengeAndVerify({factorId:id,code});
  if(error)return fail('Verification failed. Wait for the next code and check the account label.');
  return record(factors.some(f=>f.id===id)?'verified':'enrolled');
 }
 return fail('Enter six digits.');
}
export default async function Page({searchParams,challengeOnly=false,centre=false}){
 const {user,strong,db,state}=await session(),params=await searchParams;
 const next=safeDestination(params.next);
 const challenge=challengeOnly||state==='challenge'||state==='enrol';
 if(challengeOnly&&strong)redirect(next.startsWith('/portal')?next:'/portal');
 const elevated=!challenge&&strong;
 const platform=elevated&&!!user.email_confirmed_at&&!!(await getPortalAccess(user)).platformAdministrator;
 if(centre&&!platform){
  if(!strong&&user.email_confirmed_at&&(await getPortalAccess(user)).platformAdministrator)
   redirect(verified(user).length?'/verify-mfa?next=%2Fportal%2Fplatform-admin':'/portal/security');
  notFound();
 }
 if(!challenge&&params.scope==='platform'){
  if(!platform)notFound();
  redirect('/portal/platform-admin');
 }
 const context=elevated?await getOrganizationAccess():null;
 const org=context?.organization;
 const company=org&&context.user?.id===user.id&&(
  (context.isOwner&&org.owner_id===user.id)||
  (context.isCompanyAdministrator&&context.person?.organization_id===org.id&&context.person.user_id===user.id&&context.person.account_status==='active')
 )?org:null;
 const admin=platform&&centre;
 const local=!!company&&params.scope==='company';
 if(!challenge&&params.scope&&!admin&&!local)notFound();
 const members=[];
 if(local){
  const seen=new Set();
  for(let offset=0;;offset+=500){
   const {data,error}=await db.from('organization_people').select('id,user_id,email,account_status,organization_id')
    .eq('organization_id',company.id).eq('account_status','active').not('user_id','is',null)
    .order('id').range(offset,offset+499);
   if(error)throw Error('Company directory unavailable');
   for(const person of data){
    if(!person.user_id||seen.has(person.user_id)||person.organization_id!==company.id||person.account_status!=='active')continue;
    seen.add(person.user_id);
    members.push({id:person.user_id,email:person.email||'Company member'});
   }
   if(data.length<500)break;
  }
  if(company.owner_id&&!seen.has(company.owner_id))members.push({id:company.owner_id,email:'Company owner'});
  for(let offset=0;offset<members.length;offset+=6){
   await Promise.all(members.slice(offset,offset+6).map(async member=>{
    const {data,error}=await db.auth.admin.getUserById(member.id);
    if(error||data?.user?.id!==member.id)throw Error('Company enrolment status unavailable');
    member.enrolled=verified(data.user).length>0;
    delete member.id;
   }));
  }
 }
 const users=[];
 if(admin){
  for(let page=1;;page++){
   const {data,error}=await db.auth.admin.listUsers({page,perPage:100});
   if(error)throw Error('Account directory unavailable');
   for(let start=0;start<data.users.length;start+=6){
    const batch=await Promise.all(data.users.slice(start,start+6).map(async row=>{
     const result=await db.auth.admin.getUserById(row.id);
     if(result.error)throw Error('Authenticator status unavailable');
     return result.data.user;
    }));
    users.push(...batch);
   }
   if(data.users.length<100)break;
  }
 }else users.push(user);
 let events=db.from(table).select('actor,kind,created_at').in('kind',['request','cancel']).order('created_at',{ascending:false});
 if(!admin)events=events.eq('actor',user.id);
 const requests=new Map();
 for(let i=0;;i+=500){
  const {data,error}=await events.range(i,i+499);
  if(error)throw Error('Recovery status unavailable');
  for(const row of data)if(!requests.has(row.actor))requests.set(row.actor,row.kind==='request');
  if(data.length<500)break;
 }
 const {data:policy,error:policyError}=admin?await db.rpc('rpg_manage_mfa_policy',{operation:'status',administrator:null,expected:null,justification:null}):{};
 if(policyError)throw Error('Policy unavailable');
 const restricted=u=>!!policy?.activated_at&&!verified(u).length&&(Date.parse(u.created_at)>=Date.parse(policy.activated_at)||Date.now()>=Date.parse(policy.activated_at)+86400000*policy.grace_days);
 const {data:own,error:readError}=await db.from('rpg_recovery').select('address,emergency,phase').eq('account',user.id).maybeSingle();
 if(readError)throw Error('Recovery unavailable');
 const recovery={phase:own?.phase||'idle',ready:!!(own?.emergency&&own.address),mask:strong&&own?.address?own.address[0]+'•••@'+own.address.split('@').pop():''};
 const {data:queue,error:queueError}=admin?await db.from('rpg_recovery').select('account,revision').eq('phase','review'):{data:[]};
 if(queueError)throw Error('Review unavailable');
 const reviews=new Map(queue.map(x=>[x.account,x.revision]));
 const configured=new Set();
 if(admin){
  for(let start=0;;start+=500){
   const {data,error}=await db.from('rpg_recovery').select('account').not('address','is',null).not('emergency','is',null).order('account').range(start,start+499);
   if(error)throw Error('Recovery registration status unavailable');
   for(const entry of data)configured.add(entry.account);
   if(data.length<500)break;
  }
 }
 const report=admin?await platformData(db,users):null;
 const rows=users.map(u=>({configured:configured.has(u.id),companies:report?.memberships.get(u.id)||[],review:admin&&u.id!==user.id&&reviews.has(u.id)?{target:u.id,revision:reviews.get(u.id)}:null,restricted:restricted(u),email:u.email||'Account '+u.id.slice(0,8),total:verified(u).length,request:requests.get(u.id)||false}));
 const {data:history,error}=!challenge&&strong?await db.from(table).select('kind,created_at,days,reason').eq('actor',user.id).order('created_at',{ascending:false}).limit(30):{data:[]};
 const {data:draft,error:draftError}=admin?await db.from(table).select('id,days,reason').eq('kind','draft').order('created_at',{ascending:false}).limit(1).maybeSingle():{};
 if(error||draftError)throw Error('Security history unavailable');
 const content=<Security directory={report?.directory||[]} audit={report?.audit||[]} activity={elevated&&!admin&&!local&&params.view==='activity'} key={admin?'platform':local?'company':'personal'} platform={platform} companyName={company?(company.name||'My company'):null} local={local} members={members} recovery={recovery} policy={policy} standalone={challengeOnly} change={change} identity={user.id} email={user.email} admin={admin} rows={rows} strong={strong} history={history} draft={draft} next={next.startsWith('/portal')?next:'/portal'} challenge={challenge} optional={state==='optional'} factors={verified(user).map(f=>({id:f.id,name:f.friendly_name||'Authenticator'}))}/>;
 return challengeOnly ? <RpgSignInFrame verification title="Complete your sign-in" introduction="Use your authenticator app to verify your identity.">{content}</RpgSignInFrame> : content;
}