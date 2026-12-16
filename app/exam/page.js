import { getContent } from '../../lib/contentstore';
import { readDb } from '../../lib/store';
import ExamForm from './ExamForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'امتحان الطلبة',
  robots: { index: false, follow: false },
};

export default async function ExamEntry() {
  const CONTENT = await getContent();
  let open = false;
  try {
    const db = await readDb();
    open = (db.exams || []).some((e) => e.active);
  } catch {}
  const s = CONTENT.settings || {};

  if (!open) {
    return (
      <div className="wrap" style={{ paddingTop: 28, paddingBottom: 48, maxWidth: 460 }}>
        <div className="page-top">
          <a href="/" className="mini">الموقع</a>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div className="adm-h" style={{ justifyContent: 'center' }}>مفيش امتحان مفتوح دلوقتي</div>
          <p className="muted" style={{ margin: '8px 0 14px' }}>لما المهندس زياد يفتح الامتحان، الشريط هيظهر على الموقع وهتقدر تدخل من هنا.</p>
          <a className="btn btn-gold" href="/">رجوع للرئيسية</a>
        </div>
      </div>
    );
  }

  return <ExamForm whatsapp={s.whatsapp || ''} />;
}
