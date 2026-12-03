import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../../components/PageShell";
import { locales } from "../../../../../lib/i18n";
import {
  editionPath, getInsightsEditor, isInsightsEditionVisible, loadManagedEdition,
} from "../../../../../lib/insights-library";

export const dynamic = "force-dynamic";

const fields = "number,title,description,article,status,scheduled_at,seo,has_cover,related";

async function readEdition(params, searchParams) {
  const { locale, number } = await params;
  if (!locales.includes(locale)) notFound();
  const { preview } = await searchParams;
  const edition = await loadManagedEdition(number, fields);
  if (!edition) notFound();
  const editorPreview = preview === "1" && Boolean(await getInsightsEditor());
  if (!editorPreview && (!isInsightsEditionVisible(edition) || edition.number < 37)) notFound();
  return { locale, number, edition, editorPreview };
}

export async function generateMetadata({ params, searchParams }) {
  const { edition, number, editorPreview } = await readEdition(params, searchParams);
  const title = edition.title;
  const description = edition.seo || edition.description;
  const canonical = editionPath("en", number);
  return {
    title,
    description,
    alternates: { canonical },
    robots: editorPreview ? { index: false, follow: false } : undefined,
    openGraph: { title, description, url: canonical, type: "article", images: edition.has_cover ? [`/api/newsletter/cover/${number}`] : undefined },
  };
}

export default async function EditionPage({ params, searchParams }) {
  const { locale, number, edition, editorPreview } = await readEdition(params, searchParams);
  return (
    <PageShell locale={locale}>
      <main className="simplePage">
        <article className="simpleInner">
          <Link href={`/${locale}/insights`}>All RPG Insights editions</Link>
          <p className="kicker">{editorPreview ? "Editor preview · " : ""}Issue {number}</p>
          <h1>{edition.title}</h1>
          <p>{edition.description}</p>
          {edition.has_cover && <img src={`/api/newsletter/cover/${number}`} alt="" style={{ width: "100%", maxWidth: 780, borderRadius: 12 }} />}
          {edition.article.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
            <p key={index} style={{ whiteSpace: "pre-line", maxWidth: 780 }}>{paragraph}</p>
          ))}
          {edition.related && <Link className="button" href={edition.related}>Explore related RPG resource</Link>}
        </article>
      </main>
    </PageShell>
  );
}
