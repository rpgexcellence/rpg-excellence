import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAuthEmails } from "../lib/auth-email.mjs";

const supabaseUrl = "https://example.supabase.co";
const currentAddress = "supplier@example.com";
const newAddress = "supplier-new@example.com";

function authEmail(type, data = {}) {
  return {
    user: { email: currentAddress, new_email: newAddress },
    email_data: { email_action_type: type, ...data },
  };
}

function verificationUrl(body) {
  return new URL(body.split("\n").find(line => line.startsWith("https://")));
}

test("supplier sign-in email includes a numeric code and preserves the callback", () => {
  const callback = "https://www.rpgexcellence.com/auth/callback?next=%2Fsupplier-access%2Fexample";
  const [email] = buildAuthEmails(authEmail("magiclink", {
    token: "123456", token_hash: "link-hash", redirect_to: callback,
  }), supabaseUrl);
  const link = verificationUrl(email.body);
  assert.equal(email.recipient, currentAddress);
  assert.match(email.body, /123456/);
  assert.equal(link.origin, supabaseUrl);
  assert.equal(link.pathname, "/auth/v1/verify");
  assert.equal(link.searchParams.get("type"), "magiclink");
  assert.equal(link.searchParams.get("redirect_to"), callback);
});

test("password recovery preserves the recovery verifier and callback", () => {
  const callback = "https://www.rpgexcellence.com/auth/callback?next=%2Fportal%2Fupdate-password";
  const [email] = buildAuthEmails(authEmail("recovery", {
    token_hash: "reset-hash", redirect_to: callback,
  }), supabaseUrl);
  const link = verificationUrl(email.body);
  assert.equal(link.searchParams.get("type"), "recovery");
  assert.equal(link.searchParams.get("token"), "reset-hash");
  assert.equal(link.searchParams.get("redirect_to"), callback);
});

test("secure email changes only send each address its own code and hash", () => {
  const [current, next] = buildAuthEmails(authEmail("email_change", {
    token: "123456", token_hash_new: "current-hash", token_new: "456789", token_hash: "new-hash",
  }), supabaseUrl);
  assert.equal(current.recipient, currentAddress);
  assert.equal(next.recipient, newAddress);
  assert.equal(verificationUrl(current.body).searchParams.get("token"), "current-hash");
  assert.equal(verificationUrl(next.body).searchParams.get("token"), "new-hash");
  assert.doesNotMatch(current.body, /456789|new-hash/);
  assert.doesNotMatch(next.body, /123456|current-hash/);
});

test("a single email change code is delivered only to the new address", () => {
  const emails = buildAuthEmails(authEmail("email_change", {
    token: "123456", token_hash: "new-hash",
  }), supabaseUrl);
  assert.equal(emails.length, 1);
  assert.equal(emails[0].recipient, newAddress);
  assert.match(emails[0].body, /123456/);
});

test("reauthentication only sends the verification code", () => {
  const [email] = buildAuthEmails(authEmail("reauthentication", {
    token: "123456", token_hash: "should-not-be-sent",
  }), supabaseUrl);
  assert.match(email.body, /123456/);
  assert.doesNotMatch(email.body, /https:|should-not-be-sent/);
});
