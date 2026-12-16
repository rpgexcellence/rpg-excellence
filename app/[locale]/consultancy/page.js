import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import { locales } from "../../../lib/i18n";
import ServiceCard from "./ServiceCard";
import ServiceValue from "./ServiceValue";
import "./consultancy.css";

export const metadata = {
  title: "ISO Consultancy and Audit Support",
  description: "RPG Excellence supports ISO implementation, internal and supplier audits, health, safety and environmental management, incident investigation, business continuity and information security.",
  alternates: { canonical: "/en/consultancy" },
};

export default async function ConsultancyPage({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return <PageShell locale={locale}>
    <main className="consultancyPage" id="consultancy">

<section className="consultancyWrap consultancyHero"><div><p className="eyebrow">RPG Excellence · Consultancy</p><h1>ISO consultancy and audit support</h1><p className="lead">Hands-on support for engineering, manufacturing, laboratories and technical services. Prepare for an assessment, build your management system, improve workplace controls or investigate incidents with your team.</p><div className="actions"><a className="button" href={`/${locale}/contact`}>Discuss your project →</a><a className="textlink" href="#services">Explore services ↓</a></div></div><img src="/images/how-it-works/operations.webp" alt="Engineering team reviewing operational evidence on a workshop floor" /></section>
<section className="consultancyWrap urgent" aria-labelledby="recovery"><div><h2 id="recovery">Facing an audit deadline or a major finding?</h2><p>Bring your audit report, response deadline and actions taken so far. We can help prioritise the response, agree responsibilities and prepare evidence for review.</p><div className="actions"><a className="button" href={`/${locale}/contact`}>Discuss urgent support →</a></div></div><ol><li>Review the finding and agree containment</li><li>Investigate root causes and set actions</li><li>Verify effectiveness and prepare evidence</li></ol></section>
<section className="consultancyWrap section" id="services" aria-labelledby="consultancy-services">
  <div className="services-heading">
    <h2 id="consultancy-services">Consultancy services</h2>
    <p>Explore the business benefits, what you receive and how each service is delivered.</p>
  </div>
  <div className="grid"><ServiceCard id="scope-1" title="Gap assessment and readiness" poster={(<div className="service-poster"><img src="/images/how-it-works/laboratory.webp" alt="" loading="lazy" /><p>See where you stand before assessment.</p></div>)} summary={(<p>Know what could delay your assessment, what needs attention first and where to focus your resources.</p>)}>
<ServiceValue service="readiness" locale={locale} />
<details className="service-method">
  <summary>How we work</summary>
  <ol><li><strong>Agree scope</strong> Confirm the standards, sites, processes and assessment deadline.</li><li><strong>Review evidence</strong> Interview process owners and sample records, controls and how work is performed.</li><li><strong>Prioritise gaps</strong> Explain the exposure and agree actions, owners and dates.</li><li><strong>Recheck readiness</strong> Review agreed evidence and flag issues that still need attention.</li></ol>
</details>
</ServiceCard>
<ServiceCard id="scope-2" title="Internal and supplier audits" poster={(<div className="service-poster"><img src="/insights/internal-audit-effectiveness-cover.webp" alt="" loading="lazy" /><p>Build the programme. Follow the evidence.</p></div>)} summary={(<p>Focus assurance on the processes and suppliers that could disrupt delivery, and verify that findings are resolved.</p>)}>
<ServiceValue service="audits" locale={locale} />
<details className="service-method">
  <summary>How we work</summary>
  <ol><li><strong>Create the programme</strong> Set objectives, audit criteria, site and process coverage, frequency and risk-based priorities.</li><li><strong>Implement the programme</strong> Agree roles, auditor competence and impartiality, scheduling, templates and reporting.</li><li><strong>Conduct audits</strong> Plan the sample, interview teams, observe work and review objective evidence.</li><li><strong>Report and follow up</strong> Document findings, agree owners and dates, and review causes and corrective actions.</li><li><strong>Verify effectiveness</strong> Resample evidence, record the closure decision and feed repeat issues into the next programme review.</li></ol>
</details>
</ServiceCard>
<ServiceCard id="scope-3" title="Management system implementation" poster={(<div className="service-poster"><img src="/images/how-it-works/operations.webp" alt="" loading="lazy" /><p>Build the system around your operations.</p></div>)} summary={(<p>Clarify responsibilities and put usable controls in place, with a roadmap your team can own.</p>)}>
<ServiceValue service="implementation" locale={locale} />
<details className="service-method">
  <summary>How we work</summary>
  <ol><li><strong>Design the system</strong> Map processes, interfaces, responsibilities and applicable requirements.</li><li><strong>Build controls</strong> Develop agreed policies, procedures and records with process owners.</li><li><strong>Roll out</strong> Brief teams, pilot controls and resolve issues as people start using them.</li><li><strong>Review performance</strong> Sample implementation evidence and prepare management review inputs.</li></ol>
</details>
</ServiceCard>
<ServiceCard id="scope-4" title="Risk, governance and compliance" poster={(<div className="service-poster"><img src="/images/health-safety-dashboard-team.webp" alt="" loading="lazy" /><p>Give each risk a clear owner.</p></div>)} summary={(<p>See which risks need action or investment, who owns them and when to escalate.</p>)}>
<ServiceValue service="risk" locale={locale} />
<details className="service-method">
  <summary>How we work</summary>
  <ol><li><strong>Set the scope</strong> Identify the activities, obligations and decision-makers to include.</li><li><strong>Assess risk</strong> Facilitate assessments and review existing controls with the people doing the work.</li><li><strong>Assign treatment</strong> Agree control improvements, owners and review dates.</li><li><strong>Monitor controls</strong> Define what evidence and measures management will review.</li></ol>
</details>
</ServiceCard>
<ServiceCard id="scope-5" title="Post-audit recovery and CAPA" poster={(<div className="service-poster"><img src="/images/partners/consultancy.png" alt="" loading="lazy" /><p>Find the cause. Verify the fix.</p></div>)} summary={(<p>Meet response deadlines with an evidence-led recovery plan and corrective actions you can defend.</p>)}>
<ServiceValue service="recovery" locale={locale} />
<details className="service-method">
  <summary>How we work</summary>
  <ol><li><strong>Triage and contain</strong> Review the finding, response deadline and immediate exposure.</li><li><strong>Investigate causes</strong> Test possible causes against records, observations and interviews.</li><li><strong>Implement actions</strong> Agree ownership, milestones and evidence needed for the response.</li><li><strong>Verify and prepare the response</strong> Check effectiveness and assemble evidence for the relevant reviewer.</li></ol>
</details>
</ServiceCard>
<ServiceCard id="scope-6" title="Ongoing assurance and improvement" poster={(<div className="service-poster"><img src="/images/about/rpg-assurance-team-1280.png" alt="" loading="lazy" /><p>Keep actions and performance in view.</p></div>)} summary={(<p>Give leadership a recurring view of deteriorating controls, overdue actions and improvements that have worked.</p>)}>
<ServiceValue service="assurance" locale={locale} />
<details className="service-method">
  <summary>How we work</summary>
  <ol><li><strong>Agree the review cycle</strong> Set a cadence around risks, audit commitments and management priorities.</li><li><strong>Review evidence</strong> Track findings, actions, recurring issues and agreed performance measures.</li><li><strong>Support management review</strong> Summarise trends, decisions, resource needs and escalation points.</li><li><strong>Follow through</strong> Check action progress and adjust priorities as evidence changes.</li></ol>
</details>
</ServiceCard><ServiceCard id="scope-7" title="Business Continuity and Emergency Preparedness" poster={(<div className="service-poster"><img src="/images/bcp-command-centre.png" alt="" loading="lazy" /><p>Prepare for disruption. Test your recovery.</p></div>)} summary={(<p>Find out what must recover first, who takes charge and whether your plans work under pressure.</p>)}>
<ServiceValue service="continuity" locale={locale} />
<details className="service-method">
  <summary>How we work</summary>
  <ol>
<li><strong>Scope the programme.</strong> Profile sites, agree roles and deputies, and assess credible disruption scenarios.</li>
<li><strong>Set recovery priorities.</strong> Use a business impact analysis to identify critical activities, recovery times and dependencies such as suppliers, IT and facilities.</li>
<li><strong>Prepare plans and response teams.</strong> Agree continuity strategies, activation triggers, escalation, communications and recovery actions.</li>
<li><strong>Exercise and test.</strong> Run tabletop scenarios or practical drills, and test selected recovery arrangements against agreed objectives.</li>
<li><strong>Review and improve.</strong> Debrief, assign and track actions, update plans and retest where needed.</li>
</ol>
</details>
<a className="textlink" href={`/${locale}/business-continuity`}>Explore the Business Continuity Hub →</a>
</ServiceCard>
<ServiceCard id="scope-8" title="Information Security and ISMS" poster={(<div className="service-poster"><img src="/images/isms-hub-command-centre.png" alt="" loading="lazy" /><p>Know your risks. Show how you manage them.</p></div>)} summary={(<p>Turn security risks into defensible control decisions, an incident response route and evidence for assessment.</p>)}>
<ServiceValue service="security" locale={locale} />
<details className="service-method">
  <summary>How we work</summary>
  <ol>
<li><strong>Scope and assess.</strong> Define boundaries, responsibilities and requirements, then identify gaps in the current ISMS.</li>
<li><strong>Assess and treat risks.</strong> Agree criteria, owners, treatment actions and residual risk decisions.</li>
<li><strong>Build the Statement of Applicability.</strong> Document necessary controls, reasons for inclusion, implementation status and justification for Annex A exclusions.</li>
<li><strong>Prepare for incidents.</strong> Agree reporting, triage, escalation and post-incident review, then walk through a realistic scenario.</li>
<li><strong>Review and prepare.</strong> Use management reporting, internal audit and evidence checks to track actions and assess readiness.</li>
</ol>
</details>
<a className="textlink" href={`/${locale}/information-security`}>Explore the Information Security Hub →</a>
</ServiceCard>
<ServiceCard
  id="scope-9"
  title="Health, Safety & Environment (HSE)"
  poster={(
    <div className="service-poster">
      <img src="/hs-journey/identify.png" alt="" loading="lazy" />
      <p>Control workplace risks. Investigate incidents.</p>
    </div>
  )}
  summary={(
    <p>Strengthen HSE controls and investigate accidents, near misses and environmental incidents through to verified action.</p>
  )}
>
  <ServiceValue service="hse" locale={locale} />
<details className="service-method">
  <summary>How we work</summary>
  <ol>
    <li><strong>Review workplace controls.</strong> Assess risks and environmental aspects, consult workers and review inspections, permits to work and management of change.</li>
    <li><strong>Set up reporting and escalation.</strong> Agree reporting routes, immediate response, accountabilities and how applicable notification decisions will be recorded.</li>
    <li><strong>Investigate incidents and near misses.</strong> Establish what happened, preserve evidence, interview witnesses and test causes, including human and organisational factors.</li>
    <li><strong>Implement and verify actions.</strong> Assign owners and dates, check effectiveness in the workplace and share lessons with other teams and sites.</li>
  </ol>
</details>
  <div className="service-links">
    <a className="textlink" href={`/${locale}/hs-hub`}>Explore the Health &amp; Safety Hub →</a>
    <a className="textlink" href={`/${locale}/how-it-works/incidents-and-near-misses`}>See incident and near-miss reporting →</a>
    <a className="textlink" href={`/${locale}/capa-8d`}>Explore the CAPA-8D Hub →</a>
  </div>
</ServiceCard>
</div></section>
<section className="consultancyWrap section"><h2>Standards we can scope with you</h2><div className="standards"><span>ISO 9001 · Quality</span><span>ISO 14001 · Environment</span><span>ISO 45001 · Health and safety</span><span>ISO/IEC 17025 · Laboratories</span><span>ISO 22301 · Business continuity</span><span>ISO/IEC 27001 · Information security</span></div></section>
<section className="consultancyWrap close"><h2>Tell us what you need to deliver</h2><p>Share your sector, sites, standards and deadline. We’ll discuss the scope, how we can work with your team and what you’ll receive in the proposal.</p><div className="actions"><a className="button" href={`/${locale}/contact`}>Request a consultancy proposal →</a><a className="textlink" href={`/${locale}/industries`}>Explore your industry →</a><a className="textlink" href={`/${locale}/about`}>Meet RPG Excellence →</a></div></section>

    </main>
  </PageShell>;
}
