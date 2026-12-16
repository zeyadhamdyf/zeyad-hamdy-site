const puppeteer = require('puppeteer-core');
const OUT = '/downloads';
const BASE = 'http://localhost:3100';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function clickText(page, text) {
  return page.evaluate((t) => {
    const els = [...document.querySelectorAll('button, a, summary, .adm-tab')];
    const el = els.find((e) => (e.innerText || '').trim().includes(t));
    if (el) { el.click(); return true; }
    return false;
  }, text);
}

async function typeInto(page, placeholder, value) {
  return page.evaluate((ph, v) => {
    const el = [...document.querySelectorAll('input, textarea')].find((i) => i.placeholder === ph);
    if (!el) return false;
    const setter = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value').set;
    setter.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }, placeholder, value);
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1100, deviceScaleFactor: 1 });

  // ---------- admin ----------
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle2' });
  await sleep(600);
  await page.screenshot({ path: OUT + '/z20-admin-login.png' });
  await typeInto(page, 'Zeyadhamdy', 'Zeyadhamdy');
  await typeInto(page, '••••••••', 'zeyad-dev-2026');
  await clickText(page, 'دخول');
  await sleep(2000);
  await page.screenshot({ path: OUT + '/z21-admin-students.png' });

  // add a student
  await typeInto(page, 'اسم الطالب', 'أحمد محمود');
  await typeInto(page, '01xxxxxxxxx', '01011112222');
  await typeInto(page, 'سيبه فاضي لو هتبعت لينك دعوة', 'test1234');
  await clickText(page, 'حفظ');
  await sleep(1500);
  await page.screenshot({ path: OUT + '/z22-admin-student-added.png' });

  // exams tab
  await clickText(page, 'الامتحانات');
  await sleep(700);
  await typeInto(page, 'مثال: امتحان بايثون — الحصة ١', 'امتحان بايثون — الحصة ١');
  await typeInto(page, 'نص السؤال', 'إيه نوع البيانات اللي بيخزن نص؟');
  const optInputs = await page.$$('.adm-q input.input');
  if (optInputs.length >= 5) {
    const set = async (el, v) => {
      await el.evaluate((node, val) => {
        const setter = Object.getOwnPropertyDescriptor(node.constructor.prototype, 'value').set;
        setter.call(node, val);
        node.dispatchEvent(new Event('input', { bubbles: true }));
      }, v);
    };
    await set(optInputs[1], 'str');
    await set(optInputs[2], 'int');
    await set(optInputs[3], 'list');
    await set(optInputs[4], 'dict');
    // mark first option correct
    await page.evaluate(() => { const r = document.querySelector('.adm-q input[type=radio]'); if (r) r.click(); });
  }
  await sleep(400);
  await clickText(page, 'حفظ الامتحان');
  await sleep(1500);
  await page.screenshot({ path: OUT + '/z23-admin-exams.png' });

  // public testimonial via API
  await page.goto(BASE + '/', { waitUntil: 'networkidle2' });
  await page.evaluate(async () => {
    await fetch('/api/testimonials', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'سارة ع.', rating: 5, text: 'الشرح بسيط جدًا وبفهم من أول مرة، والتمارين بتثبت المعلومة.' }),
    });
  });

  // back to admin -> reviews -> approve
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle2' });
  await sleep(1800);
  await clickText(page, 'الآراء');
  await sleep(700);
  await page.screenshot({ path: OUT + '/z24-admin-reviews-pending.png' });
  await clickText(page, 'موافقة ونشر');
  await sleep(1600);
  await page.screenshot({ path: OUT + '/z25-admin-reviews-approved.png' });

  // content tab with courses + links
  await clickText(page, 'الأسعار والصور');
  await sleep(700);
  await page.screenshot({ path: OUT + '/z26-admin-content.png', fullPage: true });

  // ---------- student ----------
  const sp = await browser.newPage();
  await sp.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
  await sp.goto(BASE + '/student', { waitUntil: 'networkidle2' });
  await sleep(600);
  await sp.screenshot({ path: OUT + '/z27-student-login.png' });
  await sp.evaluate(() => {
    const inputs = [...document.querySelectorAll('input')];
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(inputs[0], '01011112222');
    inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    setter.call(inputs[1], 'test1234');
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
  });
  await clickText(sp, 'دخول');
  await sleep(2000);
  await sp.screenshot({ path: OUT + '/z28-student-home.png', fullPage: true });

  await sp.goto(BASE + '/student', { waitUntil: 'networkidle2' });
  await sleep(1500);
  await clickText(sp, 'ابدأ الامتحان');
  await sleep(1800);
  await sp.screenshot({ path: OUT + '/z29-student-exam.png' });
  await sp.evaluate(() => { const r = document.querySelector('.perm input[type=radio]'); if (r) r.click(); });
  await sleep(300);
  await clickText(sp, 'سلّم الامتحان');
  await sleep(1800);
  await sp.screenshot({ path: OUT + '/z30-student-result.png' });

  // home with approved testimonial
  const hp = await browser.newPage();
  await hp.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  await hp.goto(BASE + '/#testimonials', { waitUntil: 'networkidle2' });
  await hp.evaluate(async () => {
    await new Promise((res) => { let y = 0; const step = () => { window.scrollBy(0, 500); y += 500; if (y < document.body.scrollHeight + 500) setTimeout(step, 60); else setTimeout(res, 500); }; step(); });
  });
  await sleep(800);
  const el = await hp.$('#testimonials');
  if (el) await el.screenshot({ path: OUT + '/z31-home-testimonials.png' });

  await browser.close();
  console.log('done');
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
