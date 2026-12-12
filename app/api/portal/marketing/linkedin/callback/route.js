import {cookies} from 'next/headers';
import {
  exchangeLinkedInCode, LINKEDIN_COOKIE, linkedinConfiguration, linkedInMember,
  sealLinkedInToken, verifyLinkedInAuthorization,
} from '../../../../../../lib/commercial-linkedin.mjs';
import {linkedInContext, linkedInRedirect, linkedInReturnUrl} from '../../../../../../lib/commercial-linkedin-store';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(request) {
  let outcome = 'failed';
  try {
    const {admin, user} = await linkedInContext();
    const config = linkedinConfiguration();
    const params = new URL(request.url).searchParams;
    const cookie = (await cookies()).get(LINKEDIN_COOKIE)?.value;
    const flow = config && verifyLinkedInAuthorization(cookie, params.get('state'), user.id, config.key);
    if (!flow) throw Error();
    if (params.has('error')) {
      outcome = 'cancelled';
      throw Error();
    }
    const code = params.get('code');
    if (!code || code.length > 4096) throw Error();
    const {accessToken, expiresAt} = await exchangeLinkedInCode(config, code);
    const {memberId, name} = await linkedInMember(accessToken);
    const {error} = await admin.from('commercial_linkedin_members').upsert({
      user_id: user.id, member_id: memberId, member_name: name,
      access_token: sealLinkedInToken(accessToken, config.key, user.id, memberId),
      expires_at: expiresAt, consented_at: new Date(flow.consentedAt).toISOString(),
    });
    if (error) throw Error();
    outcome = 'connected';
  } catch {
    // OAuth errors and token material stay out of redirects and application logs.
  }
  return linkedInRedirect(linkedInReturnUrl(outcome), '', 0);
}
