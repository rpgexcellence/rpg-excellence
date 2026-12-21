import { isGuestDownload, guestDownloadAuthorized } from "../../../../../lib/publication-guest-access";
import Stripe from "stripe";
import { createClient } from "../../../../../lib/supabase/server";
import { isPlatformOwner } from "../../../../../lib/portal-admin-access";
import { GLOBAL_ISO9001_CODE } from "../../../../../lib/global-iso9001-publication.mjs";
import { isVerifiedPublicationPurchase } from "../../../../../lib/publications.mjs";
import { GLOBAL_ISO9001_FILES, getPrivateGlobalIso9001Storage, globalIso9001Path } from "../../../../../lib/global-iso9001-publication-storage";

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
    if (guest && !(await guestDownloadAuthorized(request, GLOBAL_ISO9001_CODE))) return failure("Guest purchase could not be verified.", 403);
    const supabase = guest ? null : await createClient();
    const { data: { user }, error } = guest ? { data: { user: null }, error: null } : await supabase.auth.getUser();
    if (!guest && (error || !user?.id)) return failure("Sign in to access this download.", 401);
    const query = new URL(request.url).searchParams;
    const asset = query.get("asset") ?? "guide";
    if (!Object.hasOwn(GLOBAL_ISO9001_FILES, asset)) return failure("Publication file not found.", 404);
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
      if (!isVerifiedPublicationPurchase(session, user.id, GLOBAL_ISO9001_CODE)) {
        return failure("A completed purchase for this account is required.", 403);
      }
    }
    const file = GLOBAL_ISO9001_FILES[asset];
    const storage = await getPrivateGlobalIso9001Storage(file);
    if (!storage) return failure("Download is temporarily unavailable.", 503);
    if (asset === "posters") {
      const { data, error: signingError } = await storage.createSignedUrl(
        globalIso9001Path(file), 120, { download: file.name }
      );
      if (signingError || !data?.signedUrl) return failure("Download is temporarily unavailable.", 503);
      return new Response(null, { status: 303, headers: { ...headers, Location: data.signedUrl } });
    }
    const { data, error: downloadError } = await storage.download(globalIso9001Path(file));
    if (downloadError || !data || data.size !== file.size) return failure("Download is temporarily unavailable.", 503);
    return new Response(data, {
      headers: { ...headers, "Content-Type": file.type, "Content-Disposition": 'attachment; filename="' + file.name + '"' },
    });
  } catch {
    return failure("Download is temporarily unavailable. Please try again or contact info@rpgexcellence.com.", 503);
  }
}
