import 'server-only';
import {aggregateAccounts,aggregateMembership} from './commercial-portfolio.mjs';
async function safe(work){try{return await work();}catch{return {state:'unavailable'};}}
async function accountSnapshot(admin,now){
 // Auth admin access remains entirely server-side. Retain only timestamps/flags.
 const rows=[],limit=500;
 for(let page=1;page<=20;page++){
  const {data,error}=await admin.auth.admin.listUsers({page,perPage:limit});
  if(error||!Array.isArray(data?.users))throw Error('Auth aggregate unavailable');
  rows.push(...data.users.map(({created_at,email_confirmed_at,deleted_at,is_anonymous})=>({created_at,email_confirmed_at,deleted_at,is_anonymous})));
  if(data.users.length<limit)return aggregateAccounts(rows,now);
 }
 return {state:'limited'};
}
async function subscriptionSnapshot(admin,now){
 const rows=[],limit=500;
 for(let start=0;start<10000;start+=limit){
  const {data,error}=await admin.from('subscriptions').select('owner_id,plan,status,current_period_end,trial_end,cancel_at_period_end').order('id').range(start,start+limit-1);
  if(error||!data)throw Error('Membership aggregate unavailable');
  rows.push(...data);if(data.length<limit)return aggregateMembership(rows,now);
 }
 return {state:'limited'};
}
async function count(admin,table,after){
 let q=admin.from(table).select('id',{count:'exact',head:true});
 if(after)q=q.gte('purchased_at',after).gt('amount_paid',0);
 const {count,error}=await q;if(error||!Number.isSafeInteger(count))throw Error('Count unavailable');return count;
}
async function passes(admin,table,after){
 const [total,recent]=await Promise.all([count(admin,table),count(admin,table,after)]);
 return {state:'available',recordedPasses:total,paidPassRecords30d:recent};
}
export async function portfolioDatabaseSnapshot({admin},now=new Date()){
 const after=new Date(now.getTime()-30*86400000).toISOString();
 const [accounts,membership,organizations,assessments,training]=await Promise.all([
  safe(()=>accountSnapshot(admin,now)),safe(()=>subscriptionSnapshot(admin,now)),
  safe(async()=>({state:'available',recorded:await count(admin,'organizations')})),
  safe(()=>passes(admin,'assessment_passes',after)),safe(()=>passes(admin,'hs_training_passes',after)),
 ]);
 return {asOf:now.toISOString(),accounts,membership,organizations,assessments,training};
}
