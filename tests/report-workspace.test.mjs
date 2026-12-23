import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { workspaceRequestAllowed } from '../lib/company-workspace-selection.mjs';

test('reports require the selected company grant without opening the assessment editor', async () => {
  const source = await readFile(new URL('../lib/report-workspace.js', import.meta.url), 'utf8');
  const make = new Function('getWorkspaceModuleAccess', 'companyModuleSubscription', 'redirect',
    source.replace(/^import .*;$/gm, '').replace(/^export /gm, '') + '\nreturn requireReportWorkspace;');
  const company = { id: 'selected-company' };
  const user = { id: 'member' };
  let allowed = true;
  let entitled = true;
  let switchedCompany = true;
  let isOwner = false;
  const guard = make(async (key, level) => {
    assert.deepEqual([key, level], ['reports', 'view']);
    return { organization: company, user, allowed, switchedCompany, isOwner };
  }, async (context, key, plan) => {
    assert.deepEqual([context.organization.id, key, plan], [company.id, 'reports', 'starter']);
    return entitled ? { plan } : null;
  }, path => { throw new Error(path); });
  assert.equal((await guard()).organization.id, company.id);
  switchedCompany = false;
  assert.equal((await guard()).companyReports, true);
  isOwner = true;
  assert.equal((await guard()).companyReports, false);
  entitled = false;
  await assert.rejects(guard(), /my-access/);
  allowed = false;
  entitled = true;
  await assert.rejects(guard(), /my-access/);
  const id = '11111111-1111-4111-8111-111111111111';
  assert.equal(workspaceRequestAllowed('/portal/reports/' + id + '/pdf'), true);
  assert.equal(workspaceRequestAllowed('/portal/assessments/' + id + '/report'), false);
  assert.equal(workspaceRequestAllowed('/portal/assessments/' + id + '/summary'), false);
});

test('PDF access rejects a legacy report link in a switched company and loads only its completed records', async () => {
  const source = await readFile(new URL('../app/portal/assessments/[id]/report/route.js', import.meta.url), 'utf8');
  const start = source.indexOf('export async function GET(');
  const body = source.slice(start, source.indexOf('  const CLAUSE_NUMBERS =', start)).replace('export ', '') + '\n}';
  const company = { id: 'selected-company' };
  const id = '11111111-1111-4111-8111-111111111111';
  const filters = [];
  const make = new Function('UUID','requireReportWorkspace','createClient','createAdminClient','requireSelectedCompanyWorkspace',body + '\nreturn GET;');
  const get = make({ test: value => value === id },
    async () => ({ organization: company, switchedCompany: true }),
    async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'member' } } }) } }),
    () => ({ from: table => {
      assert.equal(table,'assessments');
      return { select() { return this; }, eq(key,value) { filters.push([key,value]); return this; },
        async single() { return { data: null }; } };
    } }),
    async () => ({ secondary: true, access: { organization: company } }));
  const response = await get({ url: 'https://example.test/portal/reports/' + id + '/pdf' }, { params: { id } });
  assert.equal(response.status, 404);
  assert.deepEqual(filters,[['id',id],['organization_id',company.id],['status','completed']]);
  filters.length = 0;
  assert.equal((await get({ url: 'https://example.test/portal/assessments/' + id + '/report' }, { params: { id } })).status,404);
  assert.deepEqual(filters,[]);
});
