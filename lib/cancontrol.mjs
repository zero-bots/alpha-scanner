// Who may control posting: the owner (TG_ADMINS) and the current members of the team group registered with /team (store.team).
// Same rule for the group panel, the bot's /admin link and the web admin. Anything that cannot be checked is a no.
import { load, storeOn } from './store.mjs';

export const isOwner = (id) => String(process.env.TG_ADMINS || '').split(',').map((x) => x.trim()).filter(Boolean).includes(String(id));
export async function canControl(userId) {
  if (!/^\d+$/.test(String(userId))) return false;
  if (isOwner(userId)) return true;
  if (!storeOn() || !process.env.TG_BOT_TOKEN) return false;
  try {
    const { data } = await load();
    if (!data.team) return false;
    const j = await fetch(`https://api.telegram.org/bot${process.env.TG_BOT_TOKEN}/getChatMember`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: data.team.chat, user_id: +userId }), signal: AbortSignal.timeout(8000) }).then((r) => r.json());
    const m = j.ok && j.result;
    return !!m && (['creator', 'administrator', 'member'].includes(m.status) || (m.status === 'restricted' && m.is_member === true));
  } catch (e) { console.error('canControl', e.message); return false; }
}
