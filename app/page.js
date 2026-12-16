import { getContent } from '../lib/contentstore';
import SiteHeader from './components/SiteHeader';
import ExamBar from './components/ExamBar';
import FloatingLinks from './components/FloatingLinks';
import WaButton from './components/WaButton';
import { waChat } from '../lib/wa';
import { personLd, faqLd } from '../lib/seo';
import Testimonials from './components/Testimonials';
import { readDb } from '../lib/store';

export const dynamic = 'force-dynamic';

const WHY_ICONS = [
  'M4 6h16M4 12h10M4 18h7M18 16l3 3-3 3',
  'M12 3l1.9 4.6 5 .4-3.8 3.3 1.2 4.9L12 13.9 7.7 16.2l1.2-4.9L5.1 8l5-.4L12 3z',
  'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M17 11l2 2 4-4',
  'M5 3v6a4 4 0 0 0 8 0V3M9 13v8M17 3c-1.5 2-2 4-2 6 0 1.5.7 2.5 2 2.5s2-1 2-2.5c0-2-.5-4-2-6zM17 12v9',
];

function WhyIcon({ i }) {
  return (
    <div style={{ width: 44, height: 44, borderRadius: 14, display: 'grid', placeItems: 'center', background: '#fbf5e6', border: '1px solid rgba(193,153,63,.35)', color: '#8a6a1f', flex: '0 0 auto' }}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={WHY_ICONS[i % WHY_ICONS.length]} />
      </svg>
    </div>
  );
}

function Price({ c }) {
  if (!c.price) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
      <b style={{ fontSize: 24, color: '#8a6a1f' }}>{c.price}</b>
      <span className="muted" style={{ fontSize: 13 }}>جنيه</span>
      {c.oldPrice ? (
        <>
          <span style={{ fontSize: 14, color: '#93a1b1', textDecoration: 'line-through' }}>{c.oldPrice} جنيه</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#8a6a1f', background: '#fbf5e6', border: '1px solid rgba(193,153,63,.4)', borderRadius: 999, padding: '2px 10px' }}>خصم</span>
        </>
      ) : null}
    </div>
  );
}

export default async function Home() {
  const CONTENT = await getContent();
  const s = CONTENT.settings;
  const courses = CONTENT.courses || [];
  let approved = [];
  try {
    const db = await readDb();
    approved = (db.testimonials || []).filter((t) => t.status === 'approved');
  } catch {}

  const whyPoints = [1, 2, 3, 4].map((i) => ({
    title: s['why' + i + 'Title'] || '',
    text: s['why' + i + 'Text'] || '',
  })).filter((p) => p.title);

  const extraLinks = Array.isArray(s.links) ? s.links.filter((l) => l && l.label && l.url) : [];
  const socials = [
    ['واتساب', s.whatsapp ? waChat(s.whatsapp) : ''],
    ['فيسبوك', s.facebookUrl],
    ['يوتيوب', s.youtubeUrl],
    ['تيك توك', s.tiktokUrl],
    ...extraLinks.map((l) => [l.label, l.url]),
  ].filter(([, url]) => url);

  const fabLinks = [
    s.phone ? { key: 'tel', label: 'رقم الواتساب', href: 'tel:' + String(s.phone).replace(/[^\d+]/g, ''), number: String(s.phone), icon: 'phone' } : null,
    s.whatsapp ? { key: 'wa', label: 'واتساب', href: waChat(s.whatsapp), icon: 'whatsapp' } : null,
    s.facebookUrl ? { key: 'fb', label: 'فيسبوك', href: s.facebookUrl, icon: 'facebook' } : null,
    s.tiktokUrl ? { key: 'tt', label: 'تيك توك', href: s.tiktokUrl, icon: 'tiktok' } : null,
    ...extraLinks.map((l, i) => ({ key: 'l' + i, label: l.label, href: l.url, icon: 'link' })),
  ].filter(Boolean);

  const faq = [
    { q: 'الكورسات أونلاين ولا حضوري؟', a: 'الكورسات أونلاين، والمتابعة والتمارين بتبقى على واتساب.' },
    { q: 'محتاج خبرة قبل ما أبدأ؟', a: 'لا. كورسات البداية بتبدأ من الصفر، وفي أول حصة تجريبية تشوف طريقة الشرح قبل ما تحجز.' },
    { q: 'إزاي أحجز؟', a: 'تختار الكورس، تكتب اسمك ورقمك، وتفتح واتساب برسالة جاهزة فيها بياناتك. بعدها بنتواصل معاك لتأكيد الموعد.' },
    { q: 'بتشرح مواد الجامعة؟', a: 'أيوه، ابعتلي اسم المادة والمنهج على واتساب وأقولك أقدر أساعد فيها ولا لأ.' },
  ];

  return (
    <>
      <ExamBar />
      <SiteHeader name={s.name} nameEn={s.nameEn} />

      <div className="wrap">
        <section className="hero">
          <div className="hero-card">
            <img className="hero-img" src={s.heroPhoto || '/photo-hero.svg'} alt={s.name} />
            <div className="hero-scrim" />
            <div className="hero-content">
              <span className="kicker">{s.role}</span>
              <h1>
                {s.heroTitle}
                {s.heroTitle2 ? <span style={{ display: 'block' }}>{s.heroTitle2}</span> : null}
              </h1>
              <p className="lead">{s.heroSubtitle}</p>
              <div className="hero-actions">
                <a className="btn btn-gold" href="/register">{s.heroCtaLabel || 'احجز مكانك'}</a>
                <a className="btn btn-ghost" href="#courses">شوف الكورسات</a>
              </div>
            </div>
          </div>
          <div className="chips">
            <div className="chip"><b>بايثون</b> من الصفر</div>
            <div className="chip"><b>جافاسكريبت</b> و سي بلس بلس</div>
            <div className="chip"><b>مواد الجامعة</b> حسب المنهج</div>
          </div>
        </section>

        <section id="about">
          <div className="kids-card">
            <img className="kids-img" src={s.aboutPhoto || '/photo-about.svg'} alt={s.name} />
            <div className="kids-body">
              <div className="label gold" style={{ fontSize: 13, letterSpacing: '.16em', fontWeight: 600 }}>عني</div>
              <h2>{s.name}</h2>
              <p>{s.about}</p>
              <div className="chips">
                <div className="chip"><b>شرح بالعربي</b></div>
                <div className="chip"><b>متابعة فردية</b></div>
                <div className="chip"><b>أمثلة عملية</b></div>
              </div>
              <WaButton href={waChat(s.whatsapp)} label="كلمني على واتساب" style={{ marginTop: 18 }} />
            </div>
          </div>
        </section>

        <section id="courses">
          <div className="sec-head">
            <div className="label">الكورسات</div>
            <h2>الكورسات اللي بشرحها</h2>
            <p>كل كورس بيبدأ من الأساسيات، وراه تمارين عملية، وفي الآخر مشروع صغير بتعمله بنفسك. اختار الكورس اللي يناسبك واحجز في دقيقة.</p>
          </div>
          <div className="grid-3">
            {courses.map((c) => (
              <article className="card course" key={c.id}>
                {c.image ? <img className="course-img" src={c.image} alt={c.title} /> : null}
                <span className="tag">{c.level || 'كورس'}</span>
                <h3>{c.title}</h3>
                <div className="sub">{c.subtitle}</div>
                {c.duration ? <div className="sub">{c.duration}</div> : null}
                <Price c={c} />
                <div className="note">{c.note || 'التفاصيل على واتساب'}</div>
                <a className="btn btn-gold btn-sm" style={{ marginTop: 14, width: '100%', background: 'linear-gradient(180deg,#f6e4b4,#d3ab53)', border: 0 }} href={'/register?course=' + encodeURIComponent(c.title)}>
                  احجز مكانك
                </a>
                <WaButton href={waChat(s.whatsapp, 'أهلاً، عايز أعرف تفاصيل ' + c.title)} label="اسأل على واتساب" style={{ marginTop: 8, width: '100%' }} />
                <a href={'/courses/' + c.slug} style={{ display: 'block', textAlign: 'center', marginTop: 8, fontSize: 13, fontWeight: 700 }}>
                  تفاصيل الكورس
                </a>
              </article>
            ))}
          </div>
        </section>

        {whyPoints.length ? (
          <section id="why">
            <div className="sec-head">
              <div className="label">ليه معايا</div>
              <h2>{s.whyTitle}</h2>
              {s.whySubtitle ? <p>{s.whySubtitle}</p> : null}
            </div>
            <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))' }}>
              {whyPoints.map((p, i) => (
                <article className="card" key={i} style={{ padding: 18 }}>
                  <WhyIcon i={i} />
                  <h3 style={{ fontSize: 17, marginTop: 12 }}>{p.title}</h3>
                  {p.text ? <div className="muted" style={{ fontSize: 14, marginTop: 6 }}>{p.text}</div> : null}
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section id="testimonials">
          <div className="sec-head">
            <div className="label">آراء الطلاب</div>
            <h2>الناس بتقول إيه</h2>
            <p>كل الآراء دي مكتوبة من الطلاب، وبتتراجع قبل ما تتنشر.</p>
          </div>
          <Testimonials
            items={approved.map((t) => ({ id: t.id, name: t.name, role: t.role, rating: t.rating, text: t.text, edited: !!t.edited }))}
            ownerName={s.name}
          />
        </section>

        <section id="faq">
          <div className="sec-head">
            <div className="label">أسئلة شائعة</div>
            <h2>أسئلة بتتكرر</h2>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {faq.map((f) => (
              <details key={f.q} className="card" style={{ padding: 14 }}>
                <summary style={{ fontWeight: 800, cursor: 'pointer' }}>{f.q}</summary>
                <p className="muted" style={{ marginTop: 8, lineHeight: 1.9 }}>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="contact">
          <div className="card" style={{ display: 'grid', gap: 18 }}>
            <div>
              <div className="label gold" style={{ fontSize: 13, letterSpacing: '.16em', fontWeight: 600 }}>تواصل</div>
              <h2 style={{ fontSize: 24, marginTop: 8 }}>كلمني في أي وقت</h2>
              <p className="muted" style={{ marginTop: 8 }}>أسرع طريقة للرد هي واتساب. اكتب اسمك والكورس اللي عايزه، وهرد عليك.</p>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {s.phone ? <div>تليفون: <span dir="ltr">{s.phone}</span></div> : null}
              {s.email ? <div>إيميل: <span dir="ltr">{s.email}</span></div> : null}
              {s.location ? <div>المكان: {s.location}</div> : null}
              <div className="foot-links">
                <WaButton href={waChat(s.whatsapp)} label="واتساب" />
                <a className="btn btn-gold btn-sm" href="/register">احجز مكانك</a>
                {socials.filter(([label]) => label !== 'واتساب').map(([label, url]) => (
                  <a key={label} className="btn btn-ghost btn-sm" href={url} target="_blank" rel="noreferrer">{label}</a>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      <footer>
        <div className="wrap foot-grid">
          <div>
            <div className="brand" style={{ marginBottom: 10 }}>
              <img className="brand-logo" src="/logo.svg" alt="" width="34" height="34" />
              <span>{s.name}<small>{s.nameEn}</small></span>
            </div>
            <div>{s.tagline}</div>
          </div>
          <div>
            <div style={{ color: 'var(--text)', marginBottom: 8 }}>روابط</div>
            <div className="foot-links" style={{ display: 'grid', gap: 6 }}>
              <a href="#courses">الكورسات</a>
              <a href="#about">عني</a>
              <a href="#faq">أسئلة شائعة</a>
              <a href="/register">احجز مكانك</a>
              {extraLinks.map((l) => <a key={l.label + l.url} href={l.url} target="_blank" rel="noreferrer">{l.label}</a>)}
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--text)', marginBottom: 8 }}>إدارة</div>
            <div className="foot-links" style={{ display: 'grid', gap: 6 }}>
              <a href="/admin">لوحة التحكم</a>
            </div>
          </div>
        </div>
      </footer>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd(faq)) }} />
      <FloatingLinks links={fabLinks} />
    </>
  );
}
