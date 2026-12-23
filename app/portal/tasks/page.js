import { requireSelectedCompanyWorkspace } from '../../../lib/company-workspace';
import TaskAlerts from './TaskAlerts';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import TaskMultiSelect from './TaskMultiSelect';
import { dueOptions, readTaskFilters, statusOptions, taskHref, taskMatches } from './task-filters.mjs';
import styles from './tasks.module.css';
import {soaTasks} from "../../../lib/soa-workflow.mjs";
import Link from "next/link";
import {loadIncidentTasks} from "../../../lib/incident-tasks";
import { createAdminClient } from "../../../lib/supabase/admin";
import { requireOrganizationAccess } from "../../../lib/organization-access";
import { loadAssuranceTaskSources } from "../../../lib/assurance-task-sources";

import { getPortalAccess, getSwitchedPortalAccess } from "../../../lib/portal-access";
import { allowedTaskSources } from "../../../lib/task-module-access.mjs";
import { riskAcknowledgementTasks } from "../../../lib/risk-distribution";
import { createClient } from "../../../lib/supabase/server";
import { loadPermitTasks } from "../../../lib/permit-tasks";
import { companyDocumentTasks } from "../../../lib/company-documents";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Tasks & Approvals | RPG Excellence" };


const WORKSPACES = [
  ['incident', 'Accident, Incident & Near Misses', 'INC', '/portal/incidents'],
  ['audit', 'Internal Audit', 'AUD', '/portal/internal-audits'],
  ['inspection', 'Workplace Inspections', 'WPI', '/portal/health-safety/workplace-inspections'],
  ['rca', 'CAPA–8D', '8D', '/portal/rca'],
  ['capa', 'Gap Assessment / CAPA', 'CAPA', '/portal/history'],
  ['risk', 'Risk Management', 'RISK', '/portal/health-safety'],
  ['permit', 'Permit to Work', 'PTW', '/portal/health-safety/permits'],
  ['moc', 'Management of Change', 'MOC', '/portal/health-safety/moc'],
  ['bcp', 'Business Continuity', 'BCP', '/portal/business-continuity'],
  ['supplier', 'Supplier Assurance', 'SUP', '/portal/suppliers'],
  ['isms', 'Information Security', 'ISMS', '/portal/information-security'],
  ['security_incident', 'Security Incidents', 'SEC', '/portal/information-security/incidents'],
  ['maintenance', 'Assets & PPM', 'PPM', '/portal/company/assets'],
  ['documents', 'Document Control', 'DOC', '/portal/documents'],
];

const PRIORITIES = [['critical', 'Critical'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low'], ['unrecorded', 'Not recorded']];
const priorityLabel = key => PRIORITIES.find(([value]) => value === key)?.[1] || 'Not recorded';
const dayMs = 86400000;
const daysBetween = (start, end) => Math.round((Date.parse(end) - Date.parse(start)) / dayMs);
const dayOffset = (day, offset) => new Date(Date.parse(day) + offset * dayMs).toISOString().slice(0, 10);
const dateKey = (input) => {
  const day = String(input || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) ? day : '';
};

async function executiveHero() {
  try {
    const image = await readFile(join(process.cwd(), 'private-assets', 'executive-workspace', 'hero.webp'));
    return { '--task-hero': 'url(data:image/webp;base64,' + image.toString('base64') + ')' };
  } catch {
    return undefined;
  }
}

const ICONS = {
  clipboard: 'M9 5H6v16h12V5h-3 M9 3h6v4H9z M9 12h6m-6 4h6',
  team: 'M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2 M6 7a3 3 0 1 0 6 0 3 3 0 0 0-6 0 M16 4a3 3 0 0 1 0 6m3 4a4 4 0 0 1 2 4v2',
  bars: 'M3 20h18M6 17v-5m6 5V8m6 9V4',
  warning: 'M12 3 2 20h20z M12 9v4m0 3h.01',
  calendar: 'M4 5h16v15H4z M7 3v4m10-4v4M4 10h16',
  check: 'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0m5 0 3 3 5-6',
  search: 'M4 10.5a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0M15 15l5 5',
  sliders: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1',
  table: 'M3 4h18v16H3z M3 9h18M3 14h18M10 9v11',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  layers: 'm12 3 9 5-9 5-9-5z M21 12l-9 5-9-5m18 4-9 5-9-5',
  info: 'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0m9-1v5m0-8h.01',
  right: 'm9 5 7 7-7 7',
  left: 'm15 5-7 7 7 7',
};

function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]}/></svg>;
}

function TaskStatus({ item }) {
  return <span className={styles.pill} data-decision={item.decision}>{words(item.status)}</span>;
}

const CLOSED = new Set(["closed", "complete", "completed", "effective", "verified", "cancelled", "approved", "verified_effective", "effective_verified", "archived"]);
const VERIFY = new Set(["awaiting_review", "awaiting_verification", "evidence_submitted", "verification", "ready_for_review", "submitted", "verification_requested", "effectiveness_review", "approved_for_release", "acknowledgement_due"]);
const value = (...items) => items.find((item) => item !== null && item !== undefined && String(item).trim()) || "";
const words = (input) => String(input || "open").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const date = (input) => input ? new Intl.DateTimeFormat("en-GB", { day:"2-digit", month:"short", year:"numeric", timeZone:"UTC" }).format(new Date(input)) : "No due date";
const list = (input) => Array.isArray(input) ? input : [];

function normalize(row, source) {
  const configs = {
    risk: { module:"Risk Management", title:value(row.action_required, row.action_reference), due:value(row.target_date), assignee:row.responsible_person_id, verifier:row.verifier_person_id, href:`/portal/health-safety/actions/${row.id}` },
    moc: { module:"Management of Change", title:value(row.action_required, row.title), due:value(row.target_date), assignee:row.responsible_person_id, verifier:row.verifier_person_id, href:`/portal/health-safety/moc/${row.moc_id}` },
    capa: { module:"Gap Assessment / CAPA", title:value(row.action_title, row.action_required, row.corrective_action, row.action, row.title, row.action_description, row.description, row.correction, row.containment_action), due:value(row.target_date, row.due_date), assignee:row.action_owner_person_id, verifier:row.verifier_person_id, href:`/portal/assessments/${row.assessment_id}/actions-plan` },
    rca: { module:"CAPA-8D", title:value(row.title, row.description), due:value(row.due_date, row.target_date), assignee:row.action_owner_person_id, verifier:row.verifier_person_id, href:`/portal/rca/${row.case_id}` },
    supplier: { module:"Supplier Assurance", title:value(row.action_required, row.action_reference), due:value(row.due_date), assignee:row.accountable_person_id, verifier:row.reviewer_person_id, href:`/portal/suppliers/${row.supplier_id}/qbr` },
    isms: { module:"Information Security", title:value(row.action, row.title), due:value(row.target_date), assignee:row.action_owner_person_id, verifier:row.verifier_person_id, href:row.risk_id?`/portal/information-security/risk-management?risk=${encodeURIComponent(row.risk_id)}`:"/portal/information-security/risk-management" },
    security_incident: { module:"Information Security - Security Incidents", title:value(row.title, row.incident_reference), due:value(row.target_recovery_date), assignee:row.incident_lead_person_id, verifier:row.verifier_person_id, href:`/portal/information-security/incidents/${row.id}` },
    maintenance: { module:"Asset Management / PPM", title:value(row.work_completed, row.maintenance_reference, `${words(row.maintenance_type)} maintenance`), due:value(row.scheduled_date), assignee:row.responsible_person_id, verifier:row.verifier_person_id, href:"/portal/company/assets" },
  };
  const config = configs[source];
  let status = String(row.status || "open").toLowerCase();
  if ((source === "capa" && row.taskOrigin === "management" && status === "completed") || (source === "isms" && status === "implemented")) status = "awaiting_verification";
  if (VERIFY.has(status)) {
    config.assignee = config.verifier || null;
    config.verifier = null;
  } else {
    config.verifier = null;
  }
  return { ...config, id:`${source}:${row.taskOrigin || source}:${row.id}`, source, status, reference:value(row.action_reference, row.maintenance_reference, row.incident_reference), priority:value(row.priority, row.priority_level), completed:dateKey(value(row.completed_at, row.closed_at)), site:value(row.site_location, row.site_location_label, row.location), ownerName:value(row.responsible_name, row.accountable_name, row.action_owner), updated:value(row.updated_at, row.created_at) };
}

function capaTasks(sources) {
  const management = sources.managementActions || [];
  const managementKeys = new Set(management.filter(row => row.related_finding_id).map(row => `${row.assessment_id}:${row.related_finding_id}`));
  const corrective = sources.correctiveActions || [];
  return [
    ...corrective.filter(row => !row.finding_id || !managementKeys.has(`${row.assessment_id}:${row.finding_id}`)).map(row => normalize(row,"capa")),
    ...management.map(row => {
      const original = corrective.find(item => row.related_finding_id && item.assessment_id === row.assessment_id && item.finding_id === row.related_finding_id);
      return normalize({ ...original, ...row, action_owner_person_id:row.action_owner_person_id || original?.action_owner_person_id, verifier_person_id:row.verifier_person_id || original?.verifier_person_id, taskOrigin:"management" },"capa");
    }),
  ];
}

function maintenanceTasks(sources) {
  const assets = new Map((sources.assets || []).map(row => [row.id, row]));
  const records = sources.assetMaintenance || [];
  const tasks = records.map(row => normalize({ ...row, responsible_person_id: row.responsible_person_id || assets.get(row.asset_id)?.maintenance_owner_person_id || assets.get(row.asset_id)?.asset_owner_person_id }, "maintenance"));
  for (const asset of assets.values()) {
    if (!asset.ppm_required || !asset.next_maintenance_date || ["disposed", "retired", "inactive", "decommissioned"].includes(asset.operational_status)) continue;
    const due = String(asset.next_maintenance_date).slice(0,10);
    const covered = records.some(row => row.asset_id === asset.id && String(row.status || "planned").toLowerCase() !== "cancelled" && String(row.scheduled_date || "").slice(0,10) === due);
    if (covered) continue;
    tasks.push({ id:`maintenance-asset:${asset.id}`, source:"maintenance", module:"Asset Management / PPM", title:`Schedule maintenance: ${value(asset.asset_name,asset.asset_reference,"Asset")}`, due, assignee:asset.maintenance_owner_person_id || asset.asset_owner_person_id, href:"/portal/company/assets", status:"planned", site:value(asset.site_location,asset.location), updated:asset.updated_at });
  }
  return tasks;
}

function bcpTasks(sources) {
  const tasks = [];
  const inactive = row => ["archived", "cancelled", "closed"].includes(row.status);
  const add = (parent, row, key, module, href) => {
    if (inactive(parent) || !value(row?.action,row?.objective,row?.requirement,row?.name)) return;
    tasks.push({ id:`bcp:${module}:${parent.id}:${key}`, source:"bcp", module, title:value(row.action,row.objective,row.requirement,row.name), due:value(row.dueDate,row.dueAt), assignee:row.ownerPersonId, href, status:String(row.status||"open").toLowerCase(), site:value(parent.site_location,parent.location_name), ownerName:value(row.owner), updated:value(parent.updated_at,parent.created_at) });
  };
  for (const parent of sources.bcpStrategies || []) list(parent.implementation_actions).forEach((row,index)=>add(parent,row,index,"Business Continuity - Strategies & Solutions","/portal/business-continuity/strategies-solutions"));
  for (const parent of sources.bcpOutsourced || []) list(parent.supplier_controls).forEach((control,controlIndex)=>list(control.actions).forEach((row,index)=>add(parent,row,`${controlIndex}:${index}`,"Business Continuity - Outsourced Processes","/portal/business-continuity/outsourced-processes")));
  for (const parent of sources.bcpIncident || []) list(parent.incident_action_plan).forEach((row,index)=>add(parent,row,index,"Business Continuity - Incident Management","/portal/business-continuity/incident-management"));
  const definitions = [
    ["bcpSites","Site Profile","site-profile"], ["bcpContext","Context","context"],
    ["bcpRoles","Roles","roles"], ["bcpHazards","Hazard Scenarios","hazard-scenarios"],
    ["bcpBia","BIA","bia"], ["bcpOutsourced","Outsourced Processes","outsourced-processes"],
    ["bcpStrategies","Strategies & Solutions","strategies-solutions"],
    ["bcpIncident","Incident Management","incident-management"], ["bcpPlans","Plan","plans"],
  ];
  const today = new Date().toISOString().slice(0,10);
  for (const [key,label,path] of definitions) for (const row of sources[key] || []) {
    if (inactive(row)) continue;
    const due = value(row.next_review_date,row.review_due_date,row.plan_data?.nextReviewDate);
    const status = String(row.status || "draft").toLowerCase();
    const correction = status === "changes_required";
    const pending = status === "ready_for_review";
    const reviewDue = status === "review_due" || (status === "approved" && due && String(due).slice(0,10) <= today);
    if (!correction && !pending && !reviewDue) continue;
    const reviewer = row.approver_person_id || row.reviewer_person_id || row.plan_data?.approverPersonId;
    const owner = row.plan_owner_person_id || row.plan_data?.planOwnerPersonId;
    const personId = correction || reviewDue ? owner : reviewer;
    const coordination = pending && !reviewer;
    tasks.push({ id:`bcp-review:${key}:${row.id}`, source:"bcp", module:`Business Continuity - ${label}`,
      title:`${correction ? "Update" : coordination ? "Arrange review of" : reviewDue ? "Renew review of" : "Review"} ${value(row.assessment_title,row.plan_title,label)}`,
      due, assignee:personId, assigneeUserId:personId ? null : row.owner_id,
      href:`/portal/business-continuity/${path}`, status:pending && !coordination ? "ready_for_review" : correction ? "changes_required" : "review_due",
      site:value(row.site_location,row.location_name), ownerName:personId ? "" : "Record owner", updated:value(row.updated_at,row.created_at) });
  }
  return tasks;
}

function auditTasks(sources, people) {
  const byUser = new Map(people.filter((person) => person.user_id).map((person) => [person.user_id, person.id]));
  const personForEmail = (email) => {
    const matches = people.filter((person) => email && person.email?.toLowerCase() === String(email).toLowerCase());
    return matches.length === 1 ? matches[0].id : null;
  };
  const audits = new Map((sources.internalAudits || []).map((audit) => [audit.id, audit]));
  const assignments = new Map((sources.auditAssignments || []).map((item) => [item.finding_id, item]));
  const tasks = [];
  for (const audit of audits.values()) {
    if (["closed", "completed", "cancelled", "archived"].includes(audit.status)) continue;
    const gate = audit.current_gate || "scope";
    tasks.push({ id: `audit-workflow:${audit.id}`, source: "audit", module: "Internal Audit / Workflow",
      title: `${words(gate)}: ${value(audit.title, audit.audit_reference, "Internal audit")}`,
      due: audit.planned_end_at, assignee: byUser.get(audit.owner_id), assigneeUserId: audit.owner_id,
      href: `/portal/internal-audits/${audit.id}?gate=${encodeURIComponent(gate)}`,
      status: ["report_review", "scope_review", "team_review", "plan_review"].includes(audit.status) ? "awaiting_review" : "open",
      site: value(audit.administration_location_label, audit.sites), reference:audit.audit_reference, ownerName: "Audit workspace owner", updated: audit.updated_at });
  }
  for (const finding of sources.auditFindings || []) {
    const audit = audits.get(finding.audit_id);
    if (!audit || !["major_nc", "minor_nc"].includes(finding.finding_type)) continue;
    const assignment = assignments.get(finding.id);
    const closed = CLOSED.has(String(finding.status || "").toLowerCase()) || CLOSED.has(String(assignment?.status || "").toLowerCase());
    const awaiting = !closed && (VERIFY.has(assignment?.status) ||
      Boolean(assignment?.d6_verification_requested_at && !assignment?.d6_verification_completed_at));
    const ownerId = assignment ? byUser.get(assignment.assignee_user_id) || personForEmail(assignment.assignee_email) || finding.responsible_owner_person_id : finding.responsible_owner_person_id;
    tasks.push({ id: `audit-finding:${finding.id}`, source: "audit", module: "Internal Audit / Findings",
      title: value(finding.title, finding.finding_reference, "Audit corrective action"), due: finding.agreed_date,
      assignee: awaiting ? byUser.get(audit.owner_id) : ownerId,
      assigneeUserId: awaiting ? audit.owner_id : assignment?.assignee_user_id,
      href: awaiting || !assignment ? `/portal/internal-audits/${audit.id}?gate=actions#action-${finding.id}` : `/portal/internal-audit-actions#action-${assignment.id}`,
      status: closed ? "closed" : awaiting ? "awaiting_verification" : String(assignment?.status || finding.status || "open").toLowerCase(),
      reference:finding.finding_reference, priority:value(assignment?.priority,finding.priority), completed:dateKey(value(assignment?.completed_at,assignment?.closed_at,finding.closed_at)),
      site: value(audit.administration_location_label, audit.sites),
      ownerName: awaiting ? "Audit verification" : value(assignment?.assignee_name, finding.responsible_owner_name),
      updated: value(assignment?.updated_at, finding.updated_at, finding.created_at) });
  }
  return tasks;
}

function inspectionTasks(sources) {
  const tasks = [];
  const inspections = sources.inspections || [];
  const byId = new Map(inspections.map((item) => [item.id, item]));
  const root = "/portal/health-safety/workplace-inspections";
  for (const programme of sources.inspectionProgrammes || []) {
    if (programme.status !== "active") continue;
    const scheduled = inspections.some((item) => item.programme_id === programme.id && ["draft", "planned", "due", "in_progress"].includes(item.status));
    if (!scheduled) tasks.push({ id: `inspection-programme:${programme.id}`, source: "inspection", module: "Workplace Inspections / Scheduling",
      title: `Schedule inspection: ${programme.title}`, due: programme.next_inspection_date,
      assignee: programme.lead_inspector_person_id || programme.accountable_person_id,
      href: `${root}/programmes/${programme.id}`, status: "open", site: programme.administration_location_label, updated: programme.updated_at });
  }
  for (const inspection of inspections) {
    const review = inspection.status === "awaiting_review";
    if (!review && !["draft", "planned", "due", "in_progress"].includes(inspection.status)) continue;
    tasks.push({ id: `inspection-record:${inspection.id}`, source: "inspection", module: "Workplace Inspections / " + (review ? "Independent review" : "Fieldwork"),
      title: `${review ? "Review fieldwork" : ["draft", "planned", "due"].includes(inspection.status) ? "Scheduled inspection" : "Complete fieldwork"}: ${inspection.title}`,
      due: value(inspection.planned_end_at, inspection.planned_start_at),
      assignee: review ? inspection.reviewer_person_id : inspection.lead_inspector_person_id,
      href: `${root}/${inspection.id}${review ? "#inspection-review-actions" : ""}`,
      status: review ? "awaiting_review" : inspection.status, site: inspection.administration_location_label, updated: inspection.updated_at });
  }
  for (const action of sources.inspectionActions || []) {
    const inspection = byId.get(action.inspection_id);
    if (!inspection || inspection.status === "cancelled") continue;
    const verify = action.status === "awaiting_verification";
    tasks.push({ id: `inspection-action:${action.id}`, source: "inspection", module: "Workplace Inspections / " + (verify ? "Verification" : "Actions"),
      title: `${verify ? "Verify action" : "Complete action"}: ${value(action.action_text, action.action_reference)}`,
      due: action.target_date, assignee: verify ? action.verifier_person_id : action.responsible_person_id,
      href: `${root}/${action.inspection_id}#inspection-review-actions`, status: action.status, reference:action.action_reference, priority:value(action.priority,action.priority_level), completed:dateKey(value(action.completed_at,action.closed_at)), site: inspection.administration_location_label, updated: action.updated_at });
  }
  return tasks;
}

function securityIncidentTasks(sources) {
  const tasks = [];
  const add = (incident, role, personId, { onlyWhen = true } = {}) => {
    if (!personId || !onlyWhen) return;
    tasks.push({
      id:`security_incident:${incident.id}:${role.key}`,
      source:"security_incident",
      module:"Information Security - Security Incidents",
      title:`${role.label}: ${value(incident.title, incident.incident_reference)}`,
      due:value(incident.target_recovery_date),
      assignee:personId,
      verifier:null,
      href:`/portal/information-security/incidents/${incident.id}`,
      status:String(incident.status || "reported").toLowerCase(),
      site:value(incident.administration_location_label),
      ownerName:"",
      updated:value(incident.updated_at, incident.created_at),
    });
  };
  for (const incident of sources.ismsIncidents) {
    const active = !["closed","cancelled"].includes(String(incident.status || "").toLowerCase());
    const verification = incident.status === "awaiting_verification";
    add(incident,{key:"incident_lead",label:"Incident Lead"},incident.incident_lead_person_id,{onlyWhen:active});
    add(incident,{key:"technical_lead",label:"Technical Lead"},incident.technical_lead_person_id,{onlyWhen:active});
    add(incident,{key:"privacy_lead",label:"Privacy Lead"},incident.privacy_lead_person_id,{onlyWhen:active && incident.personal_data_involved});
    add(incident,{key:"communications_lead",label:"Communications Lead"},incident.communications_lead_person_id,{onlyWhen:active});
    add(incident,{key:"independent_verifier",label:"Independent Verification"},incident.verifier_person_id,{onlyWhen:verification});
    add(incident,{key:"closure_approver",label:"Closure Approval"},incident.closure_approved_by_person_id,{onlyWhen:verification});
  }
  return tasks;
}

export default async function TasksPage({ searchParams }) {
  const params = await searchParams;
  const selection = await requireSelectedCompanyWorkspace('/portal/tasks');
  const switchedCompany = Boolean(selection?.secondary);
  const access = selection?.access || await requireOrganizationAccess(null, "view", "/portal/tasks");
  const organizationId = access.organization.id;
  const portalAccess = switchedCompany ? await getSwitchedPortalAccess(access) : await getPortalAccess(access.user);
  const enabledSources = allowedTaskSources(portalAccess);

  const companySources = ["incident", "maintenance", "inspection", "rca", "risk", "moc", "security_incident"];
  const admin = !switchedCompany || companySources.some(source => enabledSources.has(source))
    ? createAdminClient() : null;
  const [peopleResult, sources, permits] = await Promise.all([
    switchedCompany
      ? { data: access.person ? [access.person] : [] }
      : admin.from("organization_people").select("*").eq("organization_id", organizationId).neq("account_status", "closed"),
    loadAssuranceTaskSources(admin, organizationId, enabledSources, { companyCapaOnly: switchedCompany }),
    enabledSources.has("permit") ? createClient().then(client => loadPermitTasks(client, organizationId)) : {tasks:[],error:false},
  ]);
  if (peopleResult.error) throw new Error(peopleResult.error.message);
  const people = peopleResult.data || [];
  const personMap = new Map(people.map((person) => [person.id, person]));
  const me = access.person || people.find((person) => person.user_id === access.user?.id) || null;
  const myPersonId = me?.id || "__no_linked_company_user__";
  const today = new Date().toISOString().slice(0,10);
  const activeFunctions = new Set((access.functions || []).filter((item) => item.status === "authorised" && (!item.expires_at || item.expires_at >= today)).map((item) => item.function_key));
  const organisationOversight = !switchedCompany && Boolean(access.isOwner || access.isCompanyAdministrator || activeFunctions.has("ims_manager"));
  const siteOversight = !switchedCompany && activeFunctions.has("site_director");
  const reports = new Set(!switchedCompany && me ? people.filter(person => person.manager_person_id === me.id || person.functional_manager_person_id === me.id).map(person => person.id) : []);
  const incidentTasks = enabledSources.has("incident") ? await loadIncidentTasks(admin,access) : [];
  const documentSource = enabledSources.has("documents") ? await companyDocumentTasks({...access,person:me}) : {tasks:[],error:false};
  if (documentSource.error) sources.sourceErrors.push({module:"documents",label:"Document Management"});
  const acknowledgements = switchedCompany ? [] : await riskAcknowledgementTasks(admin, organizationId, access.user.id,
    enabledSources.has("risk") && organisationOversight).catch(() => {
    sources.sourceErrors.push({ module: "risk", label: "Risk assessment acknowledgements" });
    return [];
  });
  const activeRecipients = new Map(people.filter(person => person.account_status === "active" && person.account_type === "system")
    .map(person => [person.id, person.user_id]));
  const assignedBriefings = acknowledgements.filter(item => activeRecipients.get(item.assignee) === item.assigneeUserId);
  if (permits.error) sources.sourceErrors.push({module:"permit",label:"Permit to Work"});
  const all = [...permits.tasks,...assignedBriefings,...soaTasks(sources.soaEntries||[]),...incidentTasks,...documentSource.tasks,...sources.riskActions.map((row)=>normalize(row,"risk")), ...sources.mocActions.map((row)=>normalize(row,"moc")), ...capaTasks(sources), ...sources.rcaActions.map((row)=>normalize(row,"rca")), ...sources.supplierActions.map((row)=>normalize(row,"supplier")), ...sources.ismsTreatments.map((row)=>normalize(row,"isms")), ...securityIncidentTasks(sources), ...maintenanceTasks(sources), ...bcpTasks(sources), ...auditTasks(sources,people), ...inspectionTasks(sources)]
    .filter((item) => item.title && (enabledSources.has(item.source) || item.recipientOnly))
    .map((item) => ({ ...item, due: dateKey(item.due) }))
    .map((item) => ({ ...item, assigneePerson:personMap.get(item.assignee), verifierPerson:personMap.get(item.verifier), overdue:Boolean(item.due && item.due < today && !CLOSED.has(item.status)) }));
  const isMine = (item) => item.assignee === myPersonId || item.verifier === myPersonId || item.assigneeUserId === access.user.id;
  const needsDecision = (item) => !CLOSED.has(item.status) && VERIFY.has(item.status);
  const visible = all.filter((item) => organisationOversight || isMine(item) || reports.has(item.assignee) || (siteOversight && me?.site && (item.site === me.site || item.assigneePerson?.site === me.site)));
  const canOversee = organisationOversight || siteOversight;
  const requested = ['mine', 'team', 'oversight'].includes(params?.view) ? params.view : 'mine';
  const view = switchedCompany || (requested === 'oversight' && !canOversee) ? 'mine' : requested;
  const layout = params?.layout === 'card' ? 'card' : 'table';
  const query = typeof params?.q === 'string' ? params.q.trim().slice(0, 200) : '';
  const dueSoonDate = dayOffset(today, 14);
  const recentDate = dayOffset(today, -29);
  const peopleByAccount = new Map(people.filter(person => person.user_id).map(person => [person.user_id, person]));
  const workspaceCards = WORKSPACES.filter(([source]) => enabledSources.has(source));
  const workspacesBySource = new Map(workspaceCards.map(([source, label, code]) => [source, { label, code }]));
  const teamScope = visible.filter(item => isMine(item) || reports.has(item.assignee));
  const myScope = visible.filter(isMine);
  const baseScope = (view === 'mine' ? myScope : view === 'team' ? teamScope : visible).map(item => {
    const person = item.assigneePerson || peopleByAccount.get(item.assigneeUserId);
    const personLabel = [person?.first_name, person?.last_name].filter(Boolean).join(' ');
    const ownerLabel = personLabel || String(item.ownerName || '').trim() || (item.assigneeUserId === access.user.id ? 'You' : 'Unassigned');
    const ownerKey = person?.id ? 'person:' + person.id : ownerLabel === 'Unassigned' ? 'unassigned' : 'name:' + ownerLabel.toLowerCase();
    const siteLabel = Array.isArray(item.site) ? item.site.filter(Boolean).join(', ') : typeof item.site === 'string' ? item.site.trim() : '';
    const siteKey = siteLabel ? 'site:' + siteLabel.toLowerCase() : 'unrecorded';
    const priority = String(item.priority || '').trim().toLowerCase();
    const open = !CLOSED.has(item.status);
    return { ...item, ownerLabel, ownerKey, siteLabel, siteKey, open,
      priority: PRIORITIES.some(([key]) => key === priority) ? priority : 'unrecorded',
      dueSoon: Boolean(open && item.due && item.due >= today && item.due <= dueSoonDate),
      decision: needsDecision(item) };
  });

  const labelMap = (entries) => [...new Map(entries)].sort((a, b) => a[1].localeCompare(b[1], 'en-GB', { sensitivity: 'base' }));
  const options = {
    module: labelMap([...workspaceCards.map(([source, label]) => [source, label]), ...baseScope.filter(item => !workspacesBySource.has(item.source)).map(item => [item.source, item.module])]),
    status: statusOptions,
    priority: PRIORITIES,
    site: labelMap(baseScope.map(item => [item.siteKey, item.siteLabel || 'Site not recorded'])),
    due: dueOptions,
    owner: labelMap(baseScope.map(item => [item.ownerKey, item.ownerLabel])),
  };
  const filters = readTaskFilters(params, options);
  const sortByDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || String(a.title).localeCompare(String(b.title));
  const matching = baseScope.filter(item => taskMatches(item, filters, query)).sort(sortByDue);
  const decisions = baseScope.filter(item => item.decision).sort(sortByDue);
  const sourceErrors = sources.sourceErrors || [];
  const countSuffix = sourceErrors.length ? '+' : '';
  const metrics = [
    ['open', 'Open responsibilities', baseScope.filter(item => item.open).length, 'clipboard'],
    ['overdue', 'Overdue', baseScope.filter(item => item.overdue).length, 'warning'],
    ['due_soon', 'Due in 14 days', baseScope.filter(item => item.dueSoon).length, 'calendar'],
    ['verification', 'Decisions / verification', decisions.length, 'check'],
  ];
  const measured = baseScope.filter(item => !item.open && !['cancelled', 'archived'].includes(item.status) &&
    item.due && item.completed && item.completed >= recentDate && item.completed <= today);
  const onTime = measured.length ? Math.round(100 * measured.filter(item => item.completed <= item.due).length / measured.length) : null;
  const pageSize = 8;
  const pages = Math.max(1, Math.ceil(matching.length / pageSize));
  const pageNumber = typeof params?.page === 'string' ? Number(params.page) : 1;
  const page = Number.isSafeInteger(pageNumber) ? Math.min(pages, Math.max(1, pageNumber)) : 1;
  const rows = matching.slice((page - 1) * pageSize, page * pageSize);
  const href = (patch = {}) => taskHref({ view, filters, query, layout, ...patch });
  const advanced = ['site', 'due', 'owner'].some(key => filters[key].length);
  const hasFilters = Object.values(filters).some(values => values.length) || Boolean(query);
  const withStatus = (...values) => href({ filters: { ...filters, status: values } });
  const queueTitle = { mine: 'My work', team: 'Team responsibilities', oversight: 'Management oversight' }[view];
  const workspaceCounts = new Map();
  for (const item of baseScope) {
    if (item.open) workspaceCounts.set(item.source, (workspaceCounts.get(item.source) || 0) + 1);
  }
  const activeCards = workspaceCards.filter(([source]) => workspaceCounts.has(source)).slice(0, 6);
  const heroStyle = await executiveHero();
  const filterSelect = (key, label, placeholder) => <TaskMultiSelect name={key} label={label} placeholder={placeholder} options={options[key]} selected={filters[key]}/>;
  const workspaceTile = ([source, label, code, destination], filterable = true) => {
    const count = workspaceCounts.get(source) || 0;
    const unavailable = sourceErrors.some(error => error.module === source);
    const selected = filters.module.includes(source);
    const next = selected ? filters.module.filter(item => item !== source) : [...filters.module, source];
    return <Link className={styles.workspace} key={source} data-selected={selected}
      href={filterable ? href({ filters: { ...filters, module: next } }) : destination}>
      <span className={styles.code}>{code}</span><strong>{label}</strong>
      <small>{unavailable ? 'Data incomplete' : count + (count === 1 ? ' task' : ' tasks')}</small>
    </Link>;
  };

  return <main className={styles.page}>
    <header className={styles.hero} style={heroStyle}>
      <div className={styles.breadcrumb}>
        {switchedCompany ? access.organization.name : <Link href="/portal/executive-workspace">Executive Workspace</Link>}
        <Icon name="right"/>Personal Accountability Centre
      </div>
      <h1>My Tasks &amp; Approvals</h1>
      <p>See what’s assigned to you, when it’s due and which decisions need your attention.</p>
    </header>

    <div className={styles.content}>
      <nav className={styles.views} aria-label="Accountability views">
        {[['mine', 'My Work', myScope, 'clipboard'], ...(switchedCompany ? [] : [['team', 'My Team', teamScope, 'team']]), ...(canOversee ? [['oversight', 'Management Oversight', null, 'bars']] : [])]
          .map(([key, label, items, icon]) => <Link href={href({ view: key, filters: {}, query: '' })} key={key} aria-current={view === key ? 'page' : undefined}>
            <Icon name={icon}/>{label}{items && <span className={styles.count}>{items.filter(item => !CLOSED.has(item.status)).length}{countSuffix}</span>}
          </Link>)}
      </nav>

      {sourceErrors.length > 0 && <div className={styles.warning} role="alert">
        <strong>Some task sources could not be loaded.</strong> Counts are incomplete for {[...new Set(sourceErrors.map(item => item.label))].join(', ')}.
      </div>}

      <section className={styles.metrics} aria-label="Work at a glance">
        {metrics.map(([key, label, count, icon]) => {
          const selected = filters.status.includes(key);
          const next = selected ? filters.status.filter(item => item !== key) : [...filters.status, key];
          return <Link className={styles.metric} key={key} href={withStatus(...next)} aria-label={label + ', ' + count + (selected ? ', remove filter' : ', add filter')} data-selected={selected} data-tone={key}>
            <span className={styles.metricIcon}><Icon name={icon}/></span>
            <span><span className={styles.metricLabel}>{label}</span><strong>{count}{countSuffix}</strong></span>
          </Link>;
        })}
        <div className={styles.metric}>
          <span className={styles.ring} style={{ '--completion': (onTime ?? 0) + '%' }}><b>{onTime === null ? '—' : onTime + '%'}</b></span>
          <span><span className={styles.metricLabel}>On-time completion</span>
            <small>{onTime === null ? 'No dated completions recorded' : measured.length + (measured.length === 1 ? ' completion' : ' completions') + ' in 30 days'}</small></span>
        </div>
      </section>

      <form method="get" action="/portal/tasks" className={styles.filters} key={href()}>
        <input type="hidden" name="view" value={view}/>
        {layout === 'card' && <input type="hidden" name="layout" value={layout}/>}
        <div className={styles.filterMain}>
          {filterSelect('module', 'Module', 'All connected modules')}
          {filterSelect('status', 'Status', 'All statuses')}
          {filterSelect('priority', 'Priority', 'All priorities')}
          <label className={styles.search}><Icon name="search"/><input type="search" name="q" aria-label="Search tasks" placeholder="Search task, site or reference" defaultValue={query}/></label>
          <button type="submit" className={styles.apply}>Apply filters</button>
        </div>
        <details className={styles.moreFilters} open={advanced || undefined}>
          <summary><Icon name="sliders"/> More filters</summary>
          <div className={styles.advanced}>
            <div><span>Site</span>{filterSelect('site', 'Site', 'All sites')}</div>
            <div><span>Due date</span>{filterSelect('due', 'Due date', 'Any due date')}</div>
            <div><span>Owner</span>{filterSelect('owner', 'Owner', 'All owners')}</div>
            <Link className={styles.clear} href={href({ filters: {}, query: '' })}>Clear filters</Link>
          </div>
        </details>
        {hasFilters && <div className={styles.applied}>
          <span>Applied filters</span>
          {Object.entries(filters).flatMap(([key, items]) => items.map(value => <Link key={key + ':' + value}
            href={href({ filters: { ...filters, [key]: filters[key].filter(item => item !== value) } })}
            aria-label={'Remove ' + options[key].find(([item]) => item === value)?.[1] + ' filter'}>
            {options[key].find(([item]) => item === value)?.[1]} <span aria-hidden="true">×</span>
          </Link>))}
          {query && <Link href={href({ query: '' })} aria-label="Clear search">{query} <span aria-hidden="true">×</span></Link>}
        </div>}
      </form>

      <div className={styles.layout}>
        <section className={styles.panel} aria-labelledby="tasks-queue">
          <div className={styles.panelHeader}>
            <h2 id="tasks-queue"><Icon name="list"/>{queueTitle}<span className={styles.count}>{matching.length}{countSuffix}</span></h2>
            <div className={styles.switch} aria-label="Queue layout">
              <Link href={href({ layout: 'table', page })} aria-current={layout === 'table' ? 'page' : undefined}><Icon name="table"/>Table view</Link>
              <Link href={href({ layout: 'card', page })} aria-current={layout === 'card' ? 'page' : undefined}><Icon name="grid"/>Card view</Link>
            </div>
          </div>
          {!rows.length ? <div className={styles.empty}>
            {hasFilters ? <>No tasks match these filters. <Link href={href({ filters: {}, query: '' })}>Clear filters</Link></> : 'No assigned tasks in this view.'}
          </div> : layout === 'card' ? <div className={styles.cards}>
            {rows.map(item => <article className={styles.taskCard} key={item.id}>
              <div className={styles.cardMeta}><span className={styles.code}>{workspacesBySource.get(item.source)?.code || item.module}</span><TaskStatus item={item}/></div>
              <Link className={styles.taskTitle} href={item.href}>{item.title}</Link>
              <small>{item.ownerLabel}{item.siteLabel && ' · ' + item.siteLabel}</small>
              <small>{item.reference && item.reference + ' · '}{date(item.due)} · {priorityLabel(item.priority)}</small>
            </article>)}
          </div> : <div className={styles.tableScroll} role="region" aria-label="Task table" tabIndex={0}>
            <table className={styles.table}>
              <thead><tr><th scope="col">Task / responsibility</th><th scope="col">Module</th><th scope="col">Due date</th><th scope="col">Priority</th><th scope="col">Status</th></tr></thead>
              <tbody>{rows.map(item => <tr key={item.id}>
                <td><Link className={styles.taskTitle} href={item.href}>{item.title}</Link>
                  <small>{[item.reference, item.ownerLabel, item.siteLabel].filter(Boolean).join(' · ')}</small></td>
                <td>{workspacesBySource.has(item.source) && <span className={styles.code}>{workspacesBySource.get(item.source).code}</span>}<small>{item.module}</small></td>
                <td><time dateTime={item.due || undefined}>{date(item.due)}</time>
                  {item.overdue ? <small className={styles.overdue}>Overdue by {daysBetween(item.due, today)} {daysBetween(item.due, today) === 1 ? 'day' : 'days'}</small>
                    : item.open && item.due === today ? <small>Due today</small> : null}</td>
                <td><span className={styles.pill} data-priority={item.priority}>{priorityLabel(item.priority)}</span></td>
                <td><TaskStatus item={item}/></td>
              </tr>)}</tbody>
            </table>
          </div>}
          {matching.length > pageSize && <div className={styles.pagination}>
            <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, matching.length)} of {matching.length}</span>
            <nav aria-label="Task pages">
              {page > 1 && <Link href={href({ page: page - 1 })} aria-label="Previous page"><Icon name="left"/></Link>}
              <span>Page {page} of {pages}</span>
              {page < pages && <Link href={href({ page: page + 1 })} aria-label="Next page"><Icon name="right"/></Link>}
            </nav>
          </div>}
        </section>

        <aside className={styles.sidebar}>
          {view==='mine'&&enabledSources.has('supplier')&&<SupplierReviews db={admin} org={organizationId} user={access.user.id}/>}
          {!switchedCompany&&view==='mine'&&<TaskAlerts run={typeof params.run==='string'?params.run:null}/>}
          <section className={styles.panel} aria-labelledby="tasks-decisions">
            <div className={styles.panelHeader}>
              <h2 id="tasks-decisions"><Icon name="check"/>{view === 'mine' ? 'Approvals & Decisions' : 'Decisions in scope'}<span className={styles.count}>{decisions.length}{countSuffix}</span></h2>
              {decisions.length > 0 && <Link href={href({ filters: { status: ['verification'] }, query: '' })} className={styles.viewAll}>View all</Link>}
            </div>
            <div className={styles.decisions}>{decisions.length ? decisions.slice(0, 3).map(item => <Link key={item.id} href={item.href} className={styles.decision} data-overdue={item.overdue}>
              <span className={styles.decisionIcon}><Icon name={item.overdue ? 'warning' : 'check'}/></span>
              <span><strong>{item.title}</strong><small>{item.module} · {words(item.status)}</small></span>
              {item.priority !== 'unrecorded' && <span className={styles.pill} data-priority={item.priority}>{priorityLabel(item.priority)}</span>}
            </Link>) : <p className={styles.empty}>No decisions are waiting in this view.</p>}</div>
          </section>
          <section className={styles.panel} aria-labelledby="tasks-workspaces">
            <div className={styles.panelHeader}><h2 id="tasks-workspaces"><Icon name="layers"/>Connected workspaces</h2></div>
            {activeCards.length > 0 && <div className={styles.workspaces}>{activeCards.map(card => workspaceTile(card))}</div>}
            {workspaceCards.length > 0 && <details className={styles.workspaceDirectory}>
              <summary>View all {workspaceCards.length} modules</summary>
              <div className={styles.workspaces}>{workspaceCards.map(card => workspaceTile(card, false))}</div>
            </details>}
            {!workspaceCards.length && <p className={styles.empty}>No connected workspaces are available.</p>}
          </section>
        </aside>
      </div>

      <footer className={styles.notice}><Icon name="info"/><span><strong>Controlled decisions.</strong> Authorised leaders can manage assignments. The signed-in assignee records completion, approval or verification in the source record.</span></footer>
    </div>
  </main>;
}

async function SupplierReviews({db,org,user}){
 const {data,error,count}=await db.from('supplier_pending_reviews').select('id,supplier_id,due_at,submitted_at',{count:'exact'}).eq('organization_id',org).eq('owner_id',user).order('due_at').limit(20);
 const overdue=data?.some(x=>Date.parse(x.due_at)<Date.now());
 return <section id="supplier-reviews" style={{background:'white',padding:16,borderRadius:10,border:overdue?'2px solid #b42318':'1px solid #d6e1eb',scrollMarginTop:90}}>
 <strong>Supplier reviews {count??''}</strong>
 {error?<p>Reviews unavailable. Please retry.</p>:!count?<p>No submissions awaiting your review.</p>:data.map(x=>{
 const late=Date.parse(x.due_at)<Date.now();
 return <p key={x.id}><Link href={'/portal/suppliers/'+x.supplier_id}>Review submission · {x.id.slice(0,8)}</Link><br/>
 <span style={{color:late?'#a32119':'#324860'}}>{late?'⚑ Overdue':'Due'} · {new Date(x.due_at).toISOString().slice(0,16).replace('T',' ')} UTC</span></p>})}
 {count>20&&<Link href="/portal/suppliers">Showing first 20 · Open supplier register</Link>}
 </section>
}
