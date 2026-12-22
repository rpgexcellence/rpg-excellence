"use server";
import { requireCapaCompanyAccess } from "../../../../lib/capa-workspace";

import { rcaReviewAccess } from "../../../../lib/rca-review-access";
import { readGateData, gateDataProblems, independentlyEffective } from "../../../../lib/rca-workflow.mjs";
import { createAdminClient } from "../../../../lib/supabase/admin";
import { getOrganizationAccess } from "../../../../lib/organization-access";
import { getUserSubscription, hasPlanAccess } from "../../../../lib/subscription";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import { RCA_PROFILE_BY_CODE } from "../../../../lib/rca-profile-catalog";
import { requireAssessmentRemediationAccess } from "../../../../lib/assessment-access";

import {loadRcaCompanyLinks,rcaLinkedFinding,resolveRcaCaseControl,resolveRcaReviewer} from "../../../../lib/rcaCompanyLinks";

const clean = (value) =>
  typeof value === "string" && value.trim()
    ? value.trim()
    : null;

const EVIDENCE_BUCKET = "rca-evidence";
const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EVIDENCE_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

const PROFILE_EXTENTS = new Set([
  "isolated", "process_wide", "site_wide", "organisation_wide", "external_interface",
]);
const CONTROL_LAYERS = new Set(["prevention", "detection", "response", "recovery"]);
const RECURRENCE_RELATIONSHIPS = new Set([
  "first_occurrence", "similar_previous", "confirmed_recurrence", "unknown",
]);
const FAILURE_MECHANISMS = new Set([
  "absent", "inadequate_design", "not_implemented", "inconsistent", "bypassed",
  "not_understood", "unavailable", "obsolete_after_change", "degraded",
  "monitoring_failed", "escalation_failed", "prior_action_ineffective",
]);
const PROFILE_STANDARDS = new Set(["iso_9001", "iso_14001", "iso_45001", "iso_22301", "iso_27001", "iso_17024", "as9100"]);

function parseCauseProfile(formData, people, previousOwner = null, previousOwnerId = null) {
  const profileCategory = clean(formData.get("profile_category"));
  const profileCode = clean(formData.get("profile_code"));
  const selected = profileCode ? RCA_PROFILE_BY_CODE.get(profileCode) : null;
  const failureMechanism = clean(formData.get("failure_mechanism"));
  const affectedProcess = clean(formData.get("affected_process"));
  const profileExtent = clean(formData.get("profile_extent"));
  const controlLayer = clean(formData.get("control_layer"));
  const recurrenceRelationship = clean(formData.get("recurrence_relationship"));
  const systemOwnerId = clean(formData.get("accountable_system_owner_person_id"));
  const person = people.find(row => row.id === systemOwnerId);
  const keepLegacy = systemOwnerId === "legacy" && previousOwner;
  if (!person && !keepLegacy) throw new Error("Select an active accountable system owner from this company's user list.");
  const accountableSystemOwner = person?.name || previousOwner;
  const profileRationale = clean(formData.get("profile_rationale"));
  const applicableStandards = [...new Set(
    formData.getAll("applicable_standards").map(clean).filter((item) => PROFILE_STANDARDS.has(item))
  )];

  if (
    !selected || selected.category !== profileCategory ||
    !FAILURE_MECHANISMS.has(failureMechanism) || !affectedProcess ||
    !PROFILE_EXTENTS.has(profileExtent) || !CONTROL_LAYERS.has(controlLayer) ||
    !RECURRENCE_RELATIONSHIPS.has(recurrenceRelationship) || !accountableSystemOwner ||
    !profileRationale || applicableStandards.length === 0
  ) {
    throw new Error("Choose a valid legacy code and complete every required RCA profile field.");
  }

  return {
    profile_category: selected.category,
    profile_code: selected.code,
    profile_title: selected.title,
    failure_mechanism: failureMechanism,
    affected_process: affectedProcess,
    profile_extent: profileExtent,
    control_layer: controlLayer,
    recurrence_relationship: recurrenceRelationship,
    accountable_system_owner: accountableSystemOwner,
    accountable_system_owner_person_id: person?.id || (keepLegacy ? previousOwnerId : null),
    applicable_standards: applicableStandards,
    profile_rationale: profileRationale,
  };
}

async function causeCompanyPeople(supabase, userId, rcaCase) {
  const { data: organization, error } = await supabase.from("organizations").select("*")
    .eq("id", rcaCase.organization_id).eq("owner_id", userId).maybeSingle();
  if (error || !organization) throw new Error("Company not found.");
  return (await loadRcaCompanyLinks(organization)).people;
}

function safeFileName(name) {
  return String(name || "evidence")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120) || "evidence";
}

async function getOwnedCase(supabase, userId, caseId) {
  const companyScope = await requireCapaCompanyAccess("contribute");
  let query = supabase.from("rca_cases").select("*").eq("id", caseId).eq("owner_id", userId);
  if (companyScope) query = query.eq("organization_id", companyScope.access.organization.id);
  const { data, error } = await query.maybeSingle();

  if (error || !data) {
    throw new Error("8D case not found.");
  }

  // Ordinary investigation edits must not reopen a controlled closed record.
  // Reopening remains an explicit, authorised workflow through Findings.
  // Keep the timestamp check for legacy records whose status was previously
  // reset by an overview save while the closure timestamp was retained.
  if (data.status === "closed" || data.closed_at != null) {
    throw new Error(
      "This 8D case is closed and cannot be changed through the investigation form. " +
      "An authorised reviewer must reopen its linked finding through Findings & Actions " +
      "before investigation work resumes. For a standalone case, ask the administrator " +
      "for a controlled reopening; do not change its status through an ordinary save."
    );
  }

  if (data.access_scope === "single_assessment") {
    if (!data.assessment_id) {
      throw new Error("This case is missing its purchased-assessment access link.");
    }
    await requireAssessmentRemediationAccess(userId, data.assessment_id);
  }

  return data;
}

async function assertDisciplineUnlocked(
  supabase,
  userId,
  caseId,
  discipline
) {
  if (discipline === 0) return;

  const { data: preceding, error } = await supabase
    .from("rca_8d_disciplines")
    .select("discipline, status")
    .eq("case_id", caseId)
    .eq("owner_id", userId)
    .lt("discipline", discipline)
    .order("discipline");

  if (error) throw new Error(error.message);
  if((preceding || []).length !== discipline) throw new Error("A preceding discipline record is missing. Ask the administrator to review the case.");
  const blocker = (preceding ?? []).find((item) => item.status !== "approved");
  if (blocker) redirect(`/portal/rca/${caseId}?d=${blocker.discipline}&locked=1`);
}

async function context() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/portal/login");
  return { supabase, user };
}

export async function saveCaseOverview(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  if (!caseId) throw new Error("Missing 8D case ID.");
  const rcaCase=await getOwnedCase(supabase,user.id,caseId);
  const {data:organization,error:orgError}=await supabase.from("organizations").select("*").eq("id",rcaCase.organization_id).eq("owner_id",user.id).maybeSingle();
  if(orgError || !organization)throw new Error(orgError?.message || "Company not found.");
  const [options,linkedFinding]=await Promise.all([loadRcaCompanyLinks(organization),rcaLinkedFinding(supabase,rcaCase,user.id)]);
  const companyControl=resolveRcaCaseControl(options,rcaCase,linkedFinding,formData);

  const title = clean(formData.get("title"));
  if (!title) throw new Error("Case title is required.");

  const { data: savedOverview, error } = await supabase
    .from("rca_cases")
    .update({
      title,
      workflow_profile: (() => {
        const profile = clean(formData.get("workflow_profile")) || rcaCase.workflow_profile || "general_8d";
        if (!["general_8d", "rm13000"].includes(profile)) throw new Error("Select a supported workflow profile.");
        return profile;
      })(),
      detected_at: (() => {
        const value = clean(formData.get("detected_at"));
        if (!value) return rcaCase.detected_at || rcaCase.created_at;
        if (!Number.isFinite(Date.parse(value))) throw new Error("Enter a valid detection date.");
        return new Date(value).toISOString();
      })(),
      problem_statement: clean(
        formData.get("problem_statement")
      ),
      ...companyControl,
      product_service_process: clean(
        formData.get("product_service_process")
      ),

      target_close_date: clean(
        formData.get("target_close_date")
      ),
      // Starting a draft may activate it; routine metadata edits do not
      // withdraw a pending effectiveness review or overwrite another state.
      status: rcaCase.status === "draft" ? "active" : rcaCase.status,
    })
    .eq("id", caseId)
    .eq("owner_id", user.id)
    .eq("status", rcaCase.status)
    .is("closed_at", null)
    .select("id")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!savedOverview) {
    throw new Error("The 8D case changed or was closed while you were editing. Refresh the case before making further changes.");
  }
  revalidatePath(`/portal/rca/${caseId}`);
  revalidatePath("/portal/rca");
  redirect(`/portal/rca/${caseId}`);
}

export async function saveDiscipline(previousState, formData) {
  try {
    return await persistDiscipline(formData);
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    return { error: error?.message || "Could not save this discipline. Please try again." };
  }
}

async function validateWorkflowGate(supabase,user,rcaCase,discipline,data) {
  const rows=async(table)=>{const {data,error}=await supabase.from(table).select("*").eq("case_id",rcaCase.id).eq("owner_id",user.id);if(error)throw new Error(error.message);return data||[];};
  if(discipline===1){
    const team=(await rows("rca_team_members")).filter(p=>p.active!==false);
    if(!rcaCase.sponsor_name || !rcaCase.leader_name || !team.length)throw new Error("Assign a sponsor, investigation leader and cross-functional team before D1 approval.");
    if(rcaCase.workflow_profile==='rm13000' && !team.some(p=>p.organization_person_id===data.trained_practitioner_person_id) && data.trained_practitioner_person_id!==rcaCase.leader_person_id)throw new Error("The trained practitioner must be in the case team or be the investigation leader.");
  }
  if(discipline===2 && !rcaCase.problem_statement?.trim())throw new Error("Record the initial problem in Case control before D2 approval.");
  if(discipline===4){
    const causes=(await rows("rca_causes")).filter(c=>c.status==='validated');
    for(const type of ['occurrence','escape','systemic']){
      if(!causes.some(c=>c.cause_type===type) && (type==='occurrence'||!data[type+'_not_applicable']?.trim()))throw new Error("Validate the "+type+" causal stream, or record an evidence-based not-applicable rationale for escape/systemic streams.");
    }
    if(causes.some(c=>!c.validation_method?.trim()||!c.validation_result?.trim()||!c.validated_by||!c.validated_at))throw new Error("Every validated cause requires a recorded test, result, validator and date.");
  }
  if(discipline===6 || discipline===8){
    const actions=(await rows("rca_actions")).filter(a=>Number(a.discipline)===5&&a.selection_status==='selected');
    const {data:people,error:peopleError}=await supabase.from("organization_people").select("id,user_id,email").eq("organization_id",rcaCase.organization_id);
    const {data:access,error:accessError}=await supabase.from("internal_audit_action_access").select("assignee_user_id").eq("rca_case_id",rcaCase.id).eq("owner_id",user.id).maybeSingle();
    if(peopleError||accessError)throw new Error("Independent verification references could not be checked.");
    if(!actions.length||actions.some(a=>!independentlyEffective(a,people||[],access?.assignee_user_id)))throw new Error("All selected actions need independent effectiveness verification with a method, conclusion, reviewer and date.");
    const evidence=await rows("rca_evidence");
    if(actions.some(a=>!evidence.some(e=>e.action_id===a.id&&Number(e.discipline)===6&&e.storage_path)))throw new Error("Each selected action needs its own retained D6 evidence file.");
  }
}

async function persistDiscipline(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const discipline = Number(formData.get("discipline"));
  const modelId = clean(formData.get("model_id"));
  let narrative = clean(formData.get("narrative"));
  const intent = clean(formData.get("intent")) ?? "save";

  if (!caseId || !Number.isInteger(discipline) || discipline < 0 || discipline > 8) {
    throw new Error("Invalid 8D discipline.");
  }

  const rcaCase = await getOwnedCase(
    supabase,
    user.id,
    caseId
  );

  const {data: previousDiscipline, error: previousError} = await supabase.from("rca_8d_disciplines").select("*")
    .eq("case_id",caseId).eq("owner_id",user.id).eq("discipline",discipline).maybeSingle();
  if(previousError || !previousDiscipline) throw new Error(previousError?.message || "Discipline record not found.");
  const gateData = readGateData(formData,discipline,previousDiscipline.gate_data);
  if(intent === "approve") {
    const issues=gateDataProblems(discipline,rcaCase.workflow_profile,gateData,rcaCase);
    if(issues.length) throw new Error(issues.join(" "));
    await validateWorkflowGate(supabase,user,rcaCase,discipline,gateData);
  }

  if (!["save", "review", "approve"].includes(intent)) throw new Error("Choose Save Progress, Ready for Review or Approve.");
  let reviewer = {};
  const reviewerId = clean(formData.get("reviewer_person_id"));
  if (intent === "approve" || reviewerId) {
    const {data:organization,error:orgError}=await supabase.from("organizations").select("*").eq("id",rcaCase.organization_id).eq("owner_id",user.id).maybeSingle();
    if(orgError || !organization)throw new Error(orgError?.message || "Company not found.");
    const companyOptions=await loadRcaCompanyLinks(organization);
    reviewer=resolveRcaReviewer(companyOptions,formData);
    if(intent === "approve") {
      const person=companyOptions.people.find(row=>row.id===reviewer.reviewer_person_id);
      if(!person || !(person.user_id===user.id || person.email?.toLowerCase()===user.email?.toLowerCase())) throw new Error("The signed-in reviewer must approve using their own active company-person record.");
    }
  } else if (formData.has("reviewer_person_id")) {
    reviewer = { reviewer_person_id: null, reviewer_name: null, reviewer_email: null };
  }

  // Draft work may be saved in a later discipline without falsely approving
  // the preceding gates. Sequential approval is enforced only on submission.
  if (intent === "approve") {
    await assertDisciplineUnlocked(
      supabase,
      user.id,
      caseId,
      discipline
    );
  }

  if (!narrative && discipline === 3 && intent !== "save") {
    const { data: d3Decision, error: d3DecisionError } = await supabase
      .from("rca_8d_disciplines")
      .select("no_action_required, no_action_justification")
      .eq("case_id", caseId)
      .eq("owner_id", user.id)
      .eq("discipline", 3)
      .single();

    if (d3DecisionError) throw new Error(d3DecisionError.message);
    if (
      d3Decision?.no_action_required &&
      d3Decision.no_action_justification?.trim()
    ) {
      narrative = [
        "Containment decision: No containment action required.",
        "Evidence-based justification:",
        d3Decision.no_action_justification.trim(),
      ].join("\n\n");
    }
  }

  if (!narrative && intent !== "save") {
    throw new Error("Enter evidence, analysis and conclusion before marking this gate ready for review or approving it. Use Save Progress to keep a draft.");
  }

  if (intent === "approve" && discipline > 0) {
    const { count, error: priorError } = await supabase
      .from("rca_8d_disciplines")
      .select("id", { count: "exact", head: true })
      .eq("case_id", caseId)
      .lt("discipline", discipline)
      .neq("status", "approved");

    if (priorError) throw new Error(priorError.message);
    if ((count ?? 0) > 0) {
      throw new Error(
        "Approve the preceding disciplines before approving this gate."
      );
    }
  }

  if (intent === "approve" && discipline === 3) {
    const [decisionResult, containmentResult] = await Promise.all([
      supabase
        .from("rca_8d_disciplines")
        .select("no_action_required, no_action_justification")
        .eq("case_id", caseId)
        .eq("owner_id", user.id)
        .eq("discipline", 3)
        .single(),
      supabase
        .from("rca_actions")
        .select("id", { count: "exact", head: true })
        .eq("case_id", caseId)
        .eq("owner_id", user.id)
        .eq("action_type", "containment"),
    ]);

    if (decisionResult.error) throw new Error(decisionResult.error.message);
    if (containmentResult.error) throw new Error(containmentResult.error.message);

    const noContainmentDocumented =
      decisionResult.data?.no_action_required === true &&
      Boolean(decisionResult.data?.no_action_justification?.trim());

    if ((containmentResult.count ?? 0) === 0 && !noContainmentDocumented) {
      redirect(`/portal/rca/${caseId}?d=3&error=d3_containment_required`);
    }
  }

  if (intent === "approve" && discipline === 4) {
    const { data: validatedCauses, error: causesError } = await supabase
      .from("rca_causes")
      .select("id, cause_type, profile_code, profile_rationale")
      .eq("case_id", caseId)
      .eq("owner_id", user.id)
      .eq("status", "validated")
      .in("cause_type", ["occurrence", "escape", "systemic"]);

    if (causesError) throw new Error(causesError.message);
    const validatedTypes = new Set(
      (validatedCauses ?? []).map((cause) => cause.cause_type)
    );
    // A separate escape or systemic cause does not exist in every event.
    // Require the occurrence cause; additional causal streams are optional.
    const missingTypes = validatedTypes.has("occurrence") ? [] : ["occurrence"];

    if (missingTypes.length > 0) {
      const modelQuery = modelId ? `&model=${encodeURIComponent(modelId)}` : "";
      redirect(
        `/portal/rca/${caseId}?d=4${modelQuery}&error=missing_validated_causes&missing=${encodeURIComponent(missingTypes.join(","))}`
      );
    }
    const unprofiledCauses = (validatedCauses ?? []).filter(
      (cause) => !cause.profile_code || !cause.profile_rationale
    );
    if (unprofiledCauses.length > 0) {
      redirect(`/portal/rca/${caseId}?d=4&error=missing_cause_profiles`);
    }
  }

  if (intent === "approve" && discipline === 5) {
    const [causesResult, selectedActionsResult] = await Promise.all([
      supabase
        .from("rca_causes")
        .select("id, cause_type")
        .eq("case_id", caseId)
        .eq("owner_id", user.id)
        .eq("status", "validated")
        .in("cause_type", ["occurrence", "escape", "systemic"]),
      supabase
        .from("rca_actions")
        .select("cause_id, action_owner, due_date, effectiveness_criteria, selection_rationale")
        .eq("case_id", caseId)
        .eq("owner_id", user.id)
        .eq("discipline", 5)
        .eq("selection_status", "selected"),
    ]);

    if (causesResult.error) throw new Error(causesResult.error.message);
    if (selectedActionsResult.error) throw new Error(selectedActionsResult.error.message);

    const selectedActions = selectedActionsResult.data ?? [];
    const coveredCauseIds = new Set(
      selectedActions.map((action) => action.cause_id).filter(Boolean)
    );
    const uncoveredTypes = (causesResult.data ?? [])
      .filter((cause) => !coveredCauseIds.has(cause.id))
      .map((cause) => cause.cause_type);
    const incompleteSelectedAction = selectedActions.some(
      (action) =>
        !action.action_owner ||
        !action.due_date ||
        !action.effectiveness_criteria ||
        !action.selection_rationale
    );

    if (selectedActions.length === 0 || uncoveredTypes.length > 0 || incompleteSelectedAction) {
      redirect(
        `/portal/rca/${caseId}?d=5&error=d5_selection_incomplete&missing=${encodeURIComponent([...new Set(uncoveredTypes)].join(","))}`
      );
    }
  }

  if (intent === "approve" && discipline === 6) {
    const { data: verifiedActions, error: verifiedActionsError } = await supabase.from("rca_actions")
      .select("id, effectiveness_result").eq("case_id", caseId).eq("owner_id", user.id)
      .eq("discipline", 5).eq("selection_status", "selected");
    if (verifiedActionsError) throw new Error(verifiedActionsError.message);
    const actions = verifiedActions ?? [];
    if (actions.length === 0 || actions.some((action) => !["effective", "effective_verified"].includes(action.effectiveness_result))) {
      redirect(`/portal/rca/${caseId}?d=6&error=d6_effectiveness_incomplete`);
    }
  }

  const approved = intent === "approve";
  const status = approved
    ? "approved"
    : intent === "review"
      ? "ready_for_review"
      : "in_progress";

  const { error } = await supabase
    .from("rca_8d_disciplines")
    .update({
      narrative: narrative || "",
      gate_data: gateData,
      status,
      completion_score: approved ? 100 : 60,
      human_approved: approved,
      ...reviewer,
      approved_by: approved ? user.id : null,
      approved_at: approved
        ? new Date().toISOString()
        : null,
    })
    .eq("case_id", caseId)
    .eq("discipline", discipline)
    .eq("owner_id", user.id);

  if (error) throw new Error(error.message);

  if (approved) {
    const nextDiscipline = Math.min(discipline + 1, 8);
    const caseStatus = discipline === 8
      ? "effectiveness_review"
      : "active";

    const { error: caseError } = await supabase
      .from("rca_cases")
      .update({
        current_discipline: Math.max(
          rcaCase.current_discipline,
          nextDiscipline
        ),
        status: caseStatus,
      })
      .eq("id", caseId)
      .eq("owner_id", user.id);

    if (caseError) throw new Error(caseError.message);

    /*
     * Keep the originating assessment finding in step with CAPA-8D.
     * D8 completion moves the finding to independent verification; it
     * never bypasses the assessment approver's formal closure decision.
     */
    if (
      discipline === 8 &&
      rcaCase.assessment_id &&
      rcaCase.assessment_finding_id
    ) {
      const { error: findingSyncError } = await supabase
        .from("assessment_findings")
        .update({
          status: "verification",
          updated_at: new Date().toISOString(),
        })
        .eq("id", rcaCase.assessment_finding_id)
        .eq("assessment_id", rcaCase.assessment_id)
        .eq("owner_id", user.id)
        .neq("status", "closed");

      if (findingSyncError) throw new Error(findingSyncError.message);
    }
  }

  await supabase.from("rca_case_events").insert({
    case_id: caseId,
    owner_id: user.id,
    event_type: approved
      ? "discipline_approved"
      : "discipline_updated",
    discipline,
    summary: approved
      ? `D${discipline} approved`
      : `D${discipline} updated`,
    event_data: { status, ...reviewer, confirmed_by: user.id },
  });

  revalidatePath(`/portal/rca/${caseId}`);
  revalidatePath("/portal/rca");
  const modelQuery = discipline === 4 && modelId
    ? `&model=${encodeURIComponent(modelId)}`
    : "";
  redirect(`/portal/rca/${caseId}?d=${discipline}${modelQuery}`);
}

export async function addTeamMember(previousState, formData) {
  try {
    const { supabase, user } = await context();
    const caseId = clean(formData.get("case_id"));
    const personId = clean(formData.get("organization_person_id"));
    if (!caseId || !personId) throw new Error("Select an active company user to add to the team.");

    const rcaCase = await getOwnedCase(supabase, user.id, caseId);
    await assertDisciplineUnlocked(supabase, user.id, caseId, 1);
    const { data: organization, error: organizationError } = await supabase
      .from("organizations").select("*").eq("id", rcaCase.organization_id)
      .eq("owner_id", user.id).maybeSingle();
    if (organizationError || !organization) throw new Error("Company not found.");
    const options = await loadRcaCompanyLinks(organization);
    const person = options.people.find(row => row.id === personId);
    if (!person) throw new Error("Select an active user from this company's user list. Refresh if the list has changed.");
    const email = clean(person.email);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Add a valid email for this user under Administration → People, Roles & Access, then refresh this page.");
    }
    const { data: existingMembers, error: membersError } = await supabase
      .from("rca_team_members").select("organization_person_id,email")
      .eq("case_id", caseId).eq("owner_id", user.id);
    if (membersError) throw new Error(membersError.message);
    if ((existingMembers || []).some(member => member.organization_person_id === person.id ||
      (!member.organization_person_id && String(member.email || "").trim().toLowerCase() === email.toLowerCase()))) {
      throw new Error("This company user is already in the cross-functional team.");
    }
    const { error } = await supabase.from("rca_team_members").insert({
      case_id: caseId,
      owner_id: user.id,
      organization_person_id: person.id,
      member_name: person.name,
      role_title: clean(person.position),
      email: email.toLowerCase(),
      responsibility: clean(formData.get("responsibility")),
    });
    if (error) throw new Error(error.code === "23505" ? "This company user is already in the cross-functional team." : error.message);
    revalidatePath(`/portal/rca/${caseId}`);
    redirect(`/portal/rca/${caseId}?d=1`);
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    return { error: error?.message || "Could not add the team member. Please try again." };
  }
}

export async function addCauseHypothesis(previousState, formData) {
  try {
    return await persistAddCauseHypothesis(formData);
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    return { error: error?.message || "Could not save the cause profile. Please try again." };
  }
}

async function persistAddCauseHypothesis(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const statement = clean(formData.get("statement"));
  const causeType = clean(formData.get("cause_type"));

  if (
    !caseId ||
    !statement ||
    !["occurrence", "escape", "systemic", "contributing"].includes(causeType)
  ) {
    throw new Error("Valid cause type and statement are required.");
  }

  const rcaCase = await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, 4);
  const profile = parseCauseProfile(formData, await causeCompanyPeople(supabase, user.id, rcaCase));
  const whyChain = [1, 2, 3, 4, 5].map((number) =>
    clean(formData.get(`why_${number}`))
  );

  const completedWhys = whyChain.filter(Boolean);
  const firstGap = whyChain.findIndex((why) => !why);
  const hasAnswerAfterGap = firstGap >= 0 && whyChain.slice(firstGap + 1).some(Boolean);
  if (["occurrence", "escape", "systemic"].includes(causeType) && completedWhys.length === 0) {
    throw new Error(`Record at least one evidence-based Why for the ${causeType} cause.`);
  }
  if (hasAnswerAfterGap) {
    throw new Error("Complete the Why sequence in order without leaving gaps.");
  }

  const { error } = await supabase
    .from("rca_causes")
    .insert({
      case_id: caseId,
      owner_id: user.id,
      cause_type: causeType,
      statement,
      fishbone_category:
        clean(formData.get("fishbone_category")) || null,
      evidence_for: clean(formData.get("evidence_for")),
      evidence_against: clean(
        formData.get("evidence_against")
      ),
      why_chain: completedWhys,
      status: "hypothesis",
      proposed_by_ai: false,
      ...profile,
    });

  if (error) throw new Error(error.message);
  revalidatePath(`/portal/rca/${caseId}`);
  redirect(`/portal/rca/${caseId}?d=4`);
}

export async function reviewCauseHypothesis(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const causeId = clean(formData.get("cause_id"));
  const modelId = clean(formData.get("model_id"));
  const decision = clean(formData.get("decision"));
  const validationMethod = clean(formData.get("validation_method"));
  const validationResult = clean(formData.get("validation_result"));

  if (!caseId || !causeId || !["validate", "reject"].includes(decision)) {
    throw new Error("Invalid cause review decision.");
  }

  if (decision === "validate" && (!validationMethod || !validationResult)) {
    const modelQuery = modelId ? `&model=${encodeURIComponent(modelId)}` : "";
    redirect(
      `/portal/rca/${caseId}?d=4${modelQuery}&error=cause_validation_required&cause=${encodeURIComponent(causeId)}`
    );
  }

  await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, 4);

  if (decision === "validate") {
    const { data: profiledCause, error: profileError } = await supabase
      .from("rca_causes")
      .select("profile_code, profile_rationale")
      .eq("id", causeId)
      .eq("case_id", caseId)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (profileError) throw new Error(profileError.message);
    if (!profiledCause?.profile_code || !profiledCause?.profile_rationale) {
      redirect(`/portal/rca/${caseId}?d=4&error=cause_profile_required&cause=${encodeURIComponent(causeId)}`);
    }
  }

  const validated = decision === "validate";
  const now = new Date().toISOString();
  const { data: cause, error } = await supabase
    .from("rca_causes")
    .update({
      status: validated ? "validated" : "rejected",
      validation_method: validated ? validationMethod : null,
      validation_result: validated ? validationResult : null,
      validated_by: validated ? user.id : null,
      validated_at: validated ? now : null,
    })
    .eq("id", causeId)
    .eq("case_id", caseId)
    .eq("owner_id", user.id)
    .select("id, cause_type")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!cause) throw new Error("Cause hypothesis not found.");

  await supabase.from("rca_case_events").insert({
    case_id: caseId,
    owner_id: user.id,
    event_type: validated ? "cause_validated" : "cause_rejected",
    discipline: 4,
    summary: `${cause.cause_type} cause ${validated ? "validated" : "rejected"}`,
    event_data: {
      cause_id: causeId,
      validation_method: validated ? validationMethod : null,
      validation_result: validated ? validationResult : null,
    },
  });

  revalidatePath(`/portal/rca/${caseId}`);
  const modelQuery = modelId ? `&model=${encodeURIComponent(modelId)}` : "";
  redirect(`/portal/rca/${caseId}?d=4${modelQuery}`);
}

export async function saveCauseProfile(previousState, formData) {
  try {
    return await persistSaveCauseProfile(formData);
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    return { error: error?.message || "Could not save the cause profile. Please try again." };
  }
}

async function persistSaveCauseProfile(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const causeId = clean(formData.get("cause_id"));
  const modelId = clean(formData.get("model_id"));
  if (!caseId || !causeId) throw new Error("Missing RCA cause profile reference.");

  const rcaCase = await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, 4);

  const { data: cause, error: causeError } = await supabase
    .from("rca_causes")
    .select("id, cause_type, status, accountable_system_owner, accountable_system_owner_person_id")
    .eq("id", causeId)
    .eq("case_id", caseId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (causeError) throw new Error(causeError.message);
  if (!cause) throw new Error("Cause hypothesis not found.");

  const profile = parseCauseProfile(formData, await causeCompanyPeople(supabase, user.id, rcaCase), cause.accountable_system_owner, cause.accountable_system_owner_person_id);

  const wasValidated = cause.status === "validated";
  const update = { ...profile };
  if (wasValidated) {
    Object.assign(update, {
      status: "under_test",
      validation_method: null,
      validation_result: null,
      validated_by: null,
      validated_at: null,
    });
  }
  const { error } = await supabase
    .from("rca_causes")
    .update(update)
    .eq("id", causeId)
    .eq("case_id", caseId)
    .eq("owner_id", user.id);
  if (error) throw new Error(error.message);

  await supabase.from("rca_case_events").insert({
    case_id: caseId,
    owner_id: user.id,
    event_type: "cause_profile_saved",
    discipline: 4,
    summary: `${cause.cause_type} cause profiled as ${profile.profile_code}`,
    event_data: { cause_id: causeId, ...profile, validation_reopened: wasValidated },
  });

  revalidatePath(`/portal/rca/${caseId}`);
  const modelQuery = modelId ? `&model=${encodeURIComponent(modelId)}` : "";
  redirect(`/portal/rca/${caseId}?d=4${modelQuery}`);
}

export async function addCorrectiveAction(previousState, formData) {
  try {
    return await persistCorrectiveAction(formData);
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    return { error: error?.message || "Could not add the controlled action. Please try again." };
  }
}

async function persistCorrectiveAction(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const title = clean(formData.get("action_title"));
  const actionType = clean(formData.get("action_type"));
  const causeId = clean(formData.get("cause_id"));
  const effectivenessScore = Number(formData.get("effectiveness_score"));
  const feasibilityScore = Number(formData.get("feasibility_score"));
  const implementationRiskScore = Number(formData.get("implementation_risk_score"));

  if (
    !caseId ||
    !title ||
    !["containment", "correction", "corrective", "preventive", "systemic"].includes(actionType)
  ) {
    throw new Error("Valid action type and title are required.");
  }

  const rcaCase = await getOwnedCase(supabase, user.id, caseId);
  const { data: organization, error: organizationError } = await supabase
    .from("organizations").select("*").eq("id", rcaCase.organization_id)
    .eq("owner_id", user.id).maybeSingle();
  if (organizationError || !organization) throw new Error("Company not found.");
  const options = await loadRcaCompanyLinks(organization);
  const actionOwner = options.people.find(person => person.id === clean(formData.get("action_owner_person_id")));
  if (!actionOwner) throw new Error("Select an active action owner from this company's user list. Add or activate users under Administration if needed.");
  const dueDate = clean(formData.get("due_date"));
  const parsedDate = dueDate && /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? new Date(`${dueDate}T00:00:00Z`) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== dueDate) {
    throw new Error("Select a valid due date for this controlled action.");
  }
  const discipline = actionType === "containment" ? 3 : 5;
  await assertDisciplineUnlocked(
    supabase,
    user.id,
    caseId,
    discipline
  );

  if (actionType === "containment") {
    const { data: d3Decision, error: decisionError } = await supabase
      .from("rca_8d_disciplines")
      .select("no_action_required")
      .eq("case_id", caseId)
      .eq("owner_id", user.id)
      .eq("discipline", 3)
      .single();

    if (decisionError) throw new Error(decisionError.message);
    if (d3Decision?.no_action_required) {
      throw new Error(
        "D3 is recorded as requiring no containment action. Clear that decision before adding containment."
      );
    }
  }

  if (discipline === 5) {
    if (!causeId) {
      throw new Error("Link every permanent corrective-action candidate to a validated cause.");
    }
    if (
      ![effectivenessScore, feasibilityScore, implementationRiskScore].every(
        (score) => Number.isInteger(score) && score >= 1 && score <= 5
      )
    ) {
      throw new Error("Score effectiveness, feasibility and implementation risk from 1 to 5.");
    }
  }
  const { error } = await supabase
    .from("rca_actions")
    .insert({
      case_id: caseId,
      owner_id: user.id,
      cause_id: causeId,
      discipline,
      action_type: actionType,
      title,
      description: clean(formData.get("description")),
      action_owner_person_id: actionOwner.id,
      action_owner: actionOwner.name,
      due_date: dueDate,
      effectiveness_criteria: clean(
        formData.get("effectiveness_criteria")
      ),
      effectiveness_score: discipline === 5 ? effectivenessScore : null,
      feasibility_score: discipline === 5 ? feasibilityScore : null,
      implementation_risk_score: discipline === 5 ? implementationRiskScore : null,
      selection_status: discipline === 5 ? "candidate" : "selected",
      status: "open",
    });

  if (error) throw new Error(error.message);
  revalidatePath(`/portal/rca/${caseId}`);
  redirect(`/portal/rca/${caseId}?d=${discipline}`);
}

export async function submitD6ActionForVerification(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const actionId = clean(formData.get("action_id"));
  const implementationResult = clean(formData.get("implementation_result"));
  const evidenceReference = clean(formData.get("implementation_evidence_reference"));
  if (!caseId || !actionId || !implementationResult || !evidenceReference || formData.get("implementation_confirmation") !== "on") {
    throw new Error("Implementation details, evidence reference and owner confirmation are required.");
  }
  await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, 6);
  const { count: evidenceCount, error: evidenceError } = await supabase.from("rca_evidence")
    .select("id", { count: "exact", head: true }).eq("case_id", caseId).eq("owner_id", user.id)
    .eq("discipline", 6).eq("action_id", actionId);
  if (evidenceError) throw new Error(evidenceError.message);
  if (!evidenceCount) redirect(`/portal/rca/${caseId}?d=6&error=d6_action_evidence_required&action=${encodeURIComponent(actionId)}`);
  const now = new Date().toISOString();
  const { data: action, error } = await supabase.from("rca_actions").update({
    implementation_result: implementationResult, implementation_evidence_reference: evidenceReference,
    implementation_evidence: evidenceReference,
    d6_submitted_at: now, effectiveness_result: "awaiting_verification", status: "open", updated_at: now,
  }).eq("id", actionId).eq("case_id", caseId).eq("owner_id", user.id).eq("discipline", 5)
    .eq("selection_status", "selected").select("id, title").maybeSingle();
  if (error || !action) throw new Error(error?.message || "Selected corrective action not found.");
  const { error: accessError } = await supabase.from("internal_audit_action_access").update({
    d6_verification_requested_at: now, d6_verification_completed_at: null, updated_at: now,
  }).eq("rca_case_id", caseId).eq("owner_id", user.id);
  if (accessError) throw new Error(accessError.message);
  await supabase.from("rca_case_events").insert({ case_id: caseId, owner_id: user.id,
    event_type: "d6_action_submitted", discipline: 6,
    summary: `${action.title} submitted for auditor effectiveness verification`, event_data: { action_id: action.id } });
  revalidatePath(`/portal/rca/${caseId}`);
  redirect(`/portal/rca/${caseId}?d=6&saved=verification_requested`);
}

export async function decideCorrectiveActionCandidate(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const actionId = clean(formData.get("action_id"));
  const decision = clean(formData.get("decision"));
  const rationale = clean(formData.get("selection_rationale"));

  if (!caseId || !actionId || !["select", "reject"].includes(decision)) {
    throw new Error("Invalid corrective-action selection decision.");
  }

  if (decision === "select" && !rationale) {
    redirect(`/portal/rca/${caseId}?d=5&error=selection_rationale_required`);
  }

  await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, 5);

  const { data: candidate, error: candidateError } = await supabase
    .from("rca_actions")
    .select("id, title, cause_id, action_owner, due_date, effectiveness_criteria")
    .eq("id", actionId)
    .eq("case_id", caseId)
    .eq("owner_id", user.id)
    .eq("discipline", 5)
    .maybeSingle();

  if (candidateError) throw new Error(candidateError.message);
  if (!candidate) throw new Error("Corrective-action candidate not found.");

  if (
    decision === "select" &&
    (!candidate.cause_id ||
      !candidate.action_owner ||
      !candidate.due_date ||
      !candidate.effectiveness_criteria)
  ) {
    redirect(`/portal/rca/${caseId}?d=5&error=candidate_fields_required`);
  }

  const selected = decision === "select";
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("rca_actions")
    .update({
      selection_status: selected ? "selected" : "rejected",
      selection_rationale: rationale,
      selected_by: selected ? user.id : null,
      selected_at: selected ? now : null,
      updated_at: now,
    })
    .eq("id", actionId)
    .eq("owner_id", user.id);

  if (error) throw new Error(error.message);

  await supabase.from("rca_case_events").insert({
    case_id: caseId,
    owner_id: user.id,
    event_type: selected ? "corrective_action_selected" : "corrective_action_rejected",
    discipline: 5,
    summary: `${candidate.title} ${selected ? "selected" : "rejected"}`,
    event_data: { action_id: actionId, selection_rationale: rationale },
  });

  revalidatePath(`/portal/rca/${caseId}`);
  redirect(`/portal/rca/${caseId}?d=5`);
}

export async function recordNoContainmentRequired(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const intent = clean(formData.get("intent")) || "record";
  const justification = clean(formData.get("justification"));

  if (!caseId || !["record", "clear"].includes(intent)) {
    throw new Error("Invalid D3 containment decision.");
  }

  if (intent === "record" && !justification) {
    throw new Error(
      "Provide a justification explaining why no containment action is required."
    );
  }

  await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, 3);

  if (intent === "record") {
    const { count, error: actionError } = await supabase
      .from("rca_actions")
      .select("id", { count: "exact", head: true })
      .eq("case_id", caseId)
      .eq("owner_id", user.id)
      .eq("action_type", "containment");

    if (actionError) throw new Error(actionError.message);
    if ((count ?? 0) > 0) {
      throw new Error(
        "A containment action already exists. Remove the no-containment decision or manage the recorded action."
      );
    }
  }

  const { error } = await supabase
    .from("rca_8d_disciplines")
    .update({
      no_action_required: intent === "record",
      no_action_justification: intent === "record" ? justification : null,
    })
    .eq("case_id", caseId)
    .eq("owner_id", user.id)
    .eq("discipline", 3);

  if (error) throw new Error(error.message);

  await supabase.from("rca_case_events").insert({
    case_id: caseId,
    owner_id: user.id,
    event_type:
      intent === "record"
        ? "no_containment_required_recorded"
        : "no_containment_required_cleared",
    discipline: 3,
    summary:
      intent === "record"
        ? "No containment action required"
        : "No-containment decision cleared",
    event_data: {
      justification: intent === "record" ? justification : null,
    },
  });

  revalidatePath(`/portal/rca/${caseId}`);
  redirect(`/portal/rca/${caseId}?d=3`);
}

export async function addObjectiveEvidence(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const discipline = Number(formData.get("discipline"));
  const actionId = clean(formData.get("action_id"));
  const description = clean(formData.get("description"));
  const reference = clean(formData.get("reference"));
  const strength = clean(formData.get("strength"));
  const evidenceDate = clean(formData.get("evidence_date"));
  const files = formData
    .getAll("evidence_files")
    .filter((file) => file && typeof file === "object" && file.size > 0);

  if (
    !caseId ||
    !Number.isInteger(discipline) ||
    discipline < 0 ||
    discipline > 8
  ) {
    throw new Error("Objective evidence can be added from D2 onwards.");
  }

  if (!description) {
    throw new Error("Describe what the evidence demonstrates.");
  }

  if (files.length === 0) {
    throw new Error("Select at least one evidence file.");
  }

  if (files.length > 10) {
    throw new Error("Upload a maximum of 10 files at one time.");
  }

  if (strength && !["low", "medium", "high"].includes(strength)) {
    throw new Error("Invalid evidence strength.");
  }

  await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(
    supabase,
    user.id,
    caseId,
    discipline
  );

  if (discipline === 6) {
    if (!actionId) throw new Error("D6 evidence must be attached to a specific corrective action.");
    const { data: linkedAction, error: linkedActionError } = await supabase.from("rca_actions").select("id")
      .eq("id", actionId).eq("case_id", caseId).eq("owner_id", user.id).eq("discipline", 5)
      .eq("selection_status", "selected").maybeSingle();
    if (linkedActionError || !linkedAction) throw new Error(linkedActionError?.message || "Selected corrective action not found.");
  }

  const uploadedPaths = [];
  const evidenceRows = [];

  try {
    for (const file of files) {
      if (file.size > MAX_EVIDENCE_BYTES) {
        throw new Error(`${file.name} exceeds the 10 MB file limit.`);
      }

      if (!ALLOWED_EVIDENCE_TYPES.has(file.type)) {
        throw new Error(`${file.name} is not an accepted evidence file type.`);
      }

      const storagePath = [
        user.id,
        caseId,
        `D${discipline}`,
        ...(discipline === 6 ? [actionId] : []),
        `${crypto.randomUUID()}-${safeFileName(file.name)}`,
      ].join("/");

      const { error: uploadError } = await supabase.storage
        .from(EVIDENCE_BUCKET)
        .upload(storagePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw new Error(uploadError.message);
      uploadedPaths.push(storagePath);
      evidenceRows.push({
        case_id: caseId,
        owner_id: user.id,
        discipline,
        action_id: discipline === 6 ? actionId : null,
        evidence_type: "document",
        reference: reference || file.name,
        description,
        storage_path: storagePath,
        evidence_date: evidenceDate,
        strength: strength || null,
      });
    }

    const { error: evidenceError } = await supabase
      .from("rca_evidence")
      .insert(evidenceRows);

    if (evidenceError) throw new Error(evidenceError.message);
  } catch (error) {
    if (uploadedPaths.length > 0) {
      await supabase.storage
        .from(EVIDENCE_BUCKET)
        .remove(uploadedPaths);
    }
    throw error;
  }

  await supabase.from("rca_case_events").insert({
    case_id: caseId,
    owner_id: user.id,
    event_type: "objective_evidence_added",
    discipline,
    summary: `${evidenceRows.length} objective evidence file(s) added to ${discipline === 6 ? "a D6 corrective action" : `D${discipline}`}`,
    event_data: {
      evidence_count: evidenceRows.length,
      references: evidenceRows.map((row) => row.reference),
      action_id: discipline === 6 ? actionId : null,
    },
  });

  revalidatePath(`/portal/rca/${caseId}`);
  redirect(`/portal/rca/${caseId}?d=${discipline}`);
}

const ANALYSIS_METHODS = {
  "3x5_whys": "3 × 5 Whys",
  ishikawa: "Ishikawa / Fishbone",
  bow_tie: "HSE Bow Tie",
};

const ANALYSIS_NODE_TYPES = [
  "cause",
  "hazard",
  "top_event",
  "threat",
  "preventive_barrier",
  "consequence",
  "recovery_barrier",
  "barrier_failure",
];

export async function createAnalysisModel(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const method = clean(formData.get("method"));

  if (!caseId || !method || !ANALYSIS_METHODS[method]) {
    throw new Error("Select a valid root cause analysis method.");
  }

  await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, 4);

  const { data: existing, error: existingError } = await supabase
    .from("rca_analysis_models")
    .select("id")
    .eq("case_id", caseId)
    .eq("owner_id", user.id)
    .eq("method", method)
    .eq("status", "active")
    .maybeSingle();

  if (existingError) throw new Error(existingError.message);
  if (existing) {
    redirect(`/portal/rca/${caseId}?d=4&model=${existing.id}`);
  }

  const { data: model, error } = await supabase
    .from("rca_analysis_models")
    .insert({
      case_id: caseId,
      owner_id: user.id,
      discipline: 4,
      method,
      title: ANALYSIS_METHODS[method],
      status: "active",
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  await supabase.from("rca_case_events").insert({
    case_id: caseId,
    owner_id: user.id,
    event_type: "analysis_model_created",
    discipline: 4,
    summary: `${ANALYSIS_METHODS[method]} analysis started`,
    event_data: { model_id: model.id, method },
  });

  revalidatePath(`/portal/rca/${caseId}`);
  redirect(`/portal/rca/${caseId}?d=4&model=${model.id}`);
}

export async function addAnalysisNode(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const modelId = clean(formData.get("model_id"));
  const nodeType = clean(formData.get("node_type"));
  const title = clean(formData.get("title"));
  const causeType = clean(formData.get("cause_type"));

  if (
    !caseId ||
    !modelId ||
    !title ||
    !ANALYSIS_NODE_TYPES.includes(nodeType)
  ) {
    throw new Error("Complete the required analysis-node fields.");
  }

  if (
    causeType &&
    !["occurrence", "escape", "systemic", "contributing"].includes(causeType)
  ) {
    throw new Error("Select a valid cause classification.");
  }

  await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, 4);

  const { data: model, error: modelError } = await supabase
    .from("rca_analysis_models")
    .select("id, method")
    .eq("id", modelId)
    .eq("case_id", caseId)
    .eq("owner_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (modelError) throw new Error(modelError.message);
  if (!model) throw new Error("Analysis model not found.");

  const parentNodeId = clean(formData.get("parent_node_id"));
  if (parentNodeId) {
    const { count, error: parentError } = await supabase
      .from("rca_analysis_nodes")
      .select("id", { count: "exact", head: true })
      .eq("id", parentNodeId)
      .eq("model_id", modelId)
      .eq("owner_id", user.id);
    if (parentError) throw new Error(parentError.message);
    if ((count ?? 0) !== 1) throw new Error("Parent analysis node not found.");
  }

  const { error } = await supabase.from("rca_analysis_nodes").insert({
    model_id: modelId,
    case_id: caseId,
    owner_id: user.id,
    parent_node_id: parentNodeId,
    node_type: nodeType,
    cause_type: causeType,
    category: clean(formData.get("category")),
    title,
    description: clean(formData.get("description")),
    evidence_for: clean(formData.get("evidence_for")),
    evidence_against: clean(formData.get("evidence_against")),
    status: "hypothesis",
    metadata: {
      control_owner: clean(formData.get("control_owner")),
      control_effectiveness: clean(formData.get("control_effectiveness")),
    },
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/portal/rca/${caseId}`);
  redirect(`/portal/rca/${caseId}?d=4&model=${modelId}`);
}

// End of RCA analysis workbench server actions.

export async function reviewAnalysisNode(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const modelId = clean(formData.get("model_id"));
  const nodeId = clean(formData.get("node_id"));
  const decision = clean(formData.get("decision"));
  const validationMethod = clean(formData.get("validation_method"));
  const validationResult = clean(formData.get("validation_result"));

  if (
    !caseId ||
    !modelId ||
    !nodeId ||
    !["validate", "reject"].includes(decision)
  ) {
    throw new Error("Invalid analysis-node review decision.");
  }

  if (decision === "validate" && (!validationMethod || !validationResult)) {
    redirect(
      `/portal/rca/${caseId}?d=4&model=${encodeURIComponent(modelId)}&error=node_validation_required&node=${encodeURIComponent(nodeId)}`
    );
  }

  await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, 4);

  const { data: node, error: nodeError } = await supabase
    .from("rca_analysis_nodes")
    .select("id, title, description, node_type, cause_type, category, evidence_for, evidence_against, linked_cause_id")
    .eq("id", nodeId)
    .eq("model_id", modelId)
    .eq("case_id", caseId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (nodeError) throw new Error(nodeError.message);
  if (!node) throw new Error("Analysis node not found.");

  const validated = decision === "validate";
  const now = new Date().toISOString();
  let linkedCauseId = node.linked_cause_id;

  if (validated && node.cause_type && !linkedCauseId) {
    const { data: linkedCause, error: causeError } = await supabase
      .from("rca_causes")
      .insert({
        case_id: caseId,
        owner_id: user.id,
        cause_type: node.cause_type,
        statement: node.title,
        fishbone_category: node.category,
        evidence_for: node.evidence_for,
        evidence_against: node.evidence_against,
        validation_method: validationMethod,
        validation_result: validationResult,
        status: "validated",
        proposed_by_ai: false,
        validated_by: user.id,
        validated_at: now,
      })
      .select("id")
      .single();
    if (causeError) throw new Error(causeError.message);
    linkedCauseId = linkedCause.id;
  }

  const { error } = await supabase
    .from("rca_analysis_nodes")
    .update({
      status: validated ? "validated" : "rejected",
      validation_method: validated ? validationMethod : null,
      validation_result: validated ? validationResult : null,
      validated_by: validated ? user.id : null,
      validated_at: validated ? now : null,
      linked_cause_id: validated ? linkedCauseId : node.linked_cause_id,
      updated_at: now,
    })
    .eq("id", nodeId)
    .eq("owner_id", user.id);

  if (error) throw new Error(error.message);

  await supabase.from("rca_case_events").insert({
    case_id: caseId,
    owner_id: user.id,
    event_type: validated ? "analysis_node_validated" : "analysis_node_rejected",
    discipline: 4,
    summary: `${node.node_type} ${validated ? "validated" : "rejected"}`,
    event_data: { model_id: modelId, node_id: nodeId, linked_cause_id: linkedCauseId },
  });

  revalidatePath(`/portal/rca/${caseId}`);
  redirect(`/portal/rca/${caseId}?d=4&model=${modelId}`);
}

const COST_CATEGORIES = new Set([
  "material",
  "labour",
  "downtime",
  "administration",
  "external_failure",
  "inspection_testing",
  "containment_recovery",
  "logistics",
  "other",
]);

const COST_CURRENCIES = new Set(["GBP", "EUR", "USD"]);

export async function addCostEntry(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const discipline = Number(formData.get("discipline"));
  const costCategory = clean(formData.get("cost_category"));
  const description = clean(formData.get("description"));
  const currency = clean(formData.get("currency")) ?? "GBP";
  const costStatus = clean(formData.get("cost_status")) ?? "estimated";
  const quantity = Number(formData.get("quantity"));
  const unitCost = Number(formData.get("unit_cost"));

  if (
    !caseId ||
    !Number.isInteger(discipline) ||
    discipline < 0 ||
    discipline > 8 ||
    !costCategory ||
    !COST_CATEGORIES.has(costCategory) ||
    !description ||
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    !Number.isFinite(unitCost) ||
    unitCost < 0 ||
    !COST_CURRENCIES.has(currency) ||
    !["estimated", "confirmed"].includes(costStatus)
  ) {
    throw new Error("Enter a valid cost category, description, quantity and unit cost.");
  }

  await getOwnedCase(supabase, user.id, caseId);
  await assertDisciplineUnlocked(supabase, user.id, caseId, discipline);

  const amount = Math.round(quantity * unitCost * 100) / 100;
  const { error } = await supabase.from("rca_cost_entries").insert({
    case_id: caseId,
    owner_id: user.id,
    discipline,
    cost_category: costCategory,
    description,
    quantity,
    unit_cost: unitCost,
    amount,
    currency,
    cost_status: costStatus,
    source_reference: clean(formData.get("source_reference")),
    incurred_at: clean(formData.get("incurred_at")),
  });

  if (error) throw new Error(error.message);

  await supabase.from("rca_case_events").insert({
    case_id: caseId,
    owner_id: user.id,
    event_type: "cost_recorded",
    discipline,
    summary: `${costCategory} cost recorded`,
    event_data: { amount, currency, cost_status: costStatus },
  });

  revalidatePath(`/portal/rca/${caseId}`);
  revalidatePath(`/portal/rca/${caseId}/summary`);
  redirect(`/portal/rca/${caseId}?d=${discipline}#copq`);
}

export async function deleteCostEntry(formData) {
  const { supabase, user } = await context();
  const caseId = clean(formData.get("case_id"));
  const costId = clean(formData.get("cost_id"));
  const discipline = Number(formData.get("discipline"));

  if (!caseId || !costId || !Number.isInteger(discipline)) {
    throw new Error("Invalid cost entry.");
  }

  await getOwnedCase(supabase, user.id, caseId);
  const { error } = await supabase
    .from("rca_cost_entries")
    .delete()
    .eq("id", costId)
    .eq("case_id", caseId)
    .eq("owner_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath(`/portal/rca/${caseId}`);
  revalidatePath(`/portal/rca/${caseId}/summary`);
  redirect(`/portal/rca/${caseId}?d=${discipline}#copq`);
}

export async function manageStandaloneRca(previousState,formData) {
  try {
    const caseId=clean(formData.get("case_id")),operation=clean(formData.get("operation")),reason=clean(formData.get("reason"));
    if(!caseId||!["reopen","verify_action","close_8d"].includes(operation)||!reason||reason.length<20||formData.get("human_confirmation")!=="on")throw new Error("Choose a valid operation, enter a reason of at least 20 characters and confirm your review.");
    const {admin,user,access,rcaCase}=await rcaReviewAccess(caseId,operation==='reopen'?'admin':'approve');
    if(operation==='reopen'&&!['owner','admin'].includes(access.level))throw new Error("Controlled reopening requires a company administrator.");
    const {error}=await admin.rpc('manage_standalone_rca_workflow',{
      p_case_id:caseId,p_organization_id:rcaCase.organization_id,p_actor_id:user.id,
      p_operation:operation,p_reason:reason,p_expected_updated_at:clean(formData.get("expected_updated_at")),
      p_values:{action_id:clean(formData.get("action_id")),method:clean(formData.get("verification_method")),conclusion:clean(formData.get("verification_conclusion")),result:clean(formData.get("verification_result"))}
    });
    if(error){console.error('RCA_CONTROLLED_REVIEW_FAILED',{code:error.code||'database_error'});throw new Error(error.message||"The controlled review was not saved. Refresh before retrying.");}
    revalidatePath(`/portal/rca/${caseId}`);revalidatePath('/portal/rca');
    redirect(`/portal/rca/${caseId}?d=${operation==='reopen'?6:operation==='verify_action'?6:8}`);
  } catch(error) {if(error?.digest?.startsWith('NEXT_REDIRECT'))throw error;return {error:error?.message||'The controlled review could not be saved.'};}
}
