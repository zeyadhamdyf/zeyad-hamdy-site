import { readDb } from '../../../../lib/store';
import { readStudentToken } from '../../../../lib/session';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const id = readStudentToken(String(body.session || ''));
  if (!id) return Response.json({ error: 'الجلسة انتهت. سجل دخول تاني.' }, { status: 401 });

  const db = await readDb();
  const student = (db.students || []).find((s) => s.id === id);
  if (!student) return Response.json({ error: 'الحساب مش موجود.' }, { status: 404 });

  const exams = (db.exams || []).map((e) => ({
    id: e.id,
    title: e.title,
    courseId: e.courseId || '',
    questionCount: (e.questions || []).length,
  }));
  const attempts = (db.attempts || [])
    .filter((a) => a.studentId === id)
    .map((a) => ({ id: a.id, examId: a.examId, examTitle: a.examTitle || '', score: a.score, total: a.total, at: a.at }));
  const reviews = (db.testimonials || [])
    .filter((t) => t.studentId === id)
    .map((t) => ({ id: t.id, text: t.text, rating: t.rating, status: t.status, createdAt: t.createdAt }));

  return Response.json({
    ok: true,
    student: { id: student.id, name: student.name, phone: student.phone },
    exams,
    attempts,
    reviews,
  });
}
