import "server-only";
import {createClient} from "../../../../lib/supabase/server";
import {getPortalAccess} from "../../../../lib/portal-access";
import {getOrganizationAccess} from "../../../../lib/organization-access";
import {selectedCompanyWorkspace,workspaceSession} from "../../../../lib/company-workspace";
import {aviationWorkspaceAllowed,hasPortfolioAppointment} from "../../../../lib/aviation-commercial-access.mjs";
import {createAdminClient} from "../../../../lib/supabase/admin";

export async function pilotContext(group,minimum="view") {
 const db=await createClient();
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user?.id)throw Error("Authentication required");
 const session=await workspaceSession(db,"/portal/aerospace/preview");
 if(session.user.id!==user.id)throw Error("Access denied");
 const [access,selection,ctx]=await Promise.all([getPortalAccess(user),selectedCompanyWorkspace(),getOrganizationAccess()]);
 const org=ctx.organization;
 if(ctx.user?.id!==user.id||!aviationWorkspaceAllowed({user,organization:org,access,selection,group,minimum}))throw Error("Access denied");
 const profile=access.aviationProfile;
 return {db,user,org:{id:org.id,name:org.name},ownerId:org.owner_id,profile,ctx,access:{...access,workspaceGroups:profile.groups}};
}
export async function appointmentAllowed(context,keys){
 if(context.profile.level==="owner")return true;
 const {data,error}=await createAdminClient().from("organization_sites").select("id").eq("organization_id",context.org.id).eq("status","active");
 if(error||!data)return false;
 const functions=(context.ctx.functions||[]).filter(a=>a.person_id===context.profile.personId&&a.organization_id===context.org.id);
 return hasPortfolioAppointment(functions,keys,data.map(s=>s.id));
}
