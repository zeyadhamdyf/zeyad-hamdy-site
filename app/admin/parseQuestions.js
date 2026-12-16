// محلل نص الأسئلة: بيقرأ نص ملزوق من Word أو نص مستخرج من PDF ويطلع أسئلة
// بصيغة: سؤال / أ) ب) ج) د) / الإجابة: ب
// ملاحظة: النص المستخرج من PDF بيبقى فيه علامات اتجاه وأقواس مقلوبة، فبنضّفه هنا
// وبنرجّع تحذيرات لو الشكل مش مطمّن.

const AR_LETTERS = ['أ', 'ا', 'ب', 'ج', 'د'];
const AR_INDEX = { أ: 0, ا: 0, إ: 0, ب: 1, ج: 2, د: 3, هـ: 4, ه: 4 };

export function stripInvisible(s) {
  return String(s || '')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u061c\ufeff]/g, '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u00a0\u2000-\u200a]/g, ' ');
}

function norm(s) {
  return stripInvisible(s).replace(/\s+/g, ' ').trim();
}

function letterToIndex(ch) {
  const c = String(ch || '').trim();
  if (!c) return -1;
  if (AR_INDEX[c] != null) return AR_INDEX[c];
  const lower = c.toLowerCase();
  if (lower >= 'a' && lower <= 'd') return lower.charCodeAt(0) - 97;
  const n = Number(c);
  if (n >= 1 && n <= 4) return n - 1;
  return -1;
}

const Q_START = /^(?:س(?:ؤال)?\s*)?[\(\[]?(\d{1,3})[\)\].:\-]\s*(.*)$/;
const OPT_LINE = /^[\(\[]?([أ-يa-zA-Z])[\)\].:\-]\s*(.+)$/;
const ANSWER_INLINE = /(?:الإجابة|الجواب|الاختيار الصحيح)\s*[:：]?\s*[\(\[]?([أ-يa-dA-D1-4])[\)\]]?/;

export function parseQuestions(rawText) {
  const original = String(rawText || '');
  const hadInvisible = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/.test(original);
  const lines = original.split(/\r?\n/).map(norm).filter(Boolean);
  const questions = [];
  const warnings = [];
  let cur = null;

  const pushQuestion = () => {
    if (cur && cur.q) questions.push(cur);
    cur = null;
  };

  for (const line of lines) {
    if (/^(مفتاح|الإجابات|الاجابات|answers?)(\s|:|：|$)/i.test(line)) {
      // مفتاح الإجابة في سطر واحد: 1-ب  2-أ ...
      const pairs = [...line.matchAll(/(\d{1,3})\s*[-–.:)]\s*([أ-يa-dA-D1-4])/g)];
      for (const p of pairs) {
        const qi = Number(p[1]) - 1;
        const idx = letterToIndex(p[2]);
        if (questions[qi] && idx >= 0) questions[qi].correct = idx;
      }
      continue;
    }

    const inline = line.match(ANSWER_INLINE);
    if (inline && cur && cur.options.length >= 2) {
      const idx = letterToIndex(inline[1]);
      if (idx >= 0) cur.correct = idx;
      const rest = line.replace(ANSWER_INLINE, '').trim();
      if (rest) cur.q = (cur.q + ' ' + rest).trim();
      continue;
    }

    const qm = line.match(Q_START);
    if (qm && qm[2] && !OPT_LINE.test(line)) {
      pushQuestion();
      cur = { q: qm[2].trim(), options: [], correct: 0 };
      const tail = cur.q.match(ANSWER_INLINE);
      if (tail) {
        cur.correct = Math.max(0, letterToIndex(tail[1]));
        cur.q = cur.q.replace(ANSWER_INLINE, '').trim();
      }
      continue;
    }

    const om = line.match(OPT_LINE);
    if (om && cur && cur.options.length < 6 && letterToIndex(om[1]) >= 0) {
      cur.options.push(om[2].trim());
      continue;
    }

    if (cur) {
      if (cur.options.length) {
        cur.options[cur.options.length - 1] = (cur.options[cur.options.length - 1] + ' ' + line).trim();
      } else {
        cur.q = (cur.q + ' ' + line).trim();
      }
    }
  }
  pushQuestion();

  const clean = questions
    .map((q) => ({
      q: q.q,
      options: [...q.options, '', '', '', ''].slice(0, 4).map((o) => (o || '').trim()),
      correct: Math.max(0, Math.min(3, Number(q.correct) || 0)),
    }))
    .filter((q) => q.q.length > 1 && q.options.filter(Boolean).length >= 2);

  if (!clean.length) {
    warnings.push('مفيش أسئلة اتقرأت. اتأكد إن كل سؤال في سطر، والاختيارات في سطور بعديه بصيغة «أ) …».');
  }
  const shortOnes = clean.filter((q) => q.options.filter(Boolean).length < 4).length;
  if (shortOnes) warnings.push(shortOnes + ' سؤال فيهم أقل من ٤ اختيارات — كمّلها من شاشة المراجعة.');
  if (hadInvisible) {
    warnings.push('النص ده غالبًا متسحب من PDF: فيه علامات اتجاه مخفية اتشالت، بس راجع الأرقام والكود والأقواس كويس — بتتقلب في الـPDF.');
  }
  if (/[\)\]][^\s]*\(\[|\[[\d,\s]*\)\]/.test(original) || /\)\]/.test(original)) {
    warnings.push('فيه أقواس شكلها مقلوب (زي «)]» بدل «[»). ده عرض من الـPDF — صحّحه في المراجعة قبل النشر.');
  }

  return { questions: clean, warnings };
}
