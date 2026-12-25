"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { rcaReviewAccess } from "../../../../../lib/rca-review-access";

const STAGES = ["correction", "cause_analysis", "corrective_action", "effectiveness_review"];
const clean = value => typeof value === "string" && value.trim() ? value.trim() : null;

export async function saveCapaStageState(_previousState, formData) {
  try {
    return await saveCapaStage(formData);
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    return { error: error?.message || "The CAPA stage could not be saved." };
  }
}

export async function saveCapaStage(formData) {
  const caseId = clean(formData.get("case_id"));
  const stage = clean(formData.get("stage"));
  const intent = clean(formData.get("intent")) || "save";
  if (!caseId || !STAGES.includes(stage) || !["save", "complete"].includes(intent)) {
    throw new Error("Invalid CAPA stage or operation.");
  }

  const isReview = stage === "effectiveness_review";
  const { admin, user, ownerId, rcaCase, access } = await rcaReviewAccess(caseId, isReview ? "approve" : "contribute");
  if (rcaCase.case_type !== "capa") throw new Error("CAPA case not found.");
  const narrative = clean(formData.get("narrative"));
  const evidence = clean(formData.get("evidence_reference"));
  const dueDate = clean(formData.get("due_date"));
  const decision = clean(formData.get("decision"));
  const closureSummary = clean(formData.get("closure_summary"));
  if (isReview) {
    if (rcaCase.workplace_inspection_finding_id && rcaCase.effectiveness_verifier_person_id !== access.person?.id) {
      throw new Error("Only the assigned independent verifier can review this workplace CAPA.");
    }
    const expectedUpdatedAt = clean(formData.get("expected_updated_at"));
    if (!expectedUpdatedAt || !Number.isFinite(Date.parse(expectedUpdatedAt))) {
      throw new Error("Refresh the case before recording the effectiveness decision.");
    }
    if (intent === "complete" && decision === "effective" && !closureSummary) {
      throw new Error("Enter a closure summary before verifying and closing this case.");
    }
    const { error } = await admin.rpc("complete_capa_effectiveness_review", {
      p_case_id: caseId,
      p_organization_id: rcaCase.organization_id,
      p_owner_id: ownerId,
      p_actor_id: user.id,
      p_expected_updated_at: expectedUpdatedAt,
      p_intent: intent,
      p_decision: decision,
      p_narrative: narrative,
      p_evidence_reference: evidence,
      p_method: clean(formData.get("review_method")),
      p_monitoring_period: clean(formData.get("monitoring_period")),
      p_closure_summary: decision === "effective" ? closureSummary : null,
      p_due_date: dueDate,
    });
    if (error) throw new Error(error.message);
    if (intent === "complete" && rcaCase.workplace_inspection_finding_id) {
      revalidatePath("/portal/health-safety/workplace-inspections");
      revalidatePath("/portal/health-safety/workplace-inspections/[id]", "page");
      revalidatePath("/portal/internal-audit-actions");
      revalidatePath("/portal/health-safety");
    }
    if (intent === "complete" && rcaCase.assessment_finding_id && rcaCase.assessment_id) {
      for (const view of ["findings", "actions-plan", "summary", "readiness", "executive-report"]) {
        revalidatePath(`/portal/assessments/${rcaCase.assessment_id}/${view}`);
      }
    }
    finish(caseId);
  }

  if (rcaCase.status === "closed" || rcaCase.closed_at != null || rcaCase.capa_current_stage === "closed") {
    throw new Error("This CAPA case is closed and cannot be changed through the stage form. Use controlled reopening.");
  }
  const appointedOwner = rcaCase.workplace_inspection_finding_id && access.person?.id &&
    access.person.id === rcaCase.accountable_person_id && access.person.user_id === user.id;
  if (rcaCase.workplace_inspection_finding_id ? !appointedOwner : ownerId !== user.id) {
    throw new Error("Investigation changes must be made through the case owner workspace.");
  }
  const { data: stages, error: stageError } = await admin.from("rca_capa_stages")
    .select("*").eq("case_id", caseId).eq("owner_id", ownerId).order("stage_order");
  if (stageError) throw new Error(stageError.message);
  const index = STAGES.indexOf(stage);
  const current = stages?.find(row => row.stage === stage);
  if (!current || STAGES.slice(0, index).some(key => !stages.some(row => row.stage === key && row.completed_at))) {
    throw new Error("Complete every preceding CAPA stage before continuing.");
  }
  const complete = intent === "complete";
  if (complete && (!narrative || !evidence)) {
    throw new Error("Narrative and objective evidence are required before completion.");
  }
  const now = new Date().toISOString();
  const { error } = await admin.from("rca_capa_stages").update({
    narrative,
    evidence_reference: evidence,
    due_date: dueDate,
    decision: null,
    review_data: {},
    completed_at: complete ? now : null,
    completed_by: complete ? user.id : null,
    updated_at: now,
  }).eq("id", current.id).eq("case_id", caseId).eq("owner_id", ownerId);
  if (error) throw new Error(error.message);
  if (complete) {
    const { error: caseError } = await admin.from("rca_cases").update({
      capa_current_stage: STAGES[index + 1],
      status: index === 2 ? "effectiveness_review" : "active",
    }).eq("id", caseId).eq("owner_id", ownerId).is("closed_at", null);
    if (caseError) throw new Error(caseError.message);
    const { error: eventError } = await admin.from("rca_case_events").insert({
      case_id: caseId,
      owner_id: ownerId,
      event_type: "capa_stage_completed",
      discipline: index + 1,
      summary: stage.replaceAll("_", " ") + " completed",
      event_data: { stage, actor_id: user.id },
    });
    if (eventError) throw new Error("The stage was saved, but its history entry could not be confirmed. Refresh before retrying.");
  }
  finish(caseId);
}

function finish(caseId) {
  revalidatePath(`/portal/rca/${caseId}/capa`);
  revalidatePath("/portal/rca");
  redirect(`/portal/rca/${caseId}/capa`);
}
