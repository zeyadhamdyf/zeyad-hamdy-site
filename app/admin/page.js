import AdminApp from './AdminApp';
import { getContent } from '../../lib/contentstore';

export const metadata = {
  title: 'لوحة التحكم',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function Admin() {
  const C = await getContent();
  return <AdminApp initialContent={C} />;
}
