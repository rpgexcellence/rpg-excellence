import Image from "next/image";
import Link from "next/link";
import CookiePreferencesButton from "./CookiePreferencesButton";
import styles from "./LegalPolicy.module.css";

function Contents({ sections }) {
  return (
    <ol className={styles.contentsList}>
      {sections.map((section) => (
        <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>
      ))}
    </ol>
  );
}

export default function LegalPolicyLayout({ locale, type, title, updated, updatedDateTime = "2026-11-06", introduction, sections }) {
  const cookies = type === "cookies";
  const related = cookies
    ? [{ href: "privacy", label: "Privacy Notice", description: "How RPG Excellence handles personal data and your rights." }, { href: "security-and-trust", label: "Security and Trust", description: "Account protection, access controls and platform assurance." }]
    : [{ href: "cookies", label: "Cookie Policy", description: "How we use cookies and similar technologies." }, { href: "security-and-trust", label: "Security and Trust", description: "Account protection, access controls and platform assurance." }, { href: "ai-assurance", label: "AI Assurance", description: "How assisted features and human review are managed." }];
  return (
    <main className={styles.page} id="policy-top">
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>RPG Excellence</p>
            <h1>{title}</h1>
            <p className={styles.updated}><strong>Last updated:</strong> <time dateTime={updatedDateTime}>{updated}</time></p>
            <div className={styles.introduction}>{introduction}</div>
            <div className={styles.actions}>
              {cookies
                ? <><CookiePreferencesButton className={styles.primary} /><a className={styles.secondary} href="#categories-of-cookies-and-similar-technologies">Cookie categories</a></>
                : <><a className={styles.primary} href="#your-data-protection-rights">Your privacy rights</a><a className={styles.secondary} href="mailto:info@rpgexcellence.com">Contact privacy team</a></>}
            </div>
          </div>
          <div className={styles.heroMedia}>
            <div className={styles.photo}>
              <Image src={cookies ? "/isms-journey/controls.png" : "/isms-journey/risk.png"} alt="" fill priority sizes="(max-width: 760px) 94vw, (max-width: 1100px) 40vw, 520px" />
            </div>
            <div className={styles.mediaLinks}>
              <span>Related information</span>
              <Link href={`/${locale}/${cookies ? "privacy" : "cookies"}`}>{cookies ? "Privacy Notice" : "Cookie Policy"}</Link>
              <Link href={`/${locale}/security-and-trust`}>Security and Trust</Link>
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
          <summary>Contents <span>{sections.length} sections</span></summary>
          <nav aria-label="Policy contents"><Contents sections={sections} /></nav>
        </details>
        <article className={styles.document} aria-label={title}>
          {sections.map(({ id, title: sectionTitle, body }, index) => (
            <section className={styles.policySection} id={id} key={id} aria-labelledby={`${id}-heading`}>
              <h2 id={`${id}-heading`}><span className={styles.sectionNumber}>{index + 1}.</span> {sectionTitle}</h2>
              <div className={styles.sectionBody}>{body}</div>
              {cookies && id === "cookie-consent-controls" && <div className={styles.inlineAction}><CookiePreferencesButton className={styles.secondary} /></div>}
            </section>
          ))}
          <a className={styles.backToTop} href="#policy-top">Back to top</a>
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
