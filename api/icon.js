import { iconSrc, sniff } from '../lib/icon.mjs';

export default async function handler(req, res) {
  const u = iconSrc(req.query.u);
  if (!u) return res.status(400).end();
  try {
    const r = await fetch(u);
    if (!r.ok) return res.status(404).end();
    const b = Buffer.from(await r.arrayBuffer());
    const type = sniff(b);
    if (!type || b.length > 512 * 1024) return res.status(415).end();
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=2592000, immutable');
    res.status(200).send(b);
  } catch { res.status(502).end(); }
}
