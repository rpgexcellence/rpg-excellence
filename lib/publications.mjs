import { verifiedBasketItems } from "./publication-basket-order.mjs";
import { leadershipProducts } from "./leadership-publication.mjs";
import { ISO19011_CODE, ISO19011_PUBLICATION } from "./iso19011-publication.mjs";
import { ISO45001_CODE, ISO45001_PUBLICATION } from "./iso45001-publication.mjs";
import { ISO14001_CODE, ISO14001_PUBLICATION } from "./iso14001-publication.mjs";
import { GLOBAL_ISO9001_CODE, GLOBAL_ISO9001_PUBLICATION } from "./global-iso9001-publication.mjs";
import { EIGHT_D_CODE, EIGHT_D_PUBLICATION } from "./eight-d-publication.mjs";
import { CLAUSE_PUBLICATIONS } from "./iso9001-clause-publications.mjs";

// Authoritative GBP catalogue shared by checkout and purchase buttons.
export const PUBLICATIONS = Object.freeze({
  ...leadershipProducts,
  ...Object.fromEntries(CLAUSE_PUBLICATIONS.map(p => [p.code, { slug: p.slug, name: p.name, description: p.description, unitAmount: p.unitAmount }])),
  [EIGHT_D_CODE]: EIGHT_D_PUBLICATION,
  [GLOBAL_ISO9001_CODE]: GLOBAL_ISO9001_PUBLICATION,
  [ISO19011_CODE]: ISO19011_PUBLICATION,
  "ENVIRONMENTAL-ASPECTS-GUIDE": { slug: "decoding-environmental-aspects", name: "Decoding Environmental Aspects", description: "30-page practical workbook with five reusable worksheets and four guidance posters, plus a separate printable poster PDF.", unitAmount: 799 },
  "ISO9001-2026-GUIDE": { slug: "decoding-iso-9001-2026", name: "Decoding ISO 9001:2026 — A Practical Guide to Quality Decisions", description: "RPG Excellence independent 33-page PDF publication.", unitAmount: 2999 },
  [ISO14001_CODE]: ISO14001_PUBLICATION,
  [ISO45001_CODE]: ISO45001_PUBLICATION,
  "ISO17025-2017-GUIDE": { slug: "decoding-iso-17025-2017", name: "Decoding ISO/IEC 17025:2017 — Technical Laboratory Competence Guide", description: "RPG Excellence independent 52-page PDF publication.", unitAmount: 2999 },
  "ISO9001-2026-INSIGHTS": { slug: "iso-9001-2026-technical-insights", name: "ISO 9001:2026 — Technical Insights & Poster Collection", description: "Reviewed 53-page collected edition: seven articles, seven chapter covers and 21 supporting posters. All articles, covers and posters are included in one PDF.", unitAmount: 999 },
});
export function getPublication(code) {
  return Object.hasOwn(PUBLICATIONS, code) ? PUBLICATIONS[code] : null;
}
export function isVerifiedPublicationPurchase(session, userId, code) {
  const publication = getPublication(code);
  if (publication && verifiedBasketItems(session, userId).some(item => item.code === code)) return true;
  return Boolean(publication && userId && session?.payment_status === "paid" &&
    session.mode === "payment" && session.metadata?.purchase_type === "digital_publication" &&
    session.metadata?.publication_code === code && session.metadata?.owner_id === userId &&
    (session.amount_total === publication.unitAmount || publication.previousUnitAmounts?.includes(session.amount_total)) &&
    session.currency === "gbp");
}
