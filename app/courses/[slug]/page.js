import { getContent } from '../../../lib/contentstore';
import SiteHeader from '../../components/SiteHeader';
import ExamBar from '../../components/ExamBar';
import WaButton from '../../components/WaButton';
import { waChat } from '../../../lib/wa';
import { courseLd, faqLd, SITE_URL } from '../../../lib/seo';

export const dynamic = 'force-dynamic';

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }) {
  const CONTENT = await getContent();
  const { slug } = await params;
  const c = (CONTENT.courses || []).find((x) => x.slug === slug);
  if (!c) return { title: 'الكورس مش موجود' };
  return {
    title: c.title,
    description: c.subtitle + ' — ' + c.intro.slice(0, 120),
    alternates: { canonical: '/courses/' + c.slug },
    openGraph: {
      title: c.title + ' | ' + CONTENT.settings.name,
      description: c.subtitle,
      url: SITE_URL + '/courses/' + c.slug,
      images: [
        /^https?:\/\//.test(String(c.image || '')) || /\.(jpe?g|png|webp)$/i.test(String(c.image || ''))
          ? { url: c.image, alt: c.title }
          : { url: SITE_URL + '/og.jpg', width: 1200, height: 630, type: 'image/jpeg', alt: c.title },
      ],
    },
  };
}

export default async function CoursePage({ params }) {
  const CONTENT = await getContent();
  const { slug } = await params;
  const s = CONTENT.settings;
  const c = (CONTENT.courses || []).find((x) => x.slug === slug);
  if (!c) {
    return (
      <>
        <ExamBar />
      <SiteHeader name={s.name} nameEn={s.nameEn} />
        <div className="wrap" style={{ padding: '40px 0' }}>
          <div className="empty">الكورس مش موجود. <a href="/" style={{ fontWeight: 800 }}>ارجع للرئيسية</a></div>
        </div>
      </>
    );
  }
  return (
    <>
      <ExamBar />
      <SiteHeader name={s.name} nameEn={s.nameEn} />
      <div className="wrap" style={{ paddingBottom: 40 }}>
        <div className="page-top">
          <a href="/" className="mini">رجوع للرئيسية</a>
          <span className="muted" style={{ fontSize: 13 }}>{c.level}</span>
        </div>

        <section style={{ paddingTop: 8 }}>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {c.image ? <img src={c.image} alt={c.title} style={{ width: '100%', aspectRatio: '16/7', objectFit: 'cover', display: 'block' }} /> : null}
            <div style={{ padding: 22, display: 'grid', gap: 12 }}>
              <h1 style={{ fontSize: 28 }}>{c.title}</h1>
              <div className="muted" style={{ fontSize: 15 }}>{c.subtitle}</div>
              {c.price ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <b style={{ fontSize: 28, color: '#8a6a1f' }}>{c.price}</b>
                  <span className="muted" style={{ fontSize: 13 }}>جنيه</span>
                  {c.oldPrice ? <span style={{ fontSize: 14, color: '#93a1b1', textDecoration: 'line-through' }}>{c.oldPrice} جنيه</span> : null}
                </div>
              ) : null}
              <p className="muted" style={{ lineHeight: 1.95 }}>{c.intro}</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a className="btn btn-gold" href={'/register?course=' + encodeURIComponent(c.title)}>احجز مكانك</a>
                <WaButton href={waChat(s.whatsapp, 'أهلاً، عايز أعرف تفاصيل ' + c.title)} label="اسأل على واتساب" />
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="kids-card">
            <img className="kids-img" src={s.teacherPhoto || s.aboutPhoto} alt={s.name} />
            <div className="kids-body">
              <div className="label gold" style={{ fontSize: 13, letterSpacing: '.16em', fontWeight: 600 }}>المدرّس</div>
              <h2>{s.name}</h2>
              <p>{s.about}</p>
              <div className="chips">
                <div className="chip"><b>{s.role}</b></div>
                <div className="chip"><b>شرح بالعربي</b></div>
              </div>
              <WaButton href={waChat(s.whatsapp, 'أهلاً، عايز أسأل عن ' + c.title)} label="كلمني على واتساب" style={{ marginTop: 18 }} />
            </div>
          </div>
        </section>

        <section>
          <div className="sec-head">
            <div className="label">المحتوى</div>
            <h2>هتتعلم إيه في الكورس</h2>
          </div>
          <div className="card">
            <ul style={{ margin: 0, paddingInlineStart: 20, lineHeight: 2.1 }}>
              {(c.learn || []).map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
        </section>

        <section>
          <div className="sec-head">
            <div className="label">لمين</div>
            <h2>الكورس ده مناسب لمين</h2>
          </div>
          <div className="grid-3">
            {(c.forWho || []).map((x) => (
              <div className="card" key={x} style={{ fontSize: 15 }}>{x}</div>
            ))}
          </div>
        </section>

        {(c.faq || []).length ? (
          <section>
            <div className="sec-head">
              <div className="label">أسئلة</div>
              <h2>أسئلة عن {c.title}</h2>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {c.faq.map((f) => (
                <details key={f.q} className="card" style={{ padding: 14 }}>
                  <summary style={{ fontWeight: 800, cursor: 'pointer' }}>{f.q}</summary>
                  <p className="muted" style={{ marginTop: 8, lineHeight: 1.9 }}>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <div className="card" style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ minWidth: 220, flex: 1 }}>
              <h3 style={{ fontSize: 19, margin: 0 }}>جاهز تبدأ {c.title}؟</h3>
              <div className="muted" style={{ fontSize: 14, marginTop: 6 }}>احجز مكانك، وهبعتلك تفاصيل المواعيد على واتساب.</div>
            </div>
            <a className="btn btn-gold" href={'/register?course=' + encodeURIComponent(c.title)}>احجز مكانك</a>
          </div>
        </section>
      </div>

      <footer>
        <div className="wrap" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <span>{s.name} — {s.tagline}</span>
          <a href="/">الرئيسية</a>
        </div>
      </footer>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(courseLd(c)) }} />
      {(c.faq || []).length ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd(c.faq)) }} />
      ) : null}
    </>
  );
}
