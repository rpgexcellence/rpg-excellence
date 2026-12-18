import {createAdminClient} from '../../lib/supabase/admin';
import PortalWorkspace from "../../components/PortalWorkspace";
import "./portal-workspace.css";
import PortalQuickNav from "./PortalQuickNav";
import { createClient } from "../../lib/supabase/server";
import { getPortalAccess } from "../../lib/portal-access";

export default async function PortalLayout({ children }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const access = await getPortalAccess(user);
  let deadline;
  if(user){
    const {data:state}=await supabase.rpc('rpg_mfa_state');
    if(state==='grace'){
      const {data:p}=await createAdminClient().rpc('rpg_manage_mfa_policy',{operation:'status',administrator:null,expected:null,justification:null});
      if(p?.activated_at)deadline=new Date(Date.parse(p.activated_at)+p.grace_days*86400000).toUTCString();
    }
  }
  return (
    <>
      <PortalWorkspace access={{...access,mfaPilot:!!user,platformAdministrator:!!user?.email_confirmed_at&&access.platformAdministrator}} currentUserId={user?.id || null}>{deadline&&<aside style={{background:'#fff4d9',padding:'14px 24px',color:'#573906'}}><strong>Set up multi-factor authentication by {deadline}.</strong> After this deadline you’ll need to enrol before continuing. <a href="/portal/security">Set up now →</a></aside>}{children}</PortalWorkspace>
      <PortalQuickNav />
      <style>{`
        .rpgQuickNav{
          position:fixed;right:22px;bottom:22px;z-index:9998;
          display:flex;align-items:center;gap:4px;min-height:52px;
          padding:6px;border:1px solid #2f5d91;
          border-radius:13px;background:#082a54;color:#fff!important;
          box-shadow:0 12px 30px #071d3a40;font-family:Arial,sans-serif;
        }
        .rpgQuickNav a{padding:10px 11px;border-radius:8px;color:#d7e5f4;text-decoration:none;font-size:12px;font-weight:800;white-space:nowrap}
        .rpgQuickNav a:hover{background:#174e86;color:#fff}.rpgQuickNav a:focus-visible{outline:3px solid #5dd8e5;outline-offset:2px}
        .rpgQuickNav .home{display:grid;gap:1px;margin-left:3px;padding:8px 12px;background:#1762ef;color:#fff}
        .rpgQuickNav .home strong{font-size:12px;line-height:1.2}.rpgQuickNav .home small{font-size:10px;line-height:1.2;color:#dbe8ff}
        @media(max-width:1100px){
          .rpgQuickNav.homeOnly{display:none}
        }
        @media(max-width:900px){
          .rpgQuickNav.contextual{position:static;max-width:calc(100% - 24px);margin:14px 12px calc(14px + env(safe-area-inset-bottom));overflow-x:auto;justify-content:flex-start}
          .rpgQuickNav a{padding:9px 10px}.rpgQuickNav .home{margin-left:auto}
        }
        @media print{.rpgQuickNav{display:none!important}}
      `}</style>
    </>
  );
}
