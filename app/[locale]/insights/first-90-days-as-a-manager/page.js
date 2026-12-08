import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import { locales } from "../../../../lib/i18n";
import { LEADERSHIP_SLUG } from "../../../../lib/leadership-publication.mjs";
import styles from "./page.module.css";

const title = "Your First 90 Days as a Manager: From Promotion to Leadership";
const description = "Four illustrated scenes follow a new manager through Day One and the RPG 90 Leadership Roadmap: Understand, Align and Deliver.";
const cover = "/insights/first-90-days-cover.webp";

export const metadata = {
  title: title + " | RPG Insights Issue 037",
  description,
  alternates: { canonical: "/en/insights/first-90-days-as-a-manager" },
  openGraph: { title, description, images: [{ url: cover, width: 1600, height: 900 }] },
};

const scenes = [
  {
    heading: "Day One — The reality of leadership",
    phase: "Day 1",
    image: "day-one",
    alt: "A newly appointed manager sits at a crowded desk while colleagues wait for answers.",
    w: 1000, h: 523,
    paragraphs: [
      "Your inbox is full. Two employees are in conflict, complaints are rising and your director wants an improvement plan by Friday. The temptation is to fix everything at once.",
      "Start by confirming what you’re accountable for, which decisions you can make and what the team needs from you this week.",
    ],
    lesson: "Diagnose before you prescribe.",
  },
  {
    heading: "Understand", phase: "Days 1–30", image: "understand", w: 800, h: 800,
    alt: "A manager listens to colleagues on a factory floor.",
    paragraphs: [
      "By Day 30, you’ve spoken with employees, watched how work moves across shifts and checked the performance records. Responsibilities are unclear, training has gaps and competing priorities draw on the same people.",
      "Bring your sponsor the evidence, the immediate risks and the few priorities you think will make the biggest difference. Agree what the team has capacity to take on.",
    ],
    lesson: "Trust grows when people see you listen and act consistently.",
  },
  {
    heading: "Align", phase: "Days 31–60", image: "align", w: 800, h: 533,
    alt: "Colleagues discuss responsibilities in front of a 30-, 60- and 90-day planning board.",
    paragraphs: [
      "By Day 60, turn priorities into agreements people can work from. Give each action an owner, delegate decisions with clear limits and use one-to-ones to identify where people need coaching or support.",
      "When departments disagree on timing or resources, bring the trade-off into the open. Before starting a pilot, agree how you’ll measure progress and what would make you pause.",
    ],
    lesson: "Alignment takes shared expectations and clear accountability.",
  },
  {
    heading: "Deliver", phase: "Days 61–90", image: "deliver", w: 1000, h: 565,
    alt: "A manager presents a performance review to senior colleagues.",
    paragraphs: [
      "At Day 90, you’re presenting to senior management. Show what improved, what remains unresolved and what resources the team needs.",
      "Name who will own the next review and what evidence you need before extending any change.",
    ],
    lesson: "Show what the evidence supports and what still needs to be tested.",
  },
];

const outcomes = [
  ["On-time delivery", "68%", "88%"],
  ["Favourable engagement", "54%", "72%"],
  ["Quarterly complaints", "24", "14"],
  ["Overdue improvement actions", "37", "8"],
];

export default async function LeadershipNewsletter({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return <PageShell locale={locale}>
    <main className={styles.issue}>
      <article className={styles.wrap}>
        <header className={styles.header}>
          <Link href={`/${locale}/insights#library`}>← RPG Insights</Link>
          <p className={styles.kicker}>RPG Insights · Issue 037</p>
          <h1>{title}</h1>
          <p className={styles.standfirst}>Being promoted makes you a manager. What you do next makes you a leader.</p>
          <img className={styles.cover} src={cover} width="1600" height="900" alt="RPG Excellence Leadership Series artwork showing the 30-, 60- and 90-day Understand, Align and Deliver phases." fetchPriority="high" />
        </header>

        <div className={styles.prose}>
          <p>Imagine walking into work on Monday morning. Yesterday, you were the technical specialist people came to for answers. Today, those same colleagues report to you. Your team needs direction, your director expects improvements and customers still expect delivery. Where do you start?</p>
          <p>That question is why we developed <em>Your First 90 Days as a Manager</em>, the first publication in the RPG Excellence Leadership Series. The RPG 90 Leadership Roadmap gives you a way to build trust, set priorities and show what your team can sustain.</p>
        </div>

        {scenes.map((scene, i) => <section className={styles.scene} key={scene.image} aria-labelledby={scene.image}>
          <div>
            <p className={styles.kicker}>Scene {String(i + 1).padStart(2, "0")} · {scene.phase}</p>
            <h2 id={scene.image}>{scene.heading}</h2>
            {scene.paragraphs.map(p => <p key={p}>{p}</p>)}
            <p className={styles.lesson}>{scene.lesson}</p>
          </div>
          <img src={`/insights/first-90-days-${scene.image}.webp`} width={scene.w} height={scene.h} alt={scene.alt} loading="lazy" decoding="async" />
        </section>)}

        <section className={styles.results} aria-labelledby="meridian-title">
          <h2 id="meridian-title">When leadership meets reality</h2>
          <p>In the book, Maya Patel takes over operations at Meridian Engineering Group, a fictional organisation with 42 employees. Its simulated scorecard reports these changes by Day 90.</p>
          <table>
            <thead><tr><th scope="col">Measure</th><th scope="col">Baseline</th><th scope="col">Day 90</th></tr></thead>
            <tbody>{outcomes.map(([measure, baseline, day90]) => <tr key={measure}>
              <th scope="row">{measure}</th><td>{baseline}</td><td>{day90}</td>
            </tr>)}</tbody>
          </table>
          <p>Jobs due fell from 500 to 400 and the work mix changed. When the first handover trial breached its quality limit, Maya rolled it back. At Day 90, her sponsor approved keeping the revised method on the tested lane and deferred a wider rollout until it could be assessed under higher demand.</p>
        </section>

        <section className={styles.roadmap} aria-labelledby="reviews-title">
          <h2 id="reviews-title">Three reviews with your sponsor</h2>
          <ul>
            <li><strong>Day 30.</strong> Agree the diagnosis and priorities.</li>
            <li><strong>Day 60.</strong> Check readiness for a controlled trial.</li>
            <li><strong>Day 90.</strong> Decide what to keep, what needs more evidence and who owns the next step.</li>
          </ul>
        </section>

        <section className={styles.closing} aria-labelledby="handbook-title">
          <h2 id="handbook-title">Put the roadmap to work</h2>
          <p>The 142-page handbook includes 16 chapters, 16 instructional posters, 22 worked examples, 22 reusable templates, three self-assessments and a 13-week implementation programme. It’s written for new and aspiring managers, supervisors, technical specialists, and operational and QHSE leaders.</p>
          <Link className={styles.cta} href={`/${locale}/publications/${LEADERSHIP_SLUG}`}>Explore the handbook and editions →</Link>
          <p className={styles.edition}>RPG Excellence · Leadership Series 01 · First Edition 2026</p>
        </section>
      </article>
    </main>
  </PageShell>;
}
