const outcomes = {
  readiness: {
    title: "Gap assessment and readiness",
    topic: "Gap analysis and certification readiness",
    benefits: [
      "Know which gaps could delay your assessment and what can be addressed later.",
      "Direct time and budget to the highest-risk processes, sites and evidence gaps.",
      "Give leadership a clear basis for deciding whether to proceed and where extra support is needed.",
    ],
    deliverables: [
      "A scoped gap report with sampled evidence, strengths and priority findings.",
      "A readiness plan with action owners, dates and the evidence needed to close each gap.",
      "A management briefing covering residual risks, dependencies and the recommended next review.",
    ],
  },
  audits: {
    title: "Internal and supplier audits",
    topic: "Internal audit",
    benefits: [
      "Focus audit time on processes and suppliers that pose the greatest risk to quality, safety or delivery.",
      "Find weaknesses before they become repeat findings, customer issues or supply interruptions.",
      "Use verified findings to prioritise supplier follow-up and improvement decisions.",
    ],
    deliverables: [
      "A risk-based audit programme with scope, criteria, frequency and competence requirements.",
      "Audit plans and reports with traceable evidence and clear findings.",
      "A findings tracker and follow-up record showing what was checked and whether actions worked.",
    ],
  },
  implementation: {
    title: "Management system implementation",
    topic: "Management system implementation",
    benefits: [
      "Make responsibilities and handovers clear so teams know which controls apply in day-to-day work.",
      "Reduce duplicated paperwork by using shared processes across standards where it makes sense.",
      "Build evidence during rollout so managers can see which controls work before an assessment.",
    ],
    deliverables: [
      "A phased implementation roadmap, process map and responsibilities.",
      "Agreed procedures, templates and records tailored to the work your teams do.",
      "A rollout and handover pack with briefing materials, pilot results and management review inputs.",
    ],
  },
  risk: {
    title: "Risk, governance and compliance",
    topic: "Other enquiry",
    benefits: [
      "See which obligations, control gaps and risks need a management decision.",
      "Agree which risks can be accepted, which need investment and who can authorise that decision.",
      "Track whether controls remain effective and escalate significant changes before exposure increases.",
    ],
    deliverables: [
      "Risk and obligations registers linked to accountable owners and the relevant controls.",
      "A treatment plan with priorities, deadlines and escalation criteria.",
      "A control review schedule and management reporting format with evidence to check.",
    ],
  },
  recovery: {
    title: "Post-audit recovery and CAPA",
    topic: "CAPA-8D and root-cause analysis",
    benefits: [
      "Contain the immediate problem and determine whether other products, sites or processes are affected.",
      "Use evidence to address the cause and reduce the likelihood of repeat findings or rework.",
      "Give the reviewer a traceable response that explains what changed and how effectiveness was checked.",
    ],
    deliverables: [
      "A recovery plan covering deadlines, containment, affected scope and accountable owners.",
      "A root cause and corrective-action record, using 8D where appropriate.",
      "An evidence pack with implementation records, follow-up samples and any remaining actions.",
    ],
  },
  assurance: {
    title: "Ongoing assurance and improvement",
    topic: "Other enquiry",
    benefits: [
      "Spot overdue actions and recurring problems early enough to intervene.",
      "Give leadership evidence for decisions about resources, priorities and escalation.",
      "Show which improvements have worked over time and where controls need further attention.",
    ],
    deliverables: [
      "An agreed review schedule, reporting measures and escalation thresholds.",
      "Management briefings with trends, priority decisions and follow-up on previous commitments.",
      "A live improvement tracker with owners, dates and effectiveness evidence.",
    ],
  },
  continuity: {
    title: "Business Continuity and Emergency Preparedness",
    topic: "Other enquiry",
    standard: "ISO 22301",
    benefits: [
      "Know what must recover first, how long disruption can be tolerated and which dependencies could prevent recovery.",
      "Give response teams clear authority, activation criteria and communications responsibilities.",
      "Discover weaknesses through exercises and test whether selected arrangements support recovery objectives.",
    ],
    deliverables: [
      "A business impact analysis with recovery priorities, timescales and critical dependencies.",
      "Continuity and response plans covering roles, activation, communication and recovery.",
      "An exercise pack with scenario, observations, lessons, action owners and retest priorities.",
    ],
  },
  security: {
    title: "Information Security and ISMS",
    topic: "Other enquiry",
    standard: "ISO/IEC 27001",
    benefits: [
      "Prioritise controls and security spend around the information and services the business depends on.",
      "Explain which controls are needed, how they operate and who accepts the remaining risk.",
      "Give teams a clear incident response route and build evidence for customer assurance or certification preparation.",
    ],
    deliverables: [
      "An ISMS roadmap, information security risk register and treatment plan.",
      "A Statement of Applicability with control rationale, implementation status and exclusions.",
      "An incident response workflow and readiness briefing with evidence gaps, owners and priorities.",
    ],
  },
  hse: {
    title: "Health, Safety & Environment and incident investigation",
    topic: "Other enquiry",
    benefits: [
      "Identify where safeguards fail in practice before the same hazard causes harm again.",
      "Give workers and supervisors a clear route to report, escalate and respond to incidents and near misses.",
      "Make proportionate decisions on site controls and corrective actions using evidence about underlying causes.",
      "Identify lessons that apply to other shifts, contractors, sites or activities and check whether changes worked.",
    ],
    deliverables: [
      "A prioritised HSE improvement plan covering controls, responsibilities and review dates.",
      "An investigation report with a timeline, witness and evidence records, and findings on contributing factors.",
      "An action tracker with owners, dates, verification criteria and checks on whether improvements are working.",
      "A management and workforce briefing on key lessons, wider exposure and decisions requiring follow-up.",
    ],
  },
};

export default function ServiceValue({ service, locale }) {
  const { title, topic, standard, benefits, deliverables } = outcomes[service];
  const enquiry = new URLSearchParams({
    topic,
    message: `I would like to discuss consultancy support for ${title}.`,
  });
  if (standard) enquiry.set("standard", standard);

  return (
    <div className="service-value">
      <div>
        <h4>What this helps you achieve</h4>
        <ul>{benefits.map(benefit => <li key={benefit}>{benefit}</li>)}</ul>
      </div>
      <div className="service-deliverables">
        <h4>What you receive</h4>
        <ul>{deliverables.map(deliverable => <li key={deliverable}>{deliverable}</li>)}</ul>
      </div>
      <a className="button service-enquiry" href={`/${locale}/contact?${enquiry}`}>
        Discuss this service <span aria-hidden="true">→</span>
      </a>
    </div>
  );
}
