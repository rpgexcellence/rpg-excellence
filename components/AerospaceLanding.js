"use client";

import Image from "next/image";
import Link from "next/link";
import AerospaceJourney from "./AerospaceJourney";
import styles from "./InternalAuditLanding.module.css";

const areas = [
  [
    "Regulatory Compliance",
    "Review assessments and documents against requirements in scope."
  ],
  [
    "Aviation Safety Management",
    "Review risk assessments and incident records together."
  ],
  [
    "Independent Monitoring",
    "Filter audits by aviation standard and status."
  ],
  [
    "Exposition Management Studio",
    "Locate controlled manuals and check their review dates."
  ],
  [
    "Approvals & Capability",
    "Find approval documents and check the limitations they describe."
  ],
  [
    "Occurrence Reporting",
    "Record reporting decisions and track the ECCAIRS2 checkpoint."
  ],
  [
    "Product & Airworthiness",
    "Review asset maintenance dates and product evidence."
  ],
  [
    "People & Authorisations",
    "Check appointments, deputies, competence evidence and expiry dates."
  ],
  [
    "Management of Change",
    "Follow planned changes and target dates."
  ],
  [
    "Supplier Assurance",
    "Review supplier approvals, performance and outstanding actions."
  ],
  [
    "Findings & CAPA",
    "Trace findings to corrective actions and closure checks."
  ],
  [
    "Safety & Management Review",
    "Compare upcoming and overdue reviews across the registers."
  ]
];
const example = [
  [
    "Identify the batch",
    "Compare the delivery label, purchase order and certificate. Record which identifiers differ."
  ],
  [
    "Check the exposure",
    "Trace other deliveries from the same batch. Establish whether any affected parts have already been used."
  ],
  [
    "Assign the response",
    "Ask the supplier to explain the discrepancy. Record the owner, due date and any separate reporting decision."
  ],
  [
    "Check later deliveries",
    "Sample subsequent receipts. Confirm that the revised check catches mismatches before closing the finding."
  ]
];
function BenefitIcon({ type }) {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    {type === "target" ? <><circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="6"/><path d="m16 16 10-10m-6 0h6v6"/></> :
      type === "people" ? <><circle cx="12" cy="11" r="4"/><path d="M4 27v-4a8 8 0 0 1 16 0v4m1-21a4 4 0 0 1 0 8m3 4a7 7 0 0 1 4 7v2"/></> :
      <><path d="M8 4h11l5 5v19H8zM19 4v6h5M12 15h8m-8 5h8m-8 4h5"/></>}
  </svg>;
}

export default function AerospaceLanding({ locale = "en" }) {
  const contact = `/${locale}/contact`;
  return <main className={styles.page}>
    <section className={`${styles.container} ${styles.hero}`} aria-labelledby="aero-title">
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>AEROSPACE, AVIATION &amp; DEFENCE HUB · AS9100</p>
        <h1 id="aero-title">Check the scope.<br/>Trace the part.<br/>Verify the evidence.</h1>
        <p className={styles.promise}>Can you show who approved the work and why?</p>
        <p className={styles.lead}>The Aerospace Hub brings supplier approvals, staff authorisations, audit findings and safety reports together for the people responsible for quality and airworthiness.</p>
        <aside className={styles.executiveInsight} aria-labelledby="aero-insight">
          <p className={styles.insightLabel}>EXECUTIVE INSIGHT</p>
          <h2 id="aero-insight">What could hold up the next delivery?</h2>
          <p>Start with the batch due to ship. Check the supplier, the people signing off the work and any open findings that could affect it.</p>
          <ul><li><strong>Supplier scope</strong><span>Does the approval cover this process?</span></li>
          <li><strong>People and cover</strong><span>Who can act if the lead is unavailable?</span></li>
          <li><strong>Open findings</strong><span>What evidence is still needed for closure?</span></li></ul>
        </aside>
        <div className={styles.actions}><Link className={styles.primary} href={contact}>Register interest →</Link><a className={styles.textLink} href="#journey">Explore the five stages →</a></div>
      </div>
      <aside className={styles.heroPanel} aria-label="Aerospace Hub preview">
        <div className={styles.heroPhoto}><Image src="/aerospace/crew.webp" fill sizes="(max-width:950px) 95vw,46vw" priority alt="Two engineers reviewing a tablet beside an aircraft engine"/><span className={styles.photoTag}>AEROSPACE ASSURANCE · PILOT</span></div>
        <div className={styles.heroCaption}><p className={styles.eyebrow}>FROM RECEIPT TO MANAGEMENT REVIEW</p>
        <h2>One delivery. Two batch numbers.</h2><p>See how a receiving inspection can lead to a supplier investigation and a check on later deliveries.</p>
        <a className={styles.textLink} href="#example">Follow the example →</a></div>
      </aside>
    </section>
    <section id="journey" style={{scrollMarginTop:110}} className={`${styles.container} ${styles.journey}`} aria-labelledby="journey-title">
      <div className={styles.sectionHeading}><p className={styles.eyebrow}>THE AEROSPACE ASSURANCE JOURNEY</p><h2 id="journey-title">From approved scope to verified action</h2><p>Choose a stage, review the technical checks and test your judgement on a practical case.</p></div>
      <AerospaceJourney/>
    </section>

    <section className={`${styles.container} ${styles.explore}`} aria-labelledby="audit-priority-title">
      <div className={styles.commercialHeading}><p className={styles.eyebrow}>START WITH YOUR PRIORITY</p><h2 id="audit-priority-title">Where does your assurance need attention?</h2><p>Explore the RPG modules that support aerospace assurance.</p></div>
      <div className={styles.priorityGrid}>
        {[
          ["target","mint","Plan independent audits","Use previous findings and changes in supplier performance to choose where to sample next.","internal-audit","Explore Internal Audit"],
          ["people","lavender","Review safety risks","Connect workplace hazards, risk assessments and the people responsible for controls.","iso-45001","Explore Health & Safety"],
          ["document","apricot","Investigate repeat defects","Follow a recurring issue from containment through root cause analysis and effectiveness review.","capa-8d","Explore CAPA–8D"]
        ].map(([icon,tint,title,body,path,link])=><article key={path}><span className={`${styles.benefitIcon} ${styles[tint]}`}><BenefitIcon type={icon}/></span><div><h3>{title}</h3><p>{body}</p><Link href={`/${locale}/${path}`}>{link} →</Link></div></article>)}
      </div>
    </section>
    <section id="example" style={{scrollMarginTop:110}} className={`${styles.container} ${styles.scenario}`} aria-labelledby="example-title">
      <div className={styles.scenarioIntro}><p className={styles.eyebrow}>ILLUSTRATIVE SCENARIO</p>
      <h2 id="example-title">The certificate says batch 184.<br/>The parts say 148.</h2>
      <p>Is this a typing error or a break in traceability? The receiving team needs evidence before it can decide.</p><Link className={styles.textLink} href={contact}>Discuss a similar case →</Link></div>
      <ol className={styles.scenarioSteps}>{example.map(([title,body],i)=><li key={title}><span>0{i+1}</span><h3>{title}</h3><p>{body}</p></li>)}</ol>
    </section>
    <section className={`${styles.container} ${styles.benefits}`} aria-label="Pilot information">
      <details className={styles.capabilities}><summary>Explore all 12 specialist workspaces</summary><div className={styles.capabilityGrid}>{areas.map(([name,body])=><article key={name}><h3>{name}</h3><p>{body}</p></article>)}</div></details>
      <details className={styles.capabilities}><summary>What does the pilot include?</summary><div className={styles.capabilityGrid}>
        <article><h3>Administrator access</h3><p>The operational Hub is restricted to platform administrators during acceptance testing. Contact us to register your interest.</p></article>
        <article><h3>Shared records</h3><p>Several workspaces show evidence from existing RPG registers. Review each match in its original record before relying on it.</p></article>
        <article><h3>Decision authority</h3><p>Your organisation retains responsibility for approvals, release decisions and external reporting. RPG does not submit reports to ECCAIRS2.</p></article>
      </div></details>
    </section>
    <section className={`${styles.container} ${styles.closing}`}><div><p className={styles.eyebrow}>AEROSPACE HUB · ADMINISTRATOR PILOT</p><h2>Which process would you like to see?</h2><p>Tell us where your team needs better visibility, from supplier approvals to staff authorisations.</p></div><Link className={styles.primary} href={contact}>Register interest →</Link></section>
  </main>;
}
