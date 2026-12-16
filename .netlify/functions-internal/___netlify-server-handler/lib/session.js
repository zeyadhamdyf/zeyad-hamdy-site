import crypto from 'node:crypto';

const SECRET = process.env.SESSION_SECRET || 'zeyad-site-dev-secret';
export const STUDENT_COOKIE = 'zh_student';

export function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 64).toString('hex');
  return { salt: s, hash };
}

export function checkPassword(password, rec) {
  if (!rec || !rec.salt || !rec.hash) return false;
  const { hash } = hashPassword(password, rec.salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(String(rec.hash), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function makeStudentToken(id) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30;
  const body = id + '.' + exp;
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('hex');
  return body + '.' + sig;
}

export function readStudentToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  const body = id + '.' + exp;
  const want = crypto.createHmac('sha256', SECRET).update(body).digest('hex');
  if (sig.length !== want.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  if (Number(exp) < Date.now()) return null;
  return id;
}
