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
    type: 'website',
    locale: 'ar_EG',
    url: SITE_URL,
    siteName: s.name,
    title: 'المهندس زياد حمدي | كورسات برمجة ومواد جامعية',
    description: 'شرح بايثون وجافاسكريبت وسي بلس بلس ومواد الجامعة بالعربي، بمتابعة فردية.',
    images: [
      {
        url: SITE_URL + '/og.jpg',
        width: 1200,
        height: 630,
        type: 'image/jpeg',
        alt: 'المهندس زياد حمدي — كورسات برمجة ومواد جامعية بالعربي',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'المهندس زياد حمدي | كورسات برمجة بالعربي',
    description: 'شرح بايثون وجافاسكريبت وسي بلس بلس ومواد الجامعة بالعربي.',
    images: [SITE_URL + '/og.jpg'],
  },
  icons: {
    icon: [
      { url: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/icon.png'],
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
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('zh-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}else{document.documentElement.removeAttribute('data-theme');}}catch(e){}})();",
          }}
        />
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
