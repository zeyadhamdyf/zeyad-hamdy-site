import AdminApp from './AdminApp';

export const metadata = {
  title: 'لوحة التحكم',
  robots: { index: false, follow: false },
};

export default function Admin() {
  return <AdminApp />;
}
