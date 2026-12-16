import crypto from 'node:crypto';
import { cloudGet, cloudSet } from './contentstore';

export function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 64).toString('hex');
  return { salt: s, hash };
}

const AUTH_KEY = 'admin-auth.json';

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
