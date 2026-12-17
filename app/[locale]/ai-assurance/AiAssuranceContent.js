"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import styles from "./AiAssurance.module.css";

const capabilities = [
  {
    id: "calculations", status: "In use", tone: "active",
    title: "Calculations and decision support",
    summary: "Defined scoring, risk thresholds, status rules and workflow conditions help teams evaluate their records.",
    detail: "The application uses defined rules and calculations to assess information entered by the user. Examples include readiness scores, risk ratings, priorities and progress indicators.",
    control: "The responsible person checks the inputs, calculation method, thresholds and resulting decision before approval.",
  },
  {
    id: "reporting", status: "In use", tone: "active",
    title: "Report preparation",
    summary: "Application rules and templates assemble structured reports and draft narrative from approved records.",
    detail: "Report builders organise permitted records and evidence into a consistent format for review, management reporting and controlled issue.",
    control: "Named preparers, reviewers and approvers remain responsible for the accuracy, completeness and issue of the report.",
  },
  {
    id: "prompts", status: "Decision support only", tone: "limited",
    title: "Prompts and recommendations",
    summary: "The platform highlights missing information, due activity, risk conditions and suggested next steps.",
    detail: "Prompts help users identify information that needs attention and work that remains outstanding. They are not findings or approval decisions.",
    control: "A prompt cannot approve an audit, accept a risk, close a finding or verify corrective action effectiveness.",
  },
  {
    id: "generative", status: "Not used for autonomous decisions", tone: "restricted",
    title: "External generative models",
    summary: "RPG Excellence does not rely on external generative models to make autonomous assurance decisions.",
    detail: "Rule-based application functions are distinguished from external generative-model processing. Any future provider-enabled feature must be documented, assessed and controlled before customer use.",
    control: "The processing purpose, relevant data flow, provider role and available user controls must be identified. Professional judgement and approval remain with an authorised person.",
  },
];

const controls = [
  {
    id: "purpose", title: "Purpose and permitted use",
    summary: "Every assisted feature must have a defined purpose and clear limits.",
    detail: "Identify what the feature is intended to do, who may use it, the information it needs and the decisions it must not make.",
    control: "Use the feature only for its documented purpose. Escalate requests outside that scope.",
  },
  {
    id: "minimum-data", title: "Minimum necessary information",
    summary: "Provide only the information the task requires.",
    detail: "Do not enter passwords, recovery codes, secret keys or unnecessary sensitive personal data into assisted fields.",
    control: "Check that submitted information is relevant and that you are authorised to use it.",
  },
  {
    id: "evidence", title: "Objective evidence",
    summary: "Suggested wording must never be treated as evidence in its own right.",
    detail: "Conclusions must remain traceable to controlled records, observations, interviews, samples and applicable requirements.",
    control: "Check the source evidence and retain the reference that supports the conclusion.",
  },
  {
    id: "human", title: "Human review and approval",
    summary: "A competent, authorised person remains accountable for decisions.",
    detail: "Assisted output can be incomplete or incorrect. The reviewer must check relevance, accuracy, context and the evidence before approving or acting on it.",
    control: "Only a person with the appropriate authority may approve the controlled decision.",
  },
  {
    id: "calculation", title: "Explainable calculations",
    summary: "The basis for a calculated risk, priority, score or status must be understandable.",
    detail: "The relevant inputs, calculation method and threshold should remain visible or capable of being documented.",
    control: "Review the method and inputs, and record any justified change before relying on the result.",
  },
  {
    id: "access", title: "Access and separation of duties",
    summary: "Assistance must respect the organisation's access and approval controls.",
    detail: "Assisted features must not bypass subscription entitlement, organisation scope, user permissions, approval gates or administrative controls.",
    control: "Retain the existing role, access and segregation of duty requirements for each decision.",
  },
  {
    id: "testing", title: "Testing before release",
    summary: "Material features are reviewed before being made available.",
    detail: "Review intended behaviour, known failure modes, inappropriate reliance, access boundaries and representative use cases.",
    control: "Address material defects or unacceptable risks before release, and document the applicable limitations.",
  },
  {
    id: "challenge", title: "Challenge and correction",
    summary: "Users can reject unsuitable output and raise a concern.",
    detail: "Report material inaccuracies, privacy concerns, security issues or inappropriate recommendations for triage and feature review.",
    control: "Where appropriate, correct the output, update the guidance, restrict the feature or withdraw it.",
  },
];

const dataControls = [
  {
    id: "data-purpose", title: "Purpose limitation",
    summary: "Customer information should only be processed for the documented task.",
    detail: "Use information within the documented feature purpose and the user's authorised organisation. Customer records must not become an unrestricted input to assisted tools.",
    control: "Check the permitted purpose and organisation access before submitting information.",
  },
  {
    id: "provider", title: "Provider transparency",
    summary: "Customers should know when an external provider is involved.",
    detail: "If an external model provider is introduced, RPG Excellence will identify the processing purpose, relevant data flow, provider role and available user controls before customer use.",
    control: "Review the relevant feature information and privacy notice before using a provider-enabled capability.",
  },
  {
    id: "authority", title: "Authority stays with the user",
    summary: "An assisted feature does not change the user's role or approval rights.",
    detail: "Introducing an assisted feature does not transfer accountable ownership or change user roles, subscription access, approval authority or organisation scope.",
    control: "Follow the established permissions and approvals, including independent verification where required.",
  },
];

const lifecycle = [
  { id: "define", title: "Define", summary: "Document the purpose and limits of the proposed feature.", detail: "Identify the intended users, permitted inputs, expected outputs and prohibited use.", control: "Record the feature requirements and the responsible owner." },
  { id: "assess", title: "Assess", summary: "Consider whether the feature introduces unacceptable risk.", detail: "Assess privacy, security, organisation access, bias, incorrect outputs and foreseeable failure scenarios.", control: "Identify the controls required before the feature is tested and released." },
  { id: "test", title: "Test", summary: "Check behaviour against representative cases.", detail: "Test expected results, failure conditions, access boundaries and the operation of human review.", control: "Record the test evidence, known limitations and any unresolved issues." },
  { id: "release", title: "Release", summary: "Make the feature available under defined controls.", detail: "Provide appropriate user guidance, documented limitations, version control and monitoring arrangements.", control: "Keep the release decision and supporting evidence attributable to the responsible person." },
  { id: "review", title: "Review", summary: "Monitor performance and respond to material changes.", detail: "Consider reported errors, user challenges, changes in processing and any need to restrict or withdraw the feature.", control: "Review the control arrangements when functionality or customer data processing changes." },
];

const prohibited = [
  "Issue or represent an accredited certification decision.",
  "Close a nonconformity or CAPA without authorised verification.",
  "Accept residual risk on behalf of an accountable owner.",
  "Replace a task-specific safety, legal, medical or engineering assessment.",
  "Create evidence that was not observed, supplied or independently verified.",
  "Override organisation access, approval or segregation of duty controls.",
];

function FlipCard({ item, section, step, heading = "What this means", closing = "Required control" }) {
  const [flipped, setFlipped] = useState(false);
  const frontButton = useRef(null);
  const backButton = useRef(null);
  const backId = `ai-${section}-${item.id}-detail`;
  function turn(next) {
    setFlipped(next);
    requestAnimationFrame(() => (next ? backButton : frontButton).current?.focus({ preventScroll: true }));
  }
  return (
    <article className={styles.flipCard} aria-label={item.title} onKeyDown={(event) => {
      if (event.key === "Escape" && flipped) {
        event.preventDefault();
        turn(false);
      }
    }}>
      <div className={`${styles.rotator} ${flipped ? styles.flipped : ""}`}>
        <div className={`${styles.face} ${styles.front} ${item.tone ? styles[item.tone] : ""}`} aria-hidden={flipped} inert={flipped ? true : undefined}>
          {item.status && <span className={styles.status}>{item.status}</span>}
          {step && <span className={styles.step}>Stage {step}</span>}
          <h3>{item.title}</h3>
          <p>{item.summary}</p>
          <button type="button" ref={frontButton} className={styles.flipButton} aria-expanded={flipped} aria-controls={backId} aria-label={`View details: ${item.title}`} onClick={() => turn(true)}>View details</button>
        </div>
        <div id={backId} className={`${styles.face} ${styles.back}`} aria-hidden={!flipped} inert={!flipped ? true : undefined}>
          <h3>{item.title}</h3>
          <div className={styles.detail}><strong>{heading}</strong><p>{item.detail}</p></div>
          <div className={styles.control}><strong>{closing}</strong><p>{item.control}</p></div>
          <button type="button" ref={backButton} className={styles.flipButton} aria-label={`Back to overview: ${item.title}`} onClick={() => turn(false)}>Back</button>
        </div>
      </div>
    </article>
  );
}

function CardSection({ id, title, description, cards, layout = "four", section, heading, closing, stages = false }) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <header className={styles.sectionHeading}>
        <h2 id={`${id}-title`}>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      <div className={`${styles.cardGrid} ${styles[layout]}`}>
        {cards.map((item, index) => <FlipCard key={item.id} item={item} section={section} step={stages ? index + 1 : undefined} heading={heading} closing={closing} />)}
      </div>
    </section>
  );
}

export default function AiAssuranceContent({ locale = "en" }) {
  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-labelledby="ai-assurance-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>RPG Excellence security and trust</p>
          <h1 id="ai-assurance-title">AI assurance and responsible automation</h1>
          <p className={styles.lead}>RPG Excellence uses structured calculations, automation and decision support to organise evidence, identify priorities and prepare reports. A competent, authorised person remains responsible for checking the evidence, making decisions and approving controlled outputs.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href={`/${locale}/security-and-trust`}>Security and Trust</Link>
            <Link className={styles.secondary} href={`/${locale}/contact?topic=AI%20assurance`}>Ask an assurance question</Link>
          </div>
          <p className={styles.reviewed}>Public control statement, policy reviewed 17 October 2026</p>
        </div>
        <aside className={styles.heroPanel} aria-label="Assurance decision controls">
          <div className={styles.photo}><Image src="/pricing/review.webp" alt="Illustrative colleagues reviewing records and evidence" fill priority sizes="(max-width: 850px) 95vw, 42vw" /></div>
          <div className={styles.panelBody}>
            <h2>Human authority is retained</h2>
            <dl>
              <div><dt>Objective evidence</dt><dd>Required</dd></div>
              <div><dt>Approval</dt><dd>Authorised person</dd></div>
              <div><dt>Autonomous certification</dt><dd>Not permitted</dd></div>
            </dl>
          </div>
        </aside>
      </section>
      <div className={styles.principle}>
        <div><strong>Approval requires evidence and an authorised person.</strong><p>Automated output is not an approved assurance conclusion merely because the platform has produced it.</p></div>
      </div>
      <nav className={styles.sectionNav} aria-label="AI assurance page sections">
        <a href="#capability-register">Capability register</a>
        <a href="#assurance-controls">Assurance controls</a>
        <a href="#customer-data">Customer data</a>
        <a href="#prohibited-use">Prohibited use</a>
        <a href="#feature-review">Feature lifecycle</a>
        <a href="#report-concern">Report a concern</a>
      </nav>

      <CardSection id="capability-register" title="Current capability register"
        description="This register distinguishes application-based automation from external generative-model decision making. Select View details on each card to see how the capability works and which decisions remain subject to human review."
        cards={capabilities} section="capability" heading="How it works" closing="Human control" />

      <div className={styles.tinted}>
        <CardSection id="assurance-controls" title="Eight assurance controls"
          description="These controls apply to assisted features. Select a card's details to understand the requirement and how it should be applied."
          cards={controls} section="control" />
      </div>

      <CardSection id="customer-data" title="Customer data and processing"
        description="Information must be used for a defined purpose and within the user's authorised organisation. External processing, where introduced, must be documented before customer use."
        cards={dataControls} section="data" layout="three" />

      <section id="prohibited-use" className={styles.restrictions} aria-labelledby="prohibited-title">
        <div className={styles.restrictionInner}>
          <div><h2 id="prohibited-title">Decisions the platform must not make</h2><p>Automated or assisted functionality must never be used to bypass these requirements.</p></div>
          <ul>{prohibited.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      </section>

      <CardSection id="feature-review" title="Feature approval and lifecycle"
        description="The controls below cover the introduction, testing, release and ongoing review of a material assisted capability."
        cards={lifecycle} section="lifecycle" layout="five" stages heading="Review activity" closing="Expected record" />

      <section id="report-concern" className={styles.challenge} aria-labelledby="challenge-title">
        <div><h2 id="challenge-title">Report an error or concern</h2><p>If a suggested output does not fit the evidence, do not rely on it. Report material accuracy, privacy, security or inappropriate reliance concerns with the feature, record reference and reason for challenge. RPG Excellence will determine whether correction, guidance, restriction or withdrawal is appropriate.</p></div>
        <Link className={styles.primary} href={`/${locale}/contact?topic=AI%20output%20challenge`}>Report a concern</Link>
      </section>
      <footer className={styles.version}>
        <p>Public control statement, Version 1.0. Policy reviewed 17 October 2026. Page presentation updated 17 December 2026. This statement will be reviewed when material functionality or customer data processing changes.</p>
        <Link href={`/${locale}/privacy`}>Privacy notice</Link>
      </footer>
    </main>
  );
}
