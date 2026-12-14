import "server-only";
import {createClient} from "../../../../lib/supabase/server";
import {getPortalAccess} from "../../../../lib/portal-access";

export async function pilotContext(group) {
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  if(error || !user) throw new Error("Authentication required");
  const access=await getPortalAccess(user);
  if(!access.platformAdministrator || (group && !access.workspaceGroups?.includes(group)))
    throw new Error("Access denied");
  const {data:org,error:failure}=await db.from("organizations").select("id,name").eq("owner_id",user.id).single();
  if(failure || !org) throw new Error("Organisation unavailable");
  return {db,user,org,access};
}
