import { createClient } from "../../../../lib/supabase/server";
import { getPortalAccess } from "../../../../lib/portal-access";
import { redirect, notFound } from "next/navigation";
import { selectedCompanyWorkspace, workspaceSession } from "../../../../lib/company-workspace";
export const dynamic = "force-dynamic";
export default async function AerospaceLayout({children}) {
 const client=await createClient();
 const {data:{user}}=await client.auth.getUser();
 if(!user) redirect("/portal/login?next=/portal/aerospace/preview");
 const access=await getPortalAccess(user);
 if(!access.aerospaceHub||!access.aviationProfile?.organizationId) notFound();
 await workspaceSession(client,"/portal/aerospace/preview");
 const selection=await selectedCompanyWorkspace();
 if(selection?.secondary||selection?.expired) notFound();
 return children;
}
