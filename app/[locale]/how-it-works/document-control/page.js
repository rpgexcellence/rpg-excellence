import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import { locales } from "../../../../lib/i18n";
import WorkflowSteps from "../WorkflowSteps";
import screens from "./screens.json";
import styles from "./page.module.css";

export const metadata = {
  title: "How it works | Document Control Centre | RPG Excellence",
  description: "Follow a real RPG Excellence document draft through creation, applicability, independent review, distribution and revision history.",
  alternates: { canonical: "/en/how-it-works/document-control" },
};

const stages = [
  {
    title: "Create the draft",
    role: "Author",
    status: "Document details",
    text: "Choose the document type, enter the title and revision, and select an active company user as owner. The platform allocates the document number on first save. Record the reason for issue and the implementation impact, then attach the proposed file.",
    screenshot: screens.create,
  },
  {
    title: "Set document applicability",
    role: "Author",
    status: "Classification & applicability",
    text: "Select the relevant standards and operational families. Define which company sites and departments the document applies to. Recipient access is managed separately under Distribution.",
    screenshot: screens.scope,
  },
  {
    title: "Open the saved record",
    role: "Author / owner",
    status: "Overview",
    text: "Save the draft and reopen it from the register. The record brings together the controlled file, document reference, revision, owner and lifecycle. The example was saved as DOC-PRO-00001, revision 1.0.",
    screenshot: screens.record,
  },
  {
    title: "Verify and approve",
    role: "Independent users",
    status: "Review & approval",
    text: "Assign a verifier and a separate approver. Both must be independent of the author and owner. Attach the draft file before submitting for review. After the required decisions, the authorised author or owner can release the revision.",
    screenshot: screens.approval,
  },
  {
    title: "Control distribution",
    role: "Author / owner",
    status: "Distribution",
    text: "Set the audience for the released document. Choose individual company users or whole-company distribution as appropriate. Review who needs to acknowledge the revision and the relevant due dates.",
    screenshot: screens.distribution,
  },
  {
    title: "Trace the revision",
    role: "Document controller",
    status: "Revision history",
    text: "Open the history to see recorded activity for the revision. The draft shows creation and save events. Use the register and review schedule to find records that need attention.",
    screenshot: screens.revision,
  },
];

function Screenshot({ screen, caption }) {
  return <figure className={styles.figure}>
    <a href={screen.src} target="_blank" rel="noreferrer" aria-label={"Open full-size " + screen.title}>
      <img src={screen.src} alt={screen.alt} width={screen.width} height={screen.height} />
    </a>
    <figcaption>{caption || screen.caption} <span>Open screenshot at full size.</span></figcaption>
  </figure>;
}

export default async function DocumentControlWalkthrough({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  return <PageShell locale={locale} hideAccountIdentity>
    <main className={styles.page}>
      <div className={styles.inner}>
        <Link className={styles.back} href={`/${locale}/how-it-works`}>How it works</Link>
        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>Business control</p>
            <h1>Document Control Centre</h1>
            <p>Follow one controlled procedure from creation to a saved revision. See how RPG records applicability, independent decisions and distribution.</p>
            <a className={styles.primary} href="#walkthrough">Walk through the example</a>
          </div>
          <Screenshot screen={screens.board} caption="Management dashboard in the RPG platform. Counts reflect the workspace when captured." />
        </header>
        <nav className={styles.jump} aria-label="Page sections">
          <a href="#walkthrough">Document walkthrough</a>
          <a href="#oversight">Register and management reporting</a>
        </nav>
        <aside className={styles.scenario} aria-label="Demonstration record">
          <p className={styles.eyebrow}>Demonstration record</p>
          <h2>DEMO | Controlled Procedure Review</h2>
          <p><strong>DOC-PRO-00001 · Revision 1.0 · Draft</strong></p>
          <p>The example ends at a saved draft. Review, release and distribution are shown as later workflow stages.</p>
        </aside>
        <div id="walkthrough" className={styles.section}>
          <WorkflowSteps
            title="Walk through a controlled document"
            intro="Choose a stage. Select a screenshot to read it at full size."
            stages={stages}
          />
        </div>
        <section id="oversight" className={styles.section} aria-labelledby="oversight-title">
          <h2 id="oversight-title">Monitor documents that need attention</h2>
          <p>The operational register supports day-to-day document work. Management view and Reports &amp; KPIs bring together release status, review coverage and exceptions.</p>
          <div className={styles.grid}>
            <article>
              <h3>Company document register</h3>
              <p>Search by number or title, filter by owner, family or status, and group records by standard, department or site. Open the relevant revision from the results.</p>
              <Screenshot screen={screens.register} />
            </article>
            <article>
              <h3>Management view and Reports &amp; KPIs</h3>
              <p>Check document status, upcoming review coverage and records requiring attention. Use Reports &amp; KPIs to explore revisions by department and prepare a print or PDF report.</p>
              <Screenshot screen={screens.reports} />
            </article>
          </div>
        </section>
        <footer className={styles.footer}>
          <Link href="/portal/documents">Open Document Control Centre</Link>
          <p>Platform sign-in required. Screens captured on 29 November 2026 with personal identifiers and unrelated record details removed.</p>
        </footer>
      </div>
    </main>
  </PageShell>;
}
