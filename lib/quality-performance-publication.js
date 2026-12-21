import { verifiedBasketItems } from "./publication-basket-order.mjs";
import { isPlatformOwner } from "./portal-admin-access.js";

export const publication = Object.freeze({
  code: "QUALITY-PERFORMANCE-GUIDE",
  title: "Decoding Quality Performance",
  slug: "decoding-quality-performance",
  amount: 999,
  revision: 2,
  pages: 25,
  currency: "gbp",
  filename: "RPG_Decoding_Quality_Performance_Rev_2_Digital.pdf",
});

export const publicationPrice = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: publication.currency,
}).format(publication.amount / 100);

const previousPrice = 499;

// Reuse the existing authenticated platform-owner policy.
export const hasPublicationOwnerAccess = isPlatformOwner;

export function isPaidPublicationSession(session, user) {
  if (verifiedBasketItems(session, user?.id).some(item => item.code === publication.code)) return true;
  return Boolean(user?.id) && session?.payment_status === "paid" && session?.mode === "payment" &&
    session?.metadata?.purchase_type === "digital_publication" &&
    session?.metadata?.publication_code === publication.code &&
    session?.metadata?.owner_id === user?.id &&
    session?.currency === publication.currency &&
    [publication.amount, previousPrice].includes(session?.amount_total);
}
