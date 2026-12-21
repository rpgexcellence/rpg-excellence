import test from "node:test";
import assert from "node:assert/strict";
import { guestContact, GUEST_CONSENT_VERSION, GUEST_CONSENT_TEXT } from "../lib/publication-guest-consent.mjs";
import { guestOrderMetadata, newGuestBrowserToken, guestCookieName, guestReceiptToken, verifyGuestCookie, verifiedGuestBasketItems, verifyReceiptToken } from "../lib/publication-guest-order.mjs";
import { verifiedBasketItems } from "../lib/publication-basket-order.mjs";
import { isVerifiedPublicationPurchase } from "../lib/publications.mjs";
import { basketCatalogue } from "../lib/publication-basket-catalogue.mjs";
import { guestDownloadLinks } from "../lib/publication-guest-downloads.mjs";
import { retrieveGuestOrder } from "../lib/publication-guest-service.mjs";
import { sendGuestPublicationReceipt } from "../lib/publication-guest-email.mjs";

const contact = { name: " Guest Buyer ", email: "guest@example.com", immediateSupply: true, consentVersion: GUEST_CONSENT_VERSION };
const items = [{ code:"ISO9001-2026-CLAUSE-4", amount:499 }, { code:"8D-THAT-WORKS", amount:999 }];
function fixture(id = "cs_test_order1234", browserToken = newGuestBrowserToken()) {
  return { browserToken, session: { id, mode:"payment", status:"complete", payment_status:"paid", currency:"gbp", amount_total:1498,
    customer_details:{email:"guest@example.com"},
    metadata:guestOrderMetadata(items, { name:"Guest Buyer", locale:"en", browserToken, termsVersion:"2026-11-14", now:new Date("2026-12-21T09:00:00Z") }),
    payment_intent:{status:"succeeded",currency:"gbp",amount:1498,amount_received:1498,latest_charge:{status:"succeeded",currency:"gbp",paid:true,captured:true,amount:1498,amount_captured:1498,amount_refunded:0,refunded:false,disputed:false}} } };
}

test("guest form needs name, email and explicit immediate supply consent but not a password", () => {
  assert.deepEqual(guestContact(contact), {name:"Guest Buyer",email:"guest@example.com"});
  for(const invalid of [{...contact,name:" "},{...contact,email:"fake"},{...contact,email:"guest@example.com,other@example.com"},{...contact,email:"test@example.com\nBcc: a@b.co"},{...contact,immediateSupply:false},{...contact,consentVersion:"old"}]) assert.equal(guestContact(invalid), null);
});
test("guest permission requires a paid, exact, separate order and a browser-specific capability", () => {
  const { session, browserToken } = fixture();
  assert.deepEqual(verifiedGuestBasketItems(session),items);
  assert.ok(!session.metadata.owner_id);
  assert.ok(!JSON.stringify(session.metadata).includes(browserToken));
  assert.ok(verifyGuestCookie(session,"b."+browserToken,"receipt-secret"));
  assert.ok(!verifyGuestCookie(session,"b."+newGuestBrowserToken(),"receipt-secret"));
  assert.ok(!verifyGuestCookie(session,session.id,"receipt-secret"));
  assert.ok(!verifyGuestCookie(session,undefined,"receipt-secret"));
  assert.deepEqual(verifiedBasketItems(session,"Guest Buyer"),[]);
  assert.equal(isVerifiedPublicationPurchase(session,"guest@example.com",items[0].code),false);
  for(const invalid of [
    {...session,payment_status:"unpaid"}, {...session,amount_total:499},{...session,currency:"usd"},
    {...session,metadata:{...session.metadata,guest_consent:""}},
    {...session,metadata:{...session.metadata,owner_id:"unrelated-user"}},
    {...session,payment_intent:{...session.payment_intent,latest_charge:{...session.payment_intent.latest_charge,refunded:true}}},
    {...session,payment_intent:{...session.payment_intent,latest_charge:{...session.payment_intent.latest_charge,disputed:true}}},
  ]) {
    assert.deepEqual(verifiedGuestBasketItems(invalid),[]);
    assert.equal(verifyGuestCookie(invalid,"b."+browserToken,"receipt-secret"),false);
  }
});
test("email receipt capability is scoped to one paid order and rejects tampering", () => {
  const {session} = fixture(), other=fixture("cs_test_otherorder1").session, secret="receipt-secret";
  const token=guestReceiptToken(session.id,secret);
  assert.ok(verifyReceiptToken(session.id,token,secret));
  assert.ok(verifyGuestCookie(session,"e."+token,secret));
  assert.ok(!verifyGuestCookie(other,"e."+token,secret));
  assert.ok(!verifyReceiptToken(session.id,token,secret+"2"));
  assert.ok(!verifyReceiptToken("invalid",token,secret));
  assert.notEqual(guestCookieName(session.id),guestCookieName(other.id));
});
test("download map covers seventeen products and disallows unknown slugs", () => {
  assert.equal(basketCatalogue.length,17);
  for (const product of basketCatalogue) {
    const links=guestDownloadLinks(product.slug,"cs_test_order1234");
    assert.ok(links.length>0,product.slug);
    for (const link of links) {
      assert.ok(link.href.startsWith("/api/publications/"));
      assert.ok(link.href.includes("guest=1&session_id=cs_test_order1234"));
    }
  }
  assert.deepEqual(guestDownloadLinks("../private-assets","cs_test_order1234"),[]);
  assert.equal(guestDownloadLinks("decoding-iso-17025-2017","cs_test_order1234",{iso17025Bundle:false}).length,1);
  assert.equal(guestDownloadLinks("global-iso-9001-2026-guide","cs_test_order1234",{globalPosters:false}).length,2);
});
test("receipt uses the paid Stripe destination, recorded consent, idempotency and delivery marker", async t => {
  const {session} = fixture();
  const envBefore={RESEND_API_KEY:process.env.RESEND_API_KEY,PUBLICATION_GUEST_ACCESS_SECRET:process.env.PUBLICATION_GUEST_ACCESS_SECRET};
  process.env.RESEND_API_KEY="test-mail-key"; process.env.PUBLICATION_GUEST_ACCESS_SECRET="test-receipt-key";
  t.after(()=>{for(const [k,v] of Object.entries(envBefore)) {if(v===undefined)delete process.env[k];else process.env[k]=v;}});
  const requests=[];
  const stripe={checkout:{sessions:{retrieve:async()=>session,update:async(id,body)=>{assert.equal(id,session.id);Object.assign(session.metadata,body.metadata);}}}};
  const send=async(url,options)=>{requests.push({url,options});return {ok:true};};
  assert.deepEqual(await sendGuestPublicationReceipt(stripe,session.id,{send}),{sent:true});
  assert.equal(requests.length,1);
  const payload=JSON.parse(requests[0].options.body);
  assert.deepEqual(payload.to,["guest@example.com"]);
  assert.ok(payload.text.includes(GUEST_CONSENT_TEXT));
  assert.ok(payload.text.includes("£14.98"));
  assert.ok(payload.text.includes("£4.99"));
  assert.ok(payload.text.includes("£9.99"));
  assert.ok(payload.text.includes("/api/publications/guest/access?session_id="));
  assert.ok(payload.text.includes("#token="));
  assert.ok(!payload.text.includes("&token="));
  assert.ok(requests[0].options.headers["Idempotency-Key"].endsWith(session.id));
  assert.ok(session.metadata.guest_receipt_sent_at);
  await sendGuestPublicationReceipt(stripe,session.id,{send});
  assert.equal(requests.length,1);
  session.payment_status="unpaid";
  await assert.rejects(sendGuestPublicationReceipt(stripe,session.id,{send}));
  assert.equal(requests.length,1);
  assert.equal(await retrieveGuestOrder(stripe,session.id),null);
});
