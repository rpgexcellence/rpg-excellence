export const LEADERSHIP_SLUG = "your-first-90-days-as-a-manager";
export const LEADERSHIP_TITLE = "Your First 90 Days as a Manager";
export const LEADERSHIP_ASSET_CODE = "RPG-LEADERSHIP-90";
export const LEADERSHIP_BUNDLE_CODE = "RPG-LEADERSHIP-90-BUNDLE";
export const LEADERSHIP_COURSE = "Elevate Leadership";
export const LEADERSHIP_COURSE_PATH = "/portal/scenario-training/play/lead";
export const LEADERSHIP_COURSE_LISTING = "/pricing?tab=training#scenario-practice";

export const leadershipBook = Object.freeze({
  slug: LEADERSHIP_SLUG,
  title: LEADERSHIP_TITLE,
  desc: "A practical 13-week roadmap for newly appointed managers, with worked examples, reusable templates and three editions to choose from.",
  pages: 142,
  format: "Digital PDF · bundles available",
  image: "/images/publications/your-first-90-days-as-a-manager.webp",
});

const codes = [LEADERSHIP_ASSET_CODE, "RPG-LEADERSHIP-90-PRO", LEADERSHIP_BUNDLE_CODE];
const editions = [
  { label: "Digital Edition", unitAmount: 1499, files: ["guide"], description: "The complete 142-page handbook with embedded posters and reusable practitioner templates." },
  { label: "Professional Edition", unitAmount: 2999, files: ["guide", "toolkit", "posters"], description: "The handbook, 22 editable Word practitioner tools and 16 separate printable A4 posters." },
  { label: "Leadership Development Bundle", unitAmount: 7999, files: ["guide", "toolkit", "posters"], training: true, description: "The Professional Edition with access to RPG’s Elevate Leadership training programme." },
];

export const LEADERSHIP_EDITIONS = editions.map((edition, rank) => Object.freeze({
  ...edition,
  code: codes[rank],
  rank,
  slug: LEADERSHIP_SLUG,
  name: LEADERSHIP_TITLE + " — " + edition.label,
}));

export const leadershipProducts = Object.freeze(Object.fromEntries(
  LEADERSHIP_EDITIONS.map(edition => [edition.code, edition]),
));

export function getLeadershipEdition(code) {
  return Object.hasOwn(leadershipProducts, code) ? leadershipProducts[code] : null;
}

export function leadershipPaymentMetadata(edition, userId) {
  return {
    purchase_type: edition.training ? "scenario_training" : "digital_publication",
    ...(edition.training ? { course: edition.code, learner_id: userId } : {}),
    publication_store: "rpg-leadership-90",
    publication_code: edition.code,
    owner_id: userId,
  };
}

export function leadershipPaidEdition(intent, userId) {
  const { metadata, latest_charge: charge } = intent ?? {};
  const edition = getLeadershipEdition(metadata?.publication_code);
  if (!edition || !userId || metadata.owner_id !== userId ||
      metadata.publication_store !== "rpg-leadership-90" ||
      metadata.purchase_type !== (edition.training ? "scenario_training" : "digital_publication") ||
      (edition.training && (metadata.learner_id !== userId || metadata.course !== edition.code)) ||
      intent.status !== "succeeded" || intent.currency !== "gbp" ||
      intent.amount_received !== edition.unitAmount ||
      !charge || typeof charge !== "object" || !charge.paid || charge.refunded ||
      charge.amount_refunded > 0 || charge.disputed) return null;
  return edition;
}

export async function getPurchasedLeadershipEdition(stripe, userId, sessionId) {
  if (!/^[a-f0-9-]{36}$/i.test(userId)) return null;
  let best = null;
  if (/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId ?? "")) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["payment_intent.latest_charge"] });
      if (session.client_reference_id === userId && session.payment_status === "paid") {
        best = leadershipPaidEdition(session.payment_intent, userId);
      }
    } catch (error) {
      if (error.code !== "resource_missing") throw error;
    }
  }
  if (best?.training) return best;
  const payments = stripe.paymentIntents.search({
    query: `status:'succeeded' AND metadata['publication_store']:'rpg-leadership-90' AND metadata['owner_id']:'${userId}'`,
    expand: ["data.latest_charge"],
    limit: 100,
  });
  try {
    for await (const payment of payments) {
      const edition = leadershipPaidEdition(payment, userId);
      if (edition && (!best || edition.rank > best.rank)) best = edition;
      if (best?.training) break;
    }
  } catch (error) {
    if (!best) throw error;
  }
  return best;
}
