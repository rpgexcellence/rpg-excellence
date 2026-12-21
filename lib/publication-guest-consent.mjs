export const GUEST_CONSENT_VERSION = "digital-immediate-v1";
export const GUEST_CONSENT_TEXT = "I request immediate supply of the digital publications and understand that I lose my cancellation right when supply begins. My statutory rights for faulty digital content are unaffected.";
export function guestContact(body) {
  const name = typeof body?.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name) ||
      !email || email.length > 254 || !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(email) ||
      body?.immediateSupply !== true || body?.consentVersion !== GUEST_CONSENT_VERSION) return null;
  return { name, email };
}
