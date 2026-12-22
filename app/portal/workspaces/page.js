import { redirect } from 'next/navigation';
import Link from 'next/link';
import RpgSignInFrame from '../../../components/RpgSignInFrame';
import { createClient } from '../../../lib/supabase/server';
import { getOrganizationAccess } from '../../../lib/organization-access';
import { listCompanyWorkspaces, selectedCompanyWorkspace, workspaceSession } from '../../../lib/company-workspace';
import { safeDestination } from '../../../lib/mfa-pilot';
import { workspaceDestination, workspaceLink } from '../../../lib/company-workspace-selection.mjs';
import { withRecoveryDocumentChoice } from '../../../lib/rpg-document-recovery.mjs';
import { selectCompanyWorkspace } from './actions';

export default async function WorkspacesPage({ searchParams }) {
  const query = await searchParams;
  const destination = safeDestination(query.next);
  const client = await createClient();
  const { user } = await workspaceSession(client, workspaceLink(destination));
  const defaultId = (await getOrganizationAccess()).organization?.id;
  const [companyChoices, selection] = await Promise.all([
    listCompanyWorkspaces(user.id, defaultId),
    selectedCompanyWorkspace(),
  ]);
  const choices = await withRecoveryDocumentChoice(client, user.email, companyChoices, defaultId);
  if (!choices.length && !selection?.expired) redirect(workspaceDestination(destination, false));
  if (!choices.length) return <RpgSignInFrame title="No company workspace available" introduction="Contact your company administrator if you need to restore access.">
    <form action="/auth/signout" method="post" className="loginForm"><button className="createButton">Sign out</button></form>
  </RpgSignInFrame>;
  if (choices.length === 1 && choices[0].id === defaultId && !selection?.expired) {
    redirect(workspaceDestination(destination, false));
  }

  return <RpgSignInFrame title="Choose your company workspace" introduction="Select the company you want to open.">
    {query.unavailable && <p className="loginMessage" role="alert">That workspace is no longer available to your account. Choose an available company.</p>}
    <form action={selectCompanyWorkspace} className="loginForm">
      <input type="hidden" name="next" value={destination}/>
      {choices.map(choice => <button key={choice.id} type="submit" name="organization" value={choice.id} className="createButton" style={{display:'grid',textAlign:'left',gap:3,padding:'12px 16px'}}>
        <strong>{choice.name}</strong>
        <small>{choice.documentOnly ? 'Document Control only · ' + (choice.level === 'view' ? 'View access' : 'Existing document access') : choice.owner ? 'Company owner' : 'Company member'}</small>
      </button>)}
    </form>
    {selection?.access && <Link href={workspaceDestination('/portal', selection.secondary)}>Return to current workspace</Link>}
  </RpgSignInFrame>;
}
