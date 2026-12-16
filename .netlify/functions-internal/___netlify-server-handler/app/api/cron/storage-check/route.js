import { storageStats } from '../../../../lib/store';

export const dynamic = 'force-dynamic';

// Vercel runs this once a day on the free plan. It checks real usage and, when
// a threshold is crossed, emails an alert. Set CRON_SECRET, RESEND_API_KEY and
// ALERT_EMAIL in the project env to switch the email on.
const LIMIT_BYTES = 1024 * 1024 * 1024; // GitHub's soft repo limit
const WARN = 0.8;
const DANGER = 0.9;

export async function GET(req) {
  const url = new URL(req.url);
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const given = req.headers.get('authorization') || url.searchParams.get('secret') || '';
    if (given !== 'Bearer ' + secret && given !== secret) {
      return Response.json({ error: 'unauthorized' }, { status: 401 });
    }
  }

  const s = await storageStats();
  const used = Number(s.repoBytes || 0);
  const pct = used / LIMIT_BYTES;
  const level = pct >= DANGER ? 'danger' : pct >= WARN ? 'warn' : 'ok';

  let emailed = false;
  const key = process.env.RESEND_API_KEY;
  const to = process.env.ALERT_EMAIL;
  if (level !== 'ok' && key && to) {
    const usedMb = Math.round((used / (1024 * 1024)) * 10) / 10;
    const body = {
      from: process.env.ALERT_FROM || 'onboarding@resend.dev',
      to: [to],
      subject: (level === 'danger' ? '⚠️ المساحة على وشك تخلص' : 'المساحة قربت تخلص') + ' — موقع المهندس زياد حمدي',
      html:
        '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:1.9">' +
        '<h2>' + (level === 'danger' ? 'المساحة وصلت ' + Math.round(pct * 100) + '%' : 'المساحة وصلت ' + Math.round(pct * 100) + '%') + '</h2>' +
        '<p>المستخدم: ' + usedMb + ' ميجا من ١٠٢٤ ميجا.</p>' +
        '<p>افتح لوحة التحكم وامسح الصور غير المستخدمة أو نتايج الامتحانات القديمة.</p>' +
        '</div>',
    };
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      emailed = r.ok;
    } catch {}
  }

  return Response.json({ ok: true, level, pct: Math.round(pct * 1000) / 10, usedBytes: used, limitBytes: LIMIT_BYTES, emailed });
}
