const sae =
  "https://saemobilus.sae.org/standards/as9100d-quality-management-systems-requirements-aviation-space-defense-organizations";
const iaqg =
  "https://iaqg.org/standard/9100-qms-requirements-for-aviation-space-and-defense-organizations/";
const scmh =
  "https://scmh.iaqg.org/standard/9100-qms-requirements-for-aviation-space-and-defense-organizations/";

const support =
  "Use the RPG Internal Audit Hub to document the audit trail and CAPA-8D to track containment, causes, corrective actions and effectiveness evidence.";

const clauses = {
  4: {
    title: "Context of the organisation",
    intent: "Define the QMS scope and how its processes interact.",
    requirements: [
      "4.1–4.2 · Business context, interested parties and relevant requirements",
      "4.3 · Scope and justification for requirements deemed inapplicable",
      "4.4 · Process interactions, ownership, controls and access to relevant QMS information",
    ],
    application: "Map the products, services, sites and activities covered. Trace outsourced processes and design responsibilities through contracts and process interfaces. Confirm whether any proposed non-applicability affects conformity or customer satisfaction.",
    evidence: "Scope statement, process map, responsibility matrix, contract requirements and documented rationale for non-applicability.",
    questions: [
      "Who controls the design, and who approves a design change?",
      "How does a process performed at an external site remain under QMS control?",
    ],
    failures: "Scope wording that overlooks activities affecting conformity or leaves responsibility for outsourced processes unclear.",
    output: "A defensible scope and a process map with accountable owners and defined interfaces.",
    focus: "Sample one customer order that crosses an organisational or supplier boundary.",
  },
  5: {
    title: "Leadership",
    intent: "Make management accountable for QMS performance and customer commitments.",
    requirements: [
      "5.1 · Leadership, customer focus and action on missed conformity or delivery commitments",
      "5.2 · Quality policy that supports the organisation's direction and objectives",
      "5.3 · Defined authorities and a management representative with access to top management",
    ],
    application: "Review quality and on-time delivery together. Clarify who can stop release, escalate a product-safety concern and allocate resources when performance falls.",
    evidence: "Quality policy, role mandates, escalation records, leadership decisions and recovery plans.",
    questions: [
      "Which decision did leadership take when delivery and conformity were both at risk?",
      "How can the management representative escalate a quality issue to top management?",
    ],
    failures: "Quality commitments with unclear authority or recurring delivery misses without a recovery decision.",
    output: "Clear authority and visible leadership decisions on product conformity and delivery.",
    focus: "Test whether the escalation route works when schedule pressure is high.",
  },
  6: {
    title: "Planning",
    intent: "Turn risks, opportunities, objectives and QMS changes into managed actions.",
    requirements: [
      "6.1 · Actions on QMS risks and opportunities and evaluation of their effectiveness",
      "6.2 · Measurable quality objectives with responsibilities, resources and evaluation",
      "6.3 · Planned QMS changes with consideration of consequences, resources and accountability",
    ],
    application: "Link objectives such as delivery reliability and defect reduction to owners and measures. Review the effects of changing a site, supplier or process and use clause 8.1.1 to manage the associated operational risks.",
    evidence: "Risk and opportunity decisions, objectives, improvement plans, QMS change reviews and effectiveness results.",
    questions: [
      "What action did a missed quality objective trigger, and how was it evaluated?",
      "Which interfaces and resources were checked before a process transfer?",
    ],
    failures: "Objectives without a plan, and change approvals that omit the people, equipment or interfaces needed for implementation.",
    output: "Measurable objectives, risk actions and controlled changes with clear ownership.",
    focus: "Follow one objective to its latest performance decision and one change to its operational controls.",
  },
  7: {
    title: "Support",
    intent: "Provide competent people, capable equipment and controlled information.",
    requirements: [
      "7.1 · Resources, work environment, monitoring and measurement equipment, and organisational knowledge",
      "7.2–7.4 · Competence, awareness and communication, including product safety and ethical behaviour",
      "7.5 · Controlled documented information, including relevant external documents",
    ],
    application: "Verify task competence at the point of work, make the correct drawings and instructions available, and assess the impact on earlier results when measuring equipment is found unsuitable.",
    evidence: "Observed competence, authorisations, equipment records, calibration status, impact reviews and point-of-use revision checks.",
    questions: [
      "Can an operator explain how to report a product-safety concern?",
      "Which accepted outputs could be affected by a gauge found out of tolerance?",
    ],
    failures: "Obsolete work instructions, unsupported task authorisation or a calibration failure without an impact assessment.",
    output: "People, equipment and information that can be shown to support conforming work.",
    focus: "Connect one operator, one instrument and one controlled instruction to a released product.",
  },
  8: {
    title: "Operation",
    intent: "Control customer requirements, suppliers, production and release across the product lifecycle.",
    requirements: [
      "8.1 · Operational controls, including work transfer and controls for applicable special requirements, critical items and key characteristics",
      "8.1.1–8.1.4 · Operational risk, configuration, product safety and counterfeit-part prevention",
      "8.2–8.3 · Customer requirements, contract review and applicable design and development controls",
      "8.4 · External-provider approval, monitoring, requirements flow-down and verification",
      "8.5.1.1–8.5.1.3 · Equipment, tools and software, special-process validation, and production process verification",
      "8.5.2–8.5.6 · Identification and traceability, property, preservation, post-delivery activity and changes",
      "8.6–8.7 · Authorised release, nonconforming outputs, disposition and applicable notifications",
    ],
    application: "Trace a product from order review and the approved design revision through purchasing, processing, inspection and release. Verify production processes on a representative item from the first run of a new part or assembly, and repeat verification when changes invalidate the original results. Establish any AS9102 obligations from applicable flowed-down, contractual or internal requirements.",
    evidence: "Contract review, approved baseline, job records, supplier approvals and orders, special-process validation, production verification, acceptance results, release authority and disposition records.",
    questions: [
      "Can you demonstrate that the as-built configuration matches the approved requirements?",
      "Which changes could invalidate the earlier production process verification?",
      "How do you identify and contain a suspect lot, including any units already shipped?",
    ],
    failures: "Wrong-revision work instructions, missing supplier flow-down, unapproved process changes or release with incomplete acceptance evidence.",
    output: "A traceable product history that supports conformity, release and timely response to escapes.",
    focus: "Select a recently changed part and compare the approved baseline with the records for one shipped lot.",
  },
  9: {
    title: "Performance evaluation",
    intent: "Use performance, audit results and management review to judge QMS effectiveness.",
    requirements: [
      "9.1 · Monitoring and evaluation, including customer satisfaction, conformity and delivery performance",
      "9.2 · Internal audit coverage driven by process importance, change and previous results",
      "9.3 · Management review of QMS performance, including on-time delivery, with decisions and follow-up",
    ],
    application: "Triangulate customer scorecards, supplier performance and internal process data. Audit selected transactions across functions and use the results to drive decisions on controls and resources.",
    evidence: "Process measures, customer scorecards, audit evidence, corrective actions, management review decisions and follow-up.",
    questions: [
      "Do internal delivery measures reconcile with the customer's scorecard?",
      "Which recent trend changed an audit priority or a resource decision?",
    ],
    failures: "Audit schedules that miss changed processes and management reviews that record poor performance without decisions.",
    output: "Evidence-backed decisions on QMS performance and improvement priorities.",
    focus: "Trace an adverse trend from the source data through review, action and follow-up.",
  },
  10: {
    title: "Improvement",
    intent: "Contain failures, address their causes and verify sustained improvement.",
    requirements: [
      "10.1 · Improvement opportunities that support conformity and customer satisfaction",
      "10.2 · Response to nonconformity, cause and extent analysis, human factors where relevant, and effectiveness review",
      "10.3 · Continual improvement with evaluation of the results",
    ],
    application: "Identify affected product and stop unintended release. Consider where the same failure could exist, including supplier processes, and evaluate workload, instructions, tools and supervision where relevant. Agree when and how effectiveness will be checked.",
    evidence: "Containment and notification records, verified causes, supplier actions, changes to controls and follow-up samples.",
    questions: [
      "What evidence establishes the extent of the failure and the underlying cause?",
      "Which later lots or process checks demonstrate that corrective action worked?",
    ],
    failures: "Closing on retraining alone or omitting affected stock, previous shipments and similar processes from the review.",
    output: "Verified corrective action and evidence that changes reduced the likelihood of recurrence.",
    focus: "Follow a repeat defect from initial containment through the post-implementation evidence.",
  },
};

const enhancedGuide = {
  label: "AEROSPACE QUALITY AT A GLANCE",
  baseline:
    "AS9100D uses ISO 9001:2015 as its quality management baseline and adds requirements for aviation, space and defense. Confirm the applicable regional edition, customer obligations and certification scope before setting audit criteria.",
  facts: [
    { label: "Structure", value: "Clauses 4–10", points: ["ISO 9001:2015 foundation", "Aerospace requirements across the QMS", "Operational controls concentrated in clause 8"] },
    { label: "Approach", value: "Operational risk", points: ["Assign risk ownership and acceptance criteria", "Control configuration across changes", "Apply product-safety and counterfeit-prevention controls"] },
    { label: "Use", value: "Aerospace supply chain", points: ["Review customer and applicable regulatory obligations", "Flow down relevant requirements", "Verify outsourced processes and purchased outputs"] },
    { label: "Assurance", value: "Certification readiness", points: ["Define the scope and applicable requirements", "Follow objective evidence from order to release", "Verify certification scope via OASIS"] },
  ],
  milestones: [
    ["Published baseline", "AS9100D · September 2016", "Use the licensed revision specified for the engagement. EN 9100:2018 is the European publication of the same IAQG 9100 revision."],
    ["Scope", "Define activities and interfaces", "Identify products, services, sites, design responsibility and externally provided processes affecting conformity."],
    ["Obligations", "Review contracts and regulations", "Translate applicable requirements into purchasing, production, inspection, release and notification controls."],
    ["Certification", "Confirm the scheme and scope", "Agree the applicable criteria with your certification body and use OASIS to verify published certification information."],
  ],
  themes: [
    {
      title: "Operational risk and work transfer",
      change: "A transfer can alter process capability, delivery or product conformity even where the drawing stays the same.",
      decision: "Assign risk owners and approve verification and release criteria before moving the work.",
      evidence: "Transfer plan, risk actions, acceptance evidence and early production results.",
      challenge: "What evidence supported approval of the first output from the new source?",
    },
    {
      title: "Configuration management",
      change: "A conforming part depends on knowing which revision and approved changes apply to that individual order.",
      decision: "Define who approves the baseline and how changes reach purchasing, production, inspection and release.",
      evidence: "Approved drawings, revision history, change effectivity and as-built records.",
      challenge: "Can you show which revision and concessions applied to this serial number?",
    },
    {
      title: "Product safety and escalation",
      change: "A safety concern can appear in production, at a supplier or after delivery.",
      decision: "Define reporting, escalation and release authorities for safety concerns.",
      evidence: "Safety risk decisions, critical-item controls, training and event records.",
      challenge: "Who assesses the impact on earlier deliveries when a product-safety concern is raised?",
    },
    {
      title: "Supplier control and counterfeit prevention",
      change: "Customer obligations and provenance can be lost when requirements pass through multiple suppliers.",
      decision: "Set approval limits, approved sourcing rules and proportionate verification for critical purchases.",
      evidence: "Purchase orders, approval scope, origin records, verification results and quarantine decisions.",
      challenge: "Show how the original customer requirement reached the supplier and how compliance was checked.",
    },
    {
      title: "Production verification and release",
      change: "Changes to tooling, site or manufacturing methods can invalidate previous verification results.",
      decision: "Define verification triggers, special-process controls and who can authorise release.",
      evidence: "Representative item results, process approvals, inspection records and release sign-off.",
      challenge: "What proves the process could produce conforming output after the change?",
    },
    {
      title: "Containment and corrective action",
      change: "An escape can affect work in progress, inventory, supplier stock and shipped units.",
      decision: "Set containment, notification and follow-up authorities and agree how effectiveness will be measured.",
      evidence: "Affected-unit list, disposition approvals, communications, cause analysis and subsequent evidence.",
      challenge: "What supports the extent decision, and what proves the cause was addressed?",
    },
  ],
  boardQuestions: [
    "Does our scope reflect the work, locations and responsibilities we can demonstrate?",
    "Which operational risks require a decision before the next work transfer or release?",
    "Can we reconstruct the approved and as-built configuration of a delivered unit?",
    "How do we verify critical obligations reached external providers and were met?",
    "Are product-safety concerns and suspect parts escalated and contained promptly?",
    "Which changes have triggered production process verification, and what did it show?",
    "Can we identify the full extent of an escape and act on affected deliveries?",
    "Which recurring quality or delivery issue needs resources, and how will we verify improvement?",
  ],
  trailIntro:
    "Choose a live order, a recent change or a product escape. Check system records against what people do at the point of work, then corroborate the decisions with evidence.",
  trails: [
    ["Customer order to released unit", "Follow contract review, revision status, order flow-down, route card, inspection, traceability and release approval."],
    ["Work transfer to verified production", "Review impact and risk, new source capability, production verification, acceptance and early monitoring."],
    ["Supplier lot to provenance", "Trace source approval, purchase requirements, material identity, incoming verification and affected assemblies."],
    ["Escape to verified action", "Check containment, shipped-unit impact, notifications, decision authority, causes and effectiveness evidence."],
  ],
  clauses,
  support,
};

const guide = {
  code: "AS9100D",
  title: "Quality Management Systems - Requirements for Aviation, Space, and Defense Organizations",
  accent: "blue",
  summary:
    "Build an aerospace quality management system that controls product safety, configuration, operational risk and supplier performance from contract review to release.",
  educationalNote:
    "This independent guide supports practical understanding and certification preparation. Use the licensed standard, applicable customer and regulatory obligations, and the certification scheme criteria for formal assessment.",
  overviewTitle: "What this aerospace quality standard is designed to achieve",
  purpose:
    "AS9100D builds on ISO 9001:2015 with sector-specific controls for organisations that supply aviation, space and defense products and services.",
  overviewNote:
    "A practical test is whether you can trace a delivered item to its approved configuration, material and supplier records, inspection results and authorised release.",
  supportNote: support,
  heroLinks: [
    {
      label: "CLAUSE-BY-CLAUSE GUIDANCE",
      title: "Explore AS9100D clauses 4–10",
      description: "Review practical controls, evidence to sample and questions to ask during an internal audit.",
      href: "#clauses",
      linkLabel: "View the clauses →",
    },
    {
      label: "RPG EXCELLENCE AEROSPACE ASSURANCE",
      title: "Explore the Aerospace Assurance Hub pilot",
      description: "See the pilot workflows for aerospace audits, supplier approvals, staff authorisations and occurrence reporting.",
      href: "/as9100-hub",
      linkLabel: "Explore the Hub →",
    },
  ],
  clauses: Object.entries(clauses).map(([number, { title, intent }]) => ({
    number,
    title,
    focus: intent,
  })),
  enhancedGuide,
  supplementarySections: [
    {
      label: "WORKED EXAMPLE",
      title: "Verify a process after a supplier transfer",
      description:
        "A fictional manufacturer moves machining of a bracket to a new supplier. The drawing revision is unchanged, but the manufacturing source, fixture and inspection setup are different.",
      cards: [
        { label: "Before transfer", title: "Agree conditions for acceptance", text: "Check customer approval or notice obligations, update the purchase order and define the measurements and records needed for a controlled release." },
        { label: "First run", title: "Verify the new production process", text: "Use a representative bracket to check capability against the approved definition. Verify the supplier's records, material provenance and relevant inspection results." },
        { label: "Containment", title: "Hold the affected lot", text: "The initial inspection record omits a required result. Hold the affected lot, verify the extent and resolve the evidence gap through authorised inspection and disposition before release." },
        { label: "Follow-up", title: "Confirm the change worked", text: "Review subsequent lots against the agreed checks and record who made the final decision on continued supplier approval." },
      ],
    },
    {
      label: "OFFICIAL REFERENCES",
      title: "Confirm the applicable requirements",
      description: "Use the licensed standard for assessment criteria. The IAQG resources support interpretation, implementation and scheme preparation.",
      cards: [
        { label: "SAE International", title: "AS9100 Revision D", text: "Check the published title, revision and scope and obtain the licensed standard.", href: sae, linkLabel: "View the SAE standard ↗" },
        { label: "IAQG", title: "9100-series clarifications", text: "Check the IAQG interpretation and clarification resources for the 9100:2016 series.", href: iaqg, linkLabel: "View IAQG clarifications ↗" },
        { label: "IAQG Supply Chain Management Handbook", title: "Guidance for implementation and audit", text: "Find the 9100 FAQs, auditor guidance and supporting materials.", href: scmh, linkLabel: "View 9100 guidance ↗" },
        { label: "IAQG certification scheme", title: "OASIS certification information", text: "Use the Online Aerospace Supplier Information System to check supplier certification information.", href: "https://iaqg.org/tools/oasis/", linkLabel: "View OASIS information ↗" },
      ],
    },
  ],
};

export default guide;
