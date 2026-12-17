import RpgSignInFrame from '../../../components/RpgSignInFrame';
import {redirect,notFound} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {createClient} from '../../../lib/supabase/server';
import {createAdminClient} from '../../../lib/supabase/admin';
import {getPortalAccess} from '../../../lib/portal-access';
import {safeDestination,verified} from '../../../lib/mfa-pilot';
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
 async function record(kind,extra={}){
  const {error}=await db.from(table).insert({actor:user.id,kind,...extra});
  revalidatePath('/portal/security');
  return error?fail('Activity could not be recorded. Reload to check the current status.'):{ok:true};
 }
 if(op==='activate'||op==='rollback'){
  if(!strong||!(await getPortalAccess(user)).platformAdministrator||typeof reason!=='string'||!reason.trim()||reason.length>300||typeof input.expected!=='string')return fail('Verify your administrator session and enter a reason.');
  if(op==='activate'&&(state!=='optional'||factors.length<2||!input.simulated))return fail('Check the impact and register a backup authenticator first.');
  const {error}=await db.rpc('rpg_manage_mfa_policy',{operation:op,administrator:user.id,expected:input.expected,justification:reason.trim()});
  if(error)return fail('Could not confirm the policy change. Reload and check the draft and recovery requests.');
  revalidatePath('/portal/security');
  return {ok:true};
 }
 if(op==='draft'){
  if(state!=='optional'||!strong||!(await getPortalAccess(user)).platformAdministrator||![0,1,3,7,14].includes(days)||typeof reason!=='string'||!reason.trim()||reason.length>300)return fail('Verify your session and enter a reason to save a draft.');
  return record('draft',{days,reason:reason.trim()});
 }
 if(op==='request'||op==='cancel'){
  if(!factors.length)return fail('No enrolled authenticator.');
  return record(op);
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
export default async function Page({searchParams,challengeOnly=false}){
 const {user,strong,db,state}=await session(),params=await searchParams;
 const next=safeDestination(params.next);
 const challenge=challengeOnly||state==='challenge'||state==='enrol';
 if(challengeOnly&&strong)redirect(next.startsWith('/portal')?next:'/portal');
 const admin=!challenge&&strong&&!!(await getPortalAccess(user)).platformAdministrator;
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
 const rows=users.map(u=>({restricted:restricted(u),email:u.email||'Account '+u.id.slice(0,8),total:verified(u).length,request:requests.get(u.id)||false}));
 const {data:history,error}=!challenge&&strong?await db.from(table).select('kind,created_at,days,reason').eq('actor',user.id).order('created_at',{ascending:false}).limit(30):{data:[]};
 const {data:draft,error:draftError}=admin?await db.from(table).select('id,days,reason').eq('kind','draft').order('created_at',{ascending:false}).limit(1).maybeSingle():{};
 if(error||draftError)throw Error('Security history unavailable');
 const content=<Security policy={policy} standalone={challengeOnly} change={change} identity={user.id} email={user.email} admin={admin} rows={rows} strong={strong} history={history} draft={draft} next={next.startsWith('/portal')?next:'/portal'} challenge={challenge} optional={state==='optional'} factors={verified(user).map(f=>({id:f.id,name:f.friendly_name||'Authenticator'}))}/>;
 return challengeOnly ? <RpgSignInFrame verification title="Complete your sign-in" introduction="Use your authenticator app to verify your identity.">{content}</RpgSignInFrame> : content;
}