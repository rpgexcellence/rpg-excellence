import { isGuestDownload, guestDownloadAuthorized } from "../../../../../lib/publication-guest-access";
import Stripe from "stripe";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "../../../../../lib/supabase/server";
import { isPlatformOwner } from "../../../../../lib/portal-admin-access";
import { isVerifiedPublicationPurchase } from "../../../../../lib/publications.mjs";
import { downloadIso17025File, iso17025BundleIsReady, iso17025Files } from "../../../../../lib/iso17025-publication-storage";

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

function fail(error, status) {
  return Response.json({ error }, { status, headers });
}

function deliver(bytes, filename, type) {
  return new Response(bytes, {
    headers: { ...headers, "Content-Type": type, "Content-Disposition": 'attachment; filename="' + filename + '"' },
  });
}

export async function GET(request) {
  try {
    const guest = isGuestDownload(request);
    if (guest && !(await guestDownloadAuthorized(request, "ISO17025-2017-GUIDE"))) return fail("Guest purchase could not be verified.", 403);
    const supabase = guest ? null : await createClient();
    const { data: { user }, error } = guest ? { data: { user: null }, error: null } : await supabase.auth.getUser();
    if (!guest && (error || !user?.id)) return fail("Sign in with the account used for your purchase.", 401);

    const query = new URL(request.url).searchParams;
    const asset = query.get("asset");
    if (asset !== null && !Object.hasOwn(iso17025Files, asset)) return fail("Publication file not found.", 404);
    if (!guest && !isPlatformOwner(user)) {
      const sessionId = query.get("session_id") ?? "";
      if (!/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)) {
        return fail("Use the download link from your checkout confirmation.", 400);
      }
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      let session;
      try {
        session = await stripe.checkout.sessions.retrieve(sessionId);
      } catch (error) {
        if (error.code === "resource_missing") return fail("Purchase could not be verified.", 403);
        throw error;
      }
      if (!isVerifiedPublicationPurchase(session, user.id, "ISO17025-2017-GUIDE")) {
        return fail("A completed purchase for this account is required.", 403);
      }
    }

    if (asset === null && !(await iso17025BundleIsReady())) {
      const legacy = await readFile(path.join(process.cwd(), "private-assets", "Decoding_ISO_IEC_17025_2017_RPG_Excellence_Expanded_Manuscript.pdf"));
      return deliver(legacy, "Decoding_ISO_IEC_17025_2017_RPG_Excellence.pdf", "application/pdf");
    }

    const file = iso17025Files[asset ?? "guide"];
    const bytes = await downloadIso17025File(file);
    if (!bytes) return fail("This download is temporarily unavailable.", 503);
    return deliver(bytes, file.name, file.type);
  } catch {
    return fail("Download is temporarily unavailable. Please try again or contact info@rpgexcellence.com.", 503);
  }
}
