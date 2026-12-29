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

const before = await page.evaluate(async () => {
  const names = await caches.keys();
  const details = [];
  for (const name of names) {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    details.push({
      name,
      count: keys.length,
      hasWhisper: keys.some(req => req.url.includes('/models/whisper-base/config.json')),
      hasComer: keys.some(req => req.url.includes('/models/comer/encoder_int8.onnx')),
      hasOcr: keys.some(req => req.url.includes('/models/pix2text-mfr-1.5/encoder_model.onnx')),
      hasManifest: keys.some(req => req.url.includes('/model-manifest.json'))
    });
  }
  return details;
});
console.log('CACHES_BEFORE', JSON.stringify(before));

// Download all three model packs from Settings, exactly as a user would.
await page.getByRole('button', { name: '设置', exact: true }).first().click();
await page.waitForSelector('.model-pack');
console.log('PACK_ROWS', await page.locator('.model-pack').count());
for (let step = 0; step < 3; step++) {
  const complete = await page.locator('.model-pack.is-complete').count();
  if (complete >= 3) break;
  const button = page.locator('.model-pack:not(.is-complete) button.tool-button--primary').first();
  await button.click();
  const expected = complete + 1;
  try {
    await page.waitForFunction(n => document.querySelectorAll('.model-pack.is-complete').length >= n, expected, { timeout: 300000 });
  } catch {
    console.log('PACK_DOWNLOAD_TIMEOUT');
    console.log(await page.locator('.model-pack').allInnerTexts());
    break;
  }
  console.log('PACK_DOWNLOADED', expected);
}
await page.keyboard.press('Escape');

const after = await page.evaluate(async () => {
  const cache = await caches.open('lecal-models-v1');
  const keys = await cache.keys();
  const urls = keys.map(req => req.url);
  return {
    count: keys.length,
    whisper: urls.some(u => u.includes('/models/whisper-base/onnx/encoder_model_quantized.onnx')),
    ocr: urls.some(u => u.includes('/models/pix2text-mfr-1.5/encoder_model.onnx')),
    comer: urls.some(u => u.includes('/models/comer/encoder_int8.onnx')),
    ort: urls.some(u => u.includes('/ort/ort-wasm-simd-threaded.wasm'))
  };
});
console.log('CACHES_AFTER', JSON.stringify(after));

await context.setOffline(true);
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('math-field', { timeout: 30000 });
for (const label of ['2', '加上', '3', '乘以', '4', '等于']) {
  await page.getByRole('button', { name: label, exact: true }).click();
  await page.waitForTimeout(100);
}
await page.waitForSelector('.result-panel__value', { timeout: 10000 });
console.log('OFFLINE_RESULT', (await page.locator('.result-panel__value').innerText()).trim());

// Exercise the bundled OCR model fully offline (Scan -> full image).
try {
  await page.getByRole('button', { name: '全部清除', exact: true }).click();
  await page.getByRole('button', { name: '扫描输入' }).click();
  await page.locator('.modal input[type=file]').nth(1).setInputFiles('fixtures/scan-xplus1.png');
  await page.waitForSelector('.scan-crop img', { timeout: 15000 });
  await page.getByRole('button', { name: /识别整张图/ }).click();
  await page.waitForSelector('.scan-result textarea', { timeout: 240000 });
  console.log('OFFLINE_OCR', (await page.locator('.scan-result textarea').first().inputValue()).slice(0, 200));
} catch (error) {
  console.log('OFFLINE_OCR_FAILED', error instanceof Error ? error.message.slice(0, 300) : String(error));
}

console.log('ERRORS', JSON.stringify(errors.slice(0, 8)));
await browser.close();
