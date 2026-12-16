import { mutate } from '../../../lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  // honeypot: real people never fill this
  if (String(body.website || '').trim()) return Response.json({ ok: true });

  const name = String(body.name || '').trim().slice(0, 40);
  const text = String(body.text || '').trim().slice(0, 600);
  const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));

  if (text.length < 8) return Response.json({ error: 'اكتب رأيك في سطرين على الأقل.' }, { status: 400 });

  const { saved } = await mutate((db) => {
    db.testimonials = db.testimonials || [];
    db.testimonials.push({
      id: 't' + Date.now().toString(36),
      name,
      rating,
      text,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  }, 'رأي طالب جديد');

  if (saved.error) return Response.json({ error: saved.error }, { status: 502 });
  return Response.json({ ok: true });
}
