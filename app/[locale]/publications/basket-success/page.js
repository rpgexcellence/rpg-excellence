import Stripe from "stripe";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import { ClearPurchasedBasketItems } from "../../../../components/PublicationBasket";
import { createClient } from "../../../../lib/supabase/server";
import { verifiedBasketItems } from "../../../../lib/publication-basket-order.mjs";
import { basketProductsByCode } from "../../../../lib/publication-basket-catalogue.mjs";
import { locales } from "../../../../lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: "Publication order | RPG Excellence", robots: { index: false, follow: false }, referrer: "no-referrer" };
const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

export default async function Page({ params, searchParams }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const query = await searchParams;
  const sessionId = typeof query?.session_id === "string" && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(query.session_id) ? query.session_id : null;
  const returnPath = "/" + locale + "/publications/basket-success" + (sessionId ? "?session_id=" + encodeURIComponent(sessionId) : "");
  const catalogue = "/" + locale + "/publications";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let items = [];
  if (sessionId && user?.id) {
    try {
      const session = await new Stripe(process.env.STRIPE_SECRET_KEY).checkout.sessions.retrieve(sessionId);
      const verified = verifiedBasketItems(session, user.id);
      if (verified.every(item => basketProductsByCode.has(item.code))) {
        items = verified.map(item => ({ ...basketProductsByCode.get(item.code), amount: item.amount }));
      }
    } catch {}
  }
  return <PageShell locale={locale}><main className="simplePage"><div className="simpleInner" style={{ maxWidth: 760 }}>
    <p className="kicker">RPG Excellence Publications</p>
    {items.length ? <>
      <ClearPurchasedBasketItems slugs={items.map(item => item.slug)} />
      <h1>Thank you for your purchase</h1>
      <p>Your payment has been verified. Select each publication to access its purchased files. Keep this confirmation page link for future access.</p>
      <div style={{display:"grid",gap:12,margin:"26px 0"}}>
        {items.map(item => <section key={item.code} style={{display:"flex",alignItems:"center",gap:15,flexWrap:"wrap",padding:16,border:"1px solid #d6e2ec",borderRadius:12,background:"#fff"}}>
          {item.image && <img src={item.image} alt="" width="55" style={{objectFit:"contain",maxHeight:75}}/>}
          <div style={{flex:"1 1 180px"}}><h2 style={{fontSize:17,margin:"0 0 5px"}}>{item.title}</h2><span>{money.format(item.amount / 100)}</span></div>
          <Link className="button" href={catalogue + "/" + item.slug + "?session_id=" + encodeURIComponent(sessionId)}>Access downloads</Link>
        </section>)}
      </div>
      <p><strong>Total paid: {money.format(items.reduce((total, item) => total + item.amount, 0) / 100)}</strong></p>
    </> : <>
      <h1>Publication order confirmation</h1>
      {!user ? <><p>Sign in with the account used at checkout to verify your purchase.</p><Link className="button" href={"/portal/login?next=" + encodeURIComponent(returnPath)}>Sign in</Link></> :
      <><p>We could not verify a completed payment for this account. If payment is processing, refresh this page shortly. Your basket has not been cleared.</p><Link className="button" href={returnPath}>Check payment again</Link></>}
    </>}
    <p style={{marginTop:24}}><Link href={catalogue}>Continue shopping</Link> · <a href="mailto:info@rpgexcellence.com">Contact RPG Excellence</a></p>
  </div></main></PageShell>;
}
