import crypto from 'node:crypto';
import { cloudGet, cloudSet } from './contentstore';

export function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 64).toString('hex');
  return { salt: s, hash };
}

const AUTH_KEY = 'admin-auth.json';

// جلسة الأدمن: كوكي موقّع طويل (١٨٠ يوم) بيتجدد مع كل استخدام،
// عشان زياد يفضل داخل من غير ما يكتب الباسورد كل شوية.
export const ADMIN_COOKIE = 'zh_admin';
export const ADMIN_MAX_AGE = 60 * 60 * 24 * 180;

function adminSecret() {
  return process.env.SESSION_SECRET || 'zeyad-site-dev-secret';
}

export function makeAdminToken() {
  const exp = Date.now() + ADMIN_MAX_AGE * 1000;
  const body = 'admin.' + exp;
  const sig = crypto.createHmac('sha256', adminSecret()).update(body).digest('hex');
  return body + '.' + sig;
}

export function readAdminToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return false;
  const [who, exp, sig] = parts;
  if (who !== 'admin') return false;
  const body = who + '.' + exp;
  const want = crypto.createHmac('sha256', adminSecret()).update(body).digest('hex');
  if (sig.length !== want.length) return false;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return false;
  } catch {
    return false;
  }
  return Number(exp) > Date.now();
}

export function adminCookieHeader() {
  return (
    ADMIN_COOKIE + '=' + makeAdminToken() +
    '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + ADMIN_MAX_AGE
  );
}

export function adminClearCookieHeader() {
  return ADMIN_COOKIE + '=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
}

export function cookieValue(req, name) {
  const raw = String((req && req.headers && req.headers.get('cookie')) || '');
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i === -1) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

// بوابة واحدة لكل مسارات الأدمن: كوكي صالح، أو يوزر+باسورد صح.
export async function adminGate(req, body) {
  const user = body && body.user;
  const pass = body && body.passcode;
  if (user || pass) {
    const auth = await verifyPassword(user, pass);
    if (!auth.ok) return { ok: false, status: auth.status || 401, error: auth.error };
    return { ok: true, fresh: true };
  }
  if (readAdminToken(cookieValue(req, ADMIN_COOKIE))) return { ok: true, fresh: false };
  return { ok: false, status: 401, error: 'الجلسة انتهت. اكتب الباسورد تاني.', needsLogin: true };
}

export function jsonWithCookie(obj, init, clear) {
  const headers = Object.assign({}, (init && init.headers) || {}, {
    'set-cookie': clear ? adminClearCookieHeader() : adminCookieHeader(),
    'cache-control': 'no-store',
  });
  return Response.json(obj, Object.assign({}, init, { headers }));
}

export async function readAuth() {
  try {
    const raw = await cloudGet(AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function writeAuth(password) {
  const { salt, hash } = hashPassword(password);
  const src = JSON.stringify({ salt, hash, updatedAt: new Date().toISOString() }, null, 2);
  try {
    const r = await cloudSet(AUTH_KEY, src);
    if (r && r.ok) return { ok: true };
    return { error: 'مش قادر أحفظ الباسورد: التخزين غير متاح.' };
  } catch (e) {
    return { error: 'مش قادر أحفظ الباسورد: ' + String(e && e.message ? e.message : e).slice(0, 100) };
  }
}

export async function verifyPassword(user, password) {
  const adminUser = process.env.ADMIN_USER;
  if (!adminUser) return { ok: false, status: 501, error: 'مفيش يوزر متظبط على السيرفر (ADMIN_USER).' };
  const sameUser = String(user || '').trim().toLowerCase() === String(adminUser).trim().toLowerCase();
  if (!sameUser) return { ok: false, status: 401, error: 'اليوزر أو الباسورد غلط.' };

  const envPass = process.env.ADMIN_PASSCODE;
  const stored = await readAuth();
  if (stored && stored.hash && stored.salt) {
    const { hash } = hashPassword(password, stored.salt);
    const a = Buffer.from(hash, 'hex');
    const b = Buffer.from(String(stored.hash), 'hex');
    const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    if (ok) return { ok: true };
  }
  if (envPass && String(password || '') === envPass) return { ok: true };
  return { ok: false, status: 401, error: 'اليوزر أو الباسورد غلط.' };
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
