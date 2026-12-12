import 'server-only';
import {NextResponse} from 'next/server';
import {commercialContext} from './commercial-store';
import {LINKEDIN_COOKIE, LINKEDIN_ORIGIN} from './commercial-linkedin.mjs';

const privateHeaders = {'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer'};

export function linkedInReply(body, status = 200) {
  return NextResponse.json(body, {status, headers: privateHeaders});
}

export function linkedInRedirect(url, cookie, maxAge) {
  const response = NextResponse.redirect(url, {status: 303, headers: privateHeaders});
  if (cookie !== undefined) response.cookies.set(LINKEDIN_COOKIE, cookie, {
    httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge,
  });
  return response;
}

export function linkedInReturnUrl(outcome) {
  const url = new URL('/portal/marketing?view=publication-discovery', LINKEDIN_ORIGIN);
  url.searchParams.set('linkedin', outcome);
  return url;
}

export function linkedInRouteError(error) {
  if (error.status === 401 || error.status === 404 || error.status === 403) {
    return linkedInReply({error: 'LinkedIn publishing is unavailable to this session.'}, error.status);
  }
  return linkedInReply({error: 'The LinkedIn integration could not complete this request.'}, 503);
}

export async function linkedInContext(request) {
  if (request && request.headers.get('origin') !== LINKEDIN_ORIGIN) {
    throw Object.assign(Error('Invalid origin'), {status: 403});
  }
  return commercialContext();
}

export function memberConnection({admin, user}) {
  return admin.from('commercial_linkedin_members').select('member_id,member_name,expires_at,access_token')
    .eq('user_id', user.id).maybeSingle();
}
