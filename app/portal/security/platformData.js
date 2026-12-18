import 'server-only';

// Only invoked after the server confirms the platform role and an MFA session.
async function pages(query){
 const rows=[];
 for(let offset=0;;offset+=500){
  const {data,error}=await query.order('id').range(offset,offset+499);
  if(error)throw Error('Platform directory unavailable');
  rows.push(...data);
  if(data.length<500)return rows;
 }
}

export async function platformData(db,users){
 const [companies,links,log]=await Promise.all([
  pages(db.from('organizations').select('id,name,owner_id')),
  pages(db.from('organization_people').select('id,organization_id,user_id').eq('account_status','active').not('user_id','is',null)),
  db.from('rpg_mfa_pilot_events').select('kind,actor,created_at,days,reason').order('created_at',{ascending:false}).limit(100)
 ]);
 if(log.error)throw Error('MFA activity unavailable');
 const accounts=new Map(users.map(u=>[u.id,u.email||'Account '+u.id.slice(0,8)]));
 const groups=new Map(companies.map(c=>[c.id,{name:c.name||'Unnamed company',members:new Set()}]));
 function add(id,account){
  if(accounts.has(account))groups.get(id)?.members.add(account);
 }
 for(const company of companies)add(company.id,company.owner_id);
 for(const link of links)add(link.organization_id,link.user_id);
 const memberships=new Map(users.map(u=>[u.id,[]]));
 const directory=Array.from(groups.values(),({name,members},index)=>{
  for(const account of members)memberships.get(account).push(index);
  return {name,count:members.size};
 });
 const audit=log.data.map(e=>({
  account:accounts.get(e.actor)||'Former account',kind:e.kind,at:e.created_at,
  detail:e.kind==='recovery'||e.kind==='cancel'||e.kind==='request'
   ?(e.reason||'').replace(/reviewer ([0-9a-f-]{36})/gi,(_,id)=>'reviewer '+(accounts.get(id)||'former administrator'))
   :['rollback','activate','draft'].includes(e.kind)?e.reason:''
 }));
 return {directory,memberships,audit};
}
