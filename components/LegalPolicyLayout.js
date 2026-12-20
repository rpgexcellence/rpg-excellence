import Image from "next/image";
import Link from "next/link";
import CookiePreferencesButton from "./CookiePreferencesButton";
import styles from "./LegalPolicy.module.css";

const privacyLink = { href: "privacy", label: "Privacy Notice", description: "How RPG Excellence handles personal data and your rights." };
const cookieLink = { href: "cookies", label: "Cookie Policy", description: "How we use cookies and similar technologies." };
const securityLink = { href: "security-and-trust", label: "Security and Trust", description: "Account protection, access controls and platform assurance." };

function Contents({ sections }) {
  return (
    <ol className={styles.contentsList}>
      {sections.map(({ id, title, schedule }) => (
        <li key={id} className={schedule ? styles.scheduleEntry : undefined}>
          <a href={`#${id}`}>{schedule ? `Schedule ${schedule} — ${title}` : title}</a>
        </li>
      ))}
    </ol>
  );
}

export default function LegalPolicyLayout({
  locale,
  type,
  title,
  updated,
  updatedDateTime = "2026-11-06",
  version,
  introduction,
  sections,
  contentsSummary = `${sections.length} sections`,
  secondaryAction,
}) {
  const cookies = type === "cookies";
  const terms = type === "terms";
  const topId = terms ? "terms-top" : "policy-top";
  const heroLinks = [cookies || terms ? privacyLink : cookieLink, securityLink];
  const related = [...heroLinks];

  if (terms) {
    related.push({ href: "contact", label: "Contact RPG Excellence", description: "Get in touch with RPG Excellence." });
  } else if (!cookies) {
    related.push({ href: "ai-assurance", label: "AI Assurance", description: "How assisted features and human review are managed." });
  }

  return (
    <main className={terms ? `${styles.page} ${styles.terms}` : styles.page} id={topId}>
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>RPG Excellence</p>
            <h1>{title}</h1>
            <p className={styles.updated}>
              <strong>{terms ? "Effective:" : "Last updated:"}</strong>{" "}
              <time dateTime={updatedDateTime}>{updated}</time>
              {version && <span className={styles.version}><strong>Version:</strong> {version}</span>}
            </p>
            <div className={styles.introduction}>{introduction}</div>
            <div className={styles.actions}>
              {cookies ? (
                <>
                  <CookiePreferencesButton className={styles.primary} />
                  <a className={styles.secondary} href="#categories-of-cookies-and-similar-technologies">Cookie categories</a>
                </>
              ) : terms ? (
                <>
                  <a className={styles.primary} href={`#${sections[0].id}`}>Read the terms</a>
                  {secondaryAction}
                </>
              ) : (
                <>
                  <a className={styles.primary} href="#your-data-protection-rights">Your privacy rights</a>
                  <a className={styles.secondary} href="mailto:info@rpgexcellence.com">Contact privacy team</a>
                </>
              )}
            </div>
          </div>
          <div className={styles.heroMedia}>
            <div className={styles.photo}>
              <Image src={cookies ? "/isms-journey/controls.png" : "/isms-journey/risk.png"} alt="" fill priority sizes="(max-width: 760px) 94vw, (max-width: 1100px) 40vw, 520px" />
            </div>
            <div className={styles.mediaLinks}>
              <span>Related information</span>
              {heroLinks.map((item) => (
                <Link key={item.href} href={`/${locale}/${item.href}`}>{item.label}</Link>
              ))}
            </div>
          </div>
        </div>
      </header>
      <div className={styles.body}>
        <aside className={styles.desktopSidebar} aria-label="Policy contents and contact">
          <nav className={styles.desktopContents} aria-label="Contents">
            <p className={styles.contentsTitle}>Contents</p>
            <Contents sections={sections} />
          </nav>
          <a className={styles.sidebarLink} href="mailto:info@rpgexcellence.com">Contact RPG Excellence</a>
        </aside>
        <details className={styles.mobileContents}>
          <summary>Contents <span>{contentsSummary}</span></summary>
          <nav aria-label="Policy contents"><Contents sections={sections} /></nav>
        </details>
        <article className={styles.document} aria-label={title}>
          {sections.map(({ id, title: sectionTitle, body, schedule }, index) => (
            <section className={schedule ? `${styles.policySection} ${styles.schedule}` : styles.policySection} id={id} key={id} aria-labelledby={`${id}-heading`}>
              <h2 id={`${id}-heading`}><span className={styles.sectionNumber}>{schedule ? `Schedule ${schedule}` : `${index + 1}.`}</span> {sectionTitle}</h2>
              <div className={styles.sectionBody}>{body}</div>
              {cookies && id === "cookie-consent-controls" && <div className={styles.inlineAction}><CookiePreferencesButton className={styles.secondary} /></div>}
            </section>
          ))}
          <a className={styles.backToTop} href={`#${topId}`}>Back to top</a>
        </article>
      </div>
      <section className={styles.related} aria-labelledby="policy-related-title">
        <div className={styles.relatedInner}>
          <h2 id="policy-related-title">Related information</h2>
          <div className={styles.relatedGrid}>
            {related.map((item) => (
              <Link className={styles.relatedCard} key={item.href} href={`/${locale}/${item.href}`}>
                <strong>{item.label}</strong><span>{item.description}</span><span className={styles.readLink}>Read more</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
