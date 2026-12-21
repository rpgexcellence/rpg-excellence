import { requireSelectedCompanyWorkspace } from '../../../lib/company-workspace';
import { requireOrganizationAccess } from '../../../lib/organization-access';

export const dynamic = 'force-dynamic';

export default async function DocumentsLayout({ children }) {
  const selection = await requireSelectedCompanyWorkspace('/portal/documents');
  if (!selection) await requireOrganizationAccess(null, 'view', '/portal/documents');
  return children;
}
