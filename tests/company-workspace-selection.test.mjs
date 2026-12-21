import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOCUMENT_TASKS, requestedWorkspace, workspaceCookie, workspaceDestination, workspaceEntry, workspaceOptions,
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
  assert.equal(workspaceDestination('/portal', true), DOCUMENT_TASKS);
  assert.equal(workspaceDestination('/portal/company/people', true), DOCUMENT_TASKS);
  assert.equal(workspaceDestination('/portal/documents/item?tab=approval', true), '/portal/documents/item?tab=approval');
  assert.equal(workspaceDestination('/portal/company/people', false), '/portal/company/people');
  assert.equal(workspaceRequestAllowed('/portal/documents/item/download'), true);
  assert.equal(workspaceRequestAllowed('/portal/security'), true);
  assert.equal(workspaceRequestAllowed('/portal/tasks'), true);
  assert.equal(workspaceRequestAllowed('/portal/documents-other'), false);
  assert.equal(workspaceRequestAllowed('/portal/company/people'), false);
});
