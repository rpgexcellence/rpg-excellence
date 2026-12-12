import {createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual} from 'node:crypto';

export const LINKEDIN_ORIGIN = 'https://www.rpgexcellence.com';
export const LINKEDIN_PATH = '/api/portal/marketing/linkedin';
export const LINKEDIN_CALLBACK = LINKEDIN_ORIGIN + LINKEDIN_PATH + '/callback';
export const LINKEDIN_COOKIE = '__Host-rpg-commercial-linkedin';
export const LINKEDIN_STATE_TTL = 600;
const scopes = 'openid profile w_member_social';
const memberIdPattern = /^[A-Za-z0-9_-]{1,128}$/;
const postUrnPattern = /^urn:li:(?:share|ugcPost):\d{1,30}$/;

export function linkedinConfiguration(env = process.env) {
  const clientId = env.RPG_LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = env.RPG_LINKEDIN_CLIENT_SECRET?.trim();
  const encodedKey = env.RPG_LINKEDIN_TOKEN_KEY?.trim() || '';
  const key = Buffer.from(encodedKey, 'base64');
  return clientId && clientSecret && key.length === 32 && key.toString('base64') === encodedKey
    ? {clientId, clientSecret, key}
    : null;
}

function seal(data, key, context) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from('rpg-linkedin-v1:' + context));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(data)), cipher.final()]);
  return [iv, encrypted, cipher.getAuthTag()].map(part => part.toString('base64url')).join('.');
}

function unseal(value, key, context) {
  const [iv, encrypted, tag] = value.split('.').map(part => Buffer.from(part, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from('rpg-linkedin-v1:' + context));
  decipher.setAuthTag(tag);
  return JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString());
}

export function createLinkedInAuthorization(config, userId, now = Date.now()) {
  const state = randomBytes(32).toString('base64url');
  const url = new URL('https://www.linkedin.com/oauth/v2/authorization');
  url.search = new URLSearchParams({
    response_type: 'code', client_id: config.clientId, redirect_uri: LINKEDIN_CALLBACK, scope: scopes, state,
  }).toString();
  return {url: url.href, cookie: seal({state, userId, consentedAt: now, expires: now + LINKEDIN_STATE_TTL * 1000}, config.key, 'oauth')};
}

export function verifyLinkedInAuthorization(cookie, state, userId, key, now = Date.now()) {
  if (!cookie || typeof state !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(state)) return false;
  try {
    const flow = unseal(cookie, key, 'oauth');
    if (flow.userId !== userId || !Number.isFinite(flow.consentedAt) || flow.consentedAt > now ||
        flow.expires <= now || !timingSafeEqual(Buffer.from(flow.state), Buffer.from(state))) return false;
    return flow;
  } catch {
    return false;
  }
}

export function sealLinkedInToken(token, key, userId, memberId) {
  return seal(token, key, userId + ':' + memberId);
}

export function openLinkedInToken(token, key, userId, memberId) {
  return unseal(token, key, userId + ':' + memberId);
}

const providerOptions = () => ({cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000)});

export async function exchangeLinkedInCode(config, code, fetcher = fetch) {
  const response = await fetcher('https://www.linkedin.com/oauth/v2/accessToken', {
    ...providerOptions(),
    method: 'POST',
    headers: {'Content-Type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, redirect_uri: LINKEDIN_CALLBACK,
      client_id: config.clientId, client_secret: config.clientSecret,
    }),
  });
  if (!response.ok) throw Error('LinkedIn could not exchange the authorization code.');
  const token = await response.json();
  if (typeof token.access_token !== 'string' || !token.access_token || !Number.isSafeInteger(token.expires_in) ||
      token.expires_in < 1 || token.expires_in > 365 * 86400 ||
      (token.scope && !String(token.scope).split(/[\s,]+/).includes('w_member_social'))) {
    throw Error('LinkedIn did not grant publishing access.');
  }
  return {accessToken: token.access_token, expiresAt: new Date(Date.now() + token.expires_in * 1000).toISOString()};
}

export async function linkedInMember(accessToken, fetcher = fetch) {
  const response = await fetcher('https://api.linkedin.com/v2/userinfo', {
    ...providerOptions(), headers: {Authorization: 'Bearer ' + accessToken},
  });
  if (!response.ok) throw Error('LinkedIn could not load the connected profile.');
  const {sub, name} = await response.json();
  if (typeof sub !== 'string' || !memberIdPattern.test(sub) || typeof name !== 'string' || !name.trim()) {
    throw Error('LinkedIn did not identify a member profile.');
  }
  return {memberId: sub, name: name.trim().slice(0, 160)};
}

export function normalizeLinkedInPost(input) {
  if (typeof input?.post !== 'string' || input.reviewed !== true ||
      typeof input.memberId !== 'string' || !memberIdPattern.test(input.memberId)) return null;
  const post = input.post.trim().replace(/\r\n?/g, '\n');
  if (!post || Array.from(post).length > 3000) return null;
  return {post, memberId: input.memberId, fingerprint: createHash('sha256').update(post).digest('hex')};
}

export async function publishLinkedInMemberPost(accessToken, memberId, post, fetcher = fetch) {
  try {
    const response = await fetcher('https://api.linkedin.com/v2/ugcPosts', {
      ...providerOptions(),
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + accessToken,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author: 'urn:li:person:' + memberId,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {shareCommentary: {text: post}, shareMediaCategory: 'NONE'},
        },
        visibility: {'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC'},
      }),
    });
    if (response.status === 201) {
      const urn = response.headers.get('x-restli-id') || '';
      return {status: 'published', urn: postUrnPattern.test(urn) ? urn : null};
    }
    if ([400, 401, 403, 404, 429].includes(response.status)) {
      return {status: 'rejected', code: response.status};
    }
    return {status: 'unknown'};
  } catch {
    return {status: 'unknown'};
  }
}

export function linkedInPostUrl(urn) {
  return typeof urn === 'string' && postUrnPattern.test(urn) ? 'https://www.linkedin.com/feed/update/' + urn + '/' : null;
}
