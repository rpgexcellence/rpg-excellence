import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RECOVERY_COMPANY_ID, RECOVERY_COMPANY_NAME, RECOVERY_EMAILS, RECOVERY_WORKSPACE_COOKIE_PATH, canChooseRecoveredDocumentWorkspace, withRecoveryDocumentChoice } from '../lib/rpg-document-recovery.mjs';

test('protected recovered document context only admits existing authorised accounts', () => {
  for (const email of RECOVERY_EMAILS) {
    assert.equal(canChooseRecoveredDocumentWorkspace(email, true, 'view'), true);
    assert.equal(canChooseRecoveredDocumentWorkspace(email.toUpperCase(), true, 'admin'), true);
    assert.equal(canChooseRecoveredDocumentWorkspace(email, false, 'admin'), false);
    assert.equal(canChooseRecoveredDocumentWorkspace(email, 'true', 'admin'), false);
    assert.equal(canChooseRecoveredDocumentWorkspace(email, true, 'none'), false);
    assert.equal(canChooseRecoveredDocumentWorkspace(email, true, null), false);
  }
  assert.equal(canChooseRecoveredDocumentWorkspace('other@example.invalid', true, 'admin'), false);
  assert.equal(RECOVERY_WORKSPACE_COOKIE_PATH, '/portal/documents');
});
test('workspace selector authenticates and checks membership and document permission before setting fixed scoped cookie', () => {
  const code = readFileSync(new URL('../app/portal/documents/workspace-actions.js', import.meta.url), 'utf8');
  assert.match(code, /auth\.getUser\(\)/);
  assert.match(code, /company_document_member/);
  assert.match(code, /company_document_access_level/);
  assert.match(code, /!canChooseRecoveredDocumentWorkspace\(user\.email, member\.data, level\.data\)/);
  assert.match(code, /jar\.set\(RECOVERY_WORKSPACE_COOKIE, RECOVERY_COMPANY_ID,/);
  assert.match(code, /path: RECOVERY_WORKSPACE_COOKIE_PATH/);
  assert.doesNotMatch(code, /createAdminClient|\.insert\(|\.update\(/);
  const context = readFileSync(new URL('../lib/company-documents.js', import.meta.url), 'utf8');
  assert.match(context, /company_document_member/);
  assert.match(context, /company_document_access_level/);
  assert.match(context, /RECOVERY_EMAILS\.includes/);
});

test('company picker offers the recovered workspace with its existing document access only', async () => {
  const defaultId = 'ordinary-company';
  const choices = [{ id: defaultId, name: 'Default company', owner: true }];
  const [email] = RECOVERY_EMAILS;
  const client = (member, level) => ({
    async rpc(method, args) {
      assert.deepEqual(args, { p_org: RECOVERY_COMPANY_ID });
      if (method === 'company_document_member') return member;
      assert.equal(method, 'company_document_access_level');
      return level;
    },
  });
  const eligible = client({ data: true }, { data: 'view' });
  assert.deepEqual(await withRecoveryDocumentChoice(eligible, email, choices, defaultId), [
    ...choices,
    { id: RECOVERY_COMPANY_ID, name: RECOVERY_COMPANY_NAME, documentOnly: true, level: 'view' },
  ]);
  assert.equal(await withRecoveryDocumentChoice(client({ data: false }, { data: 'view' }), email, choices, defaultId), choices);
  assert.equal(await withRecoveryDocumentChoice(client({ data: true }, { data: 'none' }), email, choices, defaultId), choices);
  assert.equal(await withRecoveryDocumentChoice(client({ data: true }, { error: 'unavailable' }), email, choices, defaultId), choices);
  assert.equal(await withRecoveryDocumentChoice(null, 'other@example.invalid', choices, defaultId), choices);
  assert.equal(await withRecoveryDocumentChoice(null, email, choices, RECOVERY_COMPANY_ID), choices);
  assert.equal(await withRecoveryDocumentChoice(null, email, choices, undefined), choices);
});
