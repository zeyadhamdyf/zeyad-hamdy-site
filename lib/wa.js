// WhatsApp links. Every WhatsApp action on the site opens a chat with the
// teacher's number and a prefilled message that says the lead came from the site.
export const WA_TEXT = 'أهلاً، أنا جاي من موقع المهندس زياد حمدي، عايز أعرف تفاصيل الكورسات';
export const WA_FALLBACK = '201004817363';

export function normalizeNumber(phone) {
  let d = String(phone || '').replace(/[^\d]/g, '');
  if (!d) return '';
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.indexOf('0') === 0) d = '20' + d.slice(1);
  else if (d.length === 10 && d.indexOf('1') === 0) d = '20' + d;
  return d.length >= 8 ? d : '';
}

export function waNumber(phone) {
  return normalizeNumber(phone) || WA_FALLBACK;
}

export function waChat(phone, text) {
  return 'https://wa.me/' + waNumber(phone) + '?text=' + encodeURIComponent(text || WA_TEXT);
}
