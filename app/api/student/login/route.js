import { readDb, writeDb } from '../../../../lib/store';
import { checkPassword, makeStudentToken, hashPassword, STUDENT_COOKIE } from '../../../../lib/session';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const phone = String(body.phone || '').replace(/[^\d]/g, '');
  const password = String(body.password || '');
  const token = String(body.token || '').trim();
  const name = String(body.name || '').trim().slice(0, 40);

  const db = await readDb();
  db.students = db.students || [];

  // invite link: the student sets a name and a password once
  if (token) {
    const s = db.students.find((x) => x.inviteToken && x.inviteToken === token);
    if (!s) return Response.json({ error: 'اللينك مش صالح أو اتستخدم قبل كده.' }, { status: 400 });
    if (name.length < 2) return Response.json({ error: 'اكتب اسمك.' }, { status: 400 });
    if (password.length < 6) return Response.json({ error: 'الباسورد لازم ٦ حروف أو أكتر.' }, { status: 400 });
    const h = hashPassword(password);
    s.name = name;
    s.salt = h.salt;
    s.hash = h.hash;
    s.status = 'active';
    s.inviteToken = '';
    const saved = await writeDb(db, 'تفعيل حساب طالب');
    if (saved.error) return Response.json({ error: saved.error }, { status: 502 });
    return Response.json({ ok: true, id: s.id, session: makeStudentToken(s.id) });
  }

  if (phone.length < 8 || !password) return Response.json({ error: 'اكتب رقمك والباسورد.' }, { status: 400 });
  const s = db.students.find((x) => x.phone === phone);
  if (!s || !checkPassword(password, s)) {
    return Response.json({ error: 'الرقم أو الباسورد غلط.' }, { status: 401 });
  }
  return Response.json({ ok: true, id: s.id, session: makeStudentToken(s.id) });
}

export async function GET(req) {
  const url = new URL(req.url);
  const token = url.searchParams.get('token');
  if (!token) return Response.json({ ok: false }, { status: 400 });
  const db = await readDb();
  const s = (db.students || []).find((x) => x.inviteToken && x.inviteToken === token);
  if (!s) return Response.json({ ok: false, error: 'اللينك مش صالح.' }, { status: 404 });
  return Response.json({ ok: true, name: s.name, phone: s.phone });
}

export const COOKIE_NAME = STUDENT_COOKIE;
