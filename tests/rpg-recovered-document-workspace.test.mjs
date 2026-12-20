import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RECOVERY_EMAILS, RECOVERY_WORKSPACE_COOKIE_PATH, canChooseRecoveredDocumentWorkspace } from '../lib/rpg-document-recovery.mjs';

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
