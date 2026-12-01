const subjects = {
  signup: "Confirm your RPG Excellence account",
  invite: "Accept your RPG Excellence account invitation",
  magiclink: "Sign in to RPG Excellence",
  email: "Sign in to RPG Excellence",
  recovery: "Reset your RPG Excellence password",
  email_change: "Confirm your RPG Excellence email change",
  reauthentication: "Verify your RPG Excellence session",
  password_changed_notification: "Your RPG Excellence password was changed",
  email_changed_notification: "Your RPG Excellence email address was changed",
  phone_changed_notification: "Your RPG Excellence phone number was changed",
  identity_linked_notification: "A sign-in method was added to your RPG Excellence account",
  identity_unlinked_notification: "A sign-in method was removed from your RPG Excellence account",
  mfa_factor_enrolled_notification: "An MFA method was added to your RPG Excellence account",
  mfa_factor_unenrolled_notification: "An MFA method was removed from your RPG Excellence account",
};

export function buildAuthEmails({ user, email_data: data }, supabaseUrl) {
  const type = data?.email_action_type;
  if (!Object.hasOwn(subjects, type)) throw new Error("Unsupported Auth email action");

  function message(recipient, code, hash) {
    if (typeof recipient !== "string" || !/^[^\s@]+@[^\s@]+$/.test(recipient)) {
      throw new Error("Missing Auth email recipient");
    }
    const subject = subjects[type];
    if (type.endsWith("_notification")) {
      return { recipient, subject, body: `${subject}. If you did not make this change, contact RPG Excellence support.` };
    }

    const lines = [`Hello,`, ``, `${subject}.`];
    if (hash && type !== "reauthentication") {
      const link = new URL("/auth/v1/verify", supabaseUrl);
      link.searchParams.set("token", hash);
      link.searchParams.set("type", type === "email" ? "magiclink" : type);
      if (data.redirect_to) link.searchParams.set("redirect_to", data.redirect_to);
      lines.push("", "Open this link to continue:", link.href);
    }
    if (code) lines.push("", `Your verification code is ${code}.`);
    if (lines.length === 3) throw new Error("Missing Auth verification data");
    lines.push("", "If you did not request this, you can ignore this email.");
    return { recipient, subject, body: lines.join("\n") };
  }

  if (type === "email_change") {
    const newCode = data.token_new || (data.token_hash_new ? undefined : data.token);
    const newAddress = message(user?.new_email, newCode, data.token_hash);
    return data.token_hash_new
      ? [message(user?.email, data.token, data.token_hash_new), newAddress]
      : [newAddress];
  }
  return [message(user?.email, data.token, data.token_hash)];
}
