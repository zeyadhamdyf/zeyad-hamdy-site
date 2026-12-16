const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
  await p.goto('http://localhost:3100/courses/python', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1200));
  const card = await p.$('.card');
  await card.screenshot({ path: '/downloads/z12-course-header.png' });
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
