import test from 'node:test';
import assert from 'node:assert/strict';
import { mocDecisionAccess, mocDecisionAvailable } from '../lib/moc-workflow-access.mjs';
import { allowedTaskSources } from '../lib/task-module-access.mjs';
import { powraSiteAccess } from '../lib/powra-site-access.mjs';
import { canAdministerCompanyPeople } from '../lib/people-workspace-access.mjs';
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
  assert.equal(workspaceDestination('/portal/company/people', true), '/portal/company/people');
  assert.equal(workspaceDestination('/portal/documents/item?tab=approval', true), '/portal/documents/item?tab=approval');
  assert.equal(workspaceDestination('/portal/company/people', false), '/portal/company/people');
  assert.equal(workspaceRequestAllowed('/portal/documents/item/download'), true);
  assert.equal(workspaceRequestAllowed('/portal/security'), true);
  assert.equal(workspaceRequestAllowed('/portal/tasks'), true);
  assert.equal(workspaceRequestAllowed('/portal/my-access'), true);
  assert.equal(workspaceRequestAllowed('/portal/incidents/new'), true);
  assert.equal(workspaceRequestAllowed('/portal'), true);
  assert.equal(workspaceRequestAllowed('/portal/documents-other'), false);
  assert.equal(workspaceRequestAllowed('/portal/internal-audit-actions/new'), true);
  assert.equal(workspaceRequestAllowed('/portal/internal-audits'), false);
  assert.equal(workspaceRequestAllowed('/portal/company/people'), true);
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

test('People administration requires the matching company role and organisation-wide grant', () => {
  const person = { id: 'member' };
  const grant = { person_id: person.id, organization_id: invited.id, module_key: 'people_access', access_level: 'admin', scope_type: 'organisation' };
  const access = { person, user: { id: 'actor' }, organization: invited, isCompanyAdministrator: true };
  assert.equal(canAdministerCompanyPeople({...access, permissions:[grant]}), true);
  assert.equal(canAdministerCompanyPeople({...access, permissions:[{...grant, organization_id:primary.id}]}), false);
  assert.equal(canAdministerCompanyPeople({...access, permissions:[{...grant, scope_type:'site'}]}), false);
  assert.equal(canAdministerCompanyPeople({...access, isCompanyAdministrator:false, permissions:[grant]}), false);
  assert.equal(canAdministerCompanyPeople({...access, permissions:[{...grant, person_id:'different-member'}]}), false);
});

test('Nonconformity uses the selected company plan and keeps narrow grants from opening the company register', async () => {
  const { readFile } = await import('node:fs/promises');
  const code = await readFile(new URL('../lib/company-nonconformity-access.js', import.meta.url), 'utf8');
  const load = new Function('getUserSubscription', code.replace(/^import .*;$/gm, '').replace(/^export /gm, '') +
    '\nreturn nonconformityWorkspaceSubscription;');
  const context = {
    user: { id: 'actor' }, organization: { id: invited.id, owner_id: 'inviting-owner' },
    switchedCompany: true, permissions: [{ module_key: 'nonconformity', scope_type: 'organisation', access_level: 'admin' }],
  };
  const valid = { plan: 'professional', access_source: 'direct_subscription' };
  const currentPlan = load(async id => { assert.equal(id, 'inviting-owner'); return valid; });
  const foreignPlan = load(async () => ({ ...valid, access_source: 'organization_subscription', subscriber_owner_id: 'other-owner' }));
  assert.equal(await currentPlan(context), valid);
  assert.equal(await foreignPlan(context), null);
  assert.equal(await currentPlan({...context, permissions:[{...context.permissions[0], scope_type:'site'}]}), null);
  assert.equal(await currentPlan({...context, permissions:[{...context.permissions[0], access_level:'none'}]}), null);
});

test('CAPA review validates the chosen company before using the privileged client', async () => {
  const { readFile } = await import('node:fs/promises');
  const code = await readFile(new URL('../lib/rca-review-access.js', import.meta.url), 'utf8');
  const load = new Function('createClient', 'requireCapaCompanyAccess', 'createAdminClient',
    code.replace(/^import .*;$/gm, '').replace(/^export /gm, '') + '\nreturn rcaReviewAccess;');
  const user = { id: 'viewer' };
  const renamedCompany = { ...invited, owner_id: 'inviting-owner' };
  const access = { user, organization: renamedCompany, allowed: true, level: 'approve' };
  const current = { id: 'case', owner_id: renamedCompany.owner_id, organization_id: invited.id };
  const auth = async () => ({ auth: { getUser: async () => ({ data: { user } }) } });
  const noAdmin = () => { throw new Error('Privileged query attempted'); };
  await assert.rejects(load(auth, async () => { throw new Error('No grant'); }, noAdmin)('case'), /No grant/);

  const review = load(auth, async min => { assert.equal(min, 'approve'); return { access }; }, () => ({
    from(table) {
      assert.equal(table, 'rca_cases');
      const filters = {};
      return {
        select() { return this; },
        eq(field, value) { filters[field] = value; return this; },
        or(rule) { assert.equal(rule, 'access_scope.is.null,access_scope.neq.single_assessment'); return this; },
        async maybeSingle() {
          assert.equal(filters.organization_id, invited.id);
          assert.equal(filters.owner_id, renamedCompany.owner_id);
          return { data: filters.id === current.id ? current : null };
        },
      };
    },
  }));
  assert.equal((await review('case', 'approve')).rcaCase, current);
  await assert.rejects(review('foreign-case', 'approve'), /not available|unavailable/i);
});

test('invited users can use their company CAPA grant without a workspace cookie', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../lib/capa-workspace.js', import.meta.url), 'utf8');
  const makeAccess = new Function(
    'requireSelectedCompanyWorkspace', 'getOrganizationAccess', 'organizationModuleAccess',
    'getUserSubscription', 'hasPlanAccess', 'redirect',
    source.replace(/^import .*;$/gm, '').replace(/^export /gm, '') + '\nreturn requireCapaCompanyAccess;',
  );
  const user = { id: 'company-member' };
  const organization = { ...invited, owner_id: 'company-plan-owner' };
  const person = { id: 'linked-person' };
  const grant = {
    organization_id: organization.id, person_id: person.id,
    module_key: 'capa_8d', access_level: 'view', scope_type: 'organisation',
  };
  const subscription = { plan: 'professional' };
  function resolve(permission) {
    return makeAccess(
      async () => null,
      async () => ({ user, organization, person, permissions: [permission] }),
      (context, module, level) => {
        assert.equal(module, 'capa_8d');
        return { ...context, allowed: level === 'view' };
      },
      async owner => { assert.equal(owner, organization.owner_id); return subscription; },
      (plan, tier) => plan?.plan === tier,
      href => { throw new Error(href); },
    );
  }
  assert.equal((await resolve(grant)()).subscription, subscription);
  await assert.rejects(resolve({ ...grant, organization_id: primary.id })(), /error=access/);
  await assert.rejects(resolve(grant)('approve'), /error=access/);
});

test('POWRA site supervision applies only to the selected active member and assigned site', () => {
  const person = { id: 'member', user_id: 'user', organization_id: invited.id, account_type: 'system',
    account_status: 'active', site_id: 'assigned-site' };
  const grant = { person_id: person.id, organization_id: invited.id, module_key: 'powra_supervision',
    access_level: 'view', scope_type: 'site' };
  const context = { user: { id: person.user_id }, organization: invited, person, permissions: [grant] };
  assert.deepEqual(powraSiteAccess(context), { companyId: invited.id, siteId: person.site_id });
  assert.equal(powraSiteAccess({ ...context, organization: primary }), null);
  assert.equal(powraSiteAccess({ ...context, user: { id: 'another-user' } }), null);
  assert.equal(powraSiteAccess({ ...context, person: { ...person, account_status: 'suspended' } }), null);
  assert.equal(powraSiteAccess({ ...context, person: { ...person, site_id: null } }), null);
  assert.equal(powraSiteAccess({ ...context, permissions: [{ ...grant, person_id: 'different-person' }] }), null);
  assert.equal(powraSiteAccess({ ...context, permissions: [{ ...grant, access_level: 'none' }] }), null);
  const powra = '/portal/health-safety/powra';
  for (const path of [powra + '?scope=site', powra + '/' + invited.id, powra + '/' + invited.id + '/pdf']) {
    assert.equal(workspaceRequestAllowed(path), true);
    assert.equal(workspaceDestination(path, true), path);
  }
  assert.equal(workspaceRequestAllowed(powra + '/new'), false);
});

test('risk assessments require the selected company grant and plan before opening records', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../lib/risk-assessment-workspace.js', import.meta.url), 'utf8');
  const person = { id: 'member', account_type: 'system', account_status: 'active' };
  const organization = { ...invited, owner_id: 'selected-company-owner' };
  const grant = { person_id: person.id, organization_id: organization.id, module_key: 'risk_management',
    access_level: 'view', scope_type: 'organisation' };
  const context = { organization, person, user: { id: 'member-login' }, permissions: [grant], switchedCompany: true };
  const subscriptions = [];
  const load = new Function('getWorkspaceModuleAccess', 'getUserSubscription', 'hasPlanAccess', 'redirect',
    source.replace(/^import .*;$/gm, '').replace(/^export /gm, '') +
    '\nreturn { canUseSwitchedRiskAssessments, canUseSwitchedRiskModule, requireRiskAssessmentAccess };');
  const access = load(
    async (module, level) => {
      assert.equal(module, 'risk_management');
      return { ...context, allowed: level === 'view' };
    },
    async owner => {
      subscriptions.push(owner);
      return { plan: 'starter', access_source: 'direct_subscription' };
    },
    (subscription, minimum) => subscription.plan === minimum,
    destination => { throw new Error(destination); },
  );
  assert.equal((await access.requireRiskAssessmentAccess('view')).organization.id, invited.id);
  assert.deepEqual(subscriptions, [organization.owner_id]);
  await assert.rejects(access.requireRiskAssessmentAccess('approve'), /my-access/);
  assert.equal(await access.canUseSwitchedRiskAssessments({ ...context, permissions: [{ ...grant, organization_id: primary.id }] }), false);
  assert.equal(await access.canUseSwitchedRiskAssessments({ ...context, permissions: [{ ...grant, scope_type: 'site' }] }), false);
  assert.equal(workspaceRequestAllowed('/portal/health-safety/risk-assessment/' + invited.id + '/report'), true);
  assert.equal(workspaceRequestAllowed('/portal/health-safety/actions/' + invited.id), true);
  assert.deepEqual([...allowedTaskSources({ workspaceGroups: ['riskAssessment'] })], ['risk']);
  assert.equal(await access.canUseSwitchedRiskModule(context, 'professional'), false);
  assert.equal(workspaceRequestAllowed('/portal/health-safety/permits'), true);
  assert.deepEqual([...allowedTaskSources({ workspaceGroups: ['permit'] })], ['permit']);
  assert.equal(workspaceRequestAllowed('/portal/health-safety/moc'), true);
  assert.deepEqual([...allowedTaskSources({ workspaceGroups: ['moc'] })], ['moc']);
});

test('permit records follow the selected company and exact Risk Management grant', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../lib/permitAccess.js', import.meta.url), 'utf8');
  const membership = { id: 'member' };
  const profile = { user: { id: 'reviewer' }, organization: invited, person: membership,
    isOwner: false, isCompanyAdministrator: false, functions: [],
    permissions: [
      { organization_id: invited.id, person_id: membership.id, module_key: 'risk_management', scope_type: 'organisation', access_level: 'view' },
      { organization_id: invited.id, person_id: membership.id, module_key: 'people_access', scope_type: 'organisation', access_level: 'admin' },
    ] };
  const rows = {
    hs_permits: [
      { id: 'permit-a', organization_id: primary.id, owner_id: 'reviewer' },
      { id: 'permit-b', organization_id: invited.id, owner_id: 'reviewer' },
    ],
    organizations: [invited],
  };
  const database = { from(table) {
    let result = rows[table];
    return { select() { return this; }, eq(column, value) { result = result.filter(row => row[column] === value); return this; },
      async maybeSingle() { return { data: result[0] ?? null }; } };
  } };
  const evaluate = new Function('requireSelectedCompanyWorkspace', 'canUseSwitchedRiskModule', 'createAdminClient',
    source.replace(/^import .*;$/gm, '').replace(/^export /gm, '') + '\nreturn { getPermitAccess, mayIssuePermit };');
  const load = licensed => evaluate(async () => ({ secondary: true, access: profile }),
    async (context, plan) => {
      assert.equal(context.organization.id, invited.id);
      assert.equal(plan, 'professional');
      return licensed;
    }, () => database);
  const access = load(true);
  assert.equal((await access.getPermitAccess('reviewer', 'permit-a')).allowed, false);
  const permit = await access.getPermitAccess('reviewer', 'permit-b');
  assert.equal(permit.allowed, true);
  assert.equal(permit.level, 'view');
  assert.equal(access.mayIssuePermit(permit), false);
  assert.equal((await load(false).getPermitAccess('reviewer', 'permit-b')).allowed, false);
});

test('management of change distinguishes contribution, gate review and approval', () => {
  assert.equal(mocDecisionAccess('begin_implementation'), 'contribute');
  assert.equal(mocDecisionAccess('verify_gate'), 'review');
  assert.equal(mocDecisionAccess('return_gate'), 'review');
  assert.equal(mocDecisionAccess('approve_quality'), 'approve');
  assert.equal(mocDecisionAccess('close'), 'approve');
  assert.equal(mocDecisionAvailable({ status: 'risk_review' }, 'approve_quality'), true);
  assert.equal(mocDecisionAvailable({ status: 'draft' }, 'approve_quality'), false);
  assert.equal(mocDecisionAvailable({ status: 'approval', approvals: { quality: { status: 'approved' } } }, 'approve_quality'), false);
  assert.equal(mocDecisionAvailable({ status: 'approved' }, 'close'), false);
});

test('supplier portfolio follows the selected company, active grant and Professional entitlement', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../lib/supplier-portfolio-access.js', import.meta.url), 'utf8');
  const organization = { ...invited, owner_id: 'company-owner' };
  const person = { id: 'member', user_id: 'user', organization_id: organization.id, account_type: 'system', account_status: 'active' };
  const grant = { organization_id: organization.id, person_id: person.id, scope_type: 'organisation', module_key: 'supplier_assurance', access_level: 'view' };
  const access = { organization, person, permissions: [grant], user: { id: person.user_id } };
  const make = new Function('getUserSubscription', 'hasPlanAccess',
    source.replace(/^import .*;$/gm, '').replace(/^export /gm, '') + '\nreturn supplierPortfolioSubscription;');
  const subscription = { plan: 'professional', access_source: 'direct_subscription' };
  const authorise = make(async id => {
    assert.equal(id, organization.owner_id);
    return subscription;
  }, (plan, minimum) => plan.plan === minimum);
  assert.deepEqual(await authorise(access), subscription);
  assert.equal(await authorise({ ...access, permissions: [{ ...grant, organization_id: primary.id }] }), null);
  assert.equal(await authorise({ ...access, permissions: [{ ...grant, scope_type: 'site' }] }), null);
  assert.equal(await authorise({ ...access, person: { ...person, account_status: 'suspended' } }), null);
  assert.equal(await make(async () => ({ ...subscription, access_source: 'organization_subscription' }), () => true)(access), null);
  assert.equal(workspaceRequestAllowed('/portal/suppliers/portfolio'), true);
  assert.equal(workspaceRequestAllowed('/portal/suppliers/new'), false);
  assert.equal(workspaceRequestAllowed('/portal/suppliers/portfolio/unverified'), false);
});
