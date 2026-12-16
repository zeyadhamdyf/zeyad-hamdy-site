import { CONTENT } from '../lib/content';
import { SITE_URL } from '../lib/seo';

export default function sitemap() {
  const now = new Date();
  const pages = [
    { url: SITE_URL + '/', lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: SITE_URL + '/register', lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
  ];
  for (const c of CONTENT.courses || []) {
    pages.push({ url: SITE_URL + '/courses/' + c.slug, lastModified: now, changeFrequency: 'monthly', priority: 0.8 });
  }
  return pages;
}
