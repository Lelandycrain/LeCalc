import { chromium } from '@playwright/test';

const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
let failed = false;
const failures = [];
const fail = message => { failed = true; failures.push(message); console.log('FAIL', message); };
const check = (condition, message) => { if (!condition) fail(message); else console.log('PASS', message); };

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'allow' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', err => errors.push(err.message));

await page.goto(base + '/#/calc', { waitUntil: 'domcontentloaded', timeout: 60000 });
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
      hasComer: keys.some(req => req.url.includes('/models/comer/encoder_int8.onnx')),
      hasOcr: keys.some(req => req.url.includes('/models/pix2text-mfr-1.5/encoder_model.onnx')),
      hasManifest: keys.some(req => req.url.includes('/model-manifest.json'))
    });
  }
  return details;
});
console.log('CACHES_BEFORE', JSON.stringify(before));

// Download all model packs from Settings, exactly as a user would.
await page.getByRole('button', { name: '设置', exact: true }).first().click();
await page.waitForSelector('.model-pack');
const packCount = await page.locator('.model-pack').count();
console.log('PACK_ROWS', packCount);
for (let step = 0; step < packCount; step++) {
  const complete = await page.locator('.model-pack.is-complete').count();
  if (complete >= packCount) break;
  await page.locator('.model-pack:not(.is-complete) button.tool-button--primary').first().click();
  try {
    await page.waitForFunction(n => document.querySelectorAll('.model-pack.is-complete').length >= n, complete + 1, { timeout: 300000 });
  } catch {
    fail('model pack download timed out');
    console.log(await page.locator('.model-pack').allInnerTexts());
    break;
  }
  console.log('PACK_DOWNLOADED', complete + 1);
}
await page.keyboard.press('Escape');

const after = await page.evaluate(async () => {
  const cache = await caches.open('lecalc-models-v1');
  const keys = await cache.keys();
  const urls = keys.map(req => req.url);
  return {
    count: keys.length,
    ocr: urls.some(u => u.includes('/models/pix2text-mfr-1.5/encoder_model.onnx')),
    comer: urls.some(u => u.includes('/models/comer/encoder_int8.onnx'))
  };
});
console.log('CACHES_AFTER', JSON.stringify(after));
check(after.ocr && after.comer, 'both offline model packs are in Cache Storage');

await context.setOffline(true);
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('math-field', { timeout: 30000 });

// 1. Calculator (offline app shell + compute engine).
for (const label of ['2', '加上', '3', '乘以', '4', '等于']) {
  await page.getByRole('button', { name: label, exact: true }).click();
  await page.waitForTimeout(80);
}
await page.waitForSelector('.result-panel__value', { timeout: 10000 });
const calcResult = (await page.locator('.result-panel__value').innerText()).trim();
console.log('OFFLINE_RESULT', calcResult);
check(calcResult.includes('14'), 'calculator works offline');

// 2. OCR model (Scan -> full image).
try {
  await page.getByRole('button', { name: '全部清除', exact: true }).click();
  await page.getByRole('button', { name: '扫描输入' }).click();
  await page.locator('.modal input[type=file]').nth(1).setInputFiles('fixtures/scan-xplus1.png');
  await page.waitForSelector('.scan-crop img', { timeout: 15000 });
  await page.getByRole('button', { name: /识别整张图/ }).click();
  await page.waitForSelector('.scan-result textarea', { timeout: 240000 });
  const ocr = await page.locator('.scan-result textarea').first().inputValue();
  console.log('OFFLINE_OCR', ocr.slice(0, 200));
  check(ocr.includes('x') && ocr.includes('1'), 'OCR model works offline');
  await page.keyboard.press('Escape');
} catch (error) {
  fail('offline OCR failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

// 3. Handwriting model (stroke input -> editable LaTeX).
try {
  await page.getByRole('button', { name: '手写输入', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  const canvas = dialog.locator('canvas.handwriting-canvas');
  await canvas.waitFor();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('handwriting canvas has no box');
  const point = (fx, fy) => ({ x: box.x + box.width * fx, y: box.y + box.height * fy });
  const strokes = [
    [[0.25, 0.34], [0.25, 0.66]],
    [[0.31, 0.5], [0.42, 0.5]],
    [[0.365, 0.39], [0.365, 0.61]],
    [[0.5, 0.34], [0.5, 0.66]]
  ];
  for (const stroke of strokes) {
    const first = point(stroke[0][0], stroke[0][1]);
    await page.mouse.move(first.x, first.y);
    await page.mouse.down();
    for (const [fx, fy] of stroke.slice(1)) {
      const next = point(fx, fy);
      await page.mouse.move(next.x, next.y, { steps: 8 });
    }
    await page.mouse.up();
    await page.waitForTimeout(80);
  }
  await dialog.getByRole('button', { name: '识别手写', exact: true }).click();
  await dialog.locator('.handwriting-preview textarea').waitFor({ timeout: 180000 });
  const hand = await dialog.locator('.handwriting-preview textarea').inputValue();
  console.log('OFFLINE_HANDWRITING', hand.slice(0, 200));
  check(hand.trim().length > 0, 'handwriting model runs offline');
  await page.keyboard.press('Escape');
} catch (error) {
  fail('offline handwriting failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

// 4. Programmer workspace.
try {
  await page.goto(base + '/#/programmer', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.page--programmer', { timeout: 10000 });
  await page.getByRole('button', { name: '全部清除', exact: true }).first().click();
  for (const key of ['1', '2']) await page.getByRole('button', { name: key, exact: true }).click();
  await page.getByRole('button', { name: '按位与', exact: true }).click();
  for (const key of ['1', '0']) await page.getByRole('button', { name: key, exact: true }).click();
  await page.getByRole('button', { name: '等于', exact: true }).click();
  await page.waitForTimeout(200);
  const programmerText = await page.locator('.prog-expression').innerText();
  console.log('OFFLINE_PROGRAMMER', programmerText);
  check(programmerText.includes('12 AND 10 ='), 'programmer calculator works offline');
} catch (error) {
  fail('offline programmer failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

// 5. Solver workspace.
try {
  await page.goto(base + '/#/solve', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.page--solver', { timeout: 10000 });
  await page.locator('.solver-stage math-field').evaluate((el, value) => {
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, 'x^{2}-4=0');
  await page.getByRole('button', { name: '求解', exact: true }).last().click();
  await page.waitForSelector('.solver-result', { timeout: 10000 });
  const solverText = await page.locator('.solver-result').innerText();
  console.log('OFFLINE_SOLVER', solverText.replace(/\s+/g, ' ').slice(0, 200));
  const solverNormalized = solverText.replace(/[−–—]/g, '-').replace(/\s+/g, '');
  check(solverNormalized.includes('-2') && solverNormalized.includes('2'), 'solver works offline');
} catch (error) {
  fail('offline solver failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

// 6. Graph, notes and conversion workspaces.
try {
  await page.goto(base + '/#/graph', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('canvas.graph-canvas', { timeout: 10000 });
  check(await page.locator('canvas.graph-canvas').isVisible(), 'graph canvas renders offline');
  await page.goto(base + '/#/notes', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.note-result', { timeout: 10000 });
  check((await page.locator('.note-result').innerText()).includes('3'), 'notes calculate offline');
  await page.goto(base + '/#/tools', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: '换算', exact: true }).click();
  await page.waitForSelector('#convert-value', { timeout: 10000 });
  await page.locator('#convert-value').fill('2');
  await page.waitForTimeout(200);
  const convertText = await page.locator('.convert-result__number').innerText();
  console.log('OFFLINE_CONVERT', convertText);
  check(convertText.includes('200') || convertText.includes('2'), 'unit conversion works offline');
} catch (error) {
  fail('offline graph/notes/convert failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

// Cloud AI is intentionally not part of the offline guarantee: it calls a
// user-configured third-party API. Its settings page should still open.
try {
  await page.goto(base + '/#/cloud-ai', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.page--cloud-ai', { timeout: 10000 });
  console.log('OFFLINE_CLOUD_AI_PAGE', 'settings page rendered; requests require network by design');
} catch (error) {
  fail('cloud AI settings page failed to render offline: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

check(errors.length === 0, 'no page errors during the offline run: ' + JSON.stringify(errors.slice(0, 4)));
console.log('OFFLINE_SUMMARY', JSON.stringify({ failed, failures, pageErrors: errors.length }));
await browser.close();
if (failed) process.exitCode = 1;
