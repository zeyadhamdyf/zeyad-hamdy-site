'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ExamForm({ whatsapp }) {
  const router = useRouter();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [exam, setExam] = useState(null);
  const [err, setErr] = useState('');
  const [notReg, setNotReg] = useState(false);
  const [busy, setBusy] = useState(false);

  async function post(payload) {
    const res = await fetch('/api/exam/enter', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = await res.json().catch(() => ({}));
    return { ok: res.ok, d, status: res.status };
  }

  async function next(e) {
    e.preventDefault();
    setErr(''); setNotReg(false); setBusy(true);
    try {
      const { ok, d, status } = await post({ phone });
      if (!ok) {
        setErr(d.error || 'حصلت مشكلة، جرب تاني.');
        if (status === 404) setNotReg(true);
        return;
      }
      setExam(d.exam);
      setName(d.name || '');
      setStep('name');
    } catch {
      setErr('النت مش واصلة. جرب تاني.');
    } finally {
      setBusy(false);
    }
  }

  async function start(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const { ok, d } = await post({ phone, name });
      if (!ok) { setErr(d.error || 'حصلت مشكلة، جرب تاني.'); return; }
      try {
        localStorage.setItem('zh_student_session', d.session);
        localStorage.setItem('zh_exam_name', name);
      } catch {}
      router.push('/student/exam/' + d.exam.id);
    } catch {
      setErr('النت مش واصلة. جرب تاني.');
    } finally {
      setBusy(false);
    }
  }

  const wa = whatsapp ? 'https://wa.me/' + String(whatsapp).replace(/[^\d]/g, '') : '';

  return (
    <div className="wrap" style={{ paddingTop: 28, paddingBottom: 48, maxWidth: 460 }}>
      <div className="page-top">
        <a href="/" className="mini">الموقع</a>
        <span className="muted" style={{ fontSize: 13 }}>امتحان الطلبة</span>
      </div>

      <div className="sec-head">
        <div className="label">امتحان</div>
        <h2>{step === 'phone' ? 'ادخل رقمك' : 'اكتب اسمك'}</h2>
        <p>{step === 'phone' ? 'اكتب رقم الموبايل اللي مسجل بيه عند المهندس زياد.' : 'اكتب اسمك زي ما هو، وبعدها الامتحان هيفتح على طول.'}</p>
      </div>

      {step === 'phone' ? (
        <form className="card" onSubmit={next} style={{ display: 'grid', gap: 12 }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>رقم الموبايل</label>
            <input
              className="input"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01xxxxxxxxx"
            />
          </div>
          {err ? <div className="err">{err}</div> : null}
          {notReg ? (
            <div className="muted" style={{ fontSize: 13 }}>
              لو الرقم صح ومش متسجل، ابعت للمهندس زياد على واتساب وهو هيسجلك.
              {wa ? <> <a href={wa} style={{ fontWeight: 800, color: '#8a6a1f' }}>واتساب</a></> : null}
            </div>
          ) : null}
          <button className="btn btn-gold" disabled={busy}>{busy ? '...' : 'التالي'}</button>
        </form>
      ) : (
        <form className="card" onSubmit={start} style={{ display: 'grid', gap: 12 }}>
          <div className="list-item" style={{ marginBottom: 4 }}>
            <div>
              <div style={{ fontWeight: 800 }}>{exam ? exam.title : 'الامتحان'}</div>
              <div className="muted" style={{ fontSize: 12 }}>{exam ? exam.questionCount + ' سؤال' : ''}</div>
            </div>
            <button type="button" className="mini" onClick={() => { setStep('phone'); setErr(''); }}>تغيير الرقم</button>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>اسمك</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اكتب اسمك"
              autoFocus
            />
          </div>
          {err ? <div className="err">{err}</div> : null}
          <button className="btn btn-gold" disabled={busy}>{busy ? '...' : 'ابدأ الامتحان'}</button>
        </form>
      )}
    </div>
  );
}
