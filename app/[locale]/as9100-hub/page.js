import { notFound } from "next/navigation";
import AerospaceLanding from "../../../components/AerospaceLanding";
import Footer from "../../../components/Footer";
import Header from "../../../components/Header";
import { copy, locales } from "../../../lib/i18n";

export const metadata = {
  openGraph: {
    title: "Aerospace, Aviation & Defence Assurance Hub | RPG Excellence",
    images: ["/aerospace/crew.webp"],
  },
  alternates: { canonical: "/en/as9100-hub" },
  title: "Aerospace, Aviation & Defence Hub | AS9100 | RPG Excellence",
  description: "Explore the RPG Excellence Aerospace, Aviation and Defence Hub pilot for AS9100 audits, supplier approvals, staff authorisations and occurrence reporting.",
};
export default async function AS9100Hub({params}){const {locale}=await params;if(!locales.includes(locale))notFound();return <><Header locale={locale} nav={copy[locale].nav}/><AerospaceLanding locale={locale}/><Footer locale={locale}/></>}
