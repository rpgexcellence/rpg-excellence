import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import LegalPolicyLayout from "../../../components/LegalPolicyLayout";
import { locales } from "../../../lib/i18n";
import terms from "../../../lib/termsContent.json";
import PrintTermsButton from "./PrintTermsButton";

export const metadata = {
  title: "Terms and Conditions | RPG Excellence",
  description:
    "RPG Excellence terms for software licences, standard support, additional services, data processing and consumer purchases.",
  alternates: { canonical: "/en/terms" },
};

function Paragraph({ text }) {
  const match = text.match(/^(\d+\.\d+)\s+(.*)$/);
  return match
    ? <p><strong>{match[1]}</strong>{" "}{match[2]}</p>
    : <p>{text}</p>;
}

export default async function Terms({ params }) {
  const { locale } = await params;

  if (!locales.includes(locale)) {
    notFound();
  }

  const introduction = terms.introduction.map((text) => <p key={text}>{text}</p>);
  const sections = terms.sections.map(({ number, heading, paragraphs }) => ({
    id: `clause-${number}`,
    title: heading,
    body: paragraphs.map((text, index) => <Paragraph key={index} text={text} />),
  }));
  const schedules = terms.schedules.map(({ id, heading, sections: parts }) => ({
    id: `schedule-${id}`,
    title: heading,
    schedule: id,
    body: parts.map(({ heading: partHeading, paragraphs }) => (
      <section key={partHeading}>
        <h3>{partHeading}</h3>
        {paragraphs.map((text, index) => <Paragraph key={index} text={text} />)}
      </section>
    )),
  }));

  return (
    <PageShell locale={locale}>
      <LegalPolicyLayout
        locale={locale}
        type="terms"
        title={terms.title}
        updated={terms.effective}
        updatedDateTime={terms.version}
        version={terms.version}
        introduction={introduction}
        sections={[...sections, ...schedules]}
        contentsSummary={`${sections.length} clauses and ${schedules.length} schedules`}
        secondaryAction={<PrintTermsButton />}
      />
    </PageShell>
  );
}
