const puppeteer = require('puppeteer-core');
const OUT = '/downloads'; const BASE = 'http://localhost:3100';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.error('GLOBAL TIMEOUT'); process.exit(2); }, 100000);
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars'] });
  const p = await b.newPage();
  p.setDefaultTimeout(8000);
  await p.setViewport({ width: 1440, height: 1100 });

  await p.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await sleep(1200);
  await p.evaluate(() => {
    const ins = [...document.querySelectorAll('input')];
    const set = (el, v) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; s.call(el,v); el.dispatchEvent(new Event('input',{bubbles:true})); };
    set(ins[0],'Zeyadhamdy'); set(ins[1],'zeyad-dev-2026');
    [...document.querySelectorAll('button')].find(x => x.innerText.trim()==='دخول').click();
  });
  await sleep(2500);
  await p.evaluate(() => { [...document.querySelectorAll('.adm-tab')].find(x => x.innerText.includes('الآراء')).click(); });
  await sleep(1200);
  await p.screenshot({ path: OUT + '/z24-admin-reviews-pending.png' });
  const approved = await p.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find(x => x.innerText.trim().startsWith('موافقة ونشر'));
    if (!btn) return 'no-button';
    btn.click(); return 'clicked';
  });
  console.log('approve:', approved);
  await sleep(2200);
  await p.screenshot({ path: OUT + '/z25-admin-reviews-approved.png' });
  await p.evaluate(() => { [...document.querySelectorAll('.adm-tab')].find(x => x.innerText.includes('الأسعار والصور')).click(); });
  await sleep(1000);
  await p.screenshot({ path: OUT + '/z26-admin-content.png' });
  console.log('content ok');

  const s = await b.newPage();
  s.setDefaultTimeout(8000);
  await s.setViewport({ width: 430, height: 900 });
  await s.goto(BASE + '/student', { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await s.screenshot({ path: OUT + '/z27-student-login.png' });
  await s.evaluate(() => {
    const ins = [...document.querySelectorAll('input')];
    const set = (el, v) => { const st = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; st.call(el,v); el.dispatchEvent(new Event('input',{bubbles:true})); };
    set(ins[0],'01011112222'); set(ins[1],'test1234');
    [...document.querySelectorAll('button')].find(x => x.innerText.trim()==='دخول').click();
  });
  await sleep(2500);
  await s.screenshot({ path: OUT + '/z28-student-home.png', fullPage: true });
  console.log('student home ok');
  await s.evaluate(() => { const a = [...document.querySelectorAll('a')].find(x => x.innerText.includes('ابدأ الامتحان')); if (a) a.click(); });
  await sleep(2200);
  await s.screenshot({ path: OUT + '/z29-student-exam.png' });
  await s.evaluate(() => { const r = document.querySelector('.perm input[type=radio]'); if (r) r.click(); });
  await sleep(300);
  await s.evaluate(() => { const btn = [...document.querySelectorAll('button')].find(x => x.innerText.includes('سلّم الامتحان')); if (btn) btn.click(); });
  await sleep(2200);
  await s.screenshot({ path: OUT + '/z30-student-result.png' });
  console.log('student exam ok');

  const h = await b.newPage();
  await h.setViewport({ width: 1440, height: 1000 });
  await h.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await sleep(1200);
  await h.evaluate(async () => { await new Promise(res => { let y=0; const step=()=>{ window.scrollBy(0,500); y+=500; if (y < document.body.scrollHeight+500) setTimeout(step,50); else setTimeout(res,400); }; step(); }); });
  await sleep(600);
  const el = await h.$('#testimonials');
  if (el) await el.screenshot({ path: OUT + '/z31-home-testimonials.png' });
  console.log('home shot ok');
  await b.close();
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
