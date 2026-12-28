import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', err => errors.push(err.message));
await page.goto('http://127.0.0.1:4173/#/calc', { waitUntil: 'domcontentloaded', timeout: 60000 });
const swInfo = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return { supported: false };
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(resolve => setTimeout(() => resolve(null), 240000))]);
  if (!reg) return { supported: true, ready: false };
  return { supported: true, ready: true, active: reg.active?.state, controller: !!navigator.serviceWorker.controller, scope: reg.scope };
});
console.log('SW1', JSON.stringify(swInfo));
if (!swInfo.ready) { console.log('OFFLINE_SKIPPED'); await browser.close(); process.exit(1); }
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 120000 });
const cacheInfo = await page.evaluate(async () => {
  const names = await caches.keys();
  const details = [];
  for (const name of names) {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    details.push({ name, count: keys.length, hasWhisper: keys.some(req => req.url.includes('/models/whisper-base/config.json')), hasComer: keys.some(req => req.url.includes('/models/comer/encoder_int8.onnx')), hasOcr: keys.some(req => req.url.includes('/models/pix2text-mfr-1.5/encoder_model.onnx')) });
  }
  return details;
});
console.log('CACHES', JSON.stringify(cacheInfo));
await context.setOffline(true);
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('math-field', { timeout: 20000 });
for (const label of ['2', '加上', '3', '乘以', '4', '等于']) { await page.getByRole('button', { name: label, exact: true }).click(); await page.waitForTimeout(100); }
await page.waitForSelector('.result-panel__value', { timeout: 8000 });
console.log('OFFLINE_RESULT', (await page.locator('.result-panel__value').innerText()).trim());
console.log('ERRORS', JSON.stringify(errors.slice(0, 5)));
await browser.close();
