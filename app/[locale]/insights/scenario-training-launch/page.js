import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import { locales } from "../../../../lib/i18n";
import TrainingCards from "./TrainingCards";
import styles from "./page.module.css";

const title = "Practise the conversation before it counts";
const description = "Explore three RPG Excellence scenario-based training programmes for leaders, internal auditors and workplace HSE inspectors.";
const access = "/en/pricing?tab=training#scenario-practice";

export const metadata = {
  title: title + " | RPG Insights Issue 036",
  description,
  alternates: { canonical: "/en/insights/scenario-training-launch" },
  openGraph: { title, description, images: [{ url: "/pricing/review.webp" }] },
};

export default async function TrainingLaunchIssue({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return <PageShell locale={locale}>
    <main className={styles.issue}>
      <header className={styles.hero}>
        <div className={styles.wrap}>
          <Link className={styles.archive} href={`/${locale}/insights#newsletter`}>← RPG Insights</Link>
          <p className={styles.kicker}>RPG Insights · Issue 036</p>
          <h1>{title}</h1>
          <p className={styles.intro}>A deadline is slipping. An audit finding is challenged. A supervisor wants to keep work moving. What will you say, what evidence will you ask for, and what will you do next?</p>
          <p>Three new RPG Excellence programmes let you rehearse these decisions through interactive workplace scenarios and a 30-day practice plan.</p>
          <a className={styles.button} href="#programmes">Explore the programmes ↓</a>
        </div>
      </header>

      <section id="programmes" className={`${styles.wrap} ${styles.programmes}`} aria-labelledby="training-heading">
        <h2 id="training-heading">Choose your programme</h2>
        <p>Flip a card to see the learning outcomes. On mobile, swipe to browse all three.</p>
        <TrainingCards accessHref={access} />
      </section>

      <section className={`${styles.wrap} ${styles.application}`} aria-labelledby="practice-heading">
        <div>
          <h2 id="practice-heading">Bring one response back to work</h2>
          <p>Choose a conversation you expect to have this week. Rehearse your opening, work through the scenario feedback, and rewrite one sentence you want to use. After the real conversation, reflect on what you observed and what you would change.</p>
        </div>
        <div>
          <h2>Access the training</h2>
          <p>Individual programmes are available as one-off purchases. The £129 Assurance Academy bundle includes both assurance pathways. Sign in with your RPG account to access purchased training.</p>
          <a className={styles.button} href={access}>View training and pricing →</a>
          <p className={styles.learnerLink}>Already enrolled? <Link href="/portal/scenario-training">Open My Scenario Training</Link></p>
        </div>
      </section>
    </main>
  </PageShell>;
}
