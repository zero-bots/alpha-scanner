// Bot subscriber data in one JSON file of the private repo zero-bots/alpha-data (GitHub Contents API).
// Env: ALPHA_DATA_TOKEN = fine-grained token, that repo only, Contents read/write.
// Writers (webhook commands, alert tick) go through mutate(): read + sha, change, write; on a sha clash re-read and retry.
const REPO = process.env.ALPHA_DATA_REPO || 'zero-bots/alpha-data', FILE = 'subs.json';
const api = (path, init = {}) => fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
  ...init, signal: AbortSignal.timeout(10000),
  headers: { authorization: `Bearer ${process.env.ALPHA_DATA_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'alpha-radar', ...(init.headers || {}) },
});
export const storeOn = () => !!process.env.ALPHA_DATA_TOKEN;

// file: subs.json (subscribers, drops) or another JSON file of the same repo, e.g. autopost.json; that one may not exist yet
export async function load(file = FILE) {
  const r = await api(file);
  if (r.status === 404 && file !== FILE) return { data: {}, sha: undefined };
  if (!r.ok) throw new Error('store read ' + r.status);
  const j = await r.json();
  return { data: JSON.parse(Buffer.from(j.content, 'base64').toString('utf8') || '{}'), sha: j.sha };
}

// fn(data) changes data in place and returns false to skip the write. Returns the final data.
export async function mutate(fn, msg = 'update', file = FILE) {
  for (let i = 0; i < 3; i++) {
    const { data, sha } = await load(file);
    if (fn(data) === false) return data;
    const r = await api(file, { method: 'PUT', body: JSON.stringify({ message: msg, sha, content: Buffer.from(JSON.stringify(data)).toString('base64') }) });
    if (r.ok) return data;
    if (r.status !== 409 && r.status !== 422) throw new Error('store write ' + r.status);
  }
  throw new Error('store busy');
}
