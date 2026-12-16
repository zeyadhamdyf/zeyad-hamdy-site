import './globals.css';
import './theme.css';
import './motion.css';
import Motion from './components/Motion';
import { SITE_URL } from '../lib/seo';
import { CONTENT } from '../lib/content';

const s = CONTENT.settings;

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'المهندس زياد حمدي | كورسات برمجة ومواد جامعية بالعربي',
    template: '%s | المهندس زياد حمدي',
  },
  description:
    'المهندس زياد حمدي: شرح بايثون وجافاسكريبت وسي بلس بلس ومواد الجامعة بالعربي، بمتابعة فردية وأمثلة عملية.',
  keywords: ['كورس بايثون بالعربي', 'شرح سي بلس بلس', 'كورس جافاسكريبت', 'مواد كلية الحاسبات', 'زياد حمدي', 'دروس برمجة أونلاين'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'profile',
    locale: 'ar_EG',
    url: SITE_URL,
    siteName: s.name,
    title: 'المهندس زياد حمدي | كورسات برمجة ومواد جامعية',
    description: 'شرح بايثون وجافاسكريبت وسي بلس بلس ومواد الجامعة بالعربي، بمتابعة فردية.',
    images: [{ url: s.heroPhoto, alt: s.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'المهندس زياد حمدي | كورسات برمجة بالعربي',
    description: 'شرح بايثون وجافاسكريبت وسي بلس بلس ومواد الجامعة بالعربي.',
    images: [s.heroPhoto],
  },
  robots: { index: true, follow: true },
};

export const viewport = {
  themeColor: '#c1993f',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Motion />
        {children}
      </body>
    </html>
  );
}
