'use client';
import { useEffect, useState } from 'react';
import { CONTENT } from '../../lib/content';
import { waChat } from '../../lib/wa';

export default function Register() {
  const s = CONTENT.settings;
  const courses = CONTENT.courses || [];
  const [form, setForm] = useState({ name: '', phone: '', course: '' });
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const [href, setHref] = useState('');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('course');
      if (p) setForm((f) => ({ ...f, course: p }));
    } catch {}
  }, []);

  function submit(e) {
    e.preventDefault();
    const name = form.name.trim();
    const phone = form.phone.trim();
    const course = form.course || (courses[0] && courses[0].title) || '';
    if (name.length < 2) return setErr('اكتب اسمك.');
    if (phone.replace(/[^\d]/g, '').length < 8) return setErr('اكتب رقم موبايل صح.');
    setErr('');
    const text = 'أهلاً، أنا ' + name + '، رقمي ' + phone + '، وعايز أحجز في ' + course;
    const url = waChat(s.whatsapp, text);
    setHref(url);
    window.open(url, '_blank', 'noopener');
    setSent(true);
  }

  return (
    <div className="wrap" style={{ paddingTop: 24, paddingBottom: 48 }}>
      <div className="page-top">
        <a href="/" className="brand">
          <img className="brand-logo" src="/logo.svg" alt="" width="34" height="34" />
          <span>
            {s.name}
            <small>{s.nameEn}</small>
          </span>
        </a>
        <a href="/" className="mini">رجوع للرئيسية</a>
      </div>
      <div className="sec-head">
        <div className="label">الحجز</div>
        <h2>احجز مكانك</h2>
        <p>اكتب اسمك ورقمك واختار الكورس، وهنفتح لك واتساب برسالة جاهزة فيها بياناتك — ابعت الرسالة وهرد عليك.</p>
      </div>

      {sent ? (
        <div className="ok">
          <h3>تمام ✓</h3>
          <p className="muted" style={{ marginBottom: 18 }}>
            لو واتساب مفتحش لوحده، دوس على الزرار تحت. ابعت الرسالة اللي فيها اسمك ورقمك وهرد عليك.
          </p>
          <a className="btn btn-wa" href={href} target="_blank" rel="noreferrer">افتح واتساب</a>
        </div>
      ) : (
        <form className="form-card" onSubmit={submit}>
          <div className="field">
            <label>الاسم</label>
            <input className="input" value={form.name} onChange={set('name')} placeholder="اسمك" autoComplete="name" />
          </div>
          <div className="field">
            <label>رقم الموبايل / واتساب</label>
            <input className="input" value={form.phone} onChange={set('phone')} dir="ltr" placeholder="01xxxxxxxxx" inputMode="tel" autoComplete="tel" />
          </div>
          <div className="field">
            <label>الكورس</label>
            <select className="input" value={form.course} onChange={set('course')}>
              {courses.map((c) => <option key={c.id} value={c.title}>{c.title}</option>)}
            </select>
          </div>
          {err ? <div className="err">{err}</div> : null}
          <button className="btn btn-gold" style={{ width: '100%' }}>كمّل على واتساب</button>
          <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>
            بياناتك بتتبعت على واتساب بس، والموقع مش بيخزّن حاجة.
          </div>
        </form>
      )}
    </div>
  );
}
