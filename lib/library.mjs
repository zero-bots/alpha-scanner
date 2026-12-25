// Saved edits of the admin library: one record per Studio template, or a named post of its own ('my-…'). Stored in studio.json of
// zero-bots/alpha-data, so every device sees the same version. Text and settings only: images are always drawn again from them.
import { load, mutate, storeOn } from './store.mjs';

const FILE = 'studio.json', MAX = 200, STYLE = ['fmt', 'theme', 'bg', 'acc', 'scale', 'align', 'logo', 'built', 'badge', 'url', 'nfa', 'date', 'icons'];
const PLACES = ['tg_en', 'x_en', 'tg_vi', 'x_vi'];
export const goodId = (id) => typeof id === 'string' && /^(my-[a-z0-9]{6,20}|[a-z][a-z0-9]{1,20})$/.test(id);
const map = (o, keys, n) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => (keys ? keys.includes(k) : /^[a-z]\w{0,19}$/.test(k)) && typeof v === 'string' && v.length <= n));
export function clean(id, it) { // only known fields, only plain values; null = not a usable record
  if (!goodId(id) || !it || typeof it !== 'object' || !goodId(it.tpl) || it.tpl.startsWith('my-') || (!id.startsWith('my-') && it.tpl !== id)) return null;
  const s = Object.fromEntries(Object.entries(it.s || {}).filter(([k, v]) => STYLE.includes(k) && (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && v.length <= 20)));
  const o = { tpl: it.tpl, v: { en: map(it.v?.en, null, 2000), vi: map(it.v?.vi, null, 2000) }, t: map(it.t, PLACES, 4000), s };
  if (id.startsWith('my-')) { o.name = String(it.name || '').trim().slice(0, 60); if (!o.name) return null; }
  return o;
}
export const all = async () => (storeOn() ? (await load(FILE)).data.items || {} : {});
export async function save(id, item, by, now = Date.now()) {
  const o = clean(id, item); if (!o) return null;
  let full = false;
  const d = await mutate((x) => { x.items ||= {}; full = !x.items[id] && Object.keys(x.items).length >= MAX; if (full) return false; x.items[id] = { ...o, at: now, by }; }, `studio ${id}`, FILE);
  return full ? null : d.items;
}
export const remove = async (id) => (await mutate((x) => { if (!x.items || !x.items[id]) return false; delete x.items[id]; }, `studio ${id} removed`, FILE)).items || {};
