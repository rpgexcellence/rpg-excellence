export const ISO19011_CODE = "ISO19011-2026-GUIDE";

export const ISO19011_PUBLICATION = Object.freeze({
  slug: "decoding-iso-19011-2026",
  name: "Decoding ISO 19011:2026",
  subtitle: "A Practical Guide to the Updated Guidelines for Auditing Management Systems",
  description: "A 74-page practitioner’s guide to delivering effective, risk-based audits and supporting continual improvement. Includes a worked manufacturing audit and ten reusable forms.",
  unitAmount: 2499,
  pages: 74,
  image: "/images/publications/decoding-iso-19011-2026-c747e989.webp",
});

const complimentaryEmails = new Set([
  "r.pereszczako@sky.com",
  "info@rpgexcellence.com",
]);

export function hasIso19011ComplimentaryAccess(user) {
  return Boolean(user?.id && user.email_confirmed_at) &&
    complimentaryEmails.has(user.email?.trim().toLowerCase());
}
