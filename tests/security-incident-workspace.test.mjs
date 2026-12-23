import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { workspaceRequestAllowed } from '../lib/company-workspace-selection.mjs';
import { allowedTaskSources } from '../lib/task-module-access.mjs';

async function source(path) {
  return (await readFile(new URL(path, import.meta.url), 'utf8'))
    .replace(/^import .*;$/gm, '').replace(/^export /gm, '');
}

test('security incident access checks the selected company membership, saved role and licence', async () => {
  const company = { id: 'second-company', owner_id: 'second-company-owner' };
  const user = { id: 'shared-login' };
  const person = { id: 'second-person', user_id: user.id, organization_id: company.id, account_type: 'system', account_status: 'active' };
  const permission = { person_id: person.id, organization_id: company.id, scope_type: 'organisation',
    module_key: 'information_security', access_level: 'view' };
  let context = { organization: company, user, person, permissions: [permission], switchedCompany: true };
  let companyPlan = { plan: 'professional', access_source: 'direct_subscription' };
  const expectedOwner = company.owner_id;
  const makeEntitlement = new Function('cache', 'getUserSubscription', 'hasPlanAccess',
    await source('../lib/company-module-entitlement.js') + '\nreturn companyModuleSubscription;');
  const entitlement = makeEntitlement(f => f, async owner => {
    assert.equal(owner, expectedOwner);
    return companyPlan;
  }, (sub, plan) => sub?.plan === plan);
  const makeGuard = new Function('getWorkspaceModuleAccess', 'companyModuleSubscription', 'redirect',
    await source('../lib/security-incident-workspace.js') + '\nreturn requireSecurityIncidentAccess;');
  const access = makeGuard(async (module, minimum) => {
    assert.equal(module, 'information_security');
    return { ...context, allowed: minimum === 'view' && context.permissions.length > 0 };
  }, entitlement, path => { throw new Error(path); });

  assert.equal((await access('view')).organization.id, company.id);
  await assert.rejects(access('contribute'), /my-access/);
  context = { ...context, permissions: [{ ...permission, organization_id: 'first-company', access_level: 'admin' }] };
  await assert.rejects(access('view'), /my-access/);
  context = { ...context, permissions: [permission] };
  companyPlan = { plan: 'starter', access_source: 'direct_subscription' };
  await assert.rejects(access('view'), /my-access/);
  companyPlan = { plan: 'professional', access_source: 'organization_subscription' };
  await assert.rejects(access('view'), /my-access/);
});

test('the incident routes and tasks do not enable the remaining ISMS areas', () => {
  const path = '/portal/information-security/incidents';
  for (const fragment of ['', '/new', '/record/report', '/record/evidence/file']) {
    assert.equal(workspaceRequestAllowed(path + fragment), true);
  }
  assert.equal(workspaceRequestAllowed('/portal/information-security/risk-management'), false);
  assert.equal(workspaceRequestAllowed('/portal/soa'), false);
  assert.deepEqual([...allowedTaskSources({ workspaceGroups: ['securityIncidents'] })], ['security_incident']);
});

test('the incident edit action checks company and permission level before recording decisions', async () => {
  const code = await readFile(new URL('../app/portal/information-security/incidents/actions.js', import.meta.url), 'utf8');
  const body = code.slice(code.indexOf('const text ='), code.indexOf('export async function saveSecurityIncident'));
  const make = new Function('requireSecurityIncidentAccess', 'createAdminClient', 'loadSecurityIncidentOptions', 'requireIncidentPerson',
    body + '\nreturn persistSecurityIncident;');
  const person = { id: 'verifier', user_id: 'login' };
  const company = { id: 'selected-company' };
  const incident = { id: 'incident', organization_id: company.id, verifier_person_id: person.id,
    verification_result: 'pending', closure_approved_by_person_id: person.id };
  let selectedRecord = incident;
  let canReview = false;
  const action = make(async () => ({ user: { id: person.user_id }, organization: company, person }),
    () => ({ from(table) {
      assert.equal(table, 'isms_security_incidents');
      const filters = {};
      return { select() { return this; }, eq(key,value) { filters[key] = value; return this; },
        async maybeSingle() {
          assert.deepEqual(filters, { id: incident.id, organization_id: company.id });
          return { data: selectedRecord };
        } };
    } }),
    async () => ({ canReview, canApprove: false, people: [person] }),
    (_people, id) => id ? { id } : null);
  const request = new FormData();
  for (const [key, value] of Object.entries({ id: incident.id, title: 'Incident', description: 'Test', incident_type: 'security_event',
    severity: 'low', status: 'awaiting_verification', detected_at: '2026-12-23', incident_lead_person_id: 'other',
    verifier_person_id: person.id, closure_approved_by_person_id: person.id, verification_result: 'effective',
    verification_summary: 'Checked the recovery evidence' })) request.set(key, value);
  await assert.rejects(action(request), /only the assigned independent verifier/i);
  canReview = true;
  request.set('closure_approval_confirmed','true');
  await assert.rejects(action(request), /only the assigned closure approver/i);
  selectedRecord = null;
  await assert.rejects(action(request), /could not be found/i);
});
