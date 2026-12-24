"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAssessmentOrganizationAccess } from "../../../lib/assessment-organization-access";

const cleanId = (value) => typeof value === "string" ? value.trim() : "";

function finish(message, type = "saved", view = "register") {
  revalidatePath("/portal");
  revalidatePath("/portal/history");
  redirect(`/portal/history?view=${view}&${type}=${encodeURIComponent(message)}`);
}

export async function archiveAssessment(formData) {
  const assessmentId = cleanId(formData.get("assessment_id"));
  const { assessment, client: supabase, recordOwnerId } = await requireAssessmentOrganizationAccess(assessmentId, "admin");
  const { error } = await supabase.from("assessments").update({ archived_at: new Date().toISOString() }).eq("id", assessment.id).eq("owner_id", recordOwnerId);
  if (error) finish(error.message, "error");
  finish("Assessment archived.");
}

export async function restoreAssessment(formData) {
  const assessmentId = cleanId(formData.get("assessment_id"));
  const { assessment, client: supabase, recordOwnerId } = await requireAssessmentOrganizationAccess(assessmentId, "admin");
  if (assessment.status === "completed") finish("Completed assessments cannot be deleted. Archive the record instead.", "error");

  const relatedTables = [
    "assessment_answers",
    "assessment_evidence_samples",
    "assessment_findings",
    "management_action_plan",
    "management_readiness",
  ];
  for (const table of relatedTables) {
    const { count, error } = await supabase.from(table).select("assessment_id", { count: "exact", head: true }).eq("assessment_id", assessment.id);
    if (error) finish(`Deletion check failed: ${error.message}`, "error");
    if ((count ?? 0) > 0) finish("This draft contains controlled assessment records. Archive it instead of deleting it.", "error");
  }

  const { error } = await supabase.from("assessments").delete().eq("id", assessment.id).eq("owner_id", recordOwnerId).neq("status", "completed");
  if (error) finish(error.message, "error");
  finish("Empty draft permanently deleted.");
}
