import { publicationPrice } from "../../../lib/quality-performance-publication";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import { locales } from "../../../lib/i18n";
import NewsletterSignup from "../../../components/NewsletterSignup";

export const metadata = {
  title: "RPG Insights",
  description:
    "Practical ISO guidance, standards updates, RPG Intelligence releases and business assurance insights from RPG Excellence.",
  alternates: { canonical: "/en/insights" },
};

export default async function InsightsPage({ params }) {
  const { locale } = await params;

  if (!locales.includes(locale)) {
    notFound();
  }

  const issues = [
    {
      number: "036",
      title: "One decision. Three conversations.",
      description: "Three new RPG Excellence training programmes for leaders, internal auditors and workplace HSE inspectors. Flip the posters for practical learning outcomes and access.",
      href: "scenario-training-launch",
    },
    {
      number: "035",
      title: "Your Asset Information Where the Work Happens",
      description: "The RPG Excellence Asset Management upgrade brings authorised asset ownership, maintenance, calibration, evidence and linked records to your phone through individual QR labels. Includes two briefing posters.",
      href: "asset-management-at-the-point-of-work",
    },
    {
      number: "034",
      title: "Can you prove quality is powering performance?",
      description: `World Quality Week 2026: connect quality activity to customer outcomes, reliable measures and credible business value. Includes a downloadable poster and the ${publicationPrice} Decoding Quality Performance companion guide.`,
      href: "quality-powering-performance",
    },
    {
      number: "033",
      title: "Quality culture: what happens when someone raises a concern?",
      description: "Practical quality-culture controls, deliverables and leadership responses, informed by ISO 10010:2022 and ISO 9001:2026. Includes a downloadable poster.",
      href: "quality-culture-speaking-up",
    },
    {
      number: "032",
      title: "ISO 9001:2026: From Quality Evidence to Management Decisions",
      description: "The seven-part Technical Insight series is now a reviewed 53-page PDF with seven chapter covers and 21 supporting posters. £9.99 one-off purchase.",
      href: "iso-9001-2026-technical-insights-publication",
    },
    {
      number: "031",
      title: "Scan. Check. Report. Safety at the Point of Work",
      description: "Zone-linked mobile access to workplace safety information and accident, incident and near-miss reporting, with optional photo evidence and contact details.",
      href: "scan-check-report-workplace-safety",
    },
    {
      number: "030",
      title: "Decoding ISO/IEC 17025:2017: From Requirements to Reliable Laboratory Results",
      description: "Introducing the RPG Excellence 52-page technical guide, with worked laboratory examples, risk controls, audit evidence, templates and posters.",
      href: "decoding-iso-17025-2017-publication",
    },
    {
      number: "029",
      title: "When the Audit Is Almost Finished—and the Connection Drops",
      description:
        "How controlled mobile fieldwork drafts help auditors protect work in progress during temporary loss of site connectivity.",
      href: "offline-audit-fieldwork",
    },
    {
      number: "028",
      title: "Enterprise Integration: Connected Assurance Without Losing Control",
      description: "How governed API access connects assurance records while preserving organisational boundaries, least privilege and traceability.",
      href: "enterprise-integration-controlled-access",
    },
    {
      number: "027",
      title: "Beyond the Asset Register: Ownership, Maintenance and Evidence",
      description: "How connected ownership, controlled information, PPM, supplier delivery, maintenance evidence and Management of Change turn an asset list into operational assurance.",
      href: "beyond-the-asset-register",
    },
    { number: "026", title: "Decoding ISO 14001:2026: A Practical Reference and Pocket Guide", description: "New RPG Excellence digital publication: clause-by-clause guidance, four practical cases and seven field guides.", href: "../publications/decoding-iso-14001-2026" },
    {
      "number": "025",
      "title": "ISO 9001:2026: Turn the Release into Better Business Decisions",
      "description": "RPG Insights Issue 025: confirmed release changes, executive priorities and a practical 90-day plan, with the RPG ISO 9001:2026 guide and overview video.",
      "href": "iso-9001-2026-executive-release-analysis"
},
    {
    "number": "024",
    "title": "When Disruption Hits, What Must Recover First?",
    "description": "RPG Excellence releases BCP Module 6: Business Impact Analysis, connecting impacts over time, accountable activity owners, recovery objectives and resource dependencies.",
    "href": "business-continuity-business-impact-analysis"
},
    {
      "number": "023",
      "title": "Before the Outage: Turn Hazard Scenarios into Accountable Decisions",
      "description": "RPG Excellence releases BCP Module 5: Risk Assessment – Hazard Scenarios, connecting credible disruption threats, current controls, accountable treatment and a controlled risk register.",
      "href": "business-continuity-risk-assessment-hazard-scenarios"
},
    {
      "number": "022",
      "title": "When Disruption Hits, Who Has the Authority to Act?",
      "description": "RPG Excellence Business Continuity Module 4 connects process ownership, responsibilities, authority, deputies and a controlled RACI to support decisions during disruption.",
      "href": "business-continuity-roles-responsibilities"
},
    {
      number: "021",
      title: "The Extra Defender: A Root Cause Analysis Case Study",
      description: "A hypothetical football scenario shows how containment, evidence-led causal analysis, corrective action and effectiveness checks work together.",
      href: "the-extra-defender-rca-case-study",
    },
    {
      number: "020",
      title: "Business Continuity Decisions Begin with Context",
      description: "How RPG Excellence converts ISO 22301 Clause 4 context, interested parties, obligations, scope and priorities into connected and auditable registers.",
      href: "business-continuity-context-interested-parties",
    },
    {
      number: "019",
      title: "Supplier Assurance from Approval to Evidence-Based Review",
      description: "How RPG Excellence connects supplier risk, due diligence, approval, performance, audits, NC/CAPA and controlled quarterly business reviews in one assurance position.",
      href: "supplier-assurance-hub",
    },
    {
      number: "018",
      title: "Building Business Continuity as a Capability: Our Full Implementation Programme Begins",
      description: "RPG Excellence begins a full business continuity implementation programme with a connected Site Profile Assessment and role-based ISO 22301 learning.",
      href: "business-continuity-implementation-module-1",
    },
    {
      number: "017",
      title: "ISO 22301: Turning Business Continuity Plans into Demonstrated Capability",
      description: "RPG Intelligence now provides a complete evidence-led ISO 22301:2019 gap assessment covering BIA, disruption risk, continuity strategy, response, recovery, exercises and improvement.",
      href: "iso-22301-business-continuity-readiness",
    },
    {
      number: "016",
      title: "Management of Change: Approval Is Not the Finish Line",
      description: "How controlled MOC connects screening, risk review, approvals, PSSR, implementation evidence and post-change verification.",
      href: "management-of-change-assurance",
    },
    {
      number: "015",
      title: "Permit to Work: Authority Within Controlled Limits",
      description: "Why a Permit to Work must connect scope, hazards, isolations, competence, validity, suspension and controlled close-out.",
      href: "permit-to-work-control",
    },
    {
      number: "014",
      title: "POWRA: The Last Risk Decision Before Work Starts",
      description: "How a point-of-work risk assessment tests real conditions, triggers stop-work decisions and captures end-of-job learning.",
      href: "powra-point-of-work",
    },
    {
      number: "013",
      title:
        "ISO/IEC 27001 Readiness: Connecting Gap Analysis and the Statement of Applicability",
      description:
        "How an evidence-led ISO/IEC 27001 gap analysis and controlled Statement of Applicability support distinct but connected ISMS readiness decisions.",
      href: "iso-27001-gap-analysis-soa",
    },
    {
      number: "012",
      title:
        "Building Risk-Assessment Competence Through Practical Decisions",
      description:
        "Why practical scenarios, structured interaction, feedback and retained evidence add more value to risk-assessment training than passive slide completion.",
      href: "risk-assessment-training",
    },
    {
      number: "011",
      title:
        "Using a 5×5 Risk Heat Map Without Losing Professional Judgement",
      description:
        "How likelihood, credible severity, action thresholds and evidence-based rationale turn a 5×5 risk heat map into a practical management tool.",
      href: "interactive-risk-heat-map",
    },
    {
      number: "010",
      title:
        "What a Suitable and Sufficient Risk Assessment Should Show",
      description:
        "Practical guidance on connecting hazards, exposure, credible harm, people at risk, controls, actions and review in one traceable decision record.",
      href: "controlled-risk-assessment",
    },
    {
      number: "009",
      title:
        "From Safety Records to Controlled Action: The Health & Safety Hub",
      description:
        "How connected risk assessments, actions, reviews, competence and management visibility create stronger workplace assurance.",
      href: "health-safety-hub",
    },
    {
      number: "008",
      title:
        "From Audit Schedule to Accountable Closure: The RPG Intelligence Internal Audit Module",
      description:
        "A governed ISO 19011-aligned workspace connecting audit mandate, competence, risk-based planning, objective evidence, findings, CAPA follow-up and controlled closure.",
      href: "internal-audit-module",
    },
    {
      number: "007",
      title:
        "From Root Cause to Organisational Insight: Structured D4 Profiling",
      description:
        "How RPG Intelligence combines legacy RCA coding, evidence-led profiling and human validation to produce consistent causal data without forcing unsupported escape or systemic causes.",
      href: "structured-rca-profiling",
    },
    {
      number: "006",
      title:
        "RPG Intelligence Releases ISO/IEC 17024:2026 Readiness Assessment",
      description:
        "A structured, evidence-led assessment for organisations operating certification of persons, combining clause conformity, management readiness, findings, action planning and executive reporting.",
      href: "iso-17024-readiness",
    },
    {
      number: "005",
      title:
        "Introducing the RPG Intelligence CAPA–8D Module",
      description:
        "An evidence-led investigation workspace for root-cause validation, controlled corrective action, effectiveness review and accountable D0–D8 gate approval.",
      href: "capa-8d-release",
    },
    {
      number: "004",
      title:
        "ISO 45001:2018 — From Safety Compliance to Evidence-Led OH&S Assurance",
      description:
        "How RPG Intelligence connects OH&S conformity, worker participation, hazard and risk management, evidence sampling, findings, management action and certification-readiness decision support.",
      href: "iso-45001-readiness",
    },
    {
      number: "003",
      title:
        "ISO 14001:2026 — Environmental Management Moves from Compliance to Business Assurance",
      description:
        "How RPG Intelligence brings environmental conformity, evidence assurance, compliance obligations, findings, management action and management readiness together in one structured assessment workflow.",
      href: "iso-14001-readiness",
    },
    {
      number: "002",
      title: "ISO 9001 Moves Beyond the Checklist",
      description:
        "RPG Intelligence supports ISO 9001:2015/Amd 1:2024 as a complete evidence-led business assurance and certification-readiness assessment.",
      href: "iso-9001-readiness",
    },
    {
      number: "001",
      title: "A Word from RPG",
      description:
        "Why RPG Excellence exists, what RPG Intelligence is being built to do, and how we intend to support organisations with practical assurance, management systems and responsible AI.",
      href: "a-word-from-rpg",
    },
  ];

  return (
    <PageShell locale={locale}>
      <main className="simplePage">
        <div className="simpleInner">
          <span className="kicker">RPG Insights</span>

          <h1>
            Practical guidance for better assurance,
            compliance and management systems.
          </h1>

          <p
            style={{
              maxWidth: "760px",
              color: "#617087",
              fontSize: "18px",
              lineHeight: 1.6,
              marginBottom: "36px",
            }}
          >
            RPG Insights shares practical ISO guidance,
            standards developments, RPG Intelligence
            updates and business assurance thinking from
            RPG Excellence.
          </p>

          <section id="newsletter" className="assuranceCard" style={{padding:"24px",marginBottom:"30px",background:"#edf4ff"}}>
            <span className="kicker">RPG INSIGHTS NEWSLETTER</span>
            <h2 style={{margin:"9px 0 7px"}}>Keep up with standards and assurance developments.</h2>
            <p style={{color:"#617087",margin:"0 0 16px",lineHeight:1.55}}>Short, practical updates for people responsible for management systems, risk and organisational assurance.</p>
            <NewsletterSignup locale={locale} source="insights" />
          </section>

          <section style={{ display: "grid", gap: "20px" }}>
            {issues.map((issue) => (
              <article
                key={issue.number}
                className="assuranceCard"
                style={{ padding: "28px" }}
              >
                <span className="kicker">
                  Issue {issue.number}
                </span>

                <h2
                  style={{
                    marginTop: "10px",
                    marginBottom: "12px",
                  }}
                >
                  {issue.title}
                </h2>

                <p
                  style={{
                    color: "#617087",
                    lineHeight: 1.6,
                    marginBottom: "20px",
                  }}
                >
                  {issue.description}
                </p>

                <Link
                  className="button"
                  href={issue.number === "026" ? "/" + locale + "/publications/decoding-iso-14001-2026" : "/" + locale + "/insights/" + issue.href}
                >
                  {issue.number === "026" ? "View publication" : "Read Issue " + issue.number}
                </Link>
              </article>
            ))}
          </section>
        </div>
      </main>
    </PageShell>
  );
}
