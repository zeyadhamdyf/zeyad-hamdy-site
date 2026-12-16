import { readDb } from '../../lib/store';

// شريط بارز فوق الموقع، بيظهر بس لما زياد يفعّل امتحان من الداشبورد.
export default async function ExamBar() {
  let exam = null;
  try {
    const db = await readDb();
    exam = (db.exams || []).find((e) => e.active) || null;
  } catch {}
  if (!exam) return null;
  return (
    <a className="exam-bar" href="/exam" aria-label="ادخل الامتحان الآن">
      <span className="exam-bar-dot" aria-hidden="true" />
      <b>ادخل الامتحان الآن</b>
      <span className="exam-bar-sub">{exam.title}</span>
      <span className="exam-bar-go" aria-hidden="true">←</span>
    </a>
  );
}
