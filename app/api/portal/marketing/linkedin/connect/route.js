import {createLinkedInAuthorization, LINKEDIN_STATE_TTL, linkedinConfiguration} from '../../../../../../lib/commercial-linkedin.mjs';
import {linkedInContext, linkedInRedirect, linkedInReturnUrl, linkedInRouteError, memberConnection} from '../../../../../../lib/commercial-linkedin-store';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const ctx = await linkedInContext(request);
    const input = await request.formData();
    if (input.get('linkedinConsent') !== 'yes') return linkedInRedirect(linkedInReturnUrl('consent_required'));
    const config = linkedinConfiguration();
    if (!config) return linkedInRedirect(linkedInReturnUrl('setup'));
    const {error} = await memberConnection(ctx);
    if (error) return linkedInRedirect(linkedInReturnUrl('setup'));
    const flow = createLinkedInAuthorization(config, ctx.user.id);
    return linkedInRedirect(flow.url, flow.cookie, LINKEDIN_STATE_TTL);
  } catch (error) {
    return linkedInRouteError(error);
  }
}
