import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import PageShell from "../../../components/PageShell";
import TrackedLink from "../../../components/TrackedLink";
import { CardSection } from "../../../components/AssurancePublicCards";
import styles from "../../../components/AssurancePublic.module.css";
import { locales } from "../../../lib/i18n";

export const metadata = {
  title: "Security, Trust and Multi-Factor Authentication",
  description: "How RPG Excellence manages account security, multi-factor authentication, privacy, access control, resilience and responsible AI-supported assurance.",
  alternates: { canonical: "/en/security-and-trust" },
};

const security = [
  {
    id: "hosting", title: "Hosting and secure connections", image: "/images/platform-overview/poster-6.webp",
    summary: "Managed cloud infrastructure and HTTPS-protected connections.",
    detail: "The service uses managed cloud infrastructure and HTTPS-protected connections. Hosting and subprocessors are governed through supplier and privacy arrangements.",
    control: "Use the official RPG Excellence website and review the published privacy information.",
  },
  {
    id: "mfa", title: "Multi-factor authentication", image: "/isms-journey/controls.png", status: "Available", tone: "active",
    summary: "An authenticator app provides a second step to verify your identity.",
    detail: "Register an authenticator app using your personal QR code or the manual setup key on the same mobile device. Enter the six-digit code to verify enrolment and subsequent sign-in challenges.",
    control: "Keep setup keys and one-time codes private. Register a backup authenticator where possible and follow the account recovery process if access is lost.",
  },
  {
    id: "access", title: "Authentication and access rights", image: "/isms-journey/scope.png",
    summary: "Authenticated workspaces use account-based access and assigned permissions.",
    detail: "Authorised access is governed by the relevant account, organisation and role. Application records use ownership controls and database row-level security where implemented.",
    control: "Assign appropriate roles, review access when responsibilities change and protect account credentials.",
  },
  {
    id: "separation", title: "Organisation data separation", image: "/images/platform-overview/poster-5.webp",
    summary: "Organisation and owner identifiers help scope controlled platform records.",
    detail: "Application access controls are designed to reduce inappropriate cross-account access. Organisation, ownership and role requirements remain applicable when actions or reports are produced.",
    control: "Work within the correct organisation and report any suspected inappropriate access.",
  },
  {
    id: "api", title: "Enterprise API controls", image: "/images/platform-overview/poster-6.webp",
    summary: "Integration credentials are organisation-scoped and permission-limited.",
    detail: "Full API keys are displayed once and stored as cryptographic digests. Keys may expire or be revoked, and recorded request metadata supports an integration audit trail.",
    control: "Store credentials securely, grant only necessary access and revoke unused or compromised keys.",
  },
  {
    id: "resilience", title: "Backups and service resilience", image: "/isms-journey/treatment.png",
    summary: "Managed infrastructure and application recovery arrangements support continuity.",
    detail: "Resilience arrangements include managed infrastructure, application recovery and business continuity development. Recovery claims remain proportionate to arrangements that have been tested.",
    control: "Discuss specific recovery and availability requirements during due diligence. Uninterrupted service is not guaranteed.",
  },
  {
    id: "privacy", title: "Privacy and retention", image: "/isms-journey/risk.png",
    summary: "Personal data is handled under the published privacy notice.",
    detail: "Users can contact RPG Excellence about personal data access, correction, retention or deletion requirements, in accordance with the applicable privacy arrangements.",
    control: "Review the privacy notice before supplying personal information and provide only information necessary to the task.",
  },
  {
    id: "evidence", title: "Evidence, records and exports", image: "/pricing/review.webp",
    summary: "Controlled records and available reports support review and traceability.",
    detail: "Available exports and controlled records are designed to support review, evidence traceability and customer retention of relevant assurance outputs.",
    control: "Retain the records your organisation requires and verify that the correct scope and evidence are reflected in issued reports.",
  },
  {
    id: "incidents", title: "Security and privacy concerns", image: "/isms-journey/incidents.png",
    summary: "Raise suspected security incidents or privacy concerns through the published contact route.",
    detail: "Security and privacy concerns can be raised for triage and appropriate response. Provide the affected feature, relevant record reference and a description of the issue, without including credentials.",
    control: "Report material concerns promptly. Do not share passwords, authenticator codes, setup keys or API secrets.",
  },
];

const responsibleAI = [
  {
    id: "purpose", title: "Defined purpose", image: "/isms-journey/scope.png",
    summary: "Automated and AI-supported features assist, rather than replace, professional judgement.",
    detail: "They help organise information, identify prompts and prepare structured draft material.",
    control: "They do not make accredited certification, legal or regulatory decisions.",
  },
  {
    id: "authority", title: "Human authority", image: "/pricing/review.webp",
    summary: "A competent person remains responsible for checking and approving decisions.",
    detail: "The reviewer must check relevance, accuracy, context and supporting evidence before accepting an output.",
    control: "Automated assistance cannot approve an audit, close a finding, accept a risk or verify corrective-action effectiveness on behalf of the user.",
  },
  {
    id: "processing", title: "Current processing methods", image: "/isms-journey/monitor.png",
    summary: "Controlled report builders use application logic and approved records.",
    detail: "Report builders can assemble structured draft narrative using RPG Excellence application rules and templates. A separate external AI service key is not required from the user for these builders.",
    control: "Review and approve the report against its sources before use.",
  },
  {
    id: "input", title: "Information supplied", image: "/isms-journey/controls.png",
    summary: "Provide only the information that is necessary and authorised.",
    detail: "Passwords, recovery codes, secret keys and unrelated special-category personal data must not be entered into assisted fields.",
    control: "Use information only within the permitted task and organisation scope.",
  },
  {
    id: "verification", title: "Output verification", image: "/pricing/assess.webp",
    summary: "Suggested material may be incomplete, unsuitable or incorrect.",
    detail: "Check it against source evidence, applicable standards, contractual obligations, relevant law and site conditions.",
    control: "Do not rely on unsuitable output. Obtain competent review and authorisation before controlled use.",
  },
  {
    id: "providers", title: "Future provider changes", image: "/images/platform-overview/poster-6.webp",
    summary: "External generative-model processing will be subject to documented controls.",
    detail: "If an external model provider is introduced, the applicable feature documentation will identify its purpose, relevant data flow, provider role and available user controls before customer use.",
    control: "Review the applicable feature documentation and privacy arrangements before use.",
  },
  {
    id: "traceability", title: "Traceable decisions", image: "/isms-journey/risk.png",
    summary: "Record the evidence and person responsible for an assurance decision.",
    detail: "Controlled decisions should retain the responsible user, supporting evidence, review status and approval trail.",
    control: "Generated or assisted wording is not a substitute for objective evidence.",
  },
  {
    id: "challenge", title: "Challenge and correction", image: "/isms-journey/incidents.png",
    summary: "Users can reject unsuitable suggestions and report material errors.",
    detail: "Accuracy, security or privacy concerns should be reported through the published contact route so the feature and its guidance can be reviewed.",
    control: "Do not rely on material that conflicts with the evidence or your professional judgement.",
  },
];

const boundaries = [
  "Supports structured assessment, risk, evidence and improvement workflows.",
  "Does not issue accredited ISO certification.",
  "Does not guarantee conformity, security or uninterrupted availability.",
  "Does not replace competent professional, legal or regulatory advice.",
  "API availability does not provide unrestricted database access or guarantee compatibility with every third-party system.",
  "Continues to develop controls and documented assurance as the platform grows.",
];

function MfaFeature() {
  return (
    <section id="multi-factor-authentication" className={styles.section} aria-labelledby="mfa-title">
      <div className={styles.mfaFeature}>
        <div className={styles.mfaCopy}>
          <p className={styles.eyebrow}>Account security</p>
          <h2 id="mfa-title">Multi-factor authentication</h2>
          <p className={styles.mfaLead}>MFA is available for RPG Excellence accounts. It adds authenticator-app verification to the normal sign-in process. The platform supports a mandatory MFA policy administered by an authorised platform administrator.</p>
          <ol className={styles.mfaSteps}>
            <li><strong>Sign in and set up your authenticator</strong><p>Open Account Security and connect a compatible authenticator app on your phone.</p></li>
            <li><strong>Register your device</strong><p>Scan your private setup QR code. If using the same phone, use the manual setup key instead.</p></li>
            <li><strong>Verify your sign-in</strong><p>Enter the six-digit code generated by your app when prompted. The code is not sent by email.</p></li>
          </ol>
          <Link className={styles.primary} href="/portal/security">Manage my account security</Link>
        </div>
        <aside className={styles.mfaAside} aria-label="MFA device management and policy">
          <div className={styles.mfaPhoto}><Image src="/isms-journey/incidents.png" alt="Illustrative colleagues reviewing account security on a digital device" fill sizes="(max-width: 850px) 95vw, 44vw" /></div>
          <div className={styles.mfaPolicy}>
            <h3>Continuity of account access</h3>
            <dl>
              <div><dt>Backup authenticator</dt><dd>Register a second device where possible.</dd></div>
              <div><dt>Lost device or access</dt><dd>Use your backup authenticator or submit a recovery request for administrator review. Requests do not automatically reset devices.</dd></div>
              <div><dt>Mandatory enforcement</dt><dd>When activated, enrolled accounts must verify, new accounts must enrol at sign-in and existing unenrolled accounts follow the configured grace period.</dd></div>
            </dl>
            <p>Never share your QR code, setup key or verification codes.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default async function SecurityTrust({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  return (
    <PageShell locale={locale}>
      <main className={styles.page}>
        <section className={styles.hero} aria-labelledby="trust-title">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>RPG Excellence</p>
            <h1 id="trust-title">Security and trust</h1>
            <p className={styles.lead}>RPG Excellence helps organisations manage sensitive audit, risk, evidence and improvement information. Our approach combines account security, controlled access, data protection and accountable assurance decisions.</p>
            <div className={styles.actions}>
              <TrackedLink className={styles.primary} href={`/${locale}/privacy`} event="privacy_notice_viewed">Read privacy notice</TrackedLink>
              <TrackedLink className={styles.secondary} href={`/${locale}/ai-assurance`} event="ai_assurance_viewed">Review AI assurance</TrackedLink>
              <TrackedLink className={styles.secondary} href={`/${locale}/contact?topic=Security%20and%20trust`} event="security_enquiry">Ask a security question</TrackedLink>
            </div>
          </div>
          <aside className={styles.heroPanel} aria-label="Security and assurance overview">
            <div className={styles.photo}><Image src="/images/platform-overview/poster-6.webp" alt="Illustrative secure data centre infrastructure" fill priority sizes="(max-width: 850px) 95vw, 42vw" /></div>
            <div className={styles.panelBody}>
              <h2>Platform security controls</h2>
              <dl>
                <div><dt>Multi-factor authentication</dt><dd>Available</dd></div>
                <div><dt>Account access</dt><dd>Role and organisation based</dd></div>
                <div><dt>Assurance decisions</dt><dd>Human authorised</dd></div>
              </dl>
            </div>
          </aside>
        </section>
        <div className={styles.principle}><div><strong>Your information and decisions remain subject to controlled access.</strong><p>Security controls support professional assurance work. They do not remove the need for competent review, appropriate permissions or customer due diligence.</p></div></div>
        <nav className={styles.sectionNav} aria-label="Security and trust page sections">
          <a href="#multi-factor-authentication">Multi-factor authentication</a>
          <a href="#security-controls">Security controls</a>
          <a href="#responsible-ai">Responsible AI</a>
          <a href="#assurance-boundaries">Assurance boundaries</a>
          <a href="#security-contact">Due diligence and contact</a>
        </nav>
        <MfaFeature />
        <div className={styles.tinted}>
          <CardSection id="security-controls" title="Security and information controls" description="Select View details to learn how each area of security is managed and what users should consider." cards={security} section="security" layout="three" heading="How it works" closing="Your responsibilities" />
        </div>
        <CardSection id="responsible-ai" title="Responsible AI and automation" description="The platform supports professional decisions. Assistance is subject to the applicable processing, evidence and human-review controls." cards={responsibleAI} section="security-ai" />
        <div className={styles.aiBridge}>
          <div><strong>Approval requires an authorised person and supporting evidence.</strong><p>Read the complete AI assurance statement for the operating limits, safeguards and feature-review lifecycle.</p></div>
          <TrackedLink className={styles.secondary} href={`/${locale}/ai-assurance`} event="ai_assurance_viewed">Full AI Assurance statement</TrackedLink>
        </div>
        <section id="assurance-boundaries" className={styles.restrictions} aria-labelledby="boundaries-title">
          <div className={styles.restrictionInner}>
            <div><h2 id="boundaries-title">Our assurance commitments and limitations</h2><p>We are clear about what the platform supports and the limits of the service.</p></div>
            <ul>{boundaries.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        </section>
        <section id="security-contact" className={`${styles.challenge} ${styles.trustChallenge}`} aria-labelledby="security-contact-title">
          <div><h2 id="security-contact-title">Security due diligence</h2><p>Discuss your organisation's security, resilience, privacy or account-access requirements with RPG Excellence.</p></div>
          <TrackedLink className={styles.primary} href={`/${locale}/contact?topic=Security%20due%20diligence`} event="security_enquiry">Contact RPG Excellence</TrackedLink>
        </section>
        <footer className={styles.version}><p>Security and trust information updated 17 December 2026.</p><TrackedLink href={`/${locale}/privacy`} event="privacy_notice_viewed">Privacy notice</TrackedLink></footer>
      </main>
    </PageShell>
  );
}
