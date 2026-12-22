import {lookup as aviationRole} from "./aviation-roles.mjs";
export const PLATFORM_MODULES = [
  ["incidents", "Accident, Incident & Near Misses"],
  ["dashboard", "RPG dashboard"],
  ["internal_audit", "Internal Audit"],
  ["nonconformity", "Nonconformity"],
  ["workplace_inspections", "Workplace Inspections"],
  ["powra_supervision", "POWRA site supervision"],
  ["capa_8d", "CAPA–8D"],
  ["supplier_assurance", "Supplier Assurance"],
  ["asset_management", "Asset Management — Professional and above"],
  ["risk_management", "Risk Management"],
  ["business_continuity", "Business Continuity"],
  ["information_security", "Information Security / SoA"],
  ["documents", "Document Control"],
  ["training", "Training & Competence"],
  ["assessments", "Gap Assessments"],
  ["reports", "Reports"],
  ["people_access", "People, Roles & Access"],
];

export const ACCESS_LEVELS = [
  ["none", "No access"],
  ["view", "View"],
  ["contribute", "Create / edit"],
  ["review", "Review"],
  ["approve", "Approve"],
  ["admin", "Admin — Full administrative rights"],
];

export const STANDARD_PLATFORM_ACCESS = {
  dashboard: "Signed-in landing page",
  training: "Learning by enrolment. Administration by platform role.",
};

export const PLATFORM_ACCESS_DETAILS = {
  nonconformity: "NC Register and NC Management Board",
  workplace_inspections: "Programmes, fieldwork, findings and corrective actions",
  powra_supervision: "Read-only access to team assessments at the person’s assigned company site",
  risk_management: "Risk Assessments, Permit to Work and Management of Change",
  information_security: "Includes the Security Incident Register",
};

export function platformAccessLevels(key) {
  return key === "powra_supervision"
    ? ACCESS_LEVELS.filter(([level]) => level === "none" || level === "view")
    : ACCESS_LEVELS;
}

export const PROFESSIONAL_FUNCTIONS = [
["quality_manager","Quality Manager","Receive relevant communication alerts within existing module and site permissions."],
["it_service_owner","IT Service Owner","Receive relevant communication alerts within existing module and site permissions."],
["data_protection_officer","Data Protection Officer","Receive relevant communication alerts within existing module and site permissions."],
["information_security_manager","Information Security Manager","Receive relevant communication alerts within existing module and site permissions."],
["facilities_manager","Facilities Manager","Receive relevant communication alerts within existing module and site permissions."],
["operations_director","Operations Director","Receive relevant communication alerts within existing module and site permissions."],
["environmental_lead","Environmental Lead","Receive relevant communication alerts within existing module and site permissions."],
  ["regulatory_verifier", "Regulatory Verifier", "Verify supplier authority approvals, scope, limitations and evidence within documented competence and authorisation validity."],
  ["incident_director", "Incident Director Approver", "Approve critical incident closure after independent review. Requires Incidents Approve or Admin access, active authorisation and assignment to the case; cannot approve own investigation."],
  [
    "accident_incident_admin",
    "Accident / Incident Administrator",
    "Triage reports, appoint independent investigators and verifiers, allocate people, equipment, budget and time; control escalation and public updates. Requires Incident module Admin access.",
  ],
  [
    "incident_investigator",
    "Incident Investigator",
    "Investigate assigned cases, establish contributing causes and record learning. Cannot verify own closure.",
  ],
  [
    "incident_responder",
    "Incident Responder",
    "Contain events and complete allocated actions with evidence.",
  ],
  [
    "incident_verifier",
    "Independent Incident Verifier",
    "Review action effectiveness and independently verify controlled closure.",
  ],
  [
    "security_incident_lead",
    "Security Incident Lead",
    "Review restricted security reports and coordinate controlled ISMS escalation.",
  ],
  [
    "continuity_coordinator",
    "Continuity Coordinator",
    "Assess operational disruption, coordinate continuity review and authorised plan activation.",
  ],
  [
    "assessment_owner",
    "Assessment Owner",
    "Own assessment scope, resources, progress and controlled completion.",
  ],
  [
    "lead_assessor",
    "Lead Assessor",
    "Plan and lead evidence-based assessments and moderate conclusions.",
  ],
  [
    "process_owner",
    "Process Owner",
    "Own process performance, evidence and response to findings.",
  ],
  [
    "company_administrator",
    "Super Administrator",
    "Site-wide administration of people, access and controlled authorisations.",
  ],
  [
    "site_director",
    "Site Director",
    "View assigned work, approvals and overdue actions for the authorised site.",
  ],
  [
    "ims_manager",
    "IMS Manager",
    "Maintain organisation-wide oversight of assurance work, actions and approvals.",
  ],
  ["lead_auditor", "Lead Auditor", "Plan, lead and report controlled audits."],
  ["auditor", "Auditor", "Conduct audits and record objective evidence."],
  [
    "supplier_auditor",
    "Supplier Auditor",
    "Perform supplier qualification and surveillance.",
  ],
  ["risk_assessor", "Risk Assessor", "Lead and approve risk assessments."],
  ["bcp_leader", "BCP Leader", "Coordinate continuity planning and recovery."],
  [
    "incident_controller",
    "Incident Controller",
    "Direct the controlled response to disruption.",
  ],
  [
    "capa_owner",
    "CAPA Action Owner",
    "Own corrective actions and implementation evidence.",
  ],
  [
    "effectiveness_verifier",
    "Effectiveness Verifier",
    "Independently verify action effectiveness.",
  ],
  [
    "document_controller",
    "Document Controller",
    "Control documented information and revisions.",
  ],
  ["approver", "Approver", "Provide controlled management approval."],
  ["viewer", "Viewer", "Read authorised information without changing it."],
];

export const AUTHORISATION_STATUSES = [
  ["proposed", "Proposed"],
  ["authorised", "Authorised"],
  ["suspended", "Suspended"],
  ["expired", "Expired"],
  ["withdrawn", "Withdrawn"],
];

export const moduleLabel = (key) =>
  key==="aerospace_hub"?"Aerospace, Aviation & Defence Assurance Hub":PLATFORM_MODULES.find(([value]) => value === key)?.[1] || key;

export const functionLabel = (key) =>
  PROFESSIONAL_FUNCTIONS.find(([value]) => value === key)?.[1] || aviationRole(key)?.name || key;

export const accessLabel = (key) =>
  ACCESS_LEVELS.find(([value]) => value === key)?.[1] || key;
