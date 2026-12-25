// Minimal X API v2 client: POST /2/tweets with OAuth 1.0a user context (HMAC-SHA1).
import { createHmac, randomBytes } from 'node:crypto';

const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

// JSON body is not part of the signature base string (only oauth_* and query params are).
export function oauthHeader(method, url, k, nonce = randomBytes(16).toString('hex'), ts = Math.floor(Date.now() / 1000)) {
  const p = { oauth_consumer_key: k.key, oauth_nonce: nonce, oauth_signature_method: 'HMAC-SHA1', oauth_timestamp: String(ts), oauth_token: k.token, oauth_version: '1.0' };
  const params = Object.keys(p).sort().map((x) => `${enc(x)}=${enc(p[x])}`).join('&');
  const base = [method.toUpperCase(), enc(url), enc(params)].join('&');
  p.oauth_signature = createHmac('sha1', `${enc(k.secret)}&${enc(k.tokenSecret)}`).update(base).digest('base64');
  return 'OAuth ' + Object.keys(p).sort().map((x) => `${enc(x)}="${enc(p[x])}"`).join(', ');
}

// o.poll { options, minutes } and o.media [ids] exclude each other on X; o.replyTo = id of one of our own posts.
// Pay-per-use accounts may only reply to their own posts (or when summoned): docs.x.com/x-api/posts/manage-tweets/integrate
export async function tweet(text, k, f = fetch, o = {}) {
  const url = 'https://api.x.com/2/tweets';
  const r = await f(url, { method: 'POST', signal: AbortSignal.timeout(30000), headers: { authorization: oauthHeader('POST', url, k), 'content-type': 'application/json' }, body: JSON.stringify({ ...(text ? { text } : {}),
    ...(o.poll ? { poll: { options: o.poll.options, duration_minutes: o.poll.minutes } } : o.media ? { media: { media_ids: o.media } } : {}),
    ...(o.replyTo ? { reply: { in_reply_to_tweet_id: o.replyTo } } : {}) }) });
  const body = await r.text();
  let id = null; try { id = JSON.parse(body).data.id; } catch { /* error body */ }
  return { status: r.status, ok: r.ok, id, body: body.slice(0, 300) };
}

// One image (PNG/JPG/WEBP, 5 MB at most) → media id, or null when X refuses it
export async function uploadImage(buf, k, f = fetch) {
  const url = 'https://api.x.com/2/media/upload';
  const r = await f(url, { method: 'POST', signal: AbortSignal.timeout(60000), headers: { authorization: oauthHeader('POST', url, k), 'content-type': 'application/json' }, body: JSON.stringify({ media: buf.toString('base64'), media_category: 'tweet_image' }) });
  if (!r.ok) { console.error('x media', r.status, (await r.text()).slice(0, 200)); return null; }
  return (await r.json()).data?.id ?? null;
}
