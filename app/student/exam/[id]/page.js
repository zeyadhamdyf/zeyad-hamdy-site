'use client';
import { useEffect, useState } from 'react';

const KEY = 'zh_student_session';

export default function ExamRunner({ params }) {
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [id, setId] = useState('');

  useEffect(() => {
    (async () => {
      const pid = params && params.then ? (await params).id : params.id;
      setId(pid);
      let sess = '';
      try { sess = localStorage.getItem(KEY) || ''; } catch {}
      if (!sess) { setErr('سجل دخول الأول من صفحة الطالب.'); return; }
      const res = await fetch('/api/student/exam?id=' + encodeURIComponent(pid) + '&session=' + encodeURIComponent(sess));
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(d.error || 'مقدرناش نفتح الامتحان.'); return; }
      setExam(d.exam);
    })();
  }, []);

  async function submit() {
    setBusy(true); setErr('');
    try {
      let sess = '';
      try { sess = localStorage.getItem(KEY) || ''; } catch {}
      let entered = '';
      try { entered = localStorage.getItem('zh_exam_name') || ''; } catch {}
      const res = await fetch('/api/student/exam', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ session: sess, examId: id, enteredName: entered, answers: exam.questions.map((_, i) => answers[i] ?? -1) }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'مقدرناش نسلم الامتحان.');
      setResult(d);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <div className="wrap" style={{ paddingTop: 28, paddingBottom: 48, maxWidth: 560 }}>
        <div className="ok">
          <h3>نتيجتك: {result.score} من {result.total}</h3>
          <p className="muted" style={{ marginTop: 8 }}>النتيجة اتسجلت، والمهندس زياد شافها.</p>
          <a className="btn btn-gold" href="/student" style={{ marginTop: 16 }}>رجوع لحسابك</a>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ paddingTop: 28, paddingBottom: 48, maxWidth: 720 }}>
      <div className="page-top">
        <a href="/student" className="mini">رجوع</a>
        <span className="muted" style={{ fontSize: 13 }}>{exam ? exam.title : ''}</span>
      </div>
      {err ? <div className="err">{err}</div> : null}
      {!exam ? (
        <div className="empty">بيتحمّل...</div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {exam.questions.map((q, i) => (
            <div className="card" key={i}>
              <div style={{ fontWeight: 800, marginBottom: 10 }}>{i + 1}. {q.q}</div>
              <div style={{ display: 'grid', gap: 8 }}>
                {q.options.map((o, n) => (
                  <label key={n} className={'perm' + (answers[i] === n ? ' on' : '')} style={{ cursor: 'pointer' }}>
                    <input type="radio" name={'q' + i} checked={answers[i] === n} onChange={() => setAnswers({ ...answers, [i]: n })} />
                    <span>{o}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button className="btn btn-gold" disabled={busy} onClick={submit}>{busy ? 'بيسلّم...' : 'سلّم الامتحان'}</button>
        </div>
      )}
    </div>
  );
}
