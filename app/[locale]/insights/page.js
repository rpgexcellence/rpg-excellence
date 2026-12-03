import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import { locales } from "../../../lib/i18n";
import InsightsCentre from "./InsightsCentre";
import { getInsightsEditor, insightsEditorPath, loadInsights } from "../../../lib/insights-library";
import "./insights-centre.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "RPG Insights",
  description:
    "Practical ISO guidance, standards updates, RPG Intelligence releases and business assurance insights from RPG Excellence.",
  alternates: { canonical: "/en/insights" },
};

export default async function InsightsPage({ params }) {
  const { locale } = await params;

  if (!locales.includes(locale)) {
    notFound();
  }

  const hasSession = (await cookies()).getAll().some(({ name }) => /^sb-.+-auth-token(?:\.\d+)?$/.test(name));
  const [{ editions, featuredNumber }, editor] = await Promise.all([
    loadInsights(locale),
    hasSession ? getInsightsEditor() : null,
  ]);
  return (
    <PageShell locale={locale}>
      <InsightsCentre editions={editions} featuredNumber={featuredNumber} locale={locale} workspaceHref={editor ? insightsEditorPath : undefined} />
    </PageShell>
  );
}
