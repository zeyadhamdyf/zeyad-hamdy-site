import { readDb, writeDb } from '../../../../lib/store';
import { readStudentToken } from '../../../../lib/session';

export const dynamic = 'force-dynamic';

// GET ?id=...&session=...  → the exam without the correct answers
export async function GET(req) {
  const url = new URL(req.url);
  const id = readStudentToken(url.searchParams.get('session') || '');
  if (!id) return Response.json({ error: 'الجلسة انتهت. سجل دخول تاني.' }, { status: 401 });
  const db = await readDb();
  const student = (db.students || []).find((s) => s.id === id);
  if (!student) return Response.json({ error: 'الحساب مش موجود.' }, { status: 404 });
  const exam = (db.exams || []).find((e) => e.id === url.searchParams.get('id'));
  if (!exam) return Response.json({ error: 'الامتحان مش موجود.' }, { status: 404 });
  return Response.json({
    ok: true,
    exam: {
      id: exam.id,
      title: exam.title,
      questions: (exam.questions || []).map((q) => ({ q: q.q, options: q.options })),
    },
  });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const id = readStudentToken(String(body.session || ''));
  if (!id) return Response.json({ error: 'الجلسة انتهت. سجل دخول تاني.' }, { status: 401 });

  const db = await readDb();
  const student = (db.students || []).find((s) => s.id === id);
  if (!student) return Response.json({ error: 'الحساب مش موجود.' }, { status: 404 });
  const exam = (db.exams || []).find((e) => e.id === body.examId);
  if (!exam) return Response.json({ error: 'الامتحان مش موجود.' }, { status: 404 });

  const answers = Array.isArray(body.answers) ? body.answers : [];
  let score = 0;
  exam.questions.forEach((q, i) => {
    if (Number(answers[i]) === Number(q.correct)) score += 1;
  });

  db.attempts = db.attempts || [];
  const entered = String(body.enteredName || '').trim().slice(0, 40);
  const attempt = {
    id: 'a' + Date.now().toString(36),
    studentId: student.id,
    studentName: student.name,
    enteredName: entered && entered !== student.name ? entered : '',
    examId: exam.id,
    examTitle: exam.title,
    score,
    total: exam.questions.length,
    answers: exam.questions.map((q, i) => ({ picked: Number(answers[i]), correct: Number(q.correct) })),
    at: new Date().toISOString(),
  };
  db.attempts.push(attempt);
  const saved = await writeDb(db, 'نتيجة امتحان');
  if (saved.error) return Response.json({ error: saved.error }, { status: 502 });

  return Response.json({ ok: true, score, total: exam.questions.length, at: attempt.at });
}
