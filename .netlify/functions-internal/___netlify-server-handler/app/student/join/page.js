'use client';
import { useEffect, useState } from 'react';

export default function Join({ searchParams }) {
  const [token, setToken] = useState('');
  const [form, setForm] = useState({ name: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    (async () => {
      const sp = searchParams && searchParams.then ? await searchParams : searchParams;
      const t = (sp && sp.t) || '';
      setToken(t);
      if (!t) { setErr('اللينك ناقص.'); return; }
      const res = await fetch('/api/student/login?token=' + encodeURIComponent(t));
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) { setErr(d.error || 'اللينك مش صالح.'); return; }
      setForm((f) => ({ ...f, name: d.name || '' }));
    })();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/student/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, name: form.name, password: form.password }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'مقدرناش نفعّل حسابك.');
      try { localStorage.setItem('zh_student_session', d.session); } catch {}
      setDone(true);
      setTimeout(() => { window.location.href = '/student'; }, 900);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap" style={{ paddingTop: 40, paddingBottom: 60, maxWidth: 440 }}>
      <div className="card">
        <div className="adm-h">فعّل حسابك</div>
        {done ? (
          <div className="ok">تمام ✓ بنفتح حسابك...</div>
        ) : (
          <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>اسمك</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="اسمك" />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>اختار باسورد</label>
              <input className="input" type="password" dir="ltr" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="٦ حروف أو أكتر" />
            </div>
            {err ? <div className="err">{err}</div> : null}
            <button className="btn btn-gold" disabled={busy || !token}>{busy ? '...' : 'فعّل الحساب'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
