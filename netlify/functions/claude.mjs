import Anthropic from '@anthropic-ai/sdk';

const SUPABASE_URL = process.env.AILEM_SUPABASE_URL || "https://uaalzdqfvldaiaugovkf.supabase.co";
const SUPABASE_KEY = process.env.AILEM_SUPABASE_KEY || "sb_publishable_xQMIbTBP96ci3m18xuqbVw_I-Q4lB4_";

async function isMember(token) {
  const h = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/ailem_is_member`, { method: 'POST', headers: h, body: '{}' });
  if (!r.ok) return false;
  return (await r.json()) === true;
}

export default async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'method' }, { status: 405 });
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token || !(await isMember(token))) return Response.json({ error: 'izin yok' }, { status: 401 });
  if (!process.env.ANTHROPIC_BASE_URL && !process.env.ANTHROPIC_API_KEY)
    return Response.json({ error: 'Claude henüz bağlı değil' }, { status: 503 });
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'json' }, { status: 400 }); }
  const prompt = String(body.prompt || '').slice(0, 6000);
  const context = String(body.context || '').slice(0, 4000);
  try {
    const anthropic = new Anthropic();
    const msg = await anthropic.messages.create({
      model: process.env.AILEM_MODEL || 'claude-sonnet-5-5',
      max_tokens: 900,
      system: "Sen bu ailenin sıcak, kibar ve neşeli asistanı Claude'sun. Türkçe yaz, kısa ve işe yarar cevaplar ver.\n" + context,
      messages: [{ role: 'user', content: prompt }],
    });
    const text = msg.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
    return Response.json({ text });
  } catch (e) {
    return Response.json({ error: 'model hatası' }, { status: 502 });
  }
};

export const config = { path: '/api/claude' };
