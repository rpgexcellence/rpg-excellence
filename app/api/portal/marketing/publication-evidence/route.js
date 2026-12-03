import {commercialContext} from '../../../../../lib/commercial-store';
import {publicationMarketingEvidence, validPublicationSlug} from '../../../../../lib/publication-marketing-evidence';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 45;

const reply = (body, status = 200) => Response.json(body, {
  status, headers: {'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow'},
});

export async function GET(request) {
  try { await commercialContext(); }
  catch (error) { return reply({error: 'Commercial Hub access is required.'}, error.status || 503); }

  const slug = new URL(request.url).searchParams.get('publication');
  if (!validPublicationSlug(slug)) return reply({error: 'Select a publication.'}, 400);
  try { return reply(await publicationMarketingEvidence(slug)); }
  catch { return reply({error: 'Publication evidence is temporarily unavailable.'}, 503); }
}
