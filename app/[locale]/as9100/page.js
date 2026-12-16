import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import StandardGuide from "../../../components/StandardGuide";
import { locales } from "../../../lib/i18n";
import guide from "./guide";

export const metadata = {
  title: "AS9100D at a Glance | RPG Excellence",
  description:
    "Practical AS9100D guidance for aviation, space and defense organisations. Explore clauses 4–10, product safety, configuration, supplier assurance and certification readiness.",
  alternates: { canonical: "/en/as9100" },
};

export default async function AS9100Page({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return (
    <PageShell locale={locale}>
      <StandardGuide guide={guide} locale={locale} />
    </PageShell>
  );
}
