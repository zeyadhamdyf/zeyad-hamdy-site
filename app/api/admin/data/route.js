import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getContent, blobs, blobsOn } from '../../../../lib/contentstore';
import { adminGate, jsonWithCookie, lockedFor, noteFail, clearTries } from '../../../../lib/adminauth';
import { readDb, writeDb, storageStats } from '../../../../lib/store';
import { hashPassword } from '../../../../lib/session';

export const dynamic = 'force-dynamic';

const send = (obj, init) => jsonWithCookie(obj, init);

const REPO = process.env.GITHUB_REPO || 'zeyadhamdyf/zeyad-hamdy-site';
const BRANCH = process.env.GITHUB_BRANCH || 'main';

function ghHeaders(token) {
  return {
    authorization: 'Bearer ' + token,
    accept: 'application/vnd.github+json',
    'content-type': 'application/json',
    'user-agent': 'zeyad-site-admin',
  };
}

function publicStudent(s) {
  return {
    id: s.id,
    name: s.name,
    phone: s.phone,
    status: s.status || 'active',
    inviteToken: s.inviteToken || '',
    createdAt: s.createdAt,
  };
}

async function deleteUnusedUploads() {
  const C = await getContent();
  const used = new Set();
  const st = C.settings || {};
  for (const k of ['heroPhoto', 'aboutPhoto', 'teacherPhoto']) {
    if (st[k]) used.add(String(st[k]).split('/').pop());
  }
  for (const c of C.courses || []) {
    if (c.image) used.add(String(c.image).split('/').pop());
  }
  if (!blobsOn()) return { removed: 0, freed: 0 };
  let removed = 0;
  let freed = 0;
  try {
    const { blobs: list } = await blobs().list({ prefix: 'uploads/' });
    for (const b of list) {
      const name = String(b.key).replace('uploads/', '');
      if (!used.has(name)) {
        await blobs().delete(b.key);
        removed += 1;
        freed += Number(b.size) || 0;
      }
    }
  } catch {}
  return { removed, freed };
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const ip = String(req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const wait = lockedFor(ip);
  if (wait) return Response.json({ error: 'محاولات كتير غلط. جرّب تاني بعد ' + wait + ' دقيقة.' }, { status: 429 });

  const action0 = String(body.action || 'load');
  if (action0 === 'logout') return jsonWithCookie({ ok: true }, {}, true);

  const gate = await adminGate(req, body);
  if (!gate.ok) {
    if (gate.needsLogin) return Response.json({ error: gate.error }, { status: 401 });
    noteFail(ip);
    return Response.json({ error: gate.error }, { status: gate.status || 401 });
  }
  clearTries(ip);

  const action = String(body.action || 'load');
  const p = body.payload || {};
  const db = await readDb();
  db.students = db.students || [];
  db.exams = db.exams || [];
  db.attempts = db.attempts || [];
  db.testimonials = db.testimonials || [];

  const attemptsOut = () =>
    db.attempts
      .map((a) => ({
        id: a.id,
        studentId: a.studentId,
        studentName: a.studentName || '',
        enteredName: a.enteredName || '',
        examId: a.examId,
        examTitle: a.examTitle || (db.exams.find((e) => e.id === a.examId) || {}).title || '',
        score: a.score,
        total: a.total,
        at: a.at,
      }))
      .sort((x, y) => String(y.at || '').localeCompare(String(x.at || '')));

  if (action === 'load') {
    const storage = await storageStats();
    return send({
      ok: true,
      students: db.students.map(publicStudent),
      exams: db.exams,
      testimonials: db.testimonials,
      attempts: attemptsOut(),
      storage,
    });
  }

  let message = 'تحديث بيانات الموقع';

  if (action === 'student-save') {
    const name = String(p.name || '').trim();
    const phone = String(p.phone || '').replace(/[^\d]/g, '');
    if (name.length < 2) return send({ error: 'اكتب اسم الطالب.' }, { status: 400 });
    if (phone.length < 8) return send({ error: 'اكتب رقم تليفون صح.' }, { status: 400 });
    const existing = db.students.find((s) => s.id === p.id) || db.students.find((s) => s.phone === phone);
    if (existing) {
      existing.name = name;
      existing.phone = phone;
      if (p.password) {
        const h = hashPassword(String(p.password));
        existing.salt = h.salt;
        existing.hash = h.hash;
        existing.status = 'active';
        existing.inviteToken = '';
      }
      message = 'تعديل بيانات طالب';
    } else {
      const rec = {
        id: 's' + Date.now().toString(36),
        name,
        phone,
        createdAt: new Date().toISOString(),
        status: 'invited',
        inviteToken: crypto.randomBytes(9).toString('hex'),
      };
      if (p.password) {
        const h = hashPassword(String(p.password));
        rec.salt = h.salt;
        rec.hash = h.hash;
        rec.status = 'active';
        rec.inviteToken = '';
      }
      db.students.push(rec);
      message = 'إضافة طالب جديد';
    }
  } else if (action === 'student-invite') {
    const s = db.students.find((x) => x.id === p.id);
    if (!s) return send({ error: 'الطالب مش موجود.' }, { status: 404 });
    s.inviteToken = crypto.randomBytes(9).toString('hex');
    s.status = 'invited';
    message = 'لينك دعوة طالب';
  } else if (action === 'student-delete') {
    db.students = db.students.filter((x) => x.id !== p.id);
    db.attempts = db.attempts.filter((a) => a.studentId !== p.id);
    message = 'حذف طالب';
  } else if (action === 'exam-save') {
    const title = String(p.title || '').trim();
    const questions = (p.questions || [])
      .map((q) => ({
        q: String(q.q || '').trim(),
        options: (q.options || []).map((o) => String(o || '').trim()),
        correct: Number(q.correct) || 0,
      }))
      .filter((q) => q.q && q.options.filter(Boolean).length >= 2);
    if (!title) return send({ error: 'اكتب اسم الامتحان.' }, { status: 400 });
    if (!questions.length) return send({ error: 'ضيف سؤال واحد على الأقل.' }, { status: 400 });
    const existing = db.exams.find((e) => e.id === p.id);
    if (existing) {
      existing.title = title;
      existing.courseId = p.courseId || '';
      existing.questions = questions;
    } else {
      db.exams.push({ id: 'e' + Date.now().toString(36), title, courseId: p.courseId || '', questions, active: false, createdAt: new Date().toISOString() });
    }
    message = 'حفظ امتحان';
  } else if (action === 'exam-toggle') {
    const e = db.exams.find((x) => x.id === p.id);
    if (!e) return send({ error: 'الامتحان مش موجود.' }, { status: 404 });
    const on = Boolean(p.active);
    // امتحان واحد بس مفتوح في نفس الوقت، عشان الشريط يبقى واضح للطالب
    if (on) for (const other of db.exams) other.active = other.id === e.id;
    else e.active = false;
    message = on ? 'فتح امتحان' : 'قفل امتحان';
  } else if (action === 'exam-delete') {
    const gone = db.exams.find((x) => x.id === p.id);
    if (!gone) return send({ error: 'الامتحان مش موجود.' }, { status: 404 });
    const removedAttempts = db.attempts.filter((a) => a.examId === p.id).length;
    db.exams = db.exams.filter((x) => x.id !== p.id);
    db.attempts = db.attempts.filter((a) => a.examId !== p.id);
    const savedDel = await writeDb(db, 'حذف امتحان');
    if (savedDel.error) return send({ error: savedDel.error }, { status: 502 });
    return send({
      ok: true,
      deleted: { title: gone.title, questions: (gone.questions || []).length, attempts: removedAttempts },
      students: db.students.map(publicStudent),
      exams: db.exams,
      testimonials: db.testimonials,
      attempts: attemptsOut(),
      storage: await storageStats(),
    });
  } else if (action === 'exam-clear-attempts') {
    const ex = db.exams.find((x) => x.id === p.id);
    if (!ex) return send({ error: 'الامتحان مش موجود.' }, { status: 404 });
    const n = db.attempts.filter((a) => a.examId === p.id).length;
    db.attempts = db.attempts.filter((a) => a.examId !== p.id);
    const savedClear = await writeDb(db, 'مسح نتايج امتحان');
    if (savedClear.error) return send({ error: savedClear.error }, { status: 502 });
    return send({
      ok: true,
      cleared: n,
      students: db.students.map(publicStudent),
      exams: db.exams,
      testimonials: db.testimonials,
      attempts: attemptsOut(),
      storage: await storageStats(),
    });
  } else if (action === 'review-approve') {
    const t = db.testimonials.find((x) => x.id === p.id);
    if (!t) return send({ error: 'الرأي مش موجود.' }, { status: 404 });
    if (typeof p.text === 'string' && p.text.trim() && p.text.trim() !== t.text) {
      t.originalText = t.originalText || t.text;
      t.text = p.text.trim().slice(0, 600);
      t.edited = true;
    }
    if (typeof p.name === 'string') t.name = p.name.trim().slice(0, 40);
    t.status = 'approved';
    t.approvedAt = new Date().toISOString();
    message = 'نشر رأي طالب';
  } else if (action === 'review-reject') {
    const t = db.testimonials.find((x) => x.id === p.id);
    if (t) t.status = 'rejected';
    message = 'رفض رأي طالب';
  } else if (action === 'review-delete') {
    db.testimonials = db.testimonials.filter((x) => x.id !== p.id);
    message = 'حذف رأي طالب';
  } else if (action === 'clear-unused') {
    const out = await deleteUnusedUploads();
    return send({ ok: true, cleared: out, storage: await storageStats() });
  } else if (action === 'clear-attempts') {
    const n = db.attempts.length;
    db.attempts = [];
    const saved = await writeDb(db, 'مسح نتايج الامتحانات');
    if (saved.error) return send({ error: saved.error }, { status: 502 });
    return send({ ok: true, cleared: { attempts: n }, storage: await storageStats() });
  } else {
    return send({ error: 'إجراء غير معروف.' }, { status: 400 });
  }

  const saved = await writeDb(db, message);
  if (saved.error) return send({ error: saved.error }, { status: 502 });

  const storage = await storageStats();
  return send({
    ok: true,
    students: db.students.map(publicStudent),
    exams: db.exams,
    testimonials: db.testimonials,
    attempts: attemptsOut(),
    storage,
  });
}
