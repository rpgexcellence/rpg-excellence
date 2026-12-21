import test from 'node:test';
import assert from 'node:assert/strict';
import {
  requestedWorkspace, workspaceCookie, workspaceDestination, workspaceEntry, workspaceOptions,
  workspaceRequestAllowed,
} from '../lib/company-workspace-selection.mjs';

const primary = { id: '11111111-1111-4111-8111-111111111111', name: 'Test company' };
const invited = { id: '22222222-2222-4222-8222-222222222222', name: 'Inviting company' };
const recovery = { id: '33333333-3333-4333-8333-333333333333', name: 'Recovered company' };

test('sign-in preserves the destination through the workspace chooser and leaves account flows intact', () => {
  assert.equal(workspaceEntry('/portal/documents?section=approvals'), '/portal/workspaces?next=%2Fportal%2Fdocuments%3Fsection%3Dapprovals');
  for (const path of ['/portal/update-password', '/portal/confirm-company-access', '/portal/security', '/join/token', '/supplier-access/token', '/portal/workspaces']) {
    assert.equal(workspaceEntry(path), path);
  }
  assert.equal(workspaceDestination('//other.example/path', false), '/portal');
});

test('one reviewer can own a company and be an invited member of another', () => {
  assert.deepEqual(workspaceOptions([primary], [
    { organizations: invited },
    { organizations: primary },
    { organizations: invited },
    { organizations: recovery },
    { organizations: null },
  ], recovery.id, primary.id), [
    { ...primary, owner: true },
    { ...invited, owner: false },
  ]);
});

test('workspace preference is scoped to the current verified login session', () => {
  const cookie = workspaceCookie('first-session', invited.id);
  assert.equal(requestedWorkspace(cookie, 'first-session'), invited.id);
  assert.equal(requestedWorkspace(cookie, 'second-session'), null);
  assert.equal(requestedWorkspace('first-session.other', 'first-session'), null);
  assert.equal(requestedWorkspace(cookie, null), null);
});

test('secondary portal navigation keeps documents, tasks and security available', () => {
  assert.equal(workspaceDestination('/portal', true), '/portal');
  assert.equal(workspaceDestination('/portal/company/people', true), '/portal');
  assert.equal(workspaceDestination('/portal/documents/item?tab=approval', true), '/portal/documents/item?tab=approval');
  assert.equal(workspaceDestination('/portal/company/people', false), '/portal/company/people');
  assert.equal(workspaceRequestAllowed('/portal/documents/item/download'), true);
  assert.equal(workspaceRequestAllowed('/portal/security'), true);
  assert.equal(workspaceRequestAllowed('/portal/tasks'), true);
  assert.equal(workspaceRequestAllowed('/portal/my-access'), true);
  assert.equal(workspaceRequestAllowed('/portal/incidents/new'), true);
  assert.equal(workspaceRequestAllowed('/portal'), true);
  assert.equal(workspaceRequestAllowed('/portal/documents-other'), false);
  assert.equal(workspaceRequestAllowed('/portal/company/people'), false);
});

test('selected-company authority uses grants from that exact company and membership', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../lib/organization-access.js', import.meta.url), 'utf8');
  const accessModule = new Function(source.replace(/^import .*;$/gm, '').replace(/^export /gm, '') +
    '\nreturn {loadOrganizationAuthority, organizationModuleAccess};')();
  const user = { id: 'verified-user' };
  const membership = { id: 'linked-person', user_id: user.id, organization_id: invited.id, account_status: 'active' };
  const all = {
    organization_person_permissions: [
      { organization_id: primary.id, person_id: membership.id, module_key: 'incidents', access_level: 'admin' },
      { organization_id: invited.id, person_id: 'different-person', module_key: 'incidents', access_level: 'admin' },
      { organization_id: invited.id, person_id: membership.id, module_key: 'incidents', access_level: 'view' },
    ],
    organization_person_authorizations: [
      { organization_id: primary.id, person_id: membership.id, function_key: 'company_administrator', status: 'authorised' },
      { organization_id: invited.id, person_id: membership.id, function_key: 'ims_manager', status: 'authorised' },
    ],
  };
  const store = { from(table) {
    let rows = all[table];
    return { select() { return this; }, eq(column, value) { rows = rows.filter(row => row[column] === value); return this; },
      then(resolve) { resolve({ data: rows, error: null }); } };
  } };
  const context = await accessModule.loadOrganizationAuthority(store, user, {...invited, owner_id: 'different-owner'}, membership);
  assert.equal(context.isCompanyAdministrator, false);
  assert.equal(accessModule.organizationModuleAccess(context, 'incidents', 'view').allowed, true);
  assert.equal(accessModule.organizationModuleAccess(context, 'incidents', 'contribute').allowed, false);
  assert.equal(accessModule.organizationModuleAccess(context, 'people_access', 'admin').allowed, false);
  await assert.rejects(accessModule.loadOrganizationAuthority(store, user, {...invited, owner_id: 'different-owner'}, {...membership, account_status: 'suspended'}), /could not be verified/);
});
