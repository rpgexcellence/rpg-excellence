import Stripe from "stripe";
import { ISO19011_CODE, hasIso19011ComplimentaryAccess } from "../../../../../lib/iso19011-publication.mjs";
import { getPrivateIso19011Storage, iso19011FileName, iso19011FileSize, iso19011ObjectPath } from "../../../../../lib/iso19011-publication-storage";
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
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user?.id) return failure("Sign in to access this download.", 401);

    if (!hasIso19011ComplimentaryAccess(user)) {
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

    const storage = await getPrivateIso19011Storage();
    if (!storage) return failure("Download is temporarily unavailable.", 503);
    const { data, error: downloadError } = await storage.download(iso19011ObjectPath);
    if (downloadError || !data || data.size !== iso19011FileSize) {
      return failure("Download is temporarily unavailable.", 503);
    }
    return new Response(data, {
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
