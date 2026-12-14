import { createClient } from "../../../../lib/supabase/server";
import { getPortalAccess } from "../../../../lib/portal-access";
import { redirect, notFound } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function AerospacePilotLayout({children}) {
 const client=await createClient();
 const {data:{user}}=await client.auth.getUser();
 if(!user) redirect("/portal/login?next=/portal/aerospace/preview");
 const access=await getPortalAccess(user);
 if(!access.platformAdministrator) notFound();
 return children;
}
