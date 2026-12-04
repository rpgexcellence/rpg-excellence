import assert from 'node:assert/strict';
import test from 'node:test';
import { dueOptions, readTaskFilters, statusOptions, taskHref, taskMatches } from '../app/portal/tasks/task-filters.mjs';

const options = {
  module: [['risk', 'Risk Management'], ['documents', 'Document Control']],
  status: statusOptions,
  priority: [['high', 'High'], ['medium', 'Medium']],
  site: [['site:derby', 'Derby'], ['unrecorded', 'Not recorded']],
  due: dueOptions,
  owner: [['person:a', 'Alex'], ['person:b', 'Morgan']],
};

const task = {
  title: 'Confirm isolation', reference: 'RA-123', module: 'Risk Management', source: 'risk',
  open: true, overdue: true, dueSoon: false, decision: false, status: 'open',
  due: '2026-12-01', priority: 'high', siteKey: 'site:derby', ownerKey: 'person:a',
  siteLabel: 'Derby', ownerLabel: 'Alex',
};

test('matches any selection within a field and requires all selected fields', () => {
  const filters = readTaskFilters({
    module: ['risk', 'documents'],
    status: ['overdue', 'verification'],
    site: ['unrecorded', 'site:derby'],
    owner: ['person:a', 'person:b'],
    priority: ['high', 'medium'],
    due: 'dated',
  }, options);
  assert.equal(taskMatches(task, filters, 'RA-123 alex'), true);
  assert.equal(taskMatches({ ...task, ownerKey: 'person:c' }, filters, ''), false);
  assert.equal(taskMatches({ ...task, overdue: false }, filters, ''), false);
  assert.equal(taskMatches({ ...task, due: '' }, filters, ''), false);
});

test('accepts older single-value links and discards inaccessible owner values', () => {
  const filters = readTaskFilters({ module: 'documents', status: 'verification', owner: ['person:a', 'person:a', 'person:outside-scope'] }, options);
  assert.deepEqual(filters.module, ['documents']);
  assert.deepEqual(filters.status, ['verification']);
  assert.deepEqual(filters.owner, ['person:a']);
});

test('repeats facets in shareable URLs and preserves search, view and page', () => {
  const filters = readTaskFilters({ owner: ['person:a', 'person:b'], due: ['dated', 'undated'] }, options);
  const params = new URL(taskHref({ view: 'team', filters, layout: 'card', page: 2, query: 'audit & review' }), 'https://example.test').searchParams;
  assert.deepEqual(params.getAll('owner'), ['person:a', 'person:b']);
  assert.deepEqual(params.getAll('due'), ['dated', 'undated']);
  assert.equal(params.get('layout'), 'card');
  assert.equal(params.get('view'), 'team');
  assert.equal(params.get('page'), '2');
  assert.equal(params.get('q'), 'audit & review');
});
