import { readDb } from '../../lib/store';

// شريط بارز فوق الموقع، بيظهر بس لما زياد يفعّل امتحان من الداشبورد.
export default async function ExamBar() {
  let exam = null;
  try {
    const db = await readDb();
    exam = (db.exams || []).find((e) => e.active) || null;
  } catch {}
  if (!exam) return null;
  const title = String(exam.title || '').trim();
  // لو الاسم أصلاً بيبدأ بـ«امتحان» مش بنكررها
  const label = /^(امتحان|اختبار|exam)/i.test(title) ? title + ' الآن' : 'امتحان ' + title + ' الآن';
  return (
    <a className="exam-bar" href="/exam" aria-label={label}>
      <span className="exam-bar-dot" aria-hidden="true" />
      <b>{label}</b>
      <span className="exam-bar-go" aria-hidden="true">←</span>
    </a>
  );
}
