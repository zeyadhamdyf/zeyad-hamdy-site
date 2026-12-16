const puppeteer = require('puppeteer-core');

const OUT = '/downloads';
const BASE = 'http://localhost:3100';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-device-scale-factor=1'],
  });

  const shoot = async (url, file, width, height, opts = {}) => {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: false });
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
    await new Promise((r) => setTimeout(r, 1200));
    await page.evaluate(async () => {
      await new Promise((res) => {
        let y = 0;
        const step = () => {
          window.scrollBy(0, 420);
          y += 420;
          if (y < document.body.scrollHeight + 400) setTimeout(step, 70);
          else { window.scrollTo(0, 0); setTimeout(res, 700); }
        };
        step();
      });
    });
    await new Promise((r) => setTimeout(r, 900));
    if (opts.before) await opts.before(page);
    await page.screenshot({ path: OUT + '/' + file, fullPage: !!opts.full });
    await page.close();
    console.log('saved', file);
  };

  await shoot(BASE + '/', 'z1-home-desktop.png', 1440, 1000);
  await shoot(BASE + '/', 'z2-home-full.png', 1440, 1000, { full: true });
  await shoot(BASE + '/', 'z3-home-mobile.png', 390, 844, { mobile: true, full: true });
  await shoot(BASE + '/', 'z3b-mobile-top.png', 390, 844, { mobile: true });
  await shoot(BASE + '/courses/python', 'z4-course-desktop.png', 1440, 1000, { full: true });
  await shoot(BASE + '/register', 'z5-register.png', 1440, 1000);

  // close-up of one course card so the price reads clearly
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
    await page.goto(BASE + '/#courses', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1500));
    const el = await page.$('#courses .course');
    if (el) { await el.screenshot({ path: OUT + '/z8-course-card.png' }); console.log('saved z8-course-card.png'); }
    await page.close();
  }

  // dashboard: login then screenshot the real panel
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: OUT + '/z6-admin-login.png' });
  console.log('saved z6-admin-login.png');

  const inputs = await page.$$('input');
  await inputs[0].type('Zeyadhamdy');
  await inputs[1].type('zeyad-dev-2026');
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find((x) => x.innerText.trim() === 'دخول');
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 2500));
  const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 200));
  console.log('after login:', bodyText.replace(/\n/g, ' | '));
  await page.screenshot({ path: OUT + '/z7-admin-panel.png', fullPage: true });
  console.log('saved z7-admin-panel.png');

  await browser.close();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
