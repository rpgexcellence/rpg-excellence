import {getOrganizationAccess} from "../../../lib/organization-access";
import {createAdminClient} from "../../../lib/supabase/admin";
import {eligible,read} from "../../../lib/communication-server";
import {notFound} from "next/navigation";
export async function inbox(id,pendingOnly=false){
 const {organization,user}=await getOrganizationAccess();
 if(!organization||!user)notFound();
 const db=createAdminClient();
 const query=()=>db.from('communication_receipts').select('run_id,stage,created_at,communication_runs!inner(ack_at,incident_id,communication_rules!inner(organization_id,event_key,revision))').eq('user_id',user.id).eq('communication_runs.communication_rules.organization_id',organization.id).order('created_at',{ascending:false});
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
 for(const r of list)if(!seen.has(r.run_id)&&(!id||r.run_id===id)&&await eligible(db,user.id,organization.id,r.communication_runs.incident_id)){seen.add(r.run_id);rows.push(r);}
 return {rows,db,user};
}
