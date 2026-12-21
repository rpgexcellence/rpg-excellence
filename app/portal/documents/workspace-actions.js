'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireSelectedCompanyWorkspace } from '../../../lib/company-workspace';
import { createClient } from '../../../lib/supabase/server';
import { RECOVERY_COMPANY_ID, RECOVERY_WORKSPACE_COOKIE, RECOVERY_LEGACY_WORKSPACE_COOKIE, RECOVERY_WORKSPACE_COOKIE_PATH, canChooseRecoveredDocumentWorkspace } from '../../../lib/rpg-document-recovery.mjs';

export async function selectDocumentWorkspace(form) {
  const destination = form.get('workspace');
  if ((await requireSelectedCompanyWorkspace('/portal/documents'))?.secondary) redirect('/portal/documents');
  const client = await createClient();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) redirect('/portal/login?next=%2Fportal%2Fdocuments');
  const jar = await cookies();
  const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: RECOVERY_WORKSPACE_COOKIE_PATH };
  if (destination === 'default') {
    jar.set(RECOVERY_WORKSPACE_COOKIE, 'default', { ...options, maxAge: 60 * 60 * 8 });
    // Remove a legacy root-scope selection, if one exists.
    jar.set(RECOVERY_LEGACY_WORKSPACE_COOKIE, '', { ...options, path: '/', maxAge: 0 });
    redirect('/portal/documents');
  }
  if (destination !== 'recovered') redirect('/portal/documents?error=Invalid%20document%20workspace');
  const [member, level] = await Promise.all([
    client.rpc('company_document_member', { p_org: RECOVERY_COMPANY_ID }),
    client.rpc('company_document_access_level', { p_org: RECOVERY_COMPANY_ID }),
  ]);
  if (member.error || level.error || !canChooseRecoveredDocumentWorkspace(user.email, member.data, level.data))
    redirect('/portal/documents?error=Active%20document%20workspace%20access%20required');
  // The value is a fixed context selector, not an authorization credential.
  // companyDocumentContext rechecks current membership and access on every request.
  jar.set(RECOVERY_WORKSPACE_COOKIE, RECOVERY_COMPANY_ID, { ...options, maxAge: 60 * 60 * 8 });
  redirect('/portal/documents?section=approvals');
}
