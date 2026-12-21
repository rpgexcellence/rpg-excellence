import { isGuestDownload, guestDownloadAuthorized } from "../../../../../lib/publication-guest-access";
import Stripe from "stripe";
import { ISO19011_CODE, hasIso19011ComplimentaryAccess } from "../../../../../lib/iso19011-publication.mjs";
import { iso19011FileName, readIso19011Pdf } from "../../../../../lib/iso19011-publication-storage";
import { isVerifiedPublicationPurchase } from "../../../../../lib/publications.mjs";
import { createClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

function failure(error, status) {
  return Response.json({ error }, { status, headers });
}

export async function GET(request) {
  try {
    const guest = isGuestDownload(request);
    if (guest && !(await guestDownloadAuthorized(request, ISO19011_CODE))) return failure("Guest purchase could not be verified.", 403);
    const supabase = guest ? null : await createClient();
    const { data: { user }, error } = guest ? { data: { user: null }, error: null } : await supabase.auth.getUser();
    if (!guest && (error || !user?.id)) return failure("Sign in to access this download.", 401);

    if (!guest && !hasIso19011ComplimentaryAccess(user)) {
      const id = new URL(request.url).searchParams.get("session_id") ?? "";
      if (!/^cs_(test|live)_[a-zA-Z0-9]+$/.test(id)) {
        return failure("Open the download link from your checkout confirmation.", 400);
      }
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      let session;
      try {
        session = await stripe.checkout.sessions.retrieve(id);
      } catch (error) {
        if (error.code === "resource_missing") return failure("Purchase could not be verified.", 403);
        throw error;
      }
      if (!isVerifiedPublicationPurchase(session, user.id, ISO19011_CODE)) {
        return failure("A completed purchase for this account is required.", 403);
      }
    }

    const pdf = await readIso19011Pdf();
    if (!pdf) return failure("Download is temporarily unavailable.", 503);
    return new Response(pdf, {
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${iso19011FileName}"`,
      },
    });
  } catch {
    return failure("Download is temporarily unavailable. Please try again or contact info@rpgexcellence.com.", 503);
  }
}
