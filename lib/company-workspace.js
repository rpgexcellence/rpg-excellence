import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verified } from './mfa-pilot';
import { getOrganizationAccess, loadOrganizationAuthority, organizationModuleAccess } from './organization-access';
import { createAdminClient } from './supabase/admin';
import { createClient } from './supabase/server';
import { RECOVERY_COMPANY_ID } from './rpg-document-recovery.mjs';
import { WORKSPACE_COOKIE, requestedWorkspace, workspaceLink, workspaceOptions } from './company-workspace-selection.mjs';

const usableMfaStates = new Set(['optional', 'grace', 'verified']);

export async function workspaceSession(client, destination) {
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect('/portal/login?next=' + encodeURIComponent(destination));

  const claims = await verifiedSessionClaims(client, user.id);
  await requireWorkspaceMfa(client, user, claims, destination);
  return { user, sessionId: claims.session_id };
}

async function verifiedSessionClaims(client, userId) {
  const { data, error } = await client.auth.getClaims();
  if (error || data?.claims?.sub !== userId || !data.claims.session_id) {
    throw new Error('The sign-in session could not be verified.');
  }
  return data.claims;
}

async function requireWorkspaceMfa(client, user, claims, destination) {
  const { data: state, error } = await client.rpc('rpg_mfa_state');
  if (error) throw new Error('Workspace verification is unavailable.');
  const mustVerify = state === 'challenge' || state === 'enrol' ||
    (verified(user).length > 0 && claims.aal !== 'aal2');
  if (mustVerify) redirect('/verify-mfa?next=' + encodeURIComponent(destination));
  if (!usableMfaStates.has(state)) throw new Error('Workspace verification is unavailable.');
}

export const listCompanyWorkspaces = cache(async (userId, defaultId) => {
  const admin = createAdminClient();
  async function rows(query) {
    const result = [];
    for (let start = 0; ; start += 500) {
      const { data, error } = await query().order('id').range(start, start + 499);
      if (error) throw new Error('Company workspaces could not be loaded.');
      result.push(...data);
      if (data.length < 500) return result;
    }
  }
  const [owned, memberships] = await Promise.all([
    rows(() => admin.from('organizations').select('id,name').eq('owner_id', userId)),
    rows(() => admin.from('organization_people').select('organizations!inner(id,name)')
      .eq('user_id', userId).eq('account_type', 'system').eq('account_status', 'active')),
  ]);
  return workspaceOptions(owned, memberships, RECOVERY_COMPANY_ID, defaultId);
});

export const selectedCompanyWorkspace = cache(async () => {
  const value = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  if (!value) return null;

  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return null;

  const claims = await verifiedSessionClaims(client, user.id);
  const requested = requestedWorkspace(value, claims.session_id);
  if (!requested) return null;
  await requireWorkspaceMfa(client, user, claims, workspaceLink('/portal'));

  const baseline = await getOrganizationAccess();
  const defaultId = baseline.organization?.id;
  const choices = await listCompanyWorkspaces(user.id, defaultId);
  const selection = choices.find(item => item.id === requested);
  if (!selection) return { expired: true };

  if (selection.id === defaultId) {
    return { access: baseline, secondary: false, choices, defaultId };
  }

  const admin = createAdminClient();
  const [company, membership] = await Promise.all([
    admin.from('organizations').select('*').eq('id', selection.id).maybeSingle(),
    admin.from('organization_people').select('*').eq('organization_id', selection.id)
      .eq('user_id', user.id).eq('account_type', 'system').eq('account_status', 'active')
      .order('created_at').order('id').limit(1).maybeSingle(),
  ]);
  if (company.error || membership.error) throw new Error('The company workspace could not be verified.');
  const organization = company.data;
  const isOwner = organization?.owner_id === user.id;
  if (!organization || (!isOwner && !membership.data)) return { expired: true };

  const authority = await loadOrganizationAuthority(admin, user, organization, membership.data);
  return { secondary: true, choices, defaultId, access: organizationModuleAccess(authority) };
});

export async function requireSelectedCompanyWorkspace(destination) {
  const selection = await selectedCompanyWorkspace();
  if (selection?.expired) redirect(workspaceLink(destination) + '&unavailable=1');
  return selection;
}

// Use this resolver only from routes that bind reads and writes to the selected company.
export async function getWorkspaceModuleAccess(moduleKey, minimumLevel, destination) {
  const selection = await requireSelectedCompanyWorkspace(destination);
  return selection?.access
    ? { ...organizationModuleAccess(selection.access, moduleKey, minimumLevel), switchedCompany: selection.secondary }
    : getOrganizationAccess(moduleKey, minimumLevel);
}
