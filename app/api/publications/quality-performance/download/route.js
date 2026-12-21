import { isGuestDownload, guestDownloadAuthorized } from "../../../../../lib/publication-guest-access";
import Stripe from "stripe";
import { createAdminClient } from "../../../../../lib/supabase/admin";
import { createClient } from "../../../../../lib/supabase/server";
import { publication, hasPublicationOwnerAccess, isPaidPublicationSession } from "../../../../../lib/quality-performance-publication";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
function error(message, status) { return Response.json({ error: message }, { status, headers: privateHeaders }); }
async function deliverPdf() {
  const storage = createAdminClient().storage;
  const bucketName = "rpg-paid-publications";
  const { data: bucket, error: bucketError } = await storage.getBucket(bucketName);
  if (bucketError || bucket?.public !== false) return error("Download is temporarily unavailable. Please try again.", 503);

  const path = `${publication.slug}/rev-${publication.revision}/${publication.filename}`;
  const { data, error: downloadError } = await storage.from(bucketName).download(path);
  if (downloadError || !data) return error("Download is temporarily unavailable. Please try again.", 503);

  return new Response(data, { headers: { ...privateHeaders, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${publication.filename}"` } });
}
export async function GET(request) {
  try {
    if (isGuestDownload(request)) {
      if (!(await guestDownloadAuthorized(request, publication.code))) return error("Guest purchase could not be verified.", 403);
      return await deliverPdf();
    }
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return error("Sign in with the account used for your purchase.", 401);
    if (hasPublicationOwnerAccess(user)) return await deliverPdf();
    const sessionId = new URL(request.url).searchParams.get("session_id");
    if (!sessionId || !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)) return error("Open the download link from your checkout confirmation.", 400);
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (!isPaidPublicationSession(session, user)) return error("A completed purchase of this publication for this account is required.", 403);
    return await deliverPdf();
  } catch { return error("Download is temporarily unavailable. Please try again.", 503); }
}
