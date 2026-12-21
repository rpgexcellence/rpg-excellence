import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import { ClearPurchasedBasketItems } from "../../../../components/PublicationBasket";
import GuestPublicationReceipt from "../../../../components/GuestPublicationReceipt";
import { authorizedGuestOrder } from "../../../../lib/publication-guest-access";
import { basketProductsByCode } from "../../../../lib/publication-basket-catalogue.mjs";
import { guestDownloadLinks } from "../../../../lib/publication-guest-downloads.mjs";
import { globalIso9001PostersAreReady } from "../../../../lib/global-iso9001-publication-storage";
import { iso17025BundleIsReady } from "../../../../lib/iso17025-publication-storage";
import { locales } from "../../../../lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: "Guest publication order | RPG Excellence", robots: { index:false, follow:false }, referrer:"no-referrer" };
const money = amount => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount/100);

export default async function Page({ params, searchParams }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const query = await searchParams;
  const sessionId = typeof query?.session_id === "string" ? query.session_id : "";
  let order = null;
  try { order = await authorizedGuestOrder(sessionId); } catch {}
  const catalogue = "/" + locale + "/publications";
  const items = order?.items.map(item => ({ ...basketProductsByCode.get(item.code), amount:item.amount })) || [];
  const [globalPosters, iso17025Bundle] = await Promise.all([
    items.some(item => item.slug === "global-iso-9001-2026-guide") ? globalIso9001PostersAreReady().catch(() => false) : true,
    items.some(item => item.slug === "decoding-iso-17025-2017") ? iso17025BundleIsReady().catch(() => false) : true,
  ]);
  return <PageShell locale={locale}><main className="simplePage"><div className="simpleInner" style={{ maxWidth:820 }}>
    <p className="kicker">RPG Excellence · Guest order</p>
    {order ? <>
      <ClearPurchasedBasketItems slugs={items.map(item => item.slug)}/>
      <h1>Thank you for your purchase</h1>
      <p>Your payment has been verified. Download the publications in this order below. No RPG account is required.</p>
      <GuestPublicationReceipt sessionId={sessionId} alreadySent={Boolean(order.session.metadata.guest_receipt_sent_at)}/>
      <div style={{display:"grid",gap:14,margin:"24px 0"}}>
        {items.map(item => <section key={item.code} style={{background:"white",border:"1px solid #d6e2ec",borderRadius:12,padding:18}}>
          <div style={{display:"flex",gap:15,alignItems:"center",marginBottom:14}}>
            {item.image && <img src={item.image} alt="" width="60" style={{objectFit:"contain",maxHeight:85}}/>}
            <div style={{flex:1}}><h2 style={{margin:"0 0 5px",fontSize:19}}>{item.title}</h2><p style={{margin:0,fontSize:13}}>{item.format}</p></div>
            <strong>{money(item.amount)}</strong>
          </div>
          <div style={{display:"flex",gap:9,flexWrap:"wrap"}}>{guestDownloadLinks(item.slug,sessionId,{globalPosters,iso17025Bundle}).map(file => <a key={file.href} className="button" href={file.href}>{file.label}</a>)}</div>
        </section>)}
      </div>
      <p><strong>Total paid: {money(order.session.amount_total)}</strong></p>
      <p style={{fontSize:13}}>Keep your private order email safe. The private access link grants access to this order only; do not forward it.</p>
    </> : <>
      <h1>Guest order confirmation</h1>
      <p>We could not verify a completed guest purchase on this browser. If payment is processing, refresh this page shortly. Alternatively, open the private download link sent to your purchase email. Your basket has not been cleared.</p>
      <Link className="button" href={catalogue}>Return to publications</Link>
    </>}
    <p style={{marginTop:24}}><Link href={catalogue}>Continue shopping</Link> · <a href="mailto:info@rpgexcellence.com">Contact RPG Excellence</a></p>
  </div></main></PageShell>;
}
