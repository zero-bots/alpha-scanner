// POST /api/tg?xoutbox=1: the feed job reads the approved /drop posts that are still worth sending to X.
// Auth: header x-cron-secret = TG_WEBHOOK_SECRET. Read-only: x-tick keeps the sent keys in x/state.json.
import { load, storeOn } from './store.mjs';

// an announcement or a reminder is only true before the claim opens; the reminder states the real minutes left
export function pendingX(store, now) {
  const out = [];
  for (const o of store.xOutbox || []) {
    const d = (store.drops || {})[o.id];
    if (!d || !(d.t > now)) continue;
    const claim = o.kind === 'drop-claim';
    // once the reminder is queued, the announcement (which promises a later reminder) is out of date
    if (!claim && d.claimAt) continue;
    out.push({ key: `${o.kind}:${o.id}`, text: claim ? o.text.replace('opens in 20 min', `opens in ${Math.ceil((d.t - now) / 6e4)} min`) : o.text, ...(o.replyPoll ? { poll: o.replyPoll } : {}) });
  }
  return out;
}

export default async function xoutbox(req, res) {
  const secret = process.env.TG_WEBHOOK_SECRET;
  if (req.method !== 'POST' || !secret || req.headers['x-cron-secret'] !== secret) return res.status(401).end();
  if (!storeOn()) return res.status(200).json({ posts: [] });
  res.status(200).json({ posts: pendingX((await load()).data, Date.now()) });
}
