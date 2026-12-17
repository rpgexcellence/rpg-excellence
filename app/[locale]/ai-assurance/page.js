import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import AiAssuranceContent from "./AiAssuranceContent";
import { locales } from "../../../lib/i18n";

export const metadata = {
  title: "AI Assurance and Responsible Automation | RPG Excellence",
  description:
    "How RPG Excellence controls AI and automated assistance, including human approval, evidence, data protection, access and feature review.",
  alternates: { canonical: "/en/ai-assurance" },
};

export default async function AiAssurancePage({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return (
    <PageShell locale={locale}>
      <AiAssuranceContent locale={locale} />
    </PageShell>
  );
}
