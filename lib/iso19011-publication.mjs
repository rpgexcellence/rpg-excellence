export const ISO19011_CODE = "ISO19011-2026-GUIDE";

export const ISO19011_PUBLICATION = Object.freeze({
  slug: "decoding-iso-19011-2026",
  name: "Decoding ISO 19011:2026",
  subtitle: "An Internal Auditor’s Guide to Planning, Evidence and Effective Follow-up",
  description: "A 72-page field guide to risk-based audit planning, reliable evidence and corrective-action verification. Includes a worked manufacturing audit and ten reusable forms.",
  unitAmount: 2499,
  pages: 72,
  image: "/images/publications/decoding-iso-19011-2026.webp",
});

const complimentaryEmails = new Set([
  "r.pereszczako@sky.com",
  "info@rpgexcellence.com",
]);

export function hasIso19011ComplimentaryAccess(user) {
  return Boolean(user?.id && user.email_confirmed_at) &&
    complimentaryEmails.has(user.email?.trim().toLowerCase());
}
