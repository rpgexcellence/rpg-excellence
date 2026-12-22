import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { POWRA_ROOT } from '../lib/powra-workflow.mjs';

const source = await readFile(new URL('../app/portal/health-safety/layout.js', import.meta.url), 'utf8');
const loadLayout = new Function(
  'createClient', 'headers', 'requirePlanAccess', 'requireSelectedCompanyWorkspace',
  'requireWorkspaceInspectionAccess', 'POWRA_ROOT', 'requireSwitchedPowraSite', 'redirect', 'renderShell',
  source.replace(/^import .*;$/gm, '').replace('export default ', '')
    .replace('<HealthSafetySectionShell>{children}</HealthSafetySectionShell>', 'renderShell(children)') +
    '\nreturn HealthSafetyLayout;',
);
const root = '/portal/health-safety/workplace-inspections';

function layoutFor(pathname, { secondary = false, permitted = true, signedIn = true } = {}) {
  const calls = [];
  const layout = loadLayout(
    async () => ({ auth: { getUser: async () => ({ data: { user: signedIn ? { id: 'viewer' } : null } }) } }),
    async () => new Headers({ 'x-rpg-pathname': pathname }),
    async (_user, plan, feature) => { calls.push(['plan', plan, feature]); },
    async () => ({ secondary }),
    async (...args) => {
      calls.push(args);
      if (!permitted) throw new Error('Inspection access required');
    },
    POWRA_ROOT,
    async route => {
      calls.push(['powra', route]);
      if (secondary && !permitted) throw new Error('POWRA site access required');
      return secondary ? { siteId: 'assigned-site' } : null;
    },
    destination => { throw new Error(destination); },
    child => ({ child }),
  );
  return { calls, layout };
}

test('switched workspace inspection routes use the selected company access rule', async () => {
  for (const route of [root, root + '/record/evidence']) {
    const { calls, layout } = layoutFor(route, { secondary: true });
    assert.equal(await layout({ children: 'inspections' }), 'inspections');
    assert.deepEqual(calls, [['workplace_inspections', 'view', route]]);
  }
});

test('a switched member without inspection access is denied', async () => {
  const { layout } = layoutFor(root, { secondary: true, permitted: false });
  await assert.rejects(layout({ children: 'protected data' }), /Inspection access required/);
});

test('ordinary H&S access and the original workspace retain the existing plan check', async () => {
  for (const [route, secondary] of [[root, false], ['/portal/health-safety/risk-assessment', true]]) {
    const { calls, layout } = layoutFor(route, { secondary });
    assert.deepEqual(await layout({ children: 'H&S' }), { child: 'H&S' });
    assert.deepEqual(calls, [['plan', 'starter', 'Health and Safety']]);
  }
});

test('signed-out users still go to login', async () => {
  const { calls, layout } = layoutFor(root, { signedIn: false, secondary: true });
  await assert.rejects(layout({ children: 'protected data' }), /portal\/login/);
  assert.deepEqual(calls, []);
});

test('switched POWRA uses the company site grant instead of the personal plan', async () => {
  const { calls, layout } = layoutFor(POWRA_ROOT, { secondary: true });
  assert.equal(await layout({ children: 'team records' }), 'team records');
  assert.deepEqual(calls, [['powra', POWRA_ROOT]]);
  const denied = layoutFor(POWRA_ROOT, { secondary: true, permitted: false });
  await assert.rejects(denied.layout({ children: 'team records' }), /POWRA site access required/);
});
