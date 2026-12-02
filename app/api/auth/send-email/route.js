import { getVercelOidcToken } from "@vercel/oidc";
import { Webhook } from "standardwebhooks";
import { buildAuthEmails } from "../../../../lib/auth-email.mjs";

export const runtime = "nodejs";

const audience = "api://AzureADTokenExchange";
const graphSender = "info@rpgexcellence.com";

function hookError(status, message) {
  return Response.json({ error: { http_code: status, message } }, { status });
}

export async function POST(request) {
  const hookSecret = process.env.AUTH_EMAIL_HOOK_SECRET;
  const tenantId = process.env.AUTH_EMAIL_ENTRA_TENANT_ID;
  const clientId = process.env.AUTH_EMAIL_ENTRA_CLIENT_ID;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!hookSecret?.startsWith("v1,whsec_") || !tenantId || !clientId || !supabaseUrl) {
    return hookError(503, "Authentication email delivery is unavailable.");
  }

  let payload;
  try {
    const body = await request.text();
    payload = new Webhook(hookSecret.slice(3)).verify(body, Object.fromEntries(request.headers));
  } catch {
    return hookError(401, "Invalid email hook signature.");
  }

  let emails;
  try {
    emails = buildAuthEmails(payload, supabaseUrl);
  } catch {
    return hookError(400, "Invalid authentication email request.");
  }

  try {
    const signal = AbortSignal.timeout(4500);
    const assertion = await getVercelOidcToken({ audience });
    const tokenResponse = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/oauth2/v2.0/token`, {
      method: "POST",
      body: new URLSearchParams({
        client_id: clientId,
        client_assertion: assertion,
        client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
        grant_type: "client_credentials",
        scope: "https://graph.microsoft.com/.default",
      }),
      signal,
    });
    if (!tokenResponse.ok) {
      console.error("Auth email Microsoft token exchange failed", { status: tokenResponse.status });
      return hookError(503, "Authentication email delivery is unavailable.");
    }
    const { access_token: accessToken } = await tokenResponse.json();
    if (typeof accessToken !== "string" || !accessToken) {
      return hookError(503, "Authentication email delivery is unavailable.");
    }

    const results = await Promise.all(emails.map(({ recipient, subject, body }) => fetch(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(graphSender)}/sendMail`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: {
            subject,
            body: { contentType: "Text", content: body },
            toRecipients: [{ emailAddress: { address: recipient } }],
          },
          saveToSentItems: false,
        }),
        signal,
      },
    )));
    const failure = results.find(response => response.status !== 202);
    if (failure) {
      console.error("Auth email Microsoft Graph delivery request failed", { status: failure.status });
      return hookError(503, "Authentication email delivery is unavailable.");
    }
    // Supabase validates the content type even when the hook has no output fields.
    return Response.json({});
  } catch (error) {
    console.error("Auth email Microsoft delivery request did not complete", { errorType: error?.name });
    return hookError(503, "Authentication email delivery is unavailable.");
  }
}
