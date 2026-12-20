import {getOrganizationAccess} from "../../../lib/organization-access";
import {createAdminClient} from "../../../lib/supabase/admin";
import {eligible,read,directory} from "../../../lib/communication-server";
import {regulatoryAlertsForUser} from "../../../lib/aviation-regulatory-notification-server";
import {officialLink,SOURCES} from "../../../lib/aviation-regulatory-monitor.mjs";
import {notFound} from "next/navigation";
export async function inbox(id,pendingOnly=false){
 const {organization,user}=await getOrganizationAccess();
 if(!organization||!user)notFound();
 const db=createAdminClient();
 const query=()=>db.from('communication_receipts').select('run_id,stage,created_at,communication_runs!inner(ack_at,incident_id,finding_id,communication_rules!inner(organization_id,site_id,event_key,revision))').eq('user_id',user.id).eq('communication_runs.communication_rules.organization_id',organization.id).order('created_at',{ascending:false});
 const list=[];
 if(id)list.push(...await read(query().eq('run_id',id)));
 else{
   for(let start=0;;start+=100){
     const page=await read(query().is('communication_runs.ack_at',null).order('run_id').order('stage',{ascending:false}).range(start,start+99));
     list.push(...page);
     if(page.length<100)break;
   }
   if(!pendingOnly)list.push(...await read(query().not('communication_runs.ack_at','is',null).limit(20)));
 }
 const rows=[],seen=new Set();
 const person=list.some(r=>r.communication_runs.finding_id)?(await directory(db,organization.id,true)).people.find(p=>p.user===user.id):null;
 for(const r of list){
   if(seen.has(r.run_id)||(id&&r.run_id!==id))continue;
   const x=r.communication_runs;
   if(x.finding_id){
     if(!person?.sites.includes(x.communication_rules.site_id)||x.communication_rules.event_key!=='finding_l1')continue;
   }else if(!await eligible(db,user.id,organization.id,x.incident_id))continue;
   seen.add(r.run_id);rows.push(r);
 }
 // Regulatory acknowledgements are recipient-specific; existing case alerts remain unchanged.
 try{
 const regulatory=await regulatoryAlertsForUser(db,organization.id,user.id,id,pendingOnly);
 for(const a of regulatory.rows){
  const o=a.aviation_regulatory_observations,source=SOURCES.find(s=>s.id===o?.source_id);
  if(!source||officialLink(source,o.publication_url)!==o.publication_url)continue;
  rows.push({run_id:a.id,stage:1,created_at:a.created_at,regulatory:true,delivery:a.status,publication:{title:o.title,url:o.publication_url,authority:source.authority,kind:o.publication_kind,change:o.change_kind},communication_runs:{ack_at:a.ack_at,communication_rules:{organization_id:organization.id,site_id:a.site_id,event_key:"regulatory_change",revision:1}}});
 }
 }catch{/* Existing case alerts remain usable during a regulatory storage outage. */}
 return {rows,db,user,org:organization.id};
}
