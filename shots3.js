const puppeteer = require('puppeteer-core');
const OUT = '/downloads';
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
  await p.goto('http://localhost:3100/#courses', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));
  const titles = await p.$$eval('#courses .course h3', els => els.map(e => e.innerText));
  console.log(JSON.stringify(titles));
  const cards = await p.$$('#courses .course');
  const i = titles.indexOf('سي بلس بلس');
  if (i >= 0) await cards[i].screenshot({ path: OUT + '/z11-card-cpp.png' });
  const grid = await p.$('#courses');
  await grid.screenshot({ path: OUT + '/z10-courses-grid.png' });
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
