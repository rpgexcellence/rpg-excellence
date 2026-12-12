import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import test from 'node:test';
import {
  createLinkedInAuthorization, exchangeLinkedInCode, LINKEDIN_CALLBACK, linkedinConfiguration, linkedInMember,
  linkedInPostUrl, normalizeLinkedInPost, openLinkedInToken, publishLinkedInMemberPost,
  sealLinkedInToken, verifyLinkedInAuthorization,
} from '../lib/commercial-linkedin.mjs';

const config = linkedinConfiguration({
  RPG_LINKEDIN_CLIENT_ID: 'test-app',
  RPG_LINKEDIN_CLIENT_SECRET: 'test-secret',
  RPG_LINKEDIN_TOKEN_KEY: randomBytes(32).toString('base64'),
});

test('LinkedIn authorization binds the return to the requesting RPG user and expires', () => {
  assert.equal(linkedinConfiguration({}), null);
  const now = Date.now();
  const {url, cookie} = createLinkedInAuthorization(config, 'first', now);
  const {origin, searchParams} = new URL(url);
  const state = searchParams.get('state');
  assert.equal(origin, 'https://www.linkedin.com');
  assert.equal(searchParams.get('redirect_uri'), LINKEDIN_CALLBACK);
  assert.equal(searchParams.get('scope'), 'openid profile w_member_social');
  assert.equal(verifyLinkedInAuthorization(cookie, state, 'first', config.key, now + 1000).consentedAt, now);
  assert.equal(verifyLinkedInAuthorization(cookie, state, 'second', config.key, now), false);
  assert.equal(verifyLinkedInAuthorization(cookie, 'x'.repeat(43), 'first', config.key, now), false);
  assert.equal(verifyLinkedInAuthorization(cookie, state, 'first', config.key, now + 600000), false);
  assert.equal(verifyLinkedInAuthorization(cookie + 'invalid', state, 'first', config.key, now), false);
});

test('the token stays bound to the authorised RPG user and LinkedIn member', () => {
  const sealed = sealLinkedInToken('token', config.key, 'first', 'memberFirst');
  assert.equal(openLinkedInToken(sealed, config.key, 'first', 'memberFirst'), 'token');
  assert.throws(() => openLinkedInToken(sealed, config.key, 'second', 'memberFirst'));
  assert.throws(() => openLinkedInToken(sealed, config.key, 'first', 'memberSecond'));
});

test('OAuth exchanges a code with LinkedIn and uses the returned profile as the author', async () => {
  const result = await exchangeLinkedInCode(config, 'code', async (url, options) => {
    assert.equal(url, 'https://www.linkedin.com/oauth/v2/accessToken');
    assert.equal(options.body.get('code'), 'code');
    assert.equal(options.body.get('redirect_uri'), LINKEDIN_CALLBACK);
    return Response.json({access_token: 'mock-token', expires_in: 5184000, scope: 'openid,profile,w_member_social'});
  });
  const member = await linkedInMember(result.accessToken, async (url, options) => {
    assert.equal(url, 'https://api.linkedin.com/v2/userinfo');
    assert.equal(options.headers.Authorization, 'Bearer mock-token');
    return Response.json({sub: 'linkedin-member', name: 'RPG Excellence'});
  });
  assert.deepEqual(member, {memberId: 'linkedin-member', name: 'RPG Excellence'});
  await assert.rejects(() => exchangeLinkedInCode(config, 'code', async () => Response.json({
    access_token: 'mock-token', expires_in: 100, scope: 'openid profile',
  })));
});

test('publishing validates the reviewed copy and keeps the campaign URL in the exact post', async () => {
  const post = 'Campaign\nhttps://www.rpgexcellence.com/en/publications/test?utm_source=linkedin';
  const checked = normalizeLinkedInPost({post, memberId: 'linkedin-member', reviewed: true});
  assert.equal(checked.post, post);
  assert.equal(checked.fingerprint, normalizeLinkedInPost({post: '  ' + post, memberId: 'linkedin-member', reviewed: true}).fingerprint);
  assert.equal(normalizeLinkedInPost({post, memberId: 'linkedin-member', reviewed: false}), null);
  assert.equal(normalizeLinkedInPost({post, memberId: 'urn:li:organisation:1', reviewed: true}), null);
  assert.equal(normalizeLinkedInPost({post: 'a'.repeat(3001), memberId: 'linkedin-member', reviewed: true}), null);
  const result = await publishLinkedInMemberPost('mock-token', checked.memberId, checked.post, async (url, options) => {
    assert.equal(url, 'https://api.linkedin.com/v2/ugcPosts');
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error');
    const body = JSON.parse(options.body);
    assert.equal(body.author, 'urn:li:person:linkedin-member');
    assert.equal(body.specificContent['com.linkedin.ugc.ShareContent'].shareCommentary.text, post);
    return new Response(null, {status: 201, headers: {'x-restli-id': 'urn:li:share:12345'}});
  });
  assert.deepEqual(result, {status: 'published', urn: 'urn:li:share:12345'});
  assert.equal(linkedInPostUrl(result.urn), 'https://www.linkedin.com/feed/update/urn:li:share:12345/');
  assert.equal(linkedInPostUrl('https://somewhere.example'), null);
});

test('LinkedIn failures distinguish definite rejection from an uncertain publish outcome', async () => {
  const publish = fetcher => publishLinkedInMemberPost('token', 'member', 'Post', fetcher);
  assert.deepEqual(await publish(async () => new Response(null, {status: 403})), {status: 'rejected', code: 403});
  assert.deepEqual(await publish(async () => new Response(null, {status: 422})), {status: 'unknown'});
  assert.deepEqual(await publish(async () => new Response(null, {status: 502})), {status: 'unknown'});
  assert.deepEqual(await publish(async () => {throw Error('network timeout');}), {status: 'unknown'});
});
