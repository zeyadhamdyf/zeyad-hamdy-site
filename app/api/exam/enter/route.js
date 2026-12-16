import { readDb } from '../../../../lib/store';
import { makeStudentToken } from '../../../../lib/session';

export const dynamic = 'force-dynamic';

function publicExam(e) {
  return { id: e.id, title: e.title, questionCount: (e.questions || []).length };
}

// المسار السريع: رقم الموبايل + الاسم، من غير باسورد.
// الطالب لازم يكون متسجل عند زياد، ومفيش دخول بأي رقم مش في القايمة.
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const phone = String(body.phone || '').replace(/[^\d]/g, '');
  const name = String(body.name || '').trim().slice(0, 40);

  const db = await readDb();
  const exam = (db.exams || []).find((e) => e.active);
  if (!exam) {
    return Response.json({ error: 'مفيش امتحان مفتوح دلوقتي. كلم المهندس زياد.' }, { status: 409 });
  }
  if (phone.length < 8) {
    return Response.json({ error: 'اكتب رقم الموبايل كامل.' }, { status: 400 });
  }

  const student = (db.students || []).find((s) => String(s.phone || '').replace(/[^\d]/g, '') === phone);
  if (!student) {
    return Response.json({ error: 'الرقم ده مش متسجل، كلم المهندس زياد.', code: 'not_registered' }, { status: 404 });
  }

  if (!name) {
    return Response.json({ ok: true, step: 'name', name: student.name || '', exam: publicExam(exam) });
  }
  if (name.length < 2) {
    return Response.json({ error: 'اكتب اسمك.' }, { status: 400 });
  }

  return Response.json({
    ok: true,
    step: 'go',
    session: makeStudentToken(student.id),
    studentId: student.id,
    exam: publicExam(exam),
  });
}
