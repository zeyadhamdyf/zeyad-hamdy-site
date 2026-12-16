import { CONTENT } from './content';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://zeyad-hamdy-site.vercel.app';
export const SITE_NAME = 'زياد حمدي';

export function personLd() {
  const s = CONTENT.settings;
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: s.name,
    alternateName: s.nameEn,
    jobTitle: s.role,
    url: SITE_URL,
    description: s.about,
    knowsAbout: (CONTENT.courses || []).map((c) => c.title),
  };
}

export function courseLd(c) {
  const offer = c.price
    ? {
        '@type': 'Offer',
        price: String(c.price).replace(/[^\d]/g, ''),
        priceCurrency: 'EGP',
        availability: 'https://schema.org/InStock',
        url: SITE_URL + '/courses/' + c.slug,
      }
    : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: c.title,
    description: c.intro,
    inLanguage: 'ar',
    provider: { '@type': 'Person', name: CONTENT.settings.name, url: SITE_URL },
    ...(offer ? { offers: offer } : {}),
  };
}

export function faqLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (items || []).map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
