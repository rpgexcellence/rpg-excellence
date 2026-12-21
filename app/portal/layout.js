import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { portalStandalone } from '../../lib/portalNavigation';
import { getOrganizationAccess } from '../../lib/organization-access';
import { listCompanyWorkspaces, selectedCompanyWorkspace } from '../../lib/company-workspace';
import { DOCUMENT_TASKS, workspaceLink, workspaceRequestAllowed } from '../../lib/company-workspace-selection.mjs';
import {createAdminClient} from '../../lib/supabase/admin';
import PortalWorkspace from "../../components/PortalWorkspace";
import "./portal-workspace.css";
import PortalQuickNav from "./PortalQuickNav";
import { createClient } from "../../lib/supabase/server";
import { getPortalAccess } from "../../lib/portal-access";

export default async function PortalLayout({ children }) {
  const path = (await headers()).get('x-rpg-pathname') || '/portal';
  if (portalStandalone(path)) return children;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let deadline, selection, choices = [];
  if (user) {
    const { data: state, error } = await supabase.rpc('rpg_mfa_state');
    if (!error && ['optional', 'grace', 'verified'].includes(state)) {
      selection = await selectedCompanyWorkspace();
      if (selection?.expired && path !== '/portal/security' && !path.startsWith('/portal/security/')) {
        redirect(workspaceLink(path) + '&unavailable=1');
      }
      if (selection?.secondary && !workspaceRequestAllowed(path)) redirect(DOCUMENT_TASKS);
      if (selection?.choices) choices = selection.choices;
      else {
        const baseline = await getOrganizationAccess();
        choices = await listCompanyWorkspaces(user.id, baseline.organization?.id);
      }
    }
    if (state === 'grace') {
      const { data: policy } = await createAdminClient().rpc('rpg_manage_mfa_policy',{operation:'status',administrator:null,expected:null,justification:null});
      if (policy?.activated_at) deadline = new Date(Date.parse(policy.activated_at) + policy.grace_days * 86400000).toUTCString();
    }
  }

  let access, activeCompany;
  if (selection?.secondary) {
    activeCompany = selection.access.organization.name;
    const { data: documentAccessLevel, error } = await supabase.rpc('company_document_access_level', { p_org: selection.access.organization.id });
    if (error) throw new Error('Document Control access could not be checked.');
    const documents = Boolean(documentAccessLevel && documentAccessLevel !== 'none');
    access = { groups: documents ? ['evidence'] : [], documentAccessLevel, organization: true };
  } else {
    access = await getPortalAccess(user);
    activeCompany = selection?.access.organization.name || choices[0]?.name;
  }
  return (
    <>
      <PortalWorkspace access={{...access,mfaPilot:!!user,platformAdministrator:!!user?.email_confirmed_at&&access.platformAdministrator,secondaryWorkspace:!!selection?.secondary,activeCompany,workspaceSwitcher:choices.length>1}} currentUserId={user?.id || null}>{deadline&&<aside style={{background:'#fff4d9',padding:'14px 24px',color:'#573906'}}><strong>Set up multi-factor authentication by {deadline}.</strong> After this deadline you’ll need to enrol before continuing. <a href="/portal/security">Set up now →</a></aside>}{children}</PortalWorkspace>
      {!selection?.secondary && <PortalQuickNav />}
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
