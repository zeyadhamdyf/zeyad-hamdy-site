import { adminGate, jsonWithCookie, writeAuth, lockedFor, noteFail, clearTries } from '../../../../lib/adminauth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const ip = String(req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const wait = lockedFor(ip);
  if (wait) {
    return Response.json({ error: 'محاولات كتير غلط. جرّب تاني بعد ' + wait + ' دقيقة.' }, { status: 429 });
  }

  const gate = await adminGate(req, body);
  if (!gate.ok) {
    if (gate.needsLogin) return Response.json({ error: gate.error }, { status: 401 });
    noteFail(ip);
    return Response.json({ error: gate.error }, { status: gate.status || 401 });
  }

  const next = String(body.newPassword || '');
  if (next.length < 8) {
    return Response.json({ error: 'الباسورد الجديد لازم ٨ حروف أو أكتر.' }, { status: 400 });
  }

  const w = await writeAuth(next);
  if (w.error) return Response.json({ error: w.error }, { status: 502 });

  clearTries(ip);
  return jsonWithCookie({ ok: true });
}
