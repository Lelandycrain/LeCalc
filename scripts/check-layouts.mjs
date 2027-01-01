import { chromium } from '@playwright/test';

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:4173';
const language = process.env.CHECK_LANGUAGE === 'en' ? 'en' : 'zh';
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light', serviceWorkers: 'block' });
if (language === 'en') await context.addInitScript(() => { try { localStorage.setItem('lecalc-language', 'en'); } catch { /* ignore */ } });
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', error => pageErrors.push(error.message.slice(0, 200)));

const devices = [
  ['phone-320', 320, 700], ['phone-360', 360, 800], ['iphone-se', 375, 667], ['iphone-14', 390, 844],
  ['pixel-7', 412, 915], ['iphone-max', 430, 932], ['fold', 673, 841], ['small-tablet', 600, 960],
  ['ipad', 768, 1024], ['ipad-air', 820, 1180], ['ipad-pro11', 834, 1194], ['ipad-land', 1024, 768],
  ['ipad-pro12', 1024, 1366], ['laptop', 1280, 720], ['desktop', 1440, 1000],
  ['phone-land-844', 844, 390], ['pixel-land', 915, 412], ['phone-land-932', 932, 430],
  ['phone-land-se', 667, 375], ['phone-land-android', 740, 360],
  ['tablet-rail-land', 900, 700], ['tablet-rail-1023', 1023, 768],
  ['ipad-air-land', 1180, 820], ['ipad-pro11-land', 1194, 834],
  ['ipad-pro12-land', 1366, 1024], ['desktop-1920', 1920, 1080],
];
const routes = [
  ['calc', '.page--calc'], ['programmer', '.page--programmer'], ['solve', '.page--solver'],
  ['cloud-ai', '.page--cloud-ai'], ['graph', '.page--graph'], ['notes', '.page--notes'],
  ['stats', '.page--stats'], ['matrix', '.page--matrix'], ['table', '.page--table'], ['tools', '.page--tools'],
];

await page.goto(baseUrl + '/#/calc');
await page.waitForSelector('math-field', { timeout: 30000 });
const failures = [];
let checks = 0;
const activeLanguage = await page.evaluate(() => document.documentElement.lang || '');
if (language === 'en' ? !activeLanguage.startsWith('en') : activeLanguage.startsWith('en')) {
  failures.push({ device: 'all', route: 'language', message: 'expected ' + language + ' UI but html lang is ' + activeLanguage });
}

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
      const topbarNav = document.querySelector('.topbar__nav');
      const progTopRow = document.querySelector('.prog-topline');
      const offenders = [];
      for (const el of document.querySelectorAll('body *')) {
        const style = getComputedStyle(el);
        if (style.position === 'fixed' || style.display === 'none' || style.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > innerWidth + 1 && style.overflowX === 'visible') {
          // Content inside a horizontally scrollable/clipped container does not
          // overflow the page; only report elements that actually escape it.
          let clipped = false;
          for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
            const overflow = getComputedStyle(parent).overflowX;
            if (overflow !== 'visible') { clipped = true; break; }
          }
          if (clipped) continue;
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
        navOverflow: topbarNav ? topbarNav.scrollWidth - topbarNav.clientWidth : 0,
        progTopOverflow: progTopRow ? progTopRow.scrollWidth - progTopRow.clientWidth : 0,
        calc: (() => {
          const card = document.querySelector('.calculator-card');
          const keypad = document.querySelector('.page--calc .keypad');
          const stage = document.querySelector('.calc-stage');
          if (!card || !keypad || !stage) return null;
          const cr = card.getBoundingClientRect();
          const kr = keypad.getBoundingClientRect();
          const sr = stage.getBoundingClientRect();
          return {
            display: getComputedStyle(card).display,
            keypadBottom: Math.round(kr.bottom),
            keypadLeft: Math.round(kr.left),
            stageRight: Math.round(sr.right),
            cardBottom: Math.round(cr.bottom),
          };
        })(),
      };
    });
    checks += 1;
    const fail = (message) => failures.push({ device, route, width, height, message });
    if (m.docX > 1 || m.offenders.length) fail('horizontal overflow: ' + JSON.stringify({ docX: m.docX, offenders: m.offenders }));
    if (m.navOverflow > 1) fail('topbar navigation overflows its column by ' + m.navOverflow + 'px');
    if (m.progTopOverflow > 1) fail('programmer top row overflows its card by ' + m.progTopOverflow + 'px');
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
    const shortLandscape = height <= 599 && width <= 1023;
    if (route === 'calc' && m.calc) {
      const keypadMustFit = mobilePortrait || (width >= 768 && height >= 600) || (shortLandscape && width >= 640);
      if (keypadMustFit && m.calc.keypadBottom > height + 1) {
        fail('calculator keypad extends below the viewport: bottom=' + m.calc.keypadBottom + ', height=' + height);
      }
      if (shortLandscape && width >= 640) {
        if (m.calc.display !== 'grid') fail('landscape calculator should use the two-column grid');
        if (m.calc.keypadLeft < m.calc.stageRight - 2) fail('landscape calculator columns overlap');
      }
    }
  }
}

if (pageErrors.length) failures.push({ device: 'all', route: 'pageerror', message: pageErrors.slice(0, 3) });
console.log('LAYOUT_CHECKS', checks, 'DEVICES', devices.length, 'LANGUAGE', language, 'FAILURES', failures.length);
if (failures.length) {
  console.log(JSON.stringify(failures, null, 2));
  process.exitCode = 1;
} else {
  console.log('PASS: ' + devices.length + ' viewports x ' + routes.length + ' workspaces (' + language + '), no horizontal overflow, calculator keypad fit, two-column landscape layout, expected language and navigation mode.');
}
await browser.close();
