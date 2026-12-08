import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import { locales } from "../../../../lib/i18n";
import { conversationsBook } from "../../../../lib/leadership-publication.mjs";
import article from "./article.json";
import styles from "../first-90-days-as-a-manager/page.module.css";
import issueStyles from "./issue.module.css";

const cover = "/images/publications/difficult-conversations-campaign.webp";
const description = "Five illustrated workplace scenes explore fair feedback, disputed evidence, executive pressure, conflict and rebuilding trust.";

export const metadata = {
  title: article.title + " | RPG Insights Issue 038",
  description,
  alternates: { canonical: "/en/insights/difficult-conversations-at-work" },
  openGraph: { title: article.title, description, images: [{ url: cover, width: 1440, height: 810 }] },
};

function inline(text) {
  return text.split(/\*\*(.*?)\*\*/g).map((part, index) => index % 2
    ? <strong key={index}>{part}</strong>
    : part);
}

function ArticleBlocks({ blocks }) {
  return blocks.map((block, index) => {
    if (block.type === "list") return <ul className={issueStyles.list} key={index}>{block.items.map(item => <li key={item}>{inline(item)}</li>)}</ul>;
    if (block.type === "quote") return <blockquote className={issueStyles.quote} key={index}>{block.text}</blockquote>;
    if (block.text.startsWith("**Leadership lesson:")) return <p className={styles.lesson} key={index}>{inline(block.text)}</p>;
    return <p key={index}>{inline(block.text)}</p>;
  });
}

export default async function ConversationsNewsletter({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const productHref = `/${locale}/publications/${conversationsBook.slug}`;

  return <PageShell locale={locale}>
    <main className={styles.issue}>
      <article className={styles.wrap}>
        <header className={styles.header}>
          <Link href={`/${locale}/insights#library`}>← RPG Insights</Link>
          <p className={styles.kicker}>RPG Insights · Issue 038</p>
          <h1>{article.title}</h1>
          <p className={styles.standfirst}>{article.standfirst}</p>
          <img className={styles.cover} src={cover} width="1440" height="810" alt="RPG Excellence Leadership Series 03 artwork for Difficult Conversations at Work." fetchPriority="high" />
        </header>

        <div className={styles.prose}><ArticleBlocks blocks={article.opening} /></div>

        {article.scenes.map((scene, index) => {
          const sceneId = `scene-${index + 1}`;
          return <section className={styles.scene} key={sceneId} aria-labelledby={sceneId}>
            <div>
              <p className={styles.kicker}>Scene {String(index + 1).padStart(2, "0")} · {scene.caption}</p>
              <h2 id={sceneId}>{scene.heading}</h2>
              <ArticleBlocks blocks={scene.blocks} />
            </div>
            <img src={scene.image} width={scene.width} height={scene.height} alt={scene.alt} loading="lazy" decoding="async" />
          </section>;
        })}

        {article.sections.map((section, index) => {
          const closing = index === article.sections.length - 1;
          const id = `topic-${index + 1}`;
          return <section className={closing ? styles.closing : styles.results} key={id} aria-labelledby={id}>
            <h2 id={id}>{section.heading}</h2>
            <ArticleBlocks blocks={section.blocks} />
            {closing && <>
              <Link className={styles.cta} href={productHref}>Explore the handbook and purchase options →</Link>
              <p className={styles.edition}>RPG Excellence · Leadership Series 03 · First Edition 2026</p>
            </>}
          </section>;
        })}
      </article>
    </main>
  </PageShell>;
}
