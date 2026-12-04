export const facets = ['module', 'status', 'priority', 'site', 'due', 'owner'];

export const statusOptions = [
  ['open', 'Open responsibilities'],
  ['overdue', 'Overdue'],
  ['due_soon', 'Due in 14 days'],
  ['verification', 'Decisions / verification'],
  ['draft', 'Draft'],
  ['closed', 'Completed / closed'],
];

export const dueOptions = [['dated', 'Has due date'], ['undated', 'No due date']];

export function readTaskFilters(params, options) {
  return Object.fromEntries(facets.map(key => {
    const raw = Array.isArray(params?.[key]) ? params[key] : [params?.[key]];
    const allowed = new Set(options[key].map(([value]) => value));
    return [key, [...new Set(raw)].filter(value => allowed.has(value))];
  }));
}

export function taskMatches(task, filters, query) {
  const byStatus = {
    open: task.open,
    overdue: task.overdue,
    due_soon: task.dueSoon,
    verification: task.decision,
    draft: task.status === 'draft',
    closed: !task.open,
  };
  const checks = {
    module: task.source,
    priority: task.priority,
    site: task.siteKey,
    due: task.due ? 'dated' : 'undated',
    owner: task.ownerKey,
  };
  if (filters.status.length && !filters.status.some(status => byStatus[status])) return false;
  if (Object.entries(checks).some(([key, value]) => filters[key].length && !filters[key].includes(value))) return false;
  const searchable = [task.title, task.module, task.siteLabel, task.ownerLabel, task.reference].filter(Boolean).join(' ').toLowerCase();
  return query.toLowerCase().split(/\s+/).every(word => searchable.includes(word));
}

export function taskHref({ view, filters = {}, query, layout, page }) {
  const params = new URLSearchParams({ view });
  for (const key of facets) {
    for (const value of filters[key] || []) params.append(key, value);
  }
  if (query) params.set('q', query);
  if (layout === 'card') params.set('layout', layout);
  if (page > 1) params.set('page', page);
  return '/portal/tasks?' + params.toString();
}
