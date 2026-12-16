import fs from 'node:fs';
import path from 'node:path';
import { CONTENT } from '../../../../lib/content';
import { adminGate, jsonWithCookie, lockedFor, noteFail, clearTries } from '../../../../lib/adminauth';
import { saveContent, putImage, getContent } from '../../../../lib/contentstore';

export const dynamic = 'force-dynamic';


function stamp() {
  return Date.now().toString(36);
}

function toList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x || '').trim()).filter(Boolean);
  return String(v || '')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
}

function parseDataUrl(dataUrl) {
  const m = /^data:image\/([a-z0-9+]+);base64,(.+)$/i.exec(String(dataUrl || ''));
  if (!m) return null;
  const ext = m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
  return { ext, base64: m[2] };
}

async function putFile(relPath, dataUrl) {
  const base = String(relPath).split('/').pop().replace(/\.(jpg|jpeg|png|webp|gif)$/i, '');
  return putImage(base, dataUrl);
}

async function handle(req) {
  const body = await req.json().catch(() => ({}));
  const ip = String(req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const wait = lockedFor(ip);
  if (wait) return Response.json({ error: 'محاولات كتير غلط. جرّب تاني بعد ' + wait + ' دقيقة.' }, { status: 429 });

  const gate = await adminGate(req, body);
  if (!gate.ok) {
    if (gate.needsLogin) return Response.json({ error: gate.error }, { status: 401 });
    noteFail(ip);
    return Response.json({ error: gate.error }, { status: gate.status || 401 });
  }
  clearTries(ip);
  if (body.check) return jsonWithCookie({ ok: true });

  const d = body.data || {};
  let base = CONTENT;
  try { base = await getContent(); } catch {}
  const next = JSON.parse(JSON.stringify(base));
  const st = next.settings;
  const ts = stamp();

  if (typeof d.phone === 'string') st.phone = d.phone.trim();
  if (typeof d.whatsapp === 'string') st.whatsapp = d.whatsapp.trim();
  if (typeof d.facebookUrl === 'string') st.facebookUrl = d.facebookUrl.trim();
  if (typeof d.youtubeUrl === 'string') st.youtubeUrl = d.youtubeUrl.trim();
  if (typeof d.tiktokUrl === 'string') st.tiktokUrl = d.tiktokUrl.trim();

  if (Array.isArray(d.links)) {
    st.links = d.links
      .map((l) => ({ label: String(l.label || '').trim().slice(0, 40), url: String(l.url || '').trim() }))
      .filter((l) => l.label && /^https?:\/\//.test(l.url));
  }

  if (d.heroPhoto) {
    const up = await putFile('public/uploads/hero-' + ts + '.jpg', d.heroPhoto, 'صورة الهيرو');
    if (up.error) return Response.json({ error: up.error }, { status: 502 });
    st.heroPhoto = up.url;
  }
  if (d.aboutPhoto) {
    const up = await putFile('public/uploads/about-' + ts + '.jpg', d.aboutPhoto, 'صورة قسم عني');
    if (up.error) return Response.json({ error: up.error }, { status: 502 });
    st.aboutPhoto = up.url;
  }

  // courses: the dashboard sends the full list, so new courses can be created
  if (Array.isArray(d.courses)) {
    const out = [];
    for (const c of d.courses) {
      const title = String(c.title || '').trim();
      if (!title) continue;
      const slug = String(c.slug || '').trim() || 'course-' + Math.random().toString(36).slice(2, 7);
      const item = {
        id: String(c.id || 'c' + Math.random().toString(36).slice(2, 7)),
        slug,
        title,
        subtitle: String(c.subtitle || '').trim(),
        level: String(c.level || '').trim(),
        duration: String(c.duration || '').trim(),
        price: String(c.price || '').trim(),
        oldPrice: String(c.oldPrice || '').trim(),
        note: String(c.note || '').trim(),
        image: String(c.image || '').trim(),
        intro: String(c.intro || '').trim(),
        learn: toList(c.learn),
        forWho: toList(c.forWho),
        faq: Array.isArray(c.faq)
          ? c.faq.map((f) => ({ q: String(f.q || '').trim(), a: String(f.a || '').trim() })).filter((f) => f.q && f.a)
          : [],
      };
      if (c.file) {
        const up = await putFile('public/uploads/course-' + item.id + '-' + ts + '.jpg', c.file, 'غلاف كورس ' + item.title);
        if (up.error) return Response.json({ error: up.error }, { status: 502 });
        item.image = up.url;
      }
      out.push(item);
    }
    next.courses = out;
  }

  const saved = await saveContent(next);
  if (saved.error) return Response.json({ error: saved.error }, { status: 502 });
  return jsonWithCookie({ ok: true });
}

// أي خطأ غير متوقع يرجع رسالة مفهومة بدل 500 فاضي
export async function POST(req) {
  try {
    return await handle(req);
  } catch (e) {
    const msg = String(e && e.message ? e.message : e).slice(0, 160);
    return Response.json({ error: 'مش قادر أحفظ: ' + msg }, { status: 500 });
  }
}
