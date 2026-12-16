const puppeteer = require('puppeteer-core');
const OUT = '/downloads';
const BASE = 'http://localhost:3100';
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
  await page.goto(BASE + '/#courses', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));
  const grid = await page.$('#courses');
  await grid.screenshot({ path: OUT + '/z10-courses-grid.png' });
  const cards = await page.$$('#courses .course');
  await cards[0].screenshot({ path: OUT + '/z11-card-cpp.png' });
  console.log('cards', cards.length);
  await page.close();
  await browser.close();
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
