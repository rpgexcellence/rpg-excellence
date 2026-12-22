'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { getOrganizationAccess } from '../../../lib/organization-access';
import { listCompanyWorkspaces, workspaceSession } from '../../../lib/company-workspace';
import { safeDestination } from '../../../lib/mfa-pilot';
import { WORKSPACE_COOKIE, workspaceCookie, workspaceDestination, workspaceLink } from '../../../lib/company-workspace-selection.mjs';
import { withRecoveryDocumentChoice, RECOVERY_WORKSPACE_COOKIE, RECOVERY_LEGACY_WORKSPACE_COOKIE, RECOVERY_WORKSPACE_COOKIE_PATH } from '../../../lib/rpg-document-recovery.mjs';

export async function selectCompanyWorkspace(form) {
  const destination = safeDestination(form.get('next'));
  const client = await createClient();
  const { user, sessionId } = await workspaceSession(client, workspaceLink(destination));
  const defaultId = (await getOrganizationAccess()).organization?.id;
  const companies = await listCompanyWorkspaces(user.id, defaultId);
  const available = await withRecoveryDocumentChoice(client, user.email, companies, defaultId);
  const choice = available.find(item => item.id === form.get('organization'));
  if (!choice) {
    console.warn('company_workspace_selection_denied', { actor: user.id });
    redirect(workspaceLink(destination) + '&unavailable=1');
  }

  const jar = await cookies();
  const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' };
  jar.set(WORKSPACE_COOKIE, workspaceCookie(sessionId, choice.documentOnly ? defaultId : choice.id), options);
  if (choice.documentOnly) {
    jar.set(RECOVERY_WORKSPACE_COOKIE, choice.id, { ...options, path: RECOVERY_WORKSPACE_COOKIE_PATH, maxAge: 60 * 60 * 8 });
    jar.set(RECOVERY_LEGACY_WORKSPACE_COOKIE, '', { ...options, maxAge: 0 });
    redirect('/portal/documents');
  }
  jar.set(RECOVERY_WORKSPACE_COOKIE, '', { ...options, path: RECOVERY_WORKSPACE_COOKIE_PATH, maxAge: 0 });
  jar.set(RECOVERY_LEGACY_WORKSPACE_COOKIE, '', { ...options, maxAge: 0 });

  redirect(workspaceDestination(destination, choice.id !== defaultId));
}
