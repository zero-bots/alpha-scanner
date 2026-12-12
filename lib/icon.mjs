// Binance serves token logos as application/octet-stream, which Chrome blocks in <img> (ORB).
// /api/icon re-serves them with the right image type. Only Binance's logo host is allowed.
export const ICON_HOST = 'bin.bnbstatic.com';

export function iconSrc(u) {
  try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === ICON_HOST ? x.href : null; }
  catch { return null; }
}

export function sniff(b) {
  if (b.length < 12) return null;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  // plain SVG logos only: no scripts, event handlers or external references (served with a sandbox CSP too)
  const t = b.toString('utf8', 0, Math.min(b.length, 65536)).trimStart();
  if (/^(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(t) && !/<script|<foreignobject|\son\w+\s*=|javascript:|(href|src)\s*=\s*["']\s*(https?:|\/\/)/i.test(t)) return 'image/svg+xml';
  return null; // never pass through HTML or anything else
}
