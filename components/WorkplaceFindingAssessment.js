"use client";

import { useActionState } from "react";
import Link from "next/link";

const classes = [
  ["positive_practice", "Positive observation"],
  ["improvement_declined", "Opportunity for improvement — record only"],
  ["improvement_accepted", "Opportunity for improvement — accepted"],
  ["isolated_minor", "Isolated minor deficiency"],
  ["managed_improvement", "Deficiency requiring managed improvement"],
  ["repeated_minor", "Repeated minor deficiency"],
  ["significant_nonconformity", "Significant nonconformity"],
  ["systemic_failure", "Systemic control failure"],
  ["statutory_noncompliance", "Significant statutory noncompliance"],
  ["serious_danger", "Serious or imminent danger"],
];

const criteria = [
  ["serious_danger", "Serious or imminent danger"],
  ["statutory_breach", "Significant statutory or regulatory breach"],
  ["recurrence", "Recurrence of a previously closed finding"],
  ["multiple_areas", "Similar findings across departments or sites"],
  ["critical_control_failure", "Critical safety control failure"],
  ["systemic_failure", "Systemic management system failure"],
  ["ineffective_action", "Previous corrective action was ineffective"],
  ["significant_harm", "Significant actual or potential harm"],
];

const levels = {
  record_only: "Record only",
  local_correction: "Level 1 · Immediate correction",
  managed_improvement: "Level 2 · Managed improvement",
  formal_capa: "Level 3 · Formal CAPA",
};

function CasePerson({ name, people, children }) {
  return <label className="wpiField"><span>{children}</span><select name={name} defaultValue="">
    <option value="">Select Company User</option>
    {people.map(person => <option key={person.id} value={person.id}>{person.label}</option>)}
  </select></label>;
}

export default function WorkplaceFindingAssessment({ action, finding, caseRecord, people, editable, canOverride }) {
  const [state, submit, pending] = useActionState(action, null);
  const linkedCase = caseRecord && "/portal/rca/" + caseRecord.id + (caseRecord.case_type === "capa" ? "/capa" : "");
  return <div className="wpiGuidance">
    <strong>{levels[finding.disposition] || (finding.disposition_required ? "Assessment required" : "No assessment recorded")}</strong>
    {finding.disposition_reason && <p>{finding.disposition_reason}</p>}
    {finding.cause_evaluation && <p>Cause evaluation · {finding.cause_evaluation}</p>}
    {linkedCase && <p><Link href={linkedCase}>{caseRecord.case_reference} · {caseRecord.case_type === "8d" ? "Full 8D" : "Proportionate CAPA"}</Link>
      {" · "}{caseRecord.status.replaceAll("_", " ")}</p>}
    {editable && !["closed", "cancelled"].includes(finding.status) && <details>
      <summary>Assess finding</summary>
      <p>Record immediate safety intervention in the finding. Confirm recurrence and cross-site evidence before selecting those criteria. High or critical risk and the formal escalation criteria require a CAPA.</p>
      <form action={submit} className="wpiProgrammeForm" key={finding.updated_at}>
        <input type="hidden" name="inspection_id" value={finding.inspection_id} />
        <input type="hidden" name="finding_id" value={finding.id} />
        <input type="hidden" name="expected_updated_at" value={finding.updated_at} />
        <label className="wpiField"><span>Classification</span><select name="classification" required defaultValue={finding.disposition_classification || ""}>
          <option value="">Select classification</option>
          {classes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <fieldset><legend>Formal escalation criteria</legend>
          {criteria.map(([value, label]) => <label className="wpiFindingToggle" key={value}>
            <input type="checkbox" name="escalation_signal" value={value} defaultChecked={finding.disposition_signals.includes(value)} />{label}
          </label>)}
        </fieldset>
        {canOverride && <label className="wpiField"><span>Management override</span><select name="management_override">
          <option value="">Apply assessment criteria</option>
          <option value="managed_improvement">Escalate to managed improvement</option>
          <option value="formal_capa">Escalate to formal CAPA</option>
        </select></label>}
        <label className="wpiField"><span>Decision rationale, including any override</span>
          <textarea name="disposition_reason" required maxLength={3000} defaultValue={finding.disposition_reason || ""} /></label>
        <label className="wpiField"><span>Cause evaluation for Level 2</span>
          <textarea name="cause_evaluation" maxLength={3000} defaultValue={finding.cause_evaluation || ""} /></label>
        {!linkedCase && <fieldset><legend>Formal CAPA appointments</legend>
          <p>Complete these fields when the finding meets the escalation criteria. Use full 8D for significant or complex investigations.</p>
          <label className="wpiField"><span>Investigation method</span><select name="case_type" defaultValue="capa">
            <option value="capa">Proportionate CAPA</option><option value="8d">Full 8D</option>
          </select></label>
          <CasePerson name="capa_owner" people={people}>Accountable owner</CasePerson>
          <CasePerson name="capa_verifier" people={people}>Independent verifier</CasePerson>
          <label className="wpiField"><span>Target date</span><input type="date" name="capa_due" /></label>
        </fieldset>}
        <button className="wpiButton primary" disabled={pending} type="submit">{pending ? "Saving…" : "Save assessment"}</button>
        {state?.error && <p role="alert">{state.error}</p>}
        {state?.success && <p role="status">{state.success}</p>}
      </form>
    </details>}
  </div>;
}
