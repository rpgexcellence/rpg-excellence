import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import { locales } from "../../../../lib/i18n";
import styles from "../first-90-days-as-a-manager/page.module.css";

const title = "Internal audits that lead to improvement";
const description = "How to plan ISO internal audits, sample evidence and verify corrective action across quality, environment, health and safety, laboratories, business continuity and information security.";
const canonical = "/en/insights/internal-audit-effectiveness";
const cover = "/insights/internal-audit-effectiveness-cover.webp";
const cycle = "/insights/internal-audit-cycle.webp";

export const metadata = {
  title: title + " | RPG Insights Issue 039",
  description,
  alternates: { canonical },
  openGraph: { title, description, url: canonical, type: "article", images: [{ url: cover, width: 1536, height: 1024 }] },
};

const examples = [
  ["ISO 9001", "Quality management", "Trace a released job from customer requirements through inspection and release. After a workflow change, sample subsequent jobs to check that required approvals were recorded before release."],
  ["ISO 14001", "Environmental management", "Follow a waste stream from segregation to collection and review applicable obligations and records. After corrective action, observe segregation across shifts and check recent collection records."],
  ["ISO 45001", "Occupational health and safety", "Observe a maintenance isolation and talk to the people doing the work. After a change to isolation controls, observe repeat jobs and check how the controls work during handovers."],
  ["ISO/IEC 17025", "Laboratory competence", "Trace a reported result back to raw data, the method, equipment status and personnel authorisation. After a change to the equipment control process, sample subsequent tests to verify equipment was fit for use at the time of testing."],
  ["ISO 22301", "Business continuity", "Choose a critical activity and trace its recovery objectives, dependencies and exercise evidence. After addressing a failed dependency, re-exercise the scenario and compare the observed recovery with the agreed objective."],
  ["ISO/IEC 27001", "Information security", "Sample leavers against the applicable access-control requirements and check when access was revoked. After a workflow change, test recent leavers, including an exception, to verify revocation met the organisation’s deadlines."],
];

export default async function InternalAuditNewsletter({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return <PageShell locale={locale}>
    <main className={styles.issue}>
      <article className={styles.wrap}>
        <header className={styles.header}>
          <Link href={`/${locale}/insights#library`}>← RPG Insights</Link>
          <p className={styles.kicker}>RPG Insights · Issue 039</p>
          <h1>{title}</h1>
          <p className={styles.standfirst}>A practical guide to planning an internal audit, writing a finding and checking that corrective action worked.</p>
          <img className={styles.cover} src={cover} width="1536" height="1024" alt="RPG Excellence cover showing auditors reviewing work on an engineering shop floor." fetchPriority="high" />
        </header>

        <div className={styles.prose}>
          <p><strong>What changed because of your last internal audit?</strong></p>
          <p>Your audit programme may be on schedule and every action marked closed. At management review, ask which control now works better and what evidence supports that conclusion.</p>
          <p>Start with risk. A change in process, a recurring incident or a failed exercise may warrant earlier attention. Define the scope and criteria, choose a sample that reflects the risk, and record enough detail for someone else to understand what you checked.</p>
        </div>

        <section className={styles.scene} aria-labelledby="audit-cycle">
          <div>
            <p className={styles.kicker}>Audit briefing poster</p>
            <h2 id="audit-cycle">The internal audit cycle</h2>
            <p>Plan the scope, sample the evidence, report the findings and verify effectiveness. Agree what evidence you’ll need at follow-up while the finding is still fresh.</p>
            <a href={cycle} download>Download the internal audit cycle poster</a>
          </div>
          <img src={cycle} width="1536" height="1024" alt="The internal audit cycle. Plan the scope, sample the evidence, report the findings and verify effectiveness." loading="lazy" decoding="async" />
        </section>

        <section className={styles.results} aria-labelledby="worked-example">
          <h2 id="worked-example">A worked example from the shop floor</h2>
          <p>An auditor samples ten released jobs. Three lack evidence of the required independent approval. The finding identifies the applicable requirement, the jobs sampled and the missing records.</p>
          <p>The process owner finds that the normal workflow allows release without approval and changes it to require a recorded sign-off. At follow-up, the auditor samples jobs released after the change, including an exception route, and checks that approval occurred before release. If there have been too few jobs or no exceptions to test, the auditor records the limitation and schedules another check.</p>
        </section>

        <section className={styles.roadmap} aria-labelledby="six-standards">
          <h2 id="six-standards">What to sample across six standards</h2>
          <p>Use the same audit method across your programme and tailor the criteria, evidence and auditor competence to each discipline.</p>
          <dl>
            {examples.map(([standard, discipline, example]) => (
              <div key={standard}>
                <dt><strong>{standard} · {discipline}</strong></dt>
                <dd style={{ margin: "0 0 1rem" }}>{example}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.closing} aria-labelledby="next-audit">
          <h2 id="next-audit">Put it into practice</h2>
          <p>Take one repeat finding to your next management review. Agree who will verify the corrective action, what they’ll sample and what result will justify closure.</p>
          <p><Link className={styles.cta} href={`/${locale}/internal-audit`}>Explore the Internal Audit Hub →</Link></p>
          <p><Link href={`/${locale}/internal-audit-training`}>Explore Internal Auditor Refresher Training →</Link></p>
        </section>
      </article>
    </main>
  </PageShell>;
}
