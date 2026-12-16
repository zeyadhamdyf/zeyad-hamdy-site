const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => process.exit(2), 60000);
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--hide-scrollbars'] });
  const h = await b.newPage();
  await h.setViewport({ width: 1440, height: 1000 });
  await h.goto('http://localhost:3100/', { waitUntil: 'domcontentloaded' });
  await sleep(1500);
  await h.evaluate(async () => { await new Promise(res => { let y=0; const step=()=>{ window.scrollBy(0,500); y+=500; if (y < document.body.scrollHeight+500) setTimeout(step,50); else setTimeout(res,400); }; step(); }); });
  await sleep(600);
  const el = await h.$('#testimonials');
  if (el) await el.screenshot({ path: '/downloads/z31-home-testimonials.png' });
  console.log('shot');
  await b.close();
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
