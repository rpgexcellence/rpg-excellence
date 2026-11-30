import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import { locales } from "../../../../lib/i18n";
import TrainingCards from "./TrainingCards";
import styles from "./page.module.css";

const title = "One decision. Three conversations.";
const cover = "/insights/one-decision-three-conversations.webp";
const description = "Explore three RPG Excellence scenario-based training programmes for leaders, internal auditors and workplace HSE inspectors.";
const access = "/en/pricing?tab=training#scenario-practice";

export const metadata = {
  title: title + " | RPG Insights Issue 036",
  description,
  alternates: { canonical: "/en/insights/scenario-training-launch" },
  openGraph: { title, description, images: [{ url: cover }] },
};

export default async function TrainingLaunchIssue({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return <PageShell locale={locale}>
    <main className={styles.issue}>
      <header className={`${styles.wrap} ${styles.hero}`}>
        <Link className={styles.archive} href={`/${locale}/insights#newsletter`}>← RPG Insights</Link>
        <p className={styles.kicker}>RPG Insights · Issue 036</p>
        <div className={styles.masthead}>
          <div>
            <h1>{title}</h1>
            <p className={styles.intro}>Three new 30-day programmes help leaders, internal auditors and workplace HSE inspectors rehearse decisions and difficult conversations.</p>
            <a className={styles.archive} href="#case-study">Read the dispatch case study ↓</a>
          </div>
          <img className={styles.cover} src={cover} width="1000" height="563" alt="Three manufacturing colleagues discussing an operational decision." />
        </div>
      </header>

      <section id="programmes" className={`${styles.wrap} ${styles.programmes}`} aria-labelledby="training-heading">
        <h2 id="training-heading">Choose your programme</h2>
        <p>Flip a card to see the learning outcomes. On mobile, swipe to browse all three.</p>
        <TrainingCards accessHref={access} />
      </section>

      <article id="case-study" className={`${styles.wrap} ${styles.story}`} aria-labelledby="case-heading">
        <div className={styles.caseIntro}>
        <h2 id="case-heading">The dispatch handover</h2>
        <p>At 15:40, a dispatch supervisor is twenty minutes from missing a customer collection. A forklift route crosses a pedestrian access point. The team says a temporary arrangement is in place, but the shift handover does not show who checked it. A previous corrective action for the crossing was marked complete.</p>
        <p>The supervisor asks, “Can we send this load and sort the paperwork afterwards?”</p>
        <p>This is a fictional training case. It illustrates the different decisions that three people could face in the same situation.</p>
        </div>
        <div className={styles.roles}>
        <section>
        <h3>The leader makes the decision explicit</h3>
        <p>The leader has a customer commitment to manage and needs to verify the control at the crossing. They make the immediate decision, name who will verify the arrangement, and take responsibility for the customer conversation.</p>
        <blockquote>“Hold the dispatch while the site team checks the crossing. I’ll update the customer. Let’s agree who verifies the control and when we’ll review the decision.”</blockquote>
        <p>On the next shift, the leader asks whether people understood who could pause dispatch, who had to act, and what would allow it to restart. Those questions turn one difficult call into a better handover.</p>
        </section>
        <section>
        <h3>The auditor follows the evidence</h3>
        <p>The internal auditor compares the corrective action record, the handover and what they can verify at the crossing. They ask what counted as evidence of effective closure and whether the agreed control was in use when it mattered.</p>
        <blockquote>“The action record shows that the change was completed. What evidence showed the control was working during dispatch?”</blockquote>
        <p>If the evidence is incomplete, the auditor explains what they have verified, what remains uncertain and which criterion they are evaluating. They give the supervisor an opportunity to provide further evidence before finalising the finding.</p>
        </section>
        <section>
        <h3>The HSE inspector raises the concern</h3>
        <p>The inspector describes the crossing as observed, brings the concern to the person who can act, and follows the site’s escalation process. They ask who will verify the control before the task resumes.</p>
        <blockquote>“I can see the pedestrian route crosses the vehicle movement here. Who can confirm the temporary control is in place, and how will that check be recorded?”</blockquote>
        <p>The inspector follows up with the responsible person to establish whether the agreed action was completed and what evidence supports closure.</p>
        </section>
        </div>
        <section className={styles.exercise}>
        <h3>Practise your opening line</h3>
        <p>Think of a time you had to speak up while someone was under pressure to deliver. Write your first sentence. Read it aloud. Would the other person understand what you observed, what you need from them and what should happen next?</p>
        </section>
      </article>

      <section className={`${styles.wrap} ${styles.application}`} aria-labelledby="access-heading">
        <div>
          <h2 id="access-heading">Access the training</h2>
          <p>Individual programmes are available as one-off purchases. The £129 Assurance Academy bundle includes both assurance pathways. Sign in with your RPG account to access purchased training.</p>
          <a className={styles.button} href={access}>View training and pricing →</a>
          <p className={styles.learnerLink}>Already enrolled? <Link href="/portal/scenario-training">Open My Scenario Training</Link></p>
        </div>
      </section>
    </main>
  </PageShell>;
}
