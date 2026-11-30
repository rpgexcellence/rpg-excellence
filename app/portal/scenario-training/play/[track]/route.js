import { createHash, randomBytes } from "node:crypto";
import Stripe from "stripe";
import { resolveScenarioTrainingTracks } from "../../../../../lib/scenario-training-access.mjs";
import { downloadScenarioTraining } from "../../../../../lib/scenario-training-storage";
import { createClient } from "../../../../../lib/supabase/server";
import { scenarioLoginPath, scenarioSessionQuery, SCENARIO_TRACK_NAMES } from "../../../../../lib/scenario-training.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

async function trainingDocument(track, userId, nonce) {
  const document = await downloadScenarioTraining(track);
  if (!document) throw new Error("Training document is unavailable.");
  const storageScope = createHash("sha256").update(userId).digest("hex").slice(0, 24);
  return document.replaceAll("__RPG_SCRIPT_NONCE__", nonce).replaceAll("__RPG_STORAGE_SCOPE__", storageScope);
}

export async function GET(request, { params }) {
  const { track } = await params;
  if (!Object.hasOwn(SCENARIO_TRACK_NAMES, track)) return new Response("Training programme not found.", { status: 404, headers });

  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id");
  const sessionQuery = scenarioSessionQuery(sessionId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new Response(null, { status: 303, headers: {
      ...headers, Location: scenarioLoginPath(url.pathname + sessionQuery),
    } });
  }

  try {
    const tracks = await resolveScenarioTrainingTracks(user, () => new Stripe(process.env.STRIPE_SECRET_KEY), sessionQuery ? sessionId : undefined);
    if (!tracks.has(track)) return new Response(null, { status: 303, headers: {
      ...headers, Location: "/portal/scenario-training" + sessionQuery,
    } });
    const nonce = randomBytes(18).toString("base64");
    return new Response(await trainingDocument(track, user.id, nonce), {
      headers: {
        ...headers,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      },
    });
  } catch (error) {
    console.error("Unable to open scenario training:", error.code || error.type || error.name);
    return new Response("Training access is temporarily unavailable. Please try again.", { status: 503, headers });
  }
}
