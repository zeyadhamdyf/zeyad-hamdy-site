import { getContent } from '../../lib/contentstore';
import RegisterForm from './RegisterForm';

export const dynamic = 'force-dynamic';

export default async function Register() {
  const C = await getContent();
  return <RegisterForm s={C.settings} courses={C.courses || []} />;
}
