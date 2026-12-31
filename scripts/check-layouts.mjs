import { chromium } from '@playwright/test';

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light', serviceWorkers: 'block' });
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', error => pageErrors.push(error.message.slice(0, 200)));

const devices = [
  ['phone-320', 320, 700], ['phone-360', 360, 800], ['iphone-se', 375, 667], ['iphone-14', 390, 844],
  ['pixel-7', 412, 915], ['iphone-max', 430, 932], ['fold', 673, 841], ['small-tablet', 600, 960],
  ['ipad', 768, 1024], ['ipad-air', 820, 1180], ['ipad-pro11', 834, 1194], ['ipad-land', 1024, 768],
  ['ipad-pro12', 1024, 1366], ['laptop', 1280, 720], ['desktop', 1440, 1000],
  ['phone-land-844', 844, 390], ['pixel-land', 915, 412], ['phone-land-932', 932, 430],
];
const routes = [
  ['calc', '.page--calc'], ['programmer', '.page--programmer'], ['solve', '.page--solver'],
  ['cloud-ai', '.page--cloud-ai'], ['graph', '.page--graph'], ['notes', '.page--notes'], ['convert', '.page--convert'],
];

await page.goto(baseUrl + '/#/calc');
await page.waitForSelector('math-field', { timeout: 30000 });
const failures = [];
let checks = 0;

for (const [device, width, height] of devices) {
  await page.setViewportSize({ width, height });
  for (const [route, selector] of routes) {
    await page.goto(baseUrl + '/#/' + route);
    await page.waitForSelector(selector, { timeout: 10000 });
    await page.waitForTimeout(120);
    const m = await page.evaluate(() => {
      const doc = document.documentElement;
      const rail = document.querySelector('.side-rail');
      const topbar = document.querySelector('.topbar');
      const content = document.querySelector('.workspace-content');
      const card = document.querySelector('.calculator-card, .programmer-card');
      const rect = card?.getBoundingClientRect();
      const offenders = [];
      for (const el of document.querySelectorAll('body *')) {
        const style = getComputedStyle(el);
        if (style.position === 'fixed' || style.display === 'none' || style.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > innerWidth + 1 && style.overflowX === 'visible') {
          const key = el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.split(/\s+/).slice(0, 2).join('.') : '');
          if (!offenders.some(item => item === key)) offenders.push(key);
        }
      }
      return {
        docX: Math.max(doc.scrollWidth - doc.clientWidth, document.body.scrollWidth - doc.clientWidth),
        rail: rail ? getComputedStyle(rail).display : 'none',
        topbar: topbar ? getComputedStyle(topbar).display : 'none',
        contentScroll: content ? content.scrollHeight - content.clientHeight : 0,
        contentOverflowY: content ? getComputedStyle(content).overflowY : null,
        cardBottom: rect ? Math.round(rect.bottom) : null,
        keyHeight: Math.round((document.querySelector('.programmer-card .prog-key, .page .key')?.getBoundingClientRect().height) || 0),
        offenders: offenders.slice(0, 3),
      };
    });
    checks += 1;
    const fail = (message) => failures.push({ device, route, width, height, message });
    if (m.docX > 1 || m.offenders.length) fail('horizontal overflow: ' + JSON.stringify({ docX: m.docX, offenders: m.offenders }));
    if (m.keyHeight && m.keyHeight < 30) fail('touch key shorter than 30px: ' + m.keyHeight);
    const mobilePortrait = width <= 767;
    if (mobilePortrait && (route === 'calc' || route === 'programmer') && m.contentScroll > 1) fail('one-screen mobile layout overflows by ' + m.contentScroll + 'px');
    if (width >= 768 && width <= 1023 && height >= 600) {
      if (m.rail !== 'flex') fail('tablet rail is not visible');
      if (m.topbar !== 'none') fail('tablet topbar is still visible');
    }
    if (width >= 1024 && height >= 600 && m.rail !== 'flex') fail('desktop rail is not visible');
    if (height < 600 && width <= 1023) {
      if (m.rail !== 'none' || m.topbar === 'none') fail('landscape phone should use compact topbar, not the side rail');
    }
  }
}

if (pageErrors.length) failures.push({ device: 'all', route: 'pageerror', message: pageErrors.slice(0, 3) });
console.log('LAYOUT_CHECKS', checks, 'DEVICES', devices.length, 'FAILURES', failures.length);
if (failures.length) {
  console.log(JSON.stringify(failures, null, 2));
  process.exitCode = 1;
} else {
  console.log('PASS: 18 viewports x 7 workspaces, no horizontal overflow, no undersized keys, expected navigation mode.');
}
await browser.close();
