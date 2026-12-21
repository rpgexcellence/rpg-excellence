import "server-only";
import {createClient} from "../../../../lib/supabase/server";
import {getPortalAccess} from "../../../../lib/portal-access";
import {selectedCompanyWorkspace,workspaceSession} from "../../../../lib/company-workspace";
import {aviationWorkspaceAllowed} from "../../../../lib/aviation-commercial-access.mjs";

// Keep all existing actions bound to their owner's first/default organisation.
// No role, URL or request parameter can grant access to a different company.
export async function pilotContext(group) {
 const db=await createClient();
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user?.id)throw new Error("Authentication required");
 const access=await getPortalAccess(user);
 if(!user.email_confirmed_at||!access.aerospaceHub||(group&&!access.workspaceGroups?.includes(group)))throw new Error("Access denied");
 const session=await workspaceSession(db,"/portal/aerospace/preview");
 if(session.user.id!==user.id)throw new Error("Access denied");
 const selection=await selectedCompanyWorkspace();
 if(selection?.secondary||selection?.expired)throw new Error("Access denied");
 const {data:org,error:failure}=await db.from("organizations").select("id,name,owner_id").eq("owner_id",user.id).order("created_at").limit(1).maybeSingle();
 if(failure||!org)throw new Error("Organisation unavailable");
 if(!aviationWorkspaceAllowed({user,organization:org,access,selection,group}))throw new Error("Access denied");
 return {db,user,org:{id:org.id,name:org.name},access};
}
