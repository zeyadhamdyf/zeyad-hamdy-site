import crypto from 'node:crypto';

const REPO = process.env.GITHUB_REPO || 'zeyadhamdyf/max-code-academy';
const BRANCH = process.env.GITHUB_BRANCH || 'main';
const AUTH_PATH = 'lib/admin-auth.json';

function ghHeaders(token) {
  return {
    authorization: 'Bearer ' + token,
    accept: 'application/vnd.github+json',
    'content-type': 'application/json',
    'user-agent': 'max-code-admin',
  };
}

export function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 64).toString('hex');
  return { salt: s, hash };
}

export async function readAuth() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return null;
  const api = 'https://api.github.com/repos/' + REPO + '/contents/' + AUTH_PATH;
  const res = await fetch(api + '?ref=' + BRANCH, { headers: ghHeaders(token), cache: 'no-store' });
  if (!res.ok) return null;
  const j = await res.json().catch(() => null);
  if (!j || !j.content) return null;
  try {
    const txt = Buffer.from(j.content, 'base64').toString('utf8');
    return { ...JSON.parse(txt), sha: j.sha };
  } catch {
    return null;
  }
}

export async function writeAuth(password) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return { error: 'مفيش توكن GitHub متظبط على السيرفر (GITHUB_TOKEN).' };
  const { salt, hash } = hashPassword(password);
  const src = JSON.stringify({ salt, hash, updatedAt: new Date().toISOString() }, null, 2) + '\n';
  const api = 'https://api.github.com/repos/' + REPO + '/contents/' + AUTH_PATH;
  const cur = await readAuth();
  const body = {
    message: 'admin: باسورد جديد',
    content: Buffer.from(src, 'utf8').toString('base64'),
    branch: BRANCH,
  };
  if (cur && cur.sha) body.sha = cur.sha;
  const put = await fetch(api, { method: 'PUT', headers: ghHeaders(token), body: JSON.stringify(body) });
  if (!put.ok) {
    const t = await put.text().catch(() => '');
    return { error: 'GitHub رفض حفظ الباسورد (' + put.status + '): ' + String(t).slice(0, 100) };
  }
  return { ok: true };
}

export async function verifyPassword(user, password) {
  const adminUser = process.env.ADMIN_USER;
  if (!adminUser) return { ok: false, status: 501, error: 'مفيش يوزر متظبط على السيرفر (ADMIN_USER).' };
  const sameUser = String(user || '').trim().toLowerCase() === String(adminUser).trim().toLowerCase();
  if (!sameUser) return { ok: false, status: 401, error: 'اليوزر أو الباسورد غلط.' };

  const stored = await readAuth();
  if (stored && stored.hash && stored.salt) {
    const { hash } = hashPassword(password, stored.salt);
    const a = Buffer.from(hash, 'hex');
    const b = Buffer.from(String(stored.hash), 'hex');
    const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    return ok ? { ok: true } : { ok: false, status: 401, error: 'اليوزر أو الباسورد غلط.' };
  }

  const envPass = process.env.ADMIN_PASSCODE;
  if (!envPass) return { ok: false, status: 501, error: 'مفيش باسورد متظبط على السيرفر (ADMIN_PASSCODE).' };
  const ok = String(password || '') === envPass;
  return ok ? { ok: true } : { ok: false, status: 401, error: 'اليوزر أو الباسورد غلط.' };
}

const tries = new Map();
const MAX_TRIES = 5;
const LOCK_MS = 10 * 60 * 1000;

export function lockedFor(key) {
  const rec = tries.get(key);
  if (!rec) return 0;
  if (Date.now() - rec.at > LOCK_MS) {
    tries.delete(key);
    return 0;
  }
  if (rec.count >= MAX_TRIES) return Math.ceil((LOCK_MS - (Date.now() - rec.at)) / 60000);
  return 0;
}

export function noteFail(key) {
  const rec = tries.get(key);
  if (!rec || Date.now() - rec.at > LOCK_MS) tries.set(key, { count: 1, at: Date.now() });
  else tries.set(key, { count: rec.count + 1, at: Date.now() });
}

export function clearTries(key) {
  tries.delete(key);
}
