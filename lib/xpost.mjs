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

// poll: { options: [..], minutes } is attached to the post itself (X rejects most API replies on pay-per-use)
export async function tweet(text, k, f = fetch, poll = null) {
  const url = 'https://api.x.com/2/tweets';
  const r = await f(url, { method: 'POST', headers: { authorization: oauthHeader('POST', url, k), 'content-type': 'application/json' }, body: JSON.stringify({ text, ...(poll ? { poll: { options: poll.options, duration_minutes: poll.minutes } } : {}) }) });
  const body = await r.text();
  return { status: r.status, ok: r.ok, body: body.slice(0, 300) };
}
