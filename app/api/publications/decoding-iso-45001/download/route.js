import { isGuestDownload, guestDownloadAuthorized } from "../../../../../lib/publication-guest-access";
import Stripe from "stripe";
import { ISO45001_CODE } from "../../../../../lib/iso45001-publication.mjs";
import { isPlatformOwner } from "../../../../../lib/portal-admin-access";
import { ISO45001_FILES, readIso45001File } from "../../../../../lib/iso45001-publication-storage";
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
    if (guest && !(await guestDownloadAuthorized(request, ISO45001_CODE))) return failure("Guest purchase could not be verified.", 403);
    const supabase = guest ? null : await createClient();
    const { data: { user }, error } = guest ? { data: { user: null }, error: null } : await supabase.auth.getUser();
    if (!guest && (error || !user?.id)) return failure("Sign in to access this download.", 401);

    const query = new URL(request.url).searchParams;
    const kind = query.get("file") ?? "guide";
    if (!Object.hasOwn(ISO45001_FILES, kind)) return failure("Download not found.", 404);

    if (!guest && !isPlatformOwner(user)) {
      const id = query.get("session_id") ?? "";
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
      if (!isVerifiedPublicationPurchase(session, user.id, ISO45001_CODE)) {
        return failure("A completed purchase for this account is required.", 403);
      }
    }

    const file = ISO45001_FILES[kind];
    const bytes = await readIso45001File(kind);
    if (!bytes) return failure("Download is temporarily unavailable.", 503);
    return new Response(bytes, {
      headers: {
        ...headers,
        "Content-Type": file.type,
        "Content-Disposition": `attachment; filename="${file.name}"`,
      },
    });
  } catch {
    return failure("Download is temporarily unavailable. Please try again or contact info@rpgexcellence.com.", 503);
  }
}
