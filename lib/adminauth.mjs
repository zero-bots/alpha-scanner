// Login for /studio/admin with a crypto wallet: the server makes a text (EIP-4361, "Sign-In with Ethereum"), the wallet signs it,
// the server recovers the address from the signature. Only a signature: no transaction, no approval, no gas, never a key.
// Who may enter: the addresses in ADMIN_WALLETS (comma separated). Empty or missing = nobody.
// Tokens are signed with a key derived from TG_BOT_TOKEN, so there is no extra secret to set up.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { secp256k1 } from '@noble/curves/secp256k1';
import { keccak_256 } from '@noble/hashes/sha3';

const SITE = () => process.env.SITE_URL || 'https://alpharadar.org';
export const LOGIN_MS = 5 * 6e4, SESSION_MS = 7 * 864e5, COOKIE = 'ar_admin';
const ADDR = /^0x[0-9a-f]{40}$/, low = (a) => String(a || '').trim().toLowerCase();
export const wallets = () => String(process.env.ADMIN_WALLETS || '').split(',').map(low).filter((a) => ADDR.test(a));
export const isAdmin = (a) => wallets().includes(low(a));
export const siteHost = () => new URL(SITE()).host;
export const loginLink = () => `${SITE()}/studio/admin`; // the bot's /admin button: the wallet login happens on the page

const key = () => { if (!process.env.TG_BOT_TOKEN) throw new Error('TG_BOT_TOKEN missing'); return createHmac('sha256', process.env.TG_BOT_TOKEN).update('alpha-radar-admin-v2').digest(); };
const sig = (s) => createHmac('sha256', key()).update(s).digest('base64url');
const hex = (b) => Buffer.from(b).toString('hex');

// kind ('login' | 'sess') is part of the signature, so a login challenge can never be used as a session or the other way round
export function sign(kind, addr, ms, now = Date.now()) {
  if (!ADDR.test(low(addr))) throw new Error('bad address');
  const p = `${low(addr)}.${now + ms}.${randomBytes(12).toString('hex')}`;
  return `${p}.${sig(`${kind}.${p}`)}`;
}
export function verify(kind, token, now = Date.now()) {
  const m = /^((0x[0-9a-f]{40})\.(\d{10,16})\.([0-9a-f]{24}))\.([\w-]{43})$/.exec(String(token || ''));
  if (!m || +m[3] < now) return null;
  const a = Buffer.from(sig(`${kind}.${m[1]}`)), b = Buffer.from(m[5]);
  return a.length === b.length && timingSafeEqual(a, b) ? { uid: m[2], exp: +m[3], nonce: m[4] } : null;
}

export function checksum(addr) { // EIP-55
  const a = low(addr).slice(2), h = hex(keccak_256(Buffer.from(a)));
  return '0x' + [...a].map((c, i) => (parseInt(h[i], 16) > 7 ? c.toUpperCase() : c)).join('');
}
const text = (t) => `${siteHost()} wants you to sign in with your Ethereum account:
${checksum(t.uid)}

Alpha Radar admin login. This only proves the wallet is yours: no transaction, no fee, no access to funds.

URI: ${loginLink()}
Version: 1
Chain ID: 56
Nonce: ${t.nonce}
Issued At: ${new Date(t.exp - LOGIN_MS).toISOString()}
Expiration Time: ${new Date(t.exp).toISOString()}`;
// The challenge is a signed token, not a stored record, so asking for many of them costs the server nothing.
export function challenge(addr, now = Date.now()) {
  if (!ADDR.test(low(addr))) return null;
  const token = sign('login', addr, LOGIN_MS, now);
  return { token, message: text(verify('login', token, now)) };
}
export function signer(message, signature) { // address that signed `message` with personal_sign, or null
  const m = /^0x([0-9a-f]{128})([0-9a-f]{2})$/i.exec(String(signature || '')); if (!m) return null;
  let v = parseInt(m[2], 16); if (v >= 27) v -= 27; if (v !== 0 && v !== 1) return null;
  const body = Buffer.from(message), hash = keccak_256(Buffer.concat([Buffer.from(`\x19Ethereum Signed Message:\n${body.length}`), body]));
  try { return '0x' + hex(keccak_256(secp256k1.Signature.fromCompact(m[1].toLowerCase()).addRecoveryBit(v).recoverPublicKey(hash).toRawBytes(false).slice(1)).slice(-20)); } catch { return null; }
}

// shortcut: used challenges are kept in memory; after a restart one could work a second time inside its 5 minutes.
// Only allowed wallets get this far, so nobody else can fill the list.
const used = new Map();
export function useLogin(token, signature, now = Date.now()) {
  for (const [n, exp] of used) if (exp < now) used.delete(n);
  const t = verify('login', token, now);
  if (!t || used.has(t.nonce)) return { error: 'expired' };
  if (signer(text(t), signature) !== t.uid) return { error: 'signature' };
  if (!isAdmin(t.uid)) return { error: 'denied' };
  used.set(t.nonce, t.exp);
  return { uid: t.uid, session: sign('sess', t.uid, SESSION_MS, now) };
}
export const cookie = (v, maxAge = SESSION_MS / 1000) => `${COOKIE}=${v}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
export function sessionOf(header, now = Date.now()) {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(header || '');
  return m ? verify('sess', m[1], now) : null;
}
