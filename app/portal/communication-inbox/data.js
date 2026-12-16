import {getOrganizationAccess} from "../../../lib/organization-access";
import {createAdminClient} from "../../../lib/supabase/admin";
import {eligible,read} from "../../../lib/communication-server";
import {notFound} from "next/navigation";
export async function inbox(id){
 const {organization,user}=await getOrganizationAccess();
 if(!organization||!user)notFound();
 const db=createAdminClient();
 const list=await read(db.from('communication_receipts').select('run_id,stage,communication_runs!inner(ack_at,incident_id,communication_rules!inner(organization_id))').eq('user_id',user.id).eq('communication_runs.communication_rules.organization_id',organization.id).order('created_at',{ascending:false}).limit(100));
 const rows=[],seen=new Set();
 for(const r of list)if(!seen.has(r.run_id)&&(!id||r.run_id===id)&&await eligible(db,user.id,organization.id,r.communication_runs.incident_id)){seen.add(r.run_id);rows.push(r);}
 return {rows,db,user};
}
