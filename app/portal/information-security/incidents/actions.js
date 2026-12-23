"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSecurityIncidentAccess } from "../../../../lib/security-incident-workspace";
import {
  loadSecurityIncidentOptions,
  requireIncidentPerson,
  resolveIncidentSite,
} from "../../../../lib/ismsSecurityIncidents";
import { createAdminClient } from "../../../../lib/supabase/admin";

const text = (formData, key, max = 10000) => {
  const value = String(formData.get(key) || "").trim();
  if (value.length > max) throw new Error(`${key.replaceAll("_", " ")} is too long.`);
  return value || null;
};
const checked = (formData, key) => formData.get(key) === "true";
const optionalBoolean = (formData, key) => {
  const value = String(formData.get(key) || "");
  return value === "yes" ? true : value === "no" ? false : null;
};

const INCIDENT_TYPES = new Set(["security_event","unauthorised_access","data_breach","malware","phishing","service_disruption","api_integration","supplier_incident","vulnerability","other"]);
const SEVERITIES = new Set(["low","medium","high","critical"]);
const STATUSES = new Set(["reported","triage","contained","investigating","recovery","action_required","awaiting_verification","closed","cancelled"]);
const VERIFICATION_RESULTS = new Set(["pending","effective","not_effective"]);
const EVIDENCE_TYPES = new Set(["log","screenshot","request_id","configuration","communication","specialist_report","other"]);
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function selected(options, key, value, label) {
  if (!value) return null;
  const row = options[key].find((item) => item.id === value);
  if (!row) throw new Error(`Select a current ${label}.`);
  return row;
}

async function persistSecurityIncident(formData) {
  const access = await requireSecurityIncidentAccess("contribute",
    "/portal/information-security/incidents",
  );
  const { user, organization } = access;
  const admin = createAdminClient();
  const options = await loadSecurityIncidentOptions(access);

  const id = text(formData, "id", 80);
  const title = text(formData, "title", 220);
  const description = text(formData, "description", 8000);
  const incidentType = text(formData, "incident_type", 60);
  const severity = text(formData, "severity", 20);
  const requestedStatus = text(formData, "status", 40) || "reported";
  const detectedAt = text(formData, "detected_at", 40);

  if (!title || !description || !detectedAt || !INCIDENT_TYPES.has(incidentType) || !SEVERITIES.has(severity) || !STATUSES.has(requestedStatus)) {
    throw new Error("Complete the incident title, description, type, severity and detection date.");
  }

  const incidentLead = requireIncidentPerson(options.people, text(formData,"incident_lead_person_id",80), "Incident lead");
  const technicalLead = requireIncidentPerson(options.people, text(formData,"technical_lead_person_id",80), "Technical lead", { optional: true });
  const privacyLead = requireIncidentPerson(options.people, text(formData,"privacy_lead_person_id",80), "Privacy lead", { optional: true });
  const communicationsLead = requireIncidentPerson(options.people, text(formData,"communications_lead_person_id",80), "Communications lead", { optional: true });
  const verifier = requireIncidentPerson(options.people, text(formData,"verifier_person_id",80), "Independent verifier", { optional: true });
  const closureApprover = requireIncidentPerson(options.people, text(formData,"closure_approved_by_person_id",80), "Closure approver", { optional: true });

  if (verifier && verifier.id === incidentLead.id) {
    throw new Error("The incident lead cannot independently verify their own incident.");
  }

  const actor = access.person || options.people.find((person) => person.user_id === user.id) || null;
  if (!actor) {
    throw new Error("Your account must be linked to an active Company User before recording controlled decisions.");
  }

  let existing = null;
  if (id) {
    const { data, error } = await admin
      .from("isms_security_incidents")
      .select("*")
      .eq("id", id)
      .eq("organization_id", organization.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error("The security incident could not be found.");
    existing = data;
  }

  const verificationResult = text(formData,"verification_result",30) || existing?.verification_result || "pending";
  const verificationSummary = options.canReview && actor.id === existing?.verifier_person_id && formData.has("verification_summary")
    ? text(formData,"verification_summary",8000) : existing?.verification_summary || null;
  const closureApprovalConfirmed = checked(formData,"closure_approval_confirmed");
  const closureApprovalComment = options.canApprove && actor.id === existing?.closure_approved_by_person_id &&
    !existing?.closure_approved_at && formData.has("closure_approval_comment")
    ? text(formData,"closure_approval_comment",8000) : existing?.closure_approval_comment || null;
  if (!VERIFICATION_RESULTS.has(verificationResult)) throw new Error("Select a valid verification decision.");

  const previousVerificationResult = existing?.verification_result || "pending";
  const verificationChanged = verificationResult !== previousVerificationResult;
  const verificationRecordedNow = verificationChanged && verificationResult !== "pending";
  if (existing?.closure_approved_at && verificationChanged) {
    throw new Error("Verification cannot be changed after closure approval.");
  }
  if (existing?.status === "closed" && requestedStatus !== "closed" && !options.canApprove) {
    throw new Error("Approval permission is required to reopen a security incident.");
  }

  if (existing?.verified_at && verifier?.id !== existing.verifier_person_id) {
    throw new Error("The recorded verifier cannot be changed after verification.");
  }
  if (existing?.closure_approved_at && closureApprover?.id !== existing.closure_approved_by_person_id) {
    throw new Error("The recorded closure approver cannot be changed after approving closure.");
  }
  if (verificationChanged && (!options.canReview || actor.id !== verifier?.id || actor.id !== existing?.verifier_person_id)) {
    throw new Error("Only the assigned Independent Verifier can record the verification decision.");
  }
  if (verificationResult !== "pending" && !verificationSummary) {
    throw new Error("Record the independent verification evidence and conclusion.");
  }

  const effectiveVerificationRecorded = Boolean(
    verificationResult === "effective" && (existing?.verified_at || verificationRecordedNow),
  );

  const closureApprovedNow = closureApprovalConfirmed && !existing?.closure_approved_at;
  if (closureApprovedNow && (!options.canApprove || actor.id !== closureApprover?.id || actor.id !== existing?.closure_approved_by_person_id)) {
    throw new Error("Only the assigned Closure Approver can approve closure.");
  }
  if (closureApprovedNow && !effectiveVerificationRecorded) {
    throw new Error("Independent verification must confirm effective recovery before closure can be approved.");
  }
  if (closureApprovedNow && !closureApprovalComment) {
    throw new Error("Record the closure approval rationale.");
  }

  const closureApprovalRecorded = Boolean(existing?.closure_approved_at || closureApprovedNow);
  if (requestedStatus === "closed" && existing?.status !== "closed" && !options.canApprove) {
    throw new Error("Approval permission is required to close a security incident.");
  }
  if (requestedStatus === "closed" && (
    !verifier ||
    !closureApprover ||
    !text(formData,"recovery_summary",8000) ||
    !effectiveVerificationRecorded ||
    !closureApprovalRecorded
  )) {
    throw new Error("Verified recovery evidence, effective independent verification and recorded closure approval are required before closure.");
  }

  const status = verificationResult === "not_effective" ? "action_required" : requestedStatus;
  const site = resolveIncidentSite(options.sites, text(formData,"administration_location_id",100));
  const linkedFinding = options.linkAccess.findings && selected(options,"findings",text(formData,"linked_finding_id",80),"Finding");
  const linkedCase = options.linkAccess.cases && selected(options,"cases",text(formData,"linked_rca_case_id",80),"CAPA-8D case");
  const linkedMoc = options.linkAccess.changes && selected(options,"changes",text(formData,"linked_moc_id",80),"Management of Change record");
  const linkedBcp = options.linkAccess.bcpIncidents && selected(options,"bcpIncidents",text(formData,"linked_bcp_incident_id",80),"BCP incident-management assessment");

  const payload = {
    organization_id: organization.id,
    owner_id: organization.owner_id,
    title,
    description,
    incident_type: incidentType,
    severity,
    status,
    detected_at: detectedAt,
    awareness_at: text(formData,"awareness_at",40),
    administration_location_id: site?.id || null,
    administration_location_label: site?.label || null,
    affected_service: text(formData,"affected_service",2000),
    affected_organization: text(formData,"affected_organization",1000),
    affected_data: text(formData,"affected_data",4000),
    immediate_impact: text(formData,"immediate_impact",4000),
    continuing_risk: text(formData,"continuing_risk",4000),
    incident_lead_person_id: incidentLead.id,
    technical_lead_person_id: technicalLead?.id || null,
    privacy_lead_person_id: privacyLead?.id || null,
    communications_lead_person_id: communicationsLead?.id || null,
    verifier_person_id: verifier?.id || null,
    verification_result: verificationResult,
    verification_summary: verificationSummary,
    verified_at: verificationChanged ? (verificationRecordedNow ? new Date().toISOString() : null) : existing?.verified_at || null,
    verified_by_user_id: verificationChanged ? (verificationRecordedNow ? user.id : null) : existing?.verified_by_user_id || null,
    personal_data_involved: checked(formData,"personal_data_involved"),
    notification_assessment: text(formData,"notification_assessment",5000),
    ico_notification_required: optionalBoolean(formData,"ico_notification_required"),
    ico_notified_at: text(formData,"ico_notified_at",40),
    affected_people_notification_required: optionalBoolean(formData,"affected_people_notification_required"),
    affected_people_notified_at: text(formData,"affected_people_notified_at",40),
    ncsc_reported_at: text(formData,"ncsc_reported_at",40),
    containment_summary: text(formData,"containment_summary",8000),
    investigation_summary: text(formData,"investigation_summary",8000),
    recovery_summary: text(formData,"recovery_summary",8000),
    root_cause_summary: text(formData,"root_cause_summary",8000),
    lessons_learned: text(formData,"lessons_learned",8000),
    linked_finding_id: options.linkAccess.findings ? linkedFinding?.id || null : existing?.linked_finding_id || null,
    linked_rca_case_id: options.linkAccess.cases ? linkedCase?.id || null : existing?.linked_rca_case_id || null,
    linked_moc_id: options.linkAccess.changes ? linkedMoc?.id || null : existing?.linked_moc_id || null,
    linked_bcp_incident_id: options.linkAccess.bcpIncidents ? linkedBcp?.id || null : existing?.linked_bcp_incident_id || null,
    target_recovery_date: text(formData,"target_recovery_date",20),
    closed_at: status === "closed" ? existing?.closed_at || new Date().toISOString() : null,
    closure_approved_by_person_id: closureApprover?.id || null,
    closure_approval_comment: closureApprovalComment,
    closure_approved_at: closureApprovedNow ? new Date().toISOString() : existing?.closure_approved_at || null,
    closure_approved_by_user_id: closureApprovedNow ? user.id : existing?.closure_approved_by_user_id || null,
    updated_by_user_id: user.id,
    updated_at: new Date().toISOString(),
  };

  let incident;
  if (id) {
    const { data, error } = await admin.from("isms_security_incidents").update(payload)
      .eq("id",id).eq("organization_id",organization.id).eq("updated_at", existing.updated_at).select("id,incident_reference").single();
    if (error || !data) throw new Error(error?.message || "The security incident could not be updated.");
    incident = data;
  } else {
    const now = new Date();
    payload.incident_reference = `SEC-INC-${now.getUTCFullYear()}${String(now.getUTCMonth()+1).padStart(2,"0")}${String(now.getUTCDate()).padStart(2,"0")}-${randomUUID().slice(0,6).toUpperCase()}`;
    payload.created_by_user_id = user.id;
    const { data, error } = await admin.from("isms_security_incidents").insert(payload).select("id,incident_reference").single();
    if (error || !data) throw new Error(error?.message || "The security incident could not be created.");
    incident = data;
  }

  if (options.linkAccess.documents) {
    const documentIds = [...new Set(formData.getAll("controlled_document_ids").map(String).filter(Boolean))];
    const validDocuments = options.documents.filter((document) => documentIds.includes(document.id));
    await admin.from("isms_security_incident_documents").delete().eq("incident_id",incident.id).eq("organization_id",organization.id);
    if (validDocuments.length) {
      const { error } = await admin.from("isms_security_incident_documents").insert(validDocuments.map((document) => ({
        organization_id: organization.id,
        incident_id: incident.id,
        controlled_document_id: document.id,
        link_purpose: document.document_number === "RPG-SEC-PRO-003" ? "governing_procedure" : "evidence",
        created_by_user_id: user.id,
      })));
      if (error) throw new Error(error.message);
    }
  }

  const evidence = formData.get("evidence_file");
  if (evidence instanceof File && evidence.size > 0) {
    if (evidence.size > MAX_FILE_BYTES) throw new Error("Evidence files must not exceed 10 MB.");
    const evidenceType = text(formData,"evidence_type",40) || "other";
    if (!EVIDENCE_TYPES.has(evidenceType)) throw new Error("Select a valid evidence type.");
    const safeName = evidence.name.replace(/[^a-zA-Z0-9._-]/g,"-");
    const storagePath = `${organization.id}/${incident.id}/${randomUUID()}-${safeName}`;
    const { error: uploadError } = await admin.storage.from("isms-security-incident-evidence").upload(storagePath,evidence,{contentType:evidence.type || "application/octet-stream"});
    if (uploadError) throw new Error(uploadError.message);
    const { error: recordError } = await admin.from("isms_security_incident_evidence").insert({
      organization_id: organization.id,
      incident_id: incident.id,
      evidence_type: evidenceType,
      description: text(formData,"evidence_description",1000),
      storage_path: storagePath,
      original_file_name: evidence.name,
      mime_type: evidence.type || null,
      file_size_bytes: evidence.size,
      uploaded_by_user_id: user.id,
    });
    if (recordError) {
      await admin.storage.from("isms-security-incident-evidence").remove([storagePath]);
      throw new Error(recordError.message);
    }
  }

  revalidatePath("/portal/information-security");
  revalidatePath("/portal/information-security/incidents");
  revalidatePath("/portal/tasks");
  return `/portal/information-security/incidents/${incident.id}?saved=1`;
}

export async function saveSecurityIncident(previousState, formData) {
  let destination;
  try {
    destination = await persistSecurityIncident(formData);
  } catch (error) {
    return {
      error: error instanceof Error
        ? error.message
        : "The security incident could not be saved.",
    };
  }
  redirect(destination);
}
