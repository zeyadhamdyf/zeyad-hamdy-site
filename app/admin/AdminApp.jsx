'use client';
import ThemeToggle from '../components/ThemeToggle';
import { useEffect, useState } from 'react';
import { parseQuestions } from './parseQuestions';


const KEY = 'zh_admin_pass';

function mb(n) {
  if (n == null) return '—';
  if (n < 1024 * 1024) return (Math.round((n / 1024) * 10) / 10) + ' KB';
  return (Math.round((n / (1024 * 1024)) * 10) / 10) + ' MB';
}

const TABS = [
  ['students', 'الطلاب'],
  ['exams', 'الامتحانات'],
  ['reviews', 'الآراء'],
  ['content', 'الأسعار والصور'],
  ['settings', 'الإعدادات'],
];

export default function AdminApp({ initialContent }) {
  const C = initialContent || { settings: {}, courses: [] };
  const s = C.settings || {};
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState('students');
  const [data, setData] = useState(null);

  // students
  const [stForm, setStForm] = useState({ id: '', name: '', phone: '', password: '' });
  // exams
  const [exForm, setExForm] = useState({ id: '', title: '', courseId: '', questions: [{ q: '', options: ['', '', '', ''], correct: 0 }] });
  // استيراد الأسئلة: لصق نص أو رفع PDF، وبعدها مراجعة إجبارية قبل الإضافة
  const [imp, setImp] = useState({ open: false, text: '', rows: null, warnings: [], busy: false, pdfName: '' });
  // reviews
  const [editReview, setEditReview] = useState({ id: '', text: '', name: '' });
  // content
  const [content, setContent] = useState(() => ({
    phone: s.phone || '',
    whatsapp: s.whatsapp || '',
    facebookUrl: s.facebookUrl || '',
    youtubeUrl: s.youtubeUrl || '',
    tiktokUrl: s.tiktokUrl || '',
    heroPhoto: '',
    aboutPhoto: '',
    links: Array.isArray(s.links) ? s.links.map((l) => ({ label: l.label, url: l.url })) : [],
    courses: (C.courses || []).map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      subtitle: c.subtitle || '',
      level: c.level || '',
      duration: c.duration || '',
      price: c.price || '',
      oldPrice: c.oldPrice || '',
      note: c.note || '',
      image: c.image || '',
      intro: c.intro || '',
      learn: (c.learn || []).join('\n'),
      forWho: (c.forWho || []).join('\n'),
      faq: c.faq || [],
      file: '',
    })),
  }));
  // password
  const [pw, setPw] = useState({ next: '', again: '' });
  const [showPw, setShowPw] = useState(false);

  // الجلسة بقت في كوكي على السيرفر، فمش محتاجين نخزن الباسورد في المتصفح.
  // أول ما الصفحة تفتح بنجرب ندخل بالكوكي، ولو مفيش جلسة بيظهر فورم الدخول.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const d = await call('load', {});
        if (!alive) return;
        setData(d);
        setOk(true);
      } catch {}
    })();
    return () => { alive = false; };
  }, []);

  async function call(action, payload, creds) {
    const u = (creds && creds.user) || user;
    const p = (creds && creds.pass) || pass;
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ user: u, passcode: p, action, payload }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || 'حصلت مشكلة. جرب تاني.');
    return d;
  }

  async function load(u, p) {
    setBusy(true); setErr('');
    try {
      const d = await call('load', {}, u && p ? { user: u, pass: p } : null);
      setData(d);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function login() {
    setErr(''); setMsg('');
    if (!user.trim() || !pass) { setErr('اكتب اليوزر والباسورد.'); return; }
    setBusy(true);
    try {
      const d = await call('load', {});
      setData(d);
      setOk(true);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function act(action, payload, successText) {
    setBusy(true); setErr(''); setMsg('');
    try {
      const d = await call(action, payload);
      setData(d);
      if (successText) setMsg(successText);
      return d;
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveContent(e) {
    e.preventDefault();
    setBusy(true); setErr(''); setMsg('');
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ user, passcode: pass, data: content }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'مقدرناش نحفظ دلوقتي.');
      setMsg('اتحفظ ✓ التعديل هيظهر على الموقع خلال دقيقة تقريبًا.');
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function changePassword() {
    setErr(''); setMsg('');
    if (pw.next.length < 8) { setErr('الباسورد الجديد لازم ٨ حروف أو أكتر.'); return; }
    if (pw.next !== pw.again) { setErr('الباسوردين مش زي بعض.'); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ user, passcode: pass, newPassword: pw.next }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'مقدرناش نغير الباسورد.');
      setPass(pw.next);
      try { sessionStorage.setItem(KEY, JSON.stringify({ user, pass: pw.next })); } catch {}
      setPw({ next: '', again: '' });
      setShowPw(false);
      setMsg('الباسورد اتغير ✓');
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  function readFile(apply) {
    return (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { setErr('الصورة أكبر من ٥ ميجا.'); return; }
      const r = new FileReader();
      r.onload = () => apply(String(r.result), URL.createObjectURL(f));
      r.readAsDataURL(f);
    };
  }

  const updCourse = (i, k) => (e) => setContent((p) => {
    const list = [...p.courses];
    list[i] = { ...list[i], [k]: e.target.value };
    return { ...p, courses: list };
  });
  const addCourse = () => setContent((p) => ({
    ...p,
    courses: [...p.courses, {
      id: 'c' + Math.random().toString(36).slice(2, 7),
      slug: '', title: '', subtitle: '', level: 'من الصفر', duration: '',
      price: '', oldPrice: '', note: 'أول حصة تجريبية', image: '', intro: '',
      learn: '', forWho: '', faq: [], file: '',
    }],
  }));
  const removeCourse = (i) => setContent((p) => ({ ...p, courses: p.courses.filter((_, n) => n !== i) }));

  if (!ok) {
    return (
      <div className="wrap" style={{ paddingTop: 40, paddingBottom: 60, maxWidth: 440 }}>
        <div className="adm-login card">
          <div className="adm-login-brand">
            <img src="/logo.svg" alt="" width="40" height="40" />
            <div>
              <div style={{ fontWeight: 800 }}>لوحة التحكم</div>
              <div className="muted" style={{ fontSize: 12 }}>{s.name}</div>
            </div>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>اليوزر</label>
            <input className="input" value={user} onChange={(e) => setUser(e.target.value)} dir="ltr" autoComplete="username" placeholder="Zeyadhamdy" />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>الباسورد</label>
            <input className="input" type="password" value={pass} onChange={(e) => setPass(e.target.value)} dir="ltr" autoComplete="current-password" placeholder="••••••••" />
          </div>
          {err ? <div className="err">{err}</div> : null}
          <button type="button" className="btn btn-gold" disabled={busy} onClick={login}>{busy ? '...' : 'دخول'}</button>
          <a href="/" className="mini" style={{ textAlign: 'center' }}>رجوع للموقع</a>
        </div>
      </div>
    );
  }

  const st = data || { students: [], exams: [], testimonials: [], attempts: [], storage: {} };
  const pending = (st.testimonials || []).filter((t) => t.status === 'pending');
  const approved = (st.testimonials || []).filter((t) => t.status === 'approved');
  const storage = st.storage || {};

  return (
    <div className="adm">
      <div className="adm-bar">
        <div className="wrap adm-bar-in">
          <a href="/" className="brand">
            <img className="brand-logo" src="/logo.svg" alt="" width="32" height="32" />
            <span style={{ fontSize: 16 }}>لوحة التحكم<small>{s.name}</small></span>
          </a>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <ThemeToggle />
            <button type="button" className="mini" onClick={() => load()}>تحديث</button>
            <button type="button" className="mini" onClick={async () => { try { await call('logout', {}); } catch {} setOk(false); setData(null); setPass(''); }}>خروج</button>
          </div>
        </div>
      </div>

      <div className="wrap" style={{ paddingBottom: 60 }}>
        <div className="adm-stats">
          <div className="adm-stat"><b>{(st.students || []).length}</b><span>طالب</span></div>
          <div className="adm-stat"><b>{(st.exams || []).length}</b><span>امتحان</span></div>
          <div className="adm-stat"><b>{pending.length}</b><span>رأي مستني موافقة</span></div>
          <div className="adm-stat"><b>{(st.attempts || []).length}</b><span>نتيجة مسجلة</span></div>
        </div>

        <div className="adm-storage">
          {(() => {
            const LIMIT = 1024 * 1024 * 1024;
            const used = Number(storage.repoBytes || 0);
            const pct = Math.min(100, Math.round((used / LIMIT) * 1000) / 10);
            const level = pct >= 90 ? 'danger' : pct >= 80 ? 'warn' : 'ok';
            const left = Math.max(0, LIMIT - used);
            return (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', fontWeight: 800 }}>
                  <span>المساحة المستخدمة</span>
                  <span dir="ltr" style={{ fontVariantNumeric: 'tabular-nums' }}>{mb(used)} / {mb(LIMIT)} ({pct}%)</span>
                </div>
                <div className="adm-bar-track"><div className={'adm-bar-fill ' + (level === 'ok' ? '' : level)} style={{ width: Math.max(1, pct) + '%' }} /></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', fontSize: 13, marginTop: 6, fontWeight: 700 }}>
                  <span style={{ color: level === 'danger' ? '#d64545' : level === 'warn' ? '#a9761b' : '#2f9e6b' }}><span>المستخدم: </span><bdi dir="ltr">{mb(used)}</bdi></span>
                  <span className="muted"><span>المتاح: </span><bdi dir="ltr">{mb(left)}</bdi></span>
                </div>
                {level !== 'ok' ? (
                  <div className={'adm-alert ' + level}>
                    {level === 'danger'
                      ? 'المساحة وصلت ' + pct + '% — لازم تفضّي مساحة دلوقتي قبل ما الموقع يبوظ.'
                      : 'المساحة وصلت ' + pct + '% — يفضل تفضّي مساحة قريب.'}
                  </div>
                ) : null}
                <div className="adm-storage-rows">
                  <div><span className="muted">{storage.driver === 'vercel-blob' || storage.driver === 'blobs' ? 'المساحة المستخدمة على التخزين السحابي' : 'حجم ملفات المشروع (كود + صور)'}</span><b dir="ltr">{mb(storage.repoBytes)}</b></div>
                  <div><span className="muted">صور مرفوعة من الداشبورد ({storage.uploadsCount || 0} صورة)</span><b dir="ltr">{mb(storage.uploadsBytes)}</b></div>
                  <div><span className="muted">بيانات الطلاب والامتحانات والآراء</span><b dir="ltr">{mb(storage.dataBytes)}</b></div>
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.7 }}>
                  {storage.driver === 'vercel-blob' || storage.driver === 'blobs'
                    ? 'التخزين على Vercel Blob. الحد 1 GB، والأرقام فوق هي المستخدم والمتاح فعليًا دلوقتي.'
                    : 'قياس محلي للتشغيل على جهازك.'} فوق 80% الشريط أصفر، وفوق 90% أحمر.
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                  <button type="button" className="mini" disabled={busy} onClick={() => act('clear-unused', {}, 'اتمسحت الصور اللي مش مستخدمة.')}>امسح الصور غير المستخدمة</button>
                  <button type="button" className="mini danger" disabled={busy} onClick={() => { if (confirm('هتمسح كل نتايج الامتحانات. متأكد؟')) act('clear-attempts', {}, 'اتمسحت النتايج.'); }}>امسح نتايج الامتحانات</button>
                </div>
              </>
            );
          })()}
        </div>

        <div className="adm-tabs">
          {TABS.map(([k, label]) => (
            <button key={k} type="button" className={'adm-tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>
              {label}
              {k === 'reviews' && pending.length ? <span className="adm-dot">{pending.length}</span> : null}
            </button>
          ))}
        </div>

        {err ? <div className="err" style={{ marginTop: 12 }}>{err}</div> : null}
        {msg ? <div className="ok" style={{ marginTop: 12, fontSize: 14 }}>{msg}</div> : null}

        {tab === 'students' ? (
          <div className="adm-grid">
            <form className="card" onSubmit={(e) => { e.preventDefault(); act('student-save', stForm, 'اتحفظ الطالب ✓').then((d) => { if (d) setStForm({ id: '', name: '', phone: '', password: '' }); }); }}>
              <div className="adm-h">{stForm.id ? 'تعديل طالب' : 'إضافة طالب'}</div>
              <div className="field"><label>الاسم</label><input className="input" value={stForm.name} onChange={(e) => setStForm({ ...stForm, name: e.target.value })} placeholder="اسم الطالب" /></div>
              <div className="field"><label>رقم الموبايل</label><input className="input" dir="ltr" inputMode="tel" value={stForm.phone} onChange={(e) => setStForm({ ...stForm, phone: e.target.value })} placeholder="01xxxxxxxxx" /></div>
              <div className="field"><label>باسورد مبدئي (اختياري)</label><input className="input" dir="ltr" value={stForm.password} onChange={(e) => setStForm({ ...stForm, password: e.target.value })} placeholder="سيبه فاضي لو هتبعت لينك دعوة" /></div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-gold btn-sm" disabled={busy}>حفظ</button>
                {stForm.id ? <button type="button" className="mini" onClick={() => setStForm({ id: '', name: '', phone: '', password: '' })}>إلغاء</button> : null}
              </div>
            </form>

            <div className="card">
              <div className="adm-h">الطلاب ({(st.students || []).length})</div>
              {(st.students || []).length ? (
                <div className="table-wrap">
                  <table className="adm-table">
                    <thead><tr><th>الاسم</th><th>الرقم</th><th>الحالة</th><th>نتايج</th><th></th></tr></thead>
                    <tbody>
                      {st.students.map((x) => (
                        <tr key={x.id}>
                          <td data-label="الاسم">{x.name}</td>
                          <td data-label="الرقم" dir="ltr" style={{ fontSize: 13 }}>{x.phone}</td>
                          <td data-label="الحالة"><span className={'badge ' + (x.status === 'active' ? 'ok' : 'new')}>{x.status === 'active' ? 'فعّال' : 'دعوة'}</span></td>
                          <td data-label="نتايج">{(st.attempts || []).filter((a) => a.studentId === x.id).length}</td>
                          <td>
                            <div className="row-actions">
                              <button type="button" className="mini" onClick={() => setStForm({ id: x.id, name: x.name, phone: x.phone, password: '' })}>تعديل</button>
                              <button type="button" className="mini" onClick={() => act('student-invite', { id: x.id }, 'اتعمل لينك دعوة جديد ✓')}>لينك دعوة</button>
                              {x.inviteToken ? (
                                <button
                                  type="button"
                                  className="mini"
                                  onClick={() => { const link = location.origin + '/student/join?t=' + x.inviteToken; navigator.clipboard.writeText(link); setMsg('اتنسخ اللينك: ' + link); }}
                                >انسخ اللينك</button>
                              ) : null}
                              <button type="button" className="mini danger" onClick={() => { if (confirm('تحذف الطالب؟')) act('student-delete', { id: x.id }, 'اتحذف الطالب.'); }}>حذف</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div className="muted">مفيش طلاب لسه. ضيف أول طالب من الفورم.</div>}
            </div>
          </div>
        ) : null}

        {tab === 'exams' ? (
          <div className="adm-grid">
            <form className="card" onSubmit={(e) => { e.preventDefault(); act('exam-save', exForm, 'اتحفظ الامتحان ✓'); }}>
              <div className="adm-h">{exForm.id ? 'تعديل امتحان' : 'امتحان جديد'}</div>

              <div className="adm-import">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <b style={{ fontSize: 14 }}>استيراد أسئلة</b>
                  <button type="button" className="mini" onClick={() => setImp({ ...imp, open: !imp.open, rows: null, warnings: [] })}>
                    {imp.open ? 'إغلاق' : 'افتح الاستيراد'}
                  </button>
                </div>

                {imp.open ? (
                  <div style={{ marginTop: 10, display: 'grid', gap: 10 }}>
                    <div className="muted" style={{ fontSize: 12, lineHeight: 1.8 }}>
                      الصق الأسئلة من Word (الأضمن): كل سؤال في سطر، وبعده الاختيارات <b>أ)</b> <b>ب)</b> <b>ج)</b> <b>د)</b>، والإجابة الصح <b>الإجابة: ب</b>. أو ارفع ملف PDF وهنحاول نقراه — بس راجع كل سؤال قبل الإضافة.
                    </div>
                    <textarea
                      className="input"
                      style={{ minHeight: 130, fontFamily: 'inherit', lineHeight: 1.9 }}
                      placeholder={'1) ما هو نوع البيانات الناتج من 3 / 2؟\nأ) int\nب) float\nج) str\nد) bool\nالإجابة: ب'}
                      value={imp.text}
                      onChange={(e) => setImp({ ...imp, text: e.target.value, rows: null, warnings: [] })}
                    />
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <button
                        type="button"
                        className="mini"
                        onClick={() => {
                          const r = parseQuestions(imp.text);
                          setImp({ ...imp, rows: r.questions, warnings: r.warnings });
                        }}
                      >
                        حلّل النص
                      </button>
                      <label className="mini" style={{ cursor: 'pointer', display: 'inline-block' }}>
                        رفع PDF
                        <input
                          type="file"
                          accept="application/pdf"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const f = e.target.files && e.target.files[0];
                            if (!f) return;
                            setImp({ ...imp, busy: true, pdfName: f.name, rows: null, warnings: [] });
                            try {
                              const text = await extractPdfText(f);
                              const r = parseQuestions(text);
                              setImp({ ...imp, busy: false, pdfName: f.name, rows: r.questions, warnings: r.warnings });
                            } catch (err) {
                              setImp({ ...imp, busy: false, pdfName: f.name, rows: [], warnings: ['مقدرناش نقرا الـPDF (' + String(err && err.message ? err.message : err).slice(0, 80) + '). لو الملف صور/مسح ضوئي مفيش نص يتقرأ — استخدم اللصق.'] });
                            }
                          }}
                        />
                      </label>
                      {imp.busy ? <span className="muted" style={{ fontSize: 12 }}>بقرا الملف…</span> : null}
                      {imp.pdfName && !imp.busy ? <span className="muted" style={{ fontSize: 12 }}>{imp.pdfName}</span> : null}
                    </div>

                    {imp.warnings && imp.warnings.length ? (
                      <div className="adm-alert warn" style={{ display: 'grid', gap: 4 }}>
                        {imp.warnings.map((w, i) => <div key={i}>⚠ {w}</div>)}
                      </div>
                    ) : null}

                    {imp.rows && imp.rows.length ? (
                      <div style={{ display: 'grid', gap: 10 }}>
                        <div className="adm-h" style={{ fontSize: 14 }}>مراجعة قبل الإضافة ({imp.rows.length} سؤال)</div>
                        {imp.rows.map((r, ri) => (
                          <div key={ri} className="adm-q">
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                              <b style={{ fontSize: 13 }}>سؤال {ri + 1}</b>
                              <button
                                type="button"
                                className="mini danger"
                                onClick={() => setImp({ ...imp, rows: imp.rows.filter((_, i) => i !== ri) })}
                              >
                                مسح
                              </button>
                            </div>
                            <input
                              className="input"
                              style={{ marginTop: 6 }}
                              value={r.q}
                              onChange={(e) => { const rows = [...imp.rows]; rows[ri] = { ...r, q: e.target.value }; setImp({ ...imp, rows }); }}
                            />
                            {r.options.map((o, oi) => (
                              <div key={oi} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                                <input
                                  type="radio"
                                  name={'imp' + ri}
                                  checked={r.correct === oi}
                                  onChange={() => { const rows = [...imp.rows]; rows[ri] = { ...r, correct: oi }; setImp({ ...imp, rows }); }}
                                />
                                <input
                                  className="input"
                                  value={o}
                                  placeholder={'اختيار ' + (oi + 1)}
                                  onChange={(e) => { const rows = [...imp.rows]; const opts = [...r.options]; opts[oi] = e.target.value; rows[ri] = { ...r, options: opts }; setImp({ ...imp, rows }); }}
                                />
                              </div>
                            ))}
                            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>علّم على الإجابة الصح.</div>
                          </div>
                        ))}
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-gold btn-sm"
                            onClick={() => {
                              const incoming = imp.rows
                                .map((r) => ({ q: r.q.trim(), options: r.options.map((o) => (o || '').trim()), correct: Number(r.correct) || 0 }))
                                .filter((r) => r.q && r.options.filter(Boolean).length >= 2);
                              const existing = (exForm.questions || []).filter((q) => (q.q || '').trim() || (q.options || []).some((o) => (o || '').trim()));
                              setExForm({ ...exForm, questions: [...existing, ...incoming] });
                              setImp({ open: false, text: '', rows: null, warnings: [], busy: false, pdfName: '' });
                              setMsg('اتضاف ' + incoming.length + ' سؤال للمراجعة في الامتحان. راجعهم وبعدين احفظ الامتحان.');
                            }}
                          >
                            أضف {imp.rows.length} سؤال للامتحان
                          </button>
                          <button type="button" className="mini" onClick={() => setImp({ ...imp, rows: null, warnings: [] })}>إلغاء</button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="field"><label>اسم الامتحان</label><input className="input" value={exForm.title} onChange={(e) => setExForm({ ...exForm, title: e.target.value })} placeholder="مثال: امتحان بايثون — الحصة ١" /></div>
              <div className="field">
                <label>الكورس (اختياري)</label>
                <select className="input" value={exForm.courseId} onChange={(e) => setExForm({ ...exForm, courseId: e.target.value })}>
                  <option value="">بدون كورس</option>
                  {(C.courses || []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>
              {exForm.questions.map((q, qi) => (
                <div key={qi} className="adm-q">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <b style={{ fontSize: 14 }}>سؤال {qi + 1}</b>
                    {exForm.questions.length > 1 ? (
                      <button type="button" className="mini danger" onClick={() => setExForm({ ...exForm, questions: exForm.questions.filter((_, i) => i !== qi) })}>حذف السؤال</button>
                    ) : null}
                  </div>
                  <input className="input" style={{ marginTop: 8 }} value={q.q} onChange={(e) => { const qs = [...exForm.questions]; qs[qi] = { ...q, q: e.target.value }; setExForm({ ...exForm, questions: qs }); }} placeholder="نص السؤال" />
                  {q.options.map((o, oi) => (
                    <div key={oi} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                      <input type="radio" name={'c' + qi} checked={q.correct === oi} onChange={() => { const qs = [...exForm.questions]; qs[qi] = { ...q, correct: oi }; setExForm({ ...exForm, questions: qs }); }} />
                      <input className="input" value={o} onChange={(e) => { const qs = [...exForm.questions]; const opts = [...q.options]; opts[oi] = e.target.value; qs[qi] = { ...q, options: opts }; setExForm({ ...exForm, questions: qs }); }} placeholder={'اختيار ' + (oi + 1)} />
                    </div>
                  ))}
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>علّم على الاختيار الصح.</div>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                <button type="button" className="mini" onClick={() => setExForm({ ...exForm, questions: [...exForm.questions, { q: '', options: ['', '', '', ''], correct: 0 }] })}>+ سؤال</button>
                <button className="btn btn-gold btn-sm" disabled={busy}>حفظ الامتحان</button>
              </div>
            </form>

            <div className="card">
              <div className="adm-h">الامتحانات ({(st.exams || []).length})</div>
              {(st.exams || []).length ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  {st.exams.map((e) => (
                    <div key={e.id} className={'list-item' + (e.active ? ' exam-on' : '')}>
                      <div>
                        <div style={{ fontWeight: 700 }}>
                          {e.title}{' '}
                          {e.active ? <span className="badge ok">مفتوح</span> : null}
                        </div>
                        <div className="muted" style={{ fontSize: 12 }}>{(e.questions || []).length} سؤال — {(st.attempts || []).filter((a) => a.examId === e.id).length} نتيجة</div>
                      </div>
                      <div className="row-actions">
                        <label className={'adm-switch' + (e.active ? ' on' : '')} title="لما تفعّله، شريط «ادخل الامتحان الآن» يظهر فوق الموقع">
                          <input
                            type="checkbox"
                            checked={Boolean(e.active)}
                            disabled={busy}
                            onChange={() => act('exam-toggle', { id: e.id, active: !e.active }, e.active ? 'اتقفل الامتحان، والشريط اتشال من الموقع.' : 'الامتحان مفتوح، والشريط ظهر على الموقع.')}
                          />
                          <span className="adm-switch-txt">امتحان</span>
                        </label>
                        <button
                          type="button"
                          className="mini"
                          disabled={busy}
                          onClick={() => {
                            const n = (st.attempts || []).filter((a) => a.examId === e.id).length;
                            if (!n) { setErr('مفيش نتايج للامتحان ده.'); return; }
                            if (!confirm('هتمسح ' + n + ' نتيجة للامتحان «' + e.title + '» بس، والامتحان نفسه هيفضل.\nالمسح نهائي. متأكد؟')) return;
                            const before = Number((st.storage || {}).repoBytes || 0);
                            act('exam-clear-attempts', { id: e.id }).then((d) => {
                              if (!d) return;
                              const after = Number((d.storage || {}).repoBytes || 0);
                              const freed = Math.round(Math.max(0, before - after) / 102.4) / 10;
                              setMsg('اتمسحت ' + (d.cleared || 0) + ' نتيجة. المساحة قلت ' + freed + ' كيلوبايت.');
                            });
                          }}
                        >امسح نتايجه</button>
                        <button type="button" className="mini" onClick={() => setExForm({ id: e.id, title: e.title, courseId: e.courseId || '', questions: (e.questions || []).map((q) => ({ ...q, options: [...q.options, '', '', '', ''].slice(0, 4) })) })}>تعديل</button>
                        <button
                          type="button"
                          className="mini danger"
                          disabled={busy}
                          onClick={() => {
                            const before = Number((st.storage || {}).repoBytes || 0);
                            const n = (st.attempts || []).filter((a) => a.examId === e.id).length;
                            if (!confirm('هتحذف «' + e.title + '» وكل أسئلته و' + n + ' نتيجة مرتبطة بيه.\nالحذف نهائي ومش هترجع. متأكد؟')) return;
                            act('exam-delete', { id: e.id }).then((d) => {
                              if (!d) return;
                              const after = Number((d.storage || {}).repoBytes || 0);
                              const freed = Math.round(Math.max(0, before - after) / 102.4) / 10;
                              setMsg('اتحذف «' + e.title + '» و' + ((d.deleted && d.deleted.attempts) || 0) + ' نتيجة. المساحة قلت ' + freed + ' كيلوبايت.');
                            });
                          }}
                        >حذف</button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <div className="muted">مفيش امتحانات. اعمل أول امتحان من الفورم.</div>}
            </div>

            <div className="card">
              <div className="adm-h">نتايج الطلبة ({(st.attempts || []).length})</div>
              {(st.attempts || []).length ? (
                <div className="table-wrap">
                  <table className="adm-table">
                    <thead><tr><th>الطالب</th><th>الامتحان</th><th>الدرجة</th><th>التاريخ</th></tr></thead>
                    <tbody>
                      {(st.attempts || []).map((a) => (
                        <tr key={a.id}>
                          <td data-label="الطالب">
                            {a.studentName || '—'}
                            {a.enteredName ? <span className="muted" style={{ fontSize: 11, display: 'block' }}>كتب: {a.enteredName}</span> : null}
                          </td>
                          <td data-label="الامتحان">{a.examTitle || '—'}</td>
                          <td data-label="الدرجة"><span dir="ltr" style={{ display: 'inline-block', fontWeight: 700 }}>{a.score} / {a.total}</span></td>
                          <td data-label="التاريخ" className="muted" style={{ fontSize: 12 }}>{a.at ? new Date(a.at).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' }) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div className="muted">لسه مفيش نتايج. لما طالب يمتحن، نتيجته هتظهر هنا.</div>}
            </div>
          </div>
        ) : null}

        {tab === 'reviews' ? (
          <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
            <div className="card">
              <div className="adm-h">مستنية الموافقة ({pending.length})</div>
              {pending.length ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  {pending.map((t) => (
                    <div key={t.id} className="adm-review">
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <b>{t.name || 'بدون اسم'}</b>
                        <span className="muted" style={{ fontSize: 12 }}>{'★'.repeat(t.rating || 5)}</span>
                      </div>
                      <p style={{ marginTop: 6, lineHeight: 1.9 }}>{t.text}</p>
                      <div className="row-actions" style={{ marginTop: 8 }}>
                        <button type="button" className="mini" onClick={() => act('review-approve', { id: t.id }, 'اتنشر الرأي ✓')}>موافقة ونشر</button>
                        <button type="button" className="mini" onClick={() => setEditReview({ id: t.id, text: t.text, name: t.name || '' })}>تعديل قبل النشر</button>
                        <button type="button" className="mini danger" onClick={() => act('review-reject', { id: t.id }, 'اترفض الرأي.')}>رفض</button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <div className="muted">مفيش آراء مستنية.</div>}
            </div>

            {editReview.id ? (
              <form className="card" onSubmit={(e) => { e.preventDefault(); act('review-approve', editReview, 'اتنشر الرأي بعد التعديل ✓').then(() => setEditReview({ id: '', text: '', name: '' })); }}>
                <div className="adm-h">تعديل الرأي قبل النشر</div>
                <div className="field"><label>الاسم</label><input className="input" value={editReview.name} onChange={(e) => setEditReview({ ...editReview, name: e.target.value })} /></div>
                <div className="field"><label>النص</label><textarea className="input" rows={4} value={editReview.text} onChange={(e) => setEditReview({ ...editReview, text: e.target.value })} /></div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-gold btn-sm">موافقة ونشر</button>
                  <button type="button" className="mini" onClick={() => setEditReview({ id: '', text: '', name: '' })}>إلغاء</button>
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>النص الأصلي بيتحفظ عندك، والرأي بيظهر بعلامة «اتعدّل».</div>
              </form>
            ) : null}

            <div className="card">
              <div className="adm-h">منشورة ({approved.length})</div>
              {approved.length ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  {approved.map((t) => (
                    <div key={t.id} className="list-item">
                      <div style={{ maxWidth: '70%' }}>
                        <b style={{ fontSize: 14 }}>{t.name || 'بدون اسم'}</b>
                        <div className="muted" style={{ fontSize: 13 }}>{t.text}</div>
                      </div>
                      <button type="button" className="mini danger" onClick={() => { if (confirm('تحذف الرأي؟')) act('review-delete', { id: t.id }, 'اتحذف الرأي.'); }}>حذف</button>
                    </div>
                  ))}
                </div>
              ) : <div className="muted">مفيش آراء منشورة.</div>}
            </div>
          </div>
        ) : null}

        {tab === 'content' ? (
          <form className="card" onSubmit={saveContent} style={{ marginTop: 16, display: 'grid', gap: 14 }}>
            <div className="adm-h">صورك</div>
            {[['heroPhoto', 'صورة الهيرو', '١٦٠٠×١٦٠٠ مربعة (أو رأسية ١٦٠٠×٢٠٠٠)، الوش في النص العلوي'], ['aboutPhoto', 'صورة قسم «عني»', '١٢٠٠×١٥٠٠ (٤:٥)، خلفية بسيطة']].map(([k, label, hint]) => (
              <div key={k} className="field" style={{ marginBottom: 0 }}>
                <label>{label}</label>
                <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>{hint}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <img src={content[k + 'Preview'] || s[k]} alt="" style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 14, border: '1px solid rgba(14,27,43,.12)' }} />
                  <label className="mini" style={{ cursor: 'pointer', margin: 0 }}>
                    تغيير الصورة
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={readFile((d, prev) => setContent((p) => ({ ...p, [k]: d, [k + 'Preview']: prev })))} style={{ display: 'none' }} />
                  </label>
                </div>
              </div>
            ))}

            <div className="adm-h" style={{ marginTop: 8 }}>أرقام التواصل</div>
            <div className="field" style={{ marginBottom: 0 }}><label>رقم الواتساب</label><input className="input" dir="ltr" value={content.whatsapp} onChange={(e) => setContent({ ...content, whatsapp: e.target.value })} /></div>
            <div className="field" style={{ marginBottom: 0 }}><label>رقم التليفون الظاهر</label><input className="input" dir="ltr" value={content.phone} onChange={(e) => setContent({ ...content, phone: e.target.value })} /></div>
            <div className="field" style={{ marginBottom: 0 }}><label>فيسبوك</label><input className="input" dir="ltr" value={content.facebookUrl} onChange={(e) => setContent({ ...content, facebookUrl: e.target.value })} /></div>
            <div className="field" style={{ marginBottom: 0 }}><label>يوتيوب</label><input className="input" dir="ltr" value={content.youtubeUrl} onChange={(e) => setContent({ ...content, youtubeUrl: e.target.value })} /></div>
            <div className="field" style={{ marginBottom: 0 }}><label>تيك توك</label><input className="input" dir="ltr" value={content.tiktokUrl} onChange={(e) => setContent({ ...content, tiktokUrl: e.target.value })} /></div>

            <div className="adm-h" style={{ marginTop: 8 }}>اللينكات</div>
            <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>أي لينك بتضيفه هنا بيظهر في صفحة التواصل وفي الفوتر وفي الزرار العايم.</div>
            {(content.links || []).map((l, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input className="input" style={{ maxWidth: 150 }} value={l.label} onChange={(e) => setContent((p) => { const arr = [...p.links]; arr[i] = { ...arr[i], label: e.target.value }; return { ...p, links: arr }; })} placeholder="الاسم" />
                <input className="input" dir="ltr" value={l.url} onChange={(e) => setContent((p) => { const arr = [...p.links]; arr[i] = { ...arr[i], url: e.target.value }; return { ...p, links: arr }; })} placeholder="https://..." />
                <button type="button" className="mini danger" onClick={() => setContent((p) => ({ ...p, links: p.links.filter((_, n) => n !== i) }))}>حذف</button>
              </div>
            ))}
            <button type="button" className="mini" style={{ justifySelf: 'start' }} onClick={() => setContent((p) => ({ ...p, links: [...(p.links || []), { label: '', url: '' }] }))}>+ لينك جديد</button>

            <div className="adm-h" style={{ marginTop: 12 }}>الكورسات ({content.courses.length})</div>
            <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>تقدر تعدّل أي كورس، أو تضيف كورس جديد بكل تفاصيله وصفحته.</div>
            {content.courses.map((c, ci) => (
              <details key={c.id} className="adm-q">
                <summary style={{ cursor: 'pointer', fontWeight: 800 }}>{c.title || 'كورس بدون اسم'}</summary>
                <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                  <div className="field" style={{ marginBottom: 0 }}><label>اسم الكورس</label><input className="input" value={c.title} onChange={updCourse(ci, 'title')} /></div>
                  <div className="field" style={{ marginBottom: 0 }}><label>سطر تحت الاسم</label><input className="input" value={c.subtitle} onChange={updCourse(ci, 'subtitle')} /></div>
                  <div className="field" style={{ marginBottom: 0 }}><label>رابط الصفحة (إنجليزي بدون مسافات)</label><input className="input" dir="ltr" value={c.slug} onChange={updCourse(ci, 'slug')} placeholder="python-advanced" /></div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div className="field" style={{ marginBottom: 0, flex: 1 }}><label>السعر</label><input className="input" value={c.price} onChange={updCourse(ci, 'price')} /></div>
                    <div className="field" style={{ marginBottom: 0, flex: 1 }}><label>السعر قبل الخصم</label><input className="input" value={c.oldPrice} onChange={updCourse(ci, 'oldPrice')} /></div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div className="field" style={{ marginBottom: 0, flex: 1 }}><label>المستوى</label><input className="input" value={c.level} onChange={updCourse(ci, 'level')} /></div>
                    <div className="field" style={{ marginBottom: 0, flex: 1 }}><label>ملاحظة</label><input className="input" value={c.note} onChange={updCourse(ci, 'note')} /></div>
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}><label>نبذة الكورس</label><textarea className="input" rows={3} value={c.intro} onChange={updCourse(ci, 'intro')} /></div>
                  <div className="field" style={{ marginBottom: 0 }}><label>هتتعلم إيه (سطر لكل نقطة)</label><textarea className="input" rows={4} value={c.learn} onChange={updCourse(ci, 'learn')} /></div>
                  <div className="field" style={{ marginBottom: 0 }}><label>لمين الكورس (سطر لكل نقطة)</label><textarea className="input" rows={3} value={c.forWho} onChange={updCourse(ci, 'forWho')} /></div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {c.image ? <img src={c.image} alt="" style={{ width: 84, height: 52, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(14,27,43,.12)' }} /> : <span className="muted" style={{ fontSize: 12 }}>مفيش غلاف</span>}
                    <label className="mini" style={{ cursor: 'pointer', margin: 0 }}>
                      تغيير الغلاف
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={readFile((d, prev) => setContent((p) => { const arr = [...p.courses]; arr[ci] = { ...arr[ci], file: d, image: prev }; return { ...p, courses: arr }; }))} style={{ display: 'none' }} />
                    </label>
                    <button type="button" className="mini danger" onClick={() => { if (confirm('تحذف الكورس؟')) removeCourse(ci); }}>حذف الكورس</button>
                  </div>
                </div>
              </details>
            ))}
            <button type="button" className="mini" style={{ justifySelf: 'start' }} onClick={addCourse}>+ كورس جديد</button>

            <button className="btn btn-gold" disabled={busy}>{busy ? 'بيتحفظ...' : 'حفظ ونشر'}</button>
          </form>
        ) : null}

        {tab === 'settings' ? (
          <div className="card" style={{ marginTop: 16, display: 'grid', gap: 12 }}>
            <div className="adm-h">تغيير الباسورد</div>
            <div className="field" style={{ marginBottom: 0 }}><label>الباسورد الجديد</label><input className="input" type="password" dir="ltr" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} placeholder="٨ حروف أو أكتر" /></div>
            <div className="field" style={{ marginBottom: 0 }}><label>تأكيد الباسورد</label><input className="input" type="password" dir="ltr" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} placeholder="نفس الباسورد" /></div>
            <button type="button" className="btn btn-gold" disabled={busy} onClick={changePassword}>حفظ الباسورد</button>
            <div className="muted" style={{ fontSize: 12, marginTop: 10, lineHeight: 1.7 }}>لو غيّرت الباسورد من هنا ونسيته بعدين، باسورد الاسترجاع (اللي محفوظ عند مساعدك في الـvault) لسه شغال ويفتحلك الداشبورد. سجّل الجديد في مكان آمن.</div>
            <div className="muted" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.8 }}>
              كل اللي فوق بيتحفظ في الموقع نفسه (مستودع المشروع). أول ما نوصّل قاعدة بيانات حقيقية، حسابات الطلاب والامتحانات والنتايج هتتنقل عليها، والداشبورد مش هيتغير.
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

async function extractPdfText(file) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  try {
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  } catch {}
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf, isEvalSupported: false, useSystemFonts: true }).promise;
  let out = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let line = '';
    let lastY = null;
    for (const item of content.items) {
      const y = item.transform ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) {
        out += line + '\n';
        line = '';
      }
      line += item.str + ' ';
      lastY = y;
    }
    out += line + '\n\n';
  }
  try { doc.destroy(); } catch {}
  return out;
}
