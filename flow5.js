const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => process.exit(2), 45000);
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 700 });
  await p.goto('http://localhost:3100/admin', { waitUntil: 'domcontentloaded' });
  await sleep(1200);
  await p.evaluate(() => {
    const ins = [...document.querySelectorAll('input')];
    const set = (el, v) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; s.call(el,v); el.dispatchEvent(new Event('input',{bubbles:true})); };
    set(ins[0],'Zeyadhamdy'); set(ins[1],'zeyad-dev-2026');
    [...document.querySelectorAll('button')].find(x => x.innerText.trim()==='دخول').click();
  });
  await sleep(2500);
  const el = await p.$('.adm-storage');
  if (el) await el.screenshot({ path: process.argv[2] });
  console.log('shot', process.argv[2]);
  await b.close();
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
