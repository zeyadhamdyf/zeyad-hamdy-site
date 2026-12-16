import { getStore } from '@netlify/blobs';
import { put as vPut, list as vList } from '@vercel/blob';
import { CONTENT as DEFAULT } from './content';

const STORE = 'zeyad-site';
const KEY = 'content.json';

export function blobsOn() {
  return Boolean(
    process.env.NETLIFY_BLOBS_CONTEXT ||
      process.env.SITE_ID ||
      process.env.NETLIFY === 'true' ||
      process.env.NETLIFY_BLOBS
  );
}

export function blobs() {
  return getStore(STORE);
}

// على Vercel بنستخدم Vercel Blob، وعلى Netlify بنستخدم Netlify Blobs.
export function vercelOn() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN) && !blobsOn();
}

export function anyCloud() {
  return blobsOn() || vercelOn();
}

async function vGet(key) {
  const { blobs } = await vList({ prefix: key, limit: 10 });
  const hit = (blobs || []).find((b) => b.pathname === key) || (blobs || [])[0];
  if (!hit || !hit.url) return null;
  const res = await fetch(hit.url + '?t=' + Date.now(), { cache: 'no-store' });
  if (!res.ok) return null;
  return await res.text();
}

async function vSet(key, body, contentType) {
  return vPut(key, body, {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: contentType || 'application/json',
  });
}

export function mergeContent(saved) {
  if (!saved || typeof saved !== 'object') return DEFAULT;
  return {
    ...DEFAULT,
    ...saved,
    settings: { ...DEFAULT.settings, ...(saved.settings || {}) },
    courses: Array.isArray(saved.courses) ? saved.courses : DEFAULT.courses,
  };
}

// المحتوى (الأسعار، الكورسات، الصور، اللينكات) بيتخزن في Netlify Blobs،
// فالتعديل من الداشبورد بيحفظ على طول من غير ما يعمل deploy جديد.
export async function getContent() {
  try {
    if (blobsOn()) {
      const raw = await blobs().get(KEY, { type: 'text' });
      if (raw) return mergeContent(JSON.parse(raw));
    } else if (vercelOn()) {
      const raw = await vGet(KEY);
      if (raw) return mergeContent(JSON.parse(raw));
    }
  } catch {}
  return DEFAULT;
}

export async function saveContent(next) {
  try {
    if (blobsOn()) {
      await blobs().set(KEY, JSON.stringify(next));
      return { ok: true };
    }
    if (vercelOn()) {
      await vSet(KEY, JSON.stringify(next), 'application/json');
      return { ok: true };
    }
  } catch (e) {
    return { error: 'مش قادر أحفظ المحتوى: ' + String(e && e.message ? e.message : e).slice(0, 140) };
  }
  return { error: 'التخزين السحابي مش متاح في التشغيل المحلي.' };
}

export async function putImage(filename, dataUrl) {
  const m = /^data:image\/([a-z0-9+]+);base64,(.+)$/i.exec(String(dataUrl || ''));
  if (!m) return { error: 'صيغة الصورة مش مفهومة.' };
  const ext = m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
  const key = 'uploads/' + filename.replace(/[^a-zA-Z0-9._-]/g, '-') + '.' + ext;
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 4 * 1024 * 1024) return { error: 'الصورة كبيرة أكتر من 4 ميجا.' };
  try {
    if (blobsOn()) {
      await blobs().set(key, buf, { metadata: { contentType: 'image/' + (ext === 'jpg' ? 'jpeg' : ext) } });
      return { url: '/api/media/' + key.replace('uploads/', '') };
    }
    if (vercelOn()) {
      const res = await vSet(key, buf, 'image/' + (ext === 'jpg' ? 'jpeg' : ext));
      return { url: res.url };
    }
  } catch (e) {
    return { error: 'مش قادر أرفع الصورة: ' + String(e && e.message ? e.message : e).slice(0, 120) };
  }
  return { error: 'التخزين السحابي مش متاح في التشغيل المحلي.' };
}

export async function storageUsage() {
  if (!blobsOn() && vercelOn()) {
    let total = 0, uploads = 0, uploadsCount = 0, data = 0;
    try {
      const { blobs: list } = await vList({ limit: 200 });
      for (const b of list || []) {
        const size = Number(b.size) || 0;
        total += size;
        if (String(b.pathname).startsWith('uploads/')) { uploads += size; uploadsCount += 1; } else { data += size; }
      }
    } catch {}
    return { driver: 'vercel-blob', repoBytes: total, uploadsBytes: uploads, uploadsCount, dataBytes: data };
  }
  if (!blobsOn()) {
    return { driver: 'local', repoBytes: 0, uploadsBytes: 0, uploadsCount: 0, dataBytes: 0 };
  }
  let total = 0;
  let uploads = 0;
  let uploadsCount = 0;
  let data = 0;
  try {
    const { blobs: list } = await blobs().list();
    for (const b of list.slice(0, 80)) {
      let size = Number(b.size) || 0;
      if (!size) {
        try {
          const v = await blobs().get(b.key, { type: 'arrayBuffer' });
          size = v ? v.byteLength : 0;
        } catch {}
      }
      total += size;
      if (String(b.key).startsWith('uploads/')) {
        uploads += size;
        uploadsCount += 1;
      } else {
        data += size;
      }
    }
  } catch {}
  return { driver: 'blobs', repoBytes: total, uploadsBytes: uploads, uploadsCount, dataBytes: data };
}

// مخزن نصي بسيط بيشتغل على Netlify Blobs أو Vercel Blob.
export async function cloudGet(key) {
  try {
    if (blobsOn()) return await blobs().get(key, { type: 'text' });
    if (vercelOn()) return await vGet(key);
  } catch {}
  return null;
}

export async function cloudSet(key, text) {
  if (blobsOn()) {
    await blobs().set(key, text);
    return { ok: true };
  }
  if (vercelOn()) {
    await vSet(key, text, 'application/json');
    return { ok: true };
  }
  return { error: 'no cloud storage' };
}
