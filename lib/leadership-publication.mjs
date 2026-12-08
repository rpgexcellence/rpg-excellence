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
  desc: "A practical 13-week roadmap for newly appointed managers, with worked examples, reusable templates and four editions to choose from.",
  pages: 142,
  format: "Digital PDF · bundles available",
  image: "/images/publications/your-first-90-days-as-a-manager.webp",
});

export const FIRST_90_STORE = "rpg-leadership-90";
export const CONVERSATIONS_STORE = "rpg-difficult-conversations";
export const CONVERSATIONS_ASSET_CODE = "RPG-DIFFICULT-CONVERSATIONS";

export const conversationsBook = Object.freeze({
  slug: "difficult-conversations-at-work",
  title: "Difficult Conversations at Work",
  desc: "An illustrated practitioner handbook with 48 worked conversations, 24 tools and eight linked workplace simulation episodes.",
  pages: 180,
  format: "Digital PDF · bundles available",
  image: "/images/publications/difficult-conversations-at-work.webp",
});

const codes = [LEADERSHIP_ASSET_CODE, "RPG-LEADERSHIP-90-PRO", LEADERSHIP_BUNDLE_CODE, "RPG-LEADERSHIP-COMPLETE"];
const editions = [
  { label: "Digital Edition", unitAmount: 1499, files: ["guide"], description: "The complete 142-page handbook with embedded posters and reusable practitioner templates." },
  { label: "Professional Edition", unitAmount: 2999, files: ["guide", "toolkit", "posters"], description: "The handbook, 22 editable Word practitioner tools and 16 separate printable A4 posters." },
  { label: "Leadership Development Bundle", unitAmount: 7999, files: ["guide", "toolkit", "posters"], training: true, description: "The Professional Edition with access to RPG’s Elevate Leadership training programme." },
  { label: "Leadership Complete Bundle", unitAmount: 8999, files: ["guide", "conversations", "toolkit", "posters"], training: true, description: "Both leadership handbook PDFs, 22 editable Word practitioner tools and 16 separate printable A4 posters from Your First 90 Days as a Manager, and access to Elevate Leadership training." },
];

export const LEADERSHIP_EDITIONS = editions.map((edition, rank) => Object.freeze({
  ...edition,
  code: codes[rank],
  rank,
  slug: LEADERSHIP_SLUG,
  store: FIRST_90_STORE,
  name: LEADERSHIP_TITLE + " — " + edition.label,
}));

const conversationTiers = [
  { code: CONVERSATIONS_ASSET_CODE, label: "Publication only", unitAmount: 1699, files: ["conversations"], description: "The complete illustrated handbook PDF with worked conversations, posters and practitioner tools." },
  { code: "RPG-DIFFICULT-CONVERSATIONS-TRAINING", label: "Publication + Leadership Training", unitAmount: 3999, files: ["conversations"], training: true, description: "The complete illustrated handbook PDF with access to Elevate Leadership training." },
  { code: "RPG-DIFFICULT-CONVERSATIONS-PRO", label: "Leadership Professional Bundle", unitAmount: 5999, files: ["conversations", "guide"], training: true, description: "Difficult Conversations at Work and Your First 90 Days as a Manager as digital PDFs, with access to Elevate Leadership training." },
];

export const CONVERSATIONS_EDITIONS = conversationTiers.map((edition, rank) => Object.freeze({
  ...edition, rank, slug: conversationsBook.slug, store: CONVERSATIONS_STORE,
  name: conversationsBook.title + " — " + edition.label,
}));

export const leadershipProducts = Object.freeze(Object.fromEntries(
  [...LEADERSHIP_EDITIONS, ...CONVERSATIONS_EDITIONS].map(edition => [edition.code, edition]),
));

export function getLeadershipEdition(code) {
  return Object.hasOwn(leadershipProducts, code) ? leadershipProducts[code] : null;
}

export function leadershipPaymentMetadata(edition, userId) {
  return {
    purchase_type: edition.training ? "scenario_training" : "digital_publication",
    ...(edition.training ? { course: edition.code, learner_id: userId } : {}),
    publication_store: edition.store,
    publication_code: edition.code,
    owner_id: userId,
  };
}

export function leadershipPaidEdition(intent, userId) {
  const { metadata, latest_charge: charge } = intent ?? {};
  const edition = getLeadershipEdition(metadata?.publication_code);
  if (!edition || !userId || metadata.owner_id !== userId ||
      metadata.publication_store !== edition.store ||
      metadata.purchase_type !== (edition.training ? "scenario_training" : "digital_publication") ||
      (edition.training && (metadata.learner_id !== userId || metadata.course !== edition.code)) ||
      intent.status !== "succeeded" || intent.currency !== "gbp" ||
      intent.amount_received !== edition.unitAmount ||
      !charge || typeof charge !== "object" || !charge.paid || charge.refunded ||
      charge.amount_refunded > 0 || charge.disputed) return null;
  return edition;
}

export async function getPurchasedLeadershipEdition(stripe, userId, sessionId, store = FIRST_90_STORE) {
  if (![FIRST_90_STORE, CONVERSATIONS_STORE].includes(store) || !/^[a-f0-9-]{36}$/i.test(userId)) return null;
  let best = null;
  if (/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId ?? "")) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["payment_intent.latest_charge"] });
      if (session.client_reference_id === userId && session.payment_status === "paid") {
        const edition = leadershipPaidEdition(session.payment_intent, userId);
        if (edition?.store === store) best = edition;
      }
    } catch (error) {
      if (error.code !== "resource_missing") throw error;
    }
  }
  const maxRank = (store === FIRST_90_STORE ? LEADERSHIP_EDITIONS : CONVERSATIONS_EDITIONS).at(-1).rank;
  if (best?.rank === maxRank) return best;
  const payments = stripe.paymentIntents.search({
    query: `status:'succeeded' AND metadata['publication_store']:'${store}' AND metadata['owner_id']:'${userId}'`,
    expand: ["data.latest_charge"],
    limit: 100,
  });
  try {
    for await (const payment of payments) {
      const edition = leadershipPaidEdition(payment, userId);
      if (edition?.store === store && (!best || edition.rank > best.rank)) best = edition;
      if (best?.rank === maxRank) break;
    }
  } catch (error) {
    if (!best) throw error;
  }
  return best;
}
