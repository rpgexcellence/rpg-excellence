import {linkedinConfiguration} from '../../../../../lib/commercial-linkedin.mjs';
import {linkedInContext, linkedInReply, linkedInRouteError, memberConnection} from '../../../../../lib/commercial-linkedin-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const ctx = await linkedInContext();
    if (!linkedinConfiguration()) return linkedInReply({state: 'configuration_required'});
    const {data, error} = await memberConnection(ctx);
    if (error) return linkedInReply({state: 'storage_required'});
    if (!data) return linkedInReply({state: 'disconnected'});
    const state = Date.parse(data.expires_at) > Date.now() ? 'connected' : 'expired';
    return linkedInReply({state, memberId: data.member_id, name: data.member_name});
  } catch (error) {
    return linkedInRouteError(error);
  }
}

export async function DELETE(request) {
  try {
    const {admin, user} = await linkedInContext(request);
    const {error} = await admin.from('commercial_linkedin_members').delete().eq('user_id', user.id);
    if (error) throw Error();
    return linkedInReply({state: 'disconnected'});
  } catch (error) {
    return linkedInRouteError(error);
  }
}
