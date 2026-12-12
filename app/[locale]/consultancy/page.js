import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import { locales } from "../../../lib/i18n";
import industryStyles from "../industries/page.module.css";
import ServiceCard from "./ServiceCard";
import "./consultancy.css";

export const metadata = {
  title: "ISO Consultancy and Audit Support",
  description: "RPG Excellence provides ISO consultancy, internal and supplier audits, corrective action, business continuity exercises and information security support.",
  alternates: { canonical: "/en/consultancy" },
};

export default async function ConsultancyPage({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return <PageShell locale={locale}>
    <main className="consultancyPage" id="consultancy">

<section className={`${industryStyles.wrap} consultancyHero`}><div><p className="eyebrow">RPG Excellence · Consultancy</p><h1>ISO consultancy and audit support</h1><p className="lead">Hands-on support for engineering, manufacturing, laboratories and technical services. Prepare for an assessment, build your management system or work through findings with your team.</p><div className="actions"><a className="button" href={`/${locale}/contact`}>Discuss your project →</a><a className="textlink" href="#services">Explore services ↓</a></div></div><img src="/images/how-it-works/operations.webp" alt="Engineering team reviewing operational evidence on a workshop floor" /></section>
<section className={`${industryStyles.wrap} urgent`} aria-labelledby="recovery"><div><h2 id="recovery">Facing an audit deadline or a major finding?</h2><p>Bring your audit report, response deadline and actions taken so far. We can help prioritise the response, agree responsibilities and prepare evidence for review.</p><div className="actions"><a className="button" href={`/${locale}/contact`}>Discuss urgent support →</a></div></div><ol><li>Review the finding and agree containment</li><li>Investigate root causes and set actions</li><li>Verify effectiveness and prepare evidence</li></ol></section>
<section className={`${industryStyles.wrap} section`} id="services"><h2>Consultancy services</h2><p>Scope a focused piece of work, a full implementation project or ongoing support.</p><div className="grid"><ServiceCard id="scope-1" title="Gap assessment and readiness" poster={(<div className="service-poster"><img src="/images/how-it-works/laboratory.webp" alt="" loading="lazy" /><p>See where you stand before assessment.</p></div>)} summary={(<p>Identify evidence gaps and leave with a sequenced readiness plan.</p>)}>
<ol><li><strong>Agree scope</strong> Confirm the standards, sites, processes and assessment deadline.</li><li><strong>Review evidence</strong> Interview process owners and sample records, controls and how work is performed.</li><li><strong>Prioritise gaps</strong> Explain the exposure and agree actions, owners and dates.</li><li><strong>Recheck readiness</strong> Review agreed evidence and flag issues that still need attention.</li></ol><p className="output"><strong>You receive</strong> Gap report, prioritised action plan and readiness briefing.</p>
</ServiceCard>
<ServiceCard id="scope-2" title="Internal and supplier audits" poster={(<div className="service-poster"><img src="/insights/internal-audit-effectiveness-cover.webp" alt="" loading="lazy" /><p>Build the programme. Follow the evidence.</p></div>)} summary={(<p>Create, implement and run an audit programme, then verify the response to findings.</p>)}>
<ol><li><strong>Create the programme</strong> Set objectives, audit criteria, site and process coverage, frequency and risk-based priorities.</li><li><strong>Implement the programme</strong> Agree roles, auditor competence and impartiality, scheduling, templates and reporting.</li><li><strong>Conduct audits</strong> Plan the sample, interview teams, observe work and review objective evidence.</li><li><strong>Report and follow up</strong> Document findings, agree owners and dates, and review causes and corrective actions.</li><li><strong>Verify effectiveness</strong> Resample evidence, record the closure decision and feed repeat issues into the next programme review.</li></ol><p className="output"><strong>You receive</strong> Audit programme, individual plans and reports, findings tracker and follow-up evidence.</p>
</ServiceCard>
<ServiceCard id="scope-3" title="Management system implementation" poster={(<div className="service-poster"><img src="/images/how-it-works/operations.webp" alt="" loading="lazy" /><p>Build the system around your operations.</p></div>)} summary={(<p>Put an individual or integrated management system into everyday use.</p>)}>
<ol><li><strong>Design the system</strong> Map processes, interfaces, responsibilities and applicable requirements.</li><li><strong>Build controls</strong> Develop agreed policies, procedures and records with process owners.</li><li><strong>Roll out</strong> Brief teams, pilot controls and resolve issues as people start using them.</li><li><strong>Review performance</strong> Sample implementation evidence and prepare management review inputs.</li></ol><p className="output"><strong>You receive</strong> Implementation roadmap, process map, agreed controls and rollout evidence.</p>
</ServiceCard>
<ServiceCard id="scope-4" title="Risk, governance and compliance" poster={(<div className="service-poster"><img src="/images/health-safety-dashboard-team.webp" alt="" loading="lazy" /><p>Give each risk a clear owner.</p></div>)} summary={(<p>Turn risk assessments and applicable obligations into managed actions.</p>)}>
<ol><li><strong>Set the scope</strong> Identify the activities, obligations and decision-makers to include.</li><li><strong>Assess risk</strong> Facilitate assessments and review existing controls with the people doing the work.</li><li><strong>Assign treatment</strong> Agree control improvements, owners and review dates.</li><li><strong>Monitor controls</strong> Define what evidence and measures management will review.</li></ol><p className="output"><strong>You receive</strong> Risk and obligations registers, treatment plan and reporting approach.</p>
</ServiceCard>
<ServiceCard id="scope-5" title="Post-audit recovery and CAPA" poster={(<div className="service-poster"><img src="/images/partners/consultancy.png" alt="" loading="lazy" /><p>Find the cause. Verify the fix.</p></div>)} summary={(<p>Work through external or internal findings with clear ownership and evidence.</p>)}>
<ol><li><strong>Triage and contain</strong> Review the finding, response deadline and immediate exposure.</li><li><strong>Investigate causes</strong> Test possible causes against records, observations and interviews.</li><li><strong>Implement actions</strong> Agree ownership, milestones and evidence needed for the response.</li><li><strong>Verify and prepare the response</strong> Check effectiveness and assemble evidence for the relevant reviewer.</li></ol><p className="output"><strong>You receive</strong> Recovery plan, root cause record and corrective action evidence pack.</p>
</ServiceCard>
<ServiceCard id="scope-6" title="Ongoing assurance and improvement" poster={(<div className="service-poster"><img src="/images/about/rpg-assurance-team-1280.png" alt="" loading="lazy" /><p>Keep actions and performance in view.</p></div>)} summary={(<p>Give management a regular view of what needs attention and what has improved.</p>)}>
<ol><li><strong>Agree the review cycle</strong> Set a cadence around risks, audit commitments and management priorities.</li><li><strong>Review evidence</strong> Track findings, actions, recurring issues and agreed performance measures.</li><li><strong>Support management review</strong> Summarise trends, decisions, resource needs and escalation points.</li><li><strong>Follow through</strong> Check action progress and adjust priorities as evidence changes.</li></ol><p className="output"><strong>You receive</strong> Review schedule, management briefing and improvement action tracker.</p>
</ServiceCard><ServiceCard id="scope-7" title="Business Continuity and Emergency Preparedness" poster={(<div className="service-poster"><img src="/images/bcp-command-centre.png" alt="" loading="lazy" /><p>Prepare for disruption. Test your recovery.</p></div>)} summary={(<p>Build an ISO 22301-aligned continuity programme, prepare your teams to respond and test whether critical activities can recover within agreed timescales.</p>)}>
<ol>
<li><strong>Scope the programme.</strong> Profile sites, agree roles and deputies, and assess credible disruption scenarios.</li>
<li><strong>Set recovery priorities.</strong> Use a business impact analysis to identify critical activities, recovery times and dependencies such as suppliers, IT and facilities.</li>
<li><strong>Prepare plans and response teams.</strong> Agree continuity strategies, activation triggers, escalation, communications and recovery actions.</li>
<li><strong>Exercise and test.</strong> Run tabletop scenarios or practical drills, and test selected recovery arrangements against agreed objectives.</li>
<li><strong>Review and improve.</strong> Debrief, assign and track actions, update plans and retest where needed.</li>
</ol>
<p className="output"><strong>You receive</strong> Business impact analysis, continuity and response plans, exercise records and an improvement tracker.</p>
<a className="textlink" href={`/${locale}/business-continuity`}>Explore the Business Continuity Hub →</a>
</ServiceCard>
<ServiceCard id="scope-8" title="Information Security and ISMS" poster={(<div className="service-poster"><img src="/images/isms-hub-command-centre.png" alt="" loading="lazy" /><p>Know your risks. Show how you manage them.</p></div>)} summary={(<p>Build or improve your information security management system and prepare for an ISO/IEC 27001 assessment.</p>)}>
<ol>
<li><strong>Scope and assess.</strong> Define boundaries, responsibilities and requirements, then identify gaps in the current ISMS.</li>
<li><strong>Assess and treat risks.</strong> Agree criteria, owners, treatment actions and residual risk decisions.</li>
<li><strong>Build the Statement of Applicability.</strong> Document necessary controls, reasons for inclusion, implementation status and justification for Annex A exclusions.</li>
<li><strong>Prepare for incidents.</strong> Agree reporting, triage, escalation and post-incident review, then walk through a realistic scenario.</li>
<li><strong>Review and prepare.</strong> Use management reporting, internal audit and evidence checks to track actions and assess readiness.</li>
</ol>
<p className="output"><strong>You receive</strong> ISMS roadmap, risk register and treatment plan, SoA, incident workflow and an executive readiness briefing.</p>
<a className="textlink" href={`/${locale}/information-security`}>Explore the Information Security Hub →</a>
</ServiceCard>
</div></section>
<section className={`${industryStyles.wrap} section`}><h2>Standards we can scope with you</h2><div className="standards"><span>ISO 9001 · Quality</span><span>ISO 14001 · Environment</span><span>ISO 45001 · Health and safety</span><span>ISO/IEC 17025 · Laboratories</span><span>ISO 22301 · Business continuity</span><span>ISO/IEC 27001 · Information security</span></div></section>
<section className={`${industryStyles.wrap} close`}><h2>Tell us what you need to deliver</h2><p>Share your sector, sites, standards and deadline. We’ll discuss the scope, how we can work with your team and what you’ll receive in the proposal.</p><div className="actions"><a className="button" href={`/${locale}/contact`}>Request a consultancy proposal →</a><a className="textlink" href={`/${locale}/industries`}>Explore your industry →</a><a className="textlink" href={`/${locale}/about`}>Meet RPG Excellence →</a></div></section>

    </main>
  </PageShell>;
}
