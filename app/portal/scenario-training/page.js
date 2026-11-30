import Link from "next/link";
import styles from "./training.module.css";
import { redirect } from "next/navigation";
import Stripe from "stripe";
import { resolveScenarioTrainingTracks } from "../../../lib/scenario-training-access.mjs";
import { createClient } from "../../../lib/supabase/server";
import { scenarioLoginPath, scenarioSessionQuery, SCENARIO_TRACK_NAMES } from "../../../lib/scenario-training.mjs";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "My Scenario Training | RPG Excellence",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const pathwayImages = {
  lead: "/pricing/record.webp",
  audit: "/pricing/review.webp",
  inspect: "/pricing/inspect.webp",
};

const catalogue = "/en/pricing?tab=training#scenario-practice";

export default async function ScenarioTrainingPage({ searchParams }) {
  const query = await searchParams;
  const sessionQuery = scenarioSessionQuery(query?.session_id);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(scenarioLoginPath("/portal/scenario-training" + sessionQuery));

  let tracks;
  try {
    tracks = await resolveScenarioTrainingTracks(user, () => new Stripe(process.env.STRIPE_SECRET_KEY), sessionQuery ? query.session_id : undefined);
  } catch (error) {
    console.error("Unable to verify scenario training access:", error.code || error.type || error.name);
  }

  return (
    <section className={styles.training}>
      <h1>My scenario training</h1>
      {tracks?.size ? <>
        <p>Choose your programme. Your progress saves in this browser. Use the programme’s export options to keep a backup.</p>
        <div className={styles.courses}>{Object.entries(SCENARIO_TRACK_NAMES).filter(([track]) => tracks.has(track)).map(([track, name]) => (
          <article key={track} className={styles.course}>
            <img src={pathwayImages[track]} alt="" width="400" height="200" />
            <div>
              <h2>{name}</h2>
              <a href={`/portal/scenario-training/play/${track}${sessionQuery}`} aria-label={`Open ${name}`}>Open course →</a>
            </div>
          </article>
        ))}</div>
      </> : <p>{!tracks
        ? "We couldn’t check your training access. Refresh the page and try again."
        : sessionQuery
          ? "Your payment is still being verified. Refresh this page in a moment."
          : "There are no scenario training purchases on this account."}</p>}
      <p><Link href={catalogue}>Browse training</Link> · <a href="mailto:info@rpgexcellence.com">Training support</a></p>
    </section>
  );
}
