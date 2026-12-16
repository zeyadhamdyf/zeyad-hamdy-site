'use client';
import { useEffect, useRef, useState } from 'react';

function Stars({ n = 5, size = 16 }) {
  return (
    <div style={{ color: '#c1993f', fontSize: size, letterSpacing: 2, lineHeight: 1 }} aria-label={n + ' من ٥'}>
      {'\u2605'.repeat(n)}
      <span style={{ color: '#dfe6ee' }}>{'\u2605'.repeat(5 - n)}</span>
    </div>
  );
}

function ReviewForm({ onDone, ownerName }) {
  const [form, setForm] = useState({ name: '', rating: 5, text: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: form.name, rating: form.rating, text: form.text, website: form.website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'مقدرناش نبعت رأيك دلوقتي. جرب تاني.');
      setSent(true);
      setForm({ name: '', rating: 5, text: '', website: '' });
      if (onDone) onDone();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="card" style={{ marginTop: 16, textAlign: 'center' }}>
        <div style={{ fontSize: 18, fontWeight: 800 }}>شكرًا لك ✓</div>
        <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>
          وصلنا رأيك، وبيراجعه {ownerName} قبل ما ينشر. شكرًا إنك شاركتنا تجربتك.
        </p>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={submit} style={{ marginTop: 16, display: 'grid', gap: 12 }}>
      <div style={{ fontWeight: 800, fontSize: 17 }}>اكتب رأيك</div>
      <div className="field" style={{ marginBottom: 0 }}>
        <label>تقييمك</label>
        <div style={{ display: 'flex', gap: 6 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => setForm({ ...form, rating: n })}
              aria-label={n + ' نجوم'}
              style={{ background: 'none', border: 0, cursor: 'pointer', fontSize: 30, lineHeight: 1, color: n <= form.rating ? '#c1993f' : '#dfe6ee', padding: 0 }}
            >
              {'\u2605'}
            </button>
          ))}
        </div>
      </div>
      <div className="field" style={{ marginBottom: 0 }}>
        <label>اسمك (اختياري)</label>
        <input className="input" dir="rtl" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثال: أحمد م." maxLength={40} />
      </div>
      <div className="field" style={{ marginBottom: 0 }}>
        <label>رأيك</label>
        <textarea className="input" dir="rtl" rows={4} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="اتعلمت إيه؟ إيه أكتر حاجة عجبتك؟" maxLength={600} />
        <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{form.text.length}/600</div>
      </div>
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={form.website}
        onChange={(e) => setForm({ ...form, website: e.target.value })}
        name="website"
        aria-hidden="true"
        style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }}
      />
      {err ? <div className="err">{err}</div> : null}
      <button className="btn btn-gold" disabled={busy}>{busy ? 'بيبعت...' : 'ابعت رأيك'}</button>
      <div className="muted" style={{ fontSize: 12 }}>رأيك بيتنشر بعد مراجعة {ownerName}، ومش بيظهر على طول.</div>
    </form>
  );
}

export default function Testimonials({ items = [], ownerName = 'زياد حمدي' }) {
  const [i, setI] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [touched, setTouched] = useState(false);
  const timer = useRef(null);
  const count = items.length;

  useEffect(() => {
    if (count < 2 || touched || showForm) return;
    timer.current = setInterval(() => setI((v) => (v + 1) % count), 6000);
    return () => clearInterval(timer.current);
  }, [count, touched, showForm]);

  const go = (n) => {
    if (!count) return;
    setTouched(true);
    setI(((n % count) + count) % count);
  };

  return (
    <div className="carousel">
      {count ? (
        <div onTouchStart={() => setTouched(true)} onMouseEnter={() => setTouched(true)}>
          <div style={{ position: 'relative', overflow: 'hidden' }}>
            <div style={{ display: 'flex', width: '100%', transition: 'transform .45s cubic-bezier(.2,.8,.2,1)', transform: 'translateX(' + (i * 100) + '%)' }}>
              {items.map((t) => (
                <div key={t.id} style={{ flex: '0 0 100%', minWidth: 0, maxWidth: '100%' }}>
                  <div className="card tst" style={{ height: '100%', padding: 22, overflowWrap: 'anywhere' }}>
                    <Stars n={Math.min(5, Math.max(1, Number(t.rating) || 5))} />
                    <p style={{ marginTop: 12, fontSize: 16, lineHeight: 1.8 }}>{t.text}</p>
                    <h4 style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span>{t.name || 'طالب من كورسات ' + ownerName}</span>
                      {t.edited ? (
                        <span
                          className="badge"
                          title="اتعدلت صياغة الرأي، والنص الأصلي محفوظ"
                          style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', color: '#8a6a1f', borderColor: 'rgba(193,153,63,.45)', background: 'rgba(193,153,63,.12)' }}
                        >
                          اتعدّل
                        </span>
                      ) : null}
                    </h4>
                    {t.role ? <div className="who">{t.role}</div> : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {count > 1 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 14 }}>
              <button type="button" className="mini" onClick={() => go(i - 1)} aria-label="السابق" style={{ width: 40, height: 40, borderRadius: 999, padding: 0 }}>{'\u2039'}</button>
              <div style={{ display: 'flex', gap: 6 }}>
                {items.map((t, n) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => go(n)}
                    aria-label={'رأي رقم ' + (n + 1)}
                    style={{ width: 9, height: 9, borderRadius: 999, border: 0, padding: 0, cursor: 'pointer', background: n === i ? '#c1993f' : '#dfe6ee' }}
                  />
                ))}
              </div>
              <button type="button" className="mini" onClick={() => go(i + 1)} aria-label="التالي" style={{ width: 40, height: 40, borderRadius: 999, padding: 0 }}>{'\u203a'}</button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="empty">لسه مفيش آراء متنشرة. لو درست معايا، اكتب رأيك تحت.</div>
      )}

      {showForm ? (
        <ReviewForm onDone={() => setShowForm(false)} ownerName={ownerName} />
      ) : (
        <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-gold" onClick={() => setShowForm(true)}>اكتب رأيك</button>
        </div>
      )}
    </div>
  );
}
