'use client';
import { useEffect, useState } from 'react';

const KEY = 'zh_student_session';

export default function StudentHome() {
  const [session, setSession] = useState('');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ phone: '', password: '' });

  useEffect(() => {
    try {
      const s = localStorage.getItem(KEY);
      if (s) { setSession(s); load(s); }
    } catch {}
  }, []);

  async function load(sess) {
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/student/me', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ session: sess }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'مقدرناش نفتح حسابك.');
      setData(d);
    } catch (x) {
      setErr(x.message);
      try { localStorage.removeItem(KEY); } catch {}
      setSession('');
    } finally {
      setBusy(false);
    }
  }

  async function login(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/student/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'الرقم أو الباسورد غلط.');
      try { localStorage.setItem(KEY, d.session); } catch {}
      setSession(d.session);
      await load(d.session);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    try { localStorage.removeItem(KEY); } catch {}
    setSession(''); setData(null);
  }

  if (!session || !data) {
    return (
      <div className="wrap" style={{ paddingTop: 28, paddingBottom: 48, maxWidth: 480 }}>
        <div className="page-top">
          <a href="/" className="brand">
            <img className="brand-logo brand-avatar" src="/icon-face.png" alt="" width="34" height="34" />
            <span>المهندس زياد حمدي<small>ZEYAD HAMDY</small></span>
          </a>
          <a href="/" className="mini">الموقع</a>
        </div>
        <div className="sec-head">
          <div className="label">دخول الطلاب</div>
          <h2>سجل دخولك</h2>
          <p>اكتب رقم الموبايل والباسورد اللي ادّهم لك.</p>
        </div>
        <form className="card" onSubmit={login} style={{ display: 'grid', gap: 12 }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>رقم الموبايل</label>
            <input className="input" dir="ltr" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>الباسورد</label>
            <input className="input" dir="ltr" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••" />
          </div>
          {err ? <div className="err">{err}</div> : null}
          <button className="btn btn-gold" disabled={busy}>{busy ? '...' : 'دخول'}</button>
          <div className="muted" style={{ fontSize: 12 }}>لو معندكش حساب، كلم المهندس زياد على واتساب وهو هيعملك واحد.</div>
        </form>
      </div>
    );
  }

  const s = data.student;
  return (
    <div className="wrap" style={{ paddingTop: 20, paddingBottom: 48, maxWidth: 760 }}>
      <div className="page-top">
        <a href="/" className="brand">
          <img className="brand-logo brand-avatar" src="/icon-face.png" alt="" width="34" height="34" />
          <span>المهندس زياد حمدي<small>ZEYAD HAMDY</small></span>
        </a>
        <button type="button" className="mini" onClick={logout}>خروج</button>
      </div>

      <div className="sec-head">
        <div className="label">حسابك</div>
        <h2>أهلاً {s.name}</h2>
        <p>من هنا بتمتحن وتشوف نتيجتك.</p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>الامتحانات المتاحة</div>
        {data.exams.length ? (
          <div style={{ display: 'grid', gap: 10 }}>
            {data.exams.map((e) => (
              <div key={e.id} className="list-item" style={{ alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{e.title}</div>
                  <div className="muted" style={{ fontSize: 13 }}>{e.questionCount} سؤال</div>
                </div>
                <a className="btn btn-gold btn-sm" href={'/student/exam/' + e.id}>ابدأ الامتحان</a>
              </div>
            ))}
          </div>
        ) : (
          <div className="muted">مفيش امتحانات متاحة دلوقتي.</div>
        )}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>نتايجك</div>
        {data.attempts.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>الامتحان</th><th>الدرجة</th><th>التاريخ</th></tr>
              </thead>
              <tbody>
                {data.attempts.map((a) => (
                  <tr key={a.id}>
                    <td>{a.examTitle}</td>
                    <td><b>{a.score}</b> / {a.total}</td>
                    <td className="muted" style={{ fontSize: 12 }}>{new Date(a.at).toLocaleDateString('ar-EG')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="muted">لسه مامتحنتش حاجة.</div>
        )}
      </div>

      <div className="card">
        <div style={{ fontWeight: 800, marginBottom: 10 }}>رأيك</div>
        {data.reviews.length ? (
          <div style={{ display: 'grid', gap: 8 }}>
            {data.reviews.map((r) => (
              <div key={r.id} className="list-item">
                <span>{r.text}</span>
                <span className={'badge ' + (r.status === 'approved' ? 'ok' : 'new')}>
                  {r.status === 'approved' ? 'منشور' : r.status === 'rejected' ? 'مترفض' : 'بانتظار الموافقة'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="muted">تقدر تكتب رأيك من صفحة الموقع الرئيسية، وبيتنشر بعد موافقة المهندس زياد.</div>
        )}
      </div>
    </div>
  );
}
