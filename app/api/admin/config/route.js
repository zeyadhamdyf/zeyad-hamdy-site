import fs from 'node:fs';
import path from 'node:path';
import { CONTENT } from '../../../../lib/content';
import { verifyPassword, lockedFor, noteFail, clearTries } from '../../../../lib/adminauth';

export const dynamic = 'force-dynamic';

const REPO = process.env.GITHUB_REPO || 'zeyadhamdyf/zeyad-hamdy-site';
const CONTENT_PATH = 'lib/content.js';
const BRANCH = process.env.GITHUB_BRANCH || 'main';

function ghHeaders(token) {
  return {
    authorization: 'Bearer ' + token,
    accept: 'application/vnd.github+json',
    'content-type': 'application/json',
    'user-agent': 'zeyad-site-admin',
  };
}

function parseDataUrl(dataUrl) {
  const m = /^data:image\/([a-z0-9+]+);base64,(.+)$/i.exec(String(dataUrl || ''));
  if (!m) return null;
  const ext = m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
  return { ext, base64: m[2] };
}

async function putFile(relPath, dataUrl, message) {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return { error: 'صيغة الصورة مش مفهومة.' };

  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    const abs = path.join(process.cwd(), relPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, Buffer.from(parsed.base64, 'base64'));
    return { ok: true };
  }

  const api = 'https://api.github.com/repos/' + REPO + '/contents/' + relPath;
  const body = { message, content: parsed.base64, branch: BRANCH };
  const cur = await fetch(api + '?ref=' + BRANCH, { headers: ghHeaders(token), cache: 'no-store' });
  if (cur.ok) {
    const info = await cur.json();
    body.sha = info.sha;
  }
  const put = await fetch(api, { method: 'PUT', headers: ghHeaders(token), body: JSON.stringify(body) });
  if (!put.ok) {
    const t = await put.text().catch(() => '');
    return { error: 'الصورة مرفوضة من GitHub (' + put.status + '): ' + String(t).slice(0, 100) };
  }
  return { ok: true };
}

async function putContent(src, message) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    fs.writeFileSync(path.join(process.cwd(), CONTENT_PATH), src, 'utf8');
    return { ok: true };
  }
  const api = 'https://api.github.com/repos/' + REPO + '/contents/' + CONTENT_PATH;
  const cur = await fetch(api + '?ref=' + BRANCH, { headers: ghHeaders(token), cache: 'no-store' });
  if (!cur.ok) return { error: 'مقدرناش نقرا ملف المحتوى من GitHub (' + cur.status + ').' };
  const info = await cur.json();
  const put = await fetch(api, {
    method: 'PUT',
    headers: ghHeaders(token),
    body: JSON.stringify({ message, content: Buffer.from(src, 'utf8').toString('base64'), sha: info.sha, branch: BRANCH }),
  });
  if (!put.ok) {
    const t = await put.text().catch(() => '');
    return { error: 'GitHub رفض الحفظ (' + put.status + '): ' + String(t).slice(0, 120) };
  }
  return { ok: true };
}

function stamp() {
  return new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
}

function toList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x || '').trim()).filter(Boolean);
  return String(v || '')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const ip = String(req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const wait = lockedFor(ip);
  if (wait) return Response.json({ error: 'محاولات كتير غلط. جرّب تاني بعد ' + wait + ' دقيقة.' }, { status: 429 });

  const auth = await verifyPassword(body.user, body.passcode);
  if (!auth.ok) {
    noteFail(ip);
    return Response.json({ error: auth.error }, { status: auth.status || 401 });
  }
  clearTries(ip);
  if (body.check) return Response.json({ ok: true });

  const d = body.data || {};
  const next = JSON.parse(JSON.stringify(CONTENT));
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
    st.heroPhoto = '/uploads/hero-' + ts + '.jpg';
  }
  if (d.aboutPhoto) {
    const up = await putFile('public/uploads/about-' + ts + '.jpg', d.aboutPhoto, 'صورة قسم عني');
    if (up.error) return Response.json({ error: up.error }, { status: 502 });
    st.aboutPhoto = '/uploads/about-' + ts + '.jpg';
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
        item.image = '/uploads/course-' + item.id + '-' + ts + '.jpg';
      }
      out.push(item);
    }
    next.courses = out;
  }

  const src =
    '// كل حاجة الموقع بيعرضها موجودة هنا. الداشبورد بيعدّل الأسعار والصور والكورسات في الملف ده وبيعمل commit لوحده.\nexport const CONTENT = ' +
    JSON.stringify(next, null, 2) +
    ';\n';

  const saved = await putContent(src, 'تحديث المحتوى من لوحة التحكم');
  if (saved.error) return Response.json({ error: saved.error }, { status: 502 });
  return Response.json({ ok: true });
}
