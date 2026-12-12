import { scan } from '../lib/scan.mjs';

// Cached at Vercel's edge for 15 minutes; a stale copy is served while it refreshes.
export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  try {
    const data = await scan(fetch, { concurrency: 10 });
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=86400');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.status(200).json(data);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: String(e && e.message || e) });
  }
}
