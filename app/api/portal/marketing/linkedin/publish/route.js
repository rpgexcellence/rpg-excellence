import {
  linkedinConfiguration, linkedInPostUrl, normalizeLinkedInPost, openLinkedInToken, publishLinkedInMemberPost,
} from '../../../../../../lib/commercial-linkedin.mjs';
import {linkedInContext, linkedInReply, linkedInRouteError, memberConnection} from '../../../../../../lib/commercial-linkedin-store';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;
const uncertain = 'Check your LinkedIn profile for this post before making another attempt. RPG could not confirm whether it was published.';

export async function POST(request) {
  try {
    const ctx = await linkedInContext(request);
    const config = linkedinConfiguration();
    if (!config) return linkedInReply({error: 'LinkedIn publishing needs to be configured.'}, 503);
    const raw = await request.text();
    if (raw.length > 20000) return linkedInReply({error: 'This post is too large.'}, 413);
    let input;
    try {
      input = normalizeLinkedInPost(JSON.parse(raw));
    } catch {
      return linkedInReply({error: 'This post could not be read.'}, 400);
    }
    if (!input) return linkedInReply({error: 'Review the post and keep it within 3,000 characters.'}, 400);

    const {data: member, error} = await memberConnection(ctx);
    if (error) throw Error();
    if (!member || Date.parse(member.expires_at) <= Date.now()) {
      return linkedInReply({error: 'Connect your LinkedIn profile before publishing.'}, 409);
    }
    if (member.member_id !== input.memberId) {
      return linkedInReply({error: 'The connected LinkedIn profile has changed. Review the destination and try again.'}, 409);
    }

    const accessToken = openLinkedInToken(member.access_token, config.key, ctx.user.id, member.member_id);
    const attempts = () => ctx.admin.from('commercial_linkedin_posts');
    const record = query => query.eq('user_id', ctx.user.id).eq('member_id', member.member_id).eq('fingerprint', input.fingerprint);
    const {error: reservation} = await attempts().insert({
      user_id: ctx.user.id, member_id: member.member_id, fingerprint: input.fingerprint, status: 'pending',
    });
    if (reservation?.code === '23505') {
      const {data: existing, error: readError} = await record(attempts().select('status,post_urn')).maybeSingle();
      if (readError) throw Error();
      if (existing?.status === 'published') {
        return linkedInReply({published: true, reused: true, url: linkedInPostUrl(existing.post_urn)});
      }
      return linkedInReply({error: uncertain}, 409);
    }
    if (reservation) throw Error();

    const result = await publishLinkedInMemberPost(accessToken, member.member_id, input.post);
    if (result.status === 'published') {
      const {error: receiptError} = await record(attempts().update({
        status: 'published', post_urn: result.urn,
      }));
      return linkedInReply({published: true, url: linkedInPostUrl(result.urn), receiptSaved: !receiptError});
    }
    if (result.status === 'unknown') {
      await record(attempts().update({status: 'unknown'}));
      return linkedInReply({error: uncertain}, 503);
    }

    await record(attempts().delete());
    if (result.code === 401) {
      await ctx.admin.from('commercial_linkedin_members').update({expires_at: new Date().toISOString()})
        .eq('user_id', ctx.user.id).eq('access_token', member.access_token);
      return linkedInReply({error: 'LinkedIn access expired. Reconnect your profile and try again.'}, 409);
    }
    if (result.code === 403) {
      return linkedInReply({error: 'LinkedIn declined publishing permission. Check Share on LinkedIn in the developer app and reconnect.'}, 403);
    }
    if (result.code === 429) {
      return linkedInReply({error: 'LinkedIn is limiting publishing requests. Try again later.'}, 429);
    }
    return linkedInReply({error: 'LinkedIn rejected this post. Review its content and try again.'}, 422);
  } catch (error) {
    return linkedInRouteError(error);
  }
}
