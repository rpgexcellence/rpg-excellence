import test from "node:test";
import assert from "node:assert/strict";
import { CONSENT_LIFETIME, makeConsent, readConsent, analyticsAllowed, publicAnalyticsPath,
  optionalCookieNames, clearOptionalCookies } from "../lib/cookie-consent.mjs";
const now = 1800000000000;
const valid = (allowed) => JSON.stringify(makeConsent(allowed, now));
test("legacy, invalid and missing preferences fail closed", () => {
  for (const raw of [null, "analytics", "essential", "bad", "{}", '{"essential":true,"analytics":true}']) {
    assert.equal(readConsent(raw, now), null);
    assert.equal(analyticsAllowed(raw, "/en", now), false);
  }
});
test("only an affirmative current record enables public page measurement", () => {
  assert.equal(analyticsAllowed(valid(true), "/en", now), true);
  assert.equal(analyticsAllowed(valid(false), "/en", now), false);
  assert.equal(analyticsAllowed(valid(true), "/en", now + CONSENT_LIFETIME), false);
  assert.equal(readConsent(valid(true), now - 1), null);
});
test("private, token-bearing and unknown routes excluded", () => {
  for (const p of ["/portal","/portal/login","/verify-mfa","/auth/callback","/audit-actions/abc","/en/unknown","/en/publications/123","/en?secret=1","/en/contact"]) {
    assert.equal(publicAnalyticsPath(p), false, p);
  }
  assert.equal(publicAnalyticsPath("/en/iso-9001"), true);
});
test("optional cookie cleanup leaves authentication and preference records alone", () => {
  const header = "_ga=1; _ga_ABC=2; _clck=3; _clsk=4; sb-test-auth-token=secret; audit_action_token=secret";
  assert.deepEqual(optionalCookieNames(header), ["_ga", "_ga_ABC", "_clck", "_clsk"]);
  const writes = [];
  const doc = { get cookie() { return header; }, set cookie(value) { writes.push(value); } };
  clearOptionalCookies(doc, "www.rpgexcellence.com");
  assert.ok(writes.length > 0);
  assert.ok(writes.every(value => !value.includes("auth-token") && !value.includes("audit_action_token")));
});

test("withdrawal disables Google and limits cleanup to optional cookies", async () => {
  const { disableAnalytics, GA_ID } = await import("../lib/cookie-consent.mjs");
  const writes = [];
  globalThis.window = { location: { hostname: "www.rpgexcellence.com" } };
  globalThis.document = { get cookie() { return "_ga=1; sb-test-auth-token=auth"; },
    set cookie(value) { writes.push(value); } };
  try {
    disableAnalytics();
    assert.equal(window["ga-disable-" + GA_ID], true);
    assert.ok(writes.every(entry => entry.startsWith("_ga=")));
    assert.ok(writes.length > 0);
  } finally { delete globalThis.window; delete globalThis.document; }
});
