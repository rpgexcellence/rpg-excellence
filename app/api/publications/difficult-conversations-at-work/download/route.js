import Stripe from "stripe";
import { createClient } from "../../../../../lib/supabase/server";
import { isPlatformOwner } from "../../../../../lib/portal-admin-access";
import { CONVERSATIONS_STORE, getPurchasedLeadershipEdition } from "../../../../../lib/leadership-publication.mjs";
import { leadershipFiles, readLeadershipFile } from "../../../../../lib/leadership-publication-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "Vercel-CDN-Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

export async function GET(request) {
  const fail = (error, status) => Response.json({ error }, { status, headers });
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user?.id) return fail("Sign in to access this download.", 401);
    const query = new URL(request.url).searchParams;
    const kind = query.get("file");
    if (!["conversations", "guide"].includes(kind)) return fail("Publication file not found.", 404);

    if (!isPlatformOwner(user)) {
      const edition = await getPurchasedLeadershipEdition(new Stripe(process.env.STRIPE_SECRET_KEY), user.id, query.get("session_id"), CONVERSATIONS_STORE);
      if (!edition?.files.includes(kind)) return fail("A purchase that includes this file is required.", 403);
    }
    const content = await readLeadershipFile(kind);
    if (!content) return fail("Download is temporarily unavailable.", 503);
    return new Response(content, { headers: {
      ...headers,
      "Content-Type": leadershipFiles[kind].type,
      "Content-Disposition": `attachment; filename="${leadershipFiles[kind].name}"`,
    } });
  } catch {
    return fail("Download is temporarily unavailable. Please try again or contact info@rpgexcellence.com.", 503);
  }
}
