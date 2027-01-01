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
  await page.getByRole('button', { name: '以 HEX 为输入进制，当前值 8' }).waitFor({ timeout: 5000 });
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
  await page.getByRole('button', { name: '追踪', exact: true }).click();
  const graphCanvas = page.locator('canvas.graph-canvas');
  const graphBox = await graphCanvas.boundingBox();
  if (graphBox) await page.mouse.move(graphBox.x + graphBox.width * 0.62, graphBox.y + graphBox.height * 0.3);
  await page.waitForSelector('.graph-trace__row', { timeout: 10000 });
  check(await page.locator('.graph-trace__row').count() === 2, 'graph trace reads visible curves offline');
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
  check(convertText.includes('200'), 'unit conversion works offline');
} catch (error) {
  fail('offline graph/notes/convert failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

// 7. Statistics, matrix/vector, data table and science tools (all local-only).
try {
  await page.goto(base + '/#/stats', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.page--stats', { timeout: 10000 });
  await page.getByRole('button', { name: '双变量', exact: true }).click();
  await page.getByLabel('统计数据').fill('1 2\n2 4\n3 6\n4 8\n5 10');
  await page.waitForFunction(() => { const el = document.querySelector('.stats-coefficients'); const text = el?.textContent || ''; return text.includes('a = 2') && text.includes('b = 0'); }, null, { timeout: 10000 });
  const regression = await page.locator('.stats-regression').innerText();
  check(regression.includes('a = 2') && regression.includes('R² = 1'), 'statistics regression works offline');
  await page.getByRole('tab', { name: '概率分布' }).click();
  await page.waitForSelector('.stats-results .stats-table', { timeout: 10000 });
  check((await page.locator('.stats-results').innerText()).includes('f(1.96)'), 'probability distribution works offline');
} catch (error) {
  fail('offline statistics failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

try {
  await page.goto(base + '/#/matrix', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.page--matrix', { timeout: 10000 });
  const resultCard = page.locator('.linear-card').nth(1);
  await page.waitForFunction(() => { const el = document.querySelectorAll('.linear-card')[1]; return !!el && (el.textContent || '').includes('19'); }, null, { timeout: 10000 });
  const matrixProduct = await resultCard.locator('.linear-result').innerText();
  check(matrixProduct.includes('19') && matrixProduct.includes('50'), 'matrix multiplication works offline');
  await page.getByLabel('矩阵运算类型').selectOption('inverse');
  await page.waitForFunction(() => { const el = document.querySelectorAll('.linear-card')[1]; const text = el?.textContent || ''; return text.includes('-2') && text.includes('1.5'); }, null, { timeout: 10000 });
  check(true, 'matrix inverse works offline');
  await page.getByRole('tab', { name: '向量', exact: true }).click();
  await page.waitForSelector('.linear-card', { timeout: 10000 });
  await page.waitForFunction(() => { const el = document.querySelectorAll('.linear-card')[1]; return !!el && (el.textContent || '').includes('12'); }, null, { timeout: 10000 });
  check(true, 'vector dot product works offline');
} catch (error) {
  fail('offline matrix/vector failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

try {
  await page.goto(base + '/#/table', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.page--table', { timeout: 10000 });
  const cell = (address) => page.locator('.data-cell[data-address="' + address + '"]');
  await page.waitForFunction(() => document.querySelector('.data-cell[data-address="C1"]')?.textContent === '63', null, { timeout: 10000 });
  await cell('A1').click();
  await page.getByLabel('单元格内容').fill('15');
  await page.waitForFunction(() => document.querySelector('.data-cell[data-address="C1"]')?.textContent === '83', null, { timeout: 10000 });
  check((await cell('C1').innerText()).trim() === '83', 'data table formulas recalculate offline');
  await page.getByRole('button', { name: '添加 10 行', exact: true }).click();
  await page.waitForSelector('.data-cell[data-address="A55"]', { timeout: 10000 });
  check(await page.locator('.data-cell').count() === 55 * 5, 'data table expands rows offline');
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 10000 }),
    page.getByRole('button', { name: '导出 CSV', exact: true }).click()
  ]);
  check(download.suggestedFilename() === 'lecalc-table.csv', 'data table CSV export works offline');
} catch (error) {
  fail('offline data table failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

try {
  await page.goto(base + '/#/tools', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.page--tools', { timeout: 10000 });
  await page.getByRole('button', { name: '科学与数学', exact: true }).click();
  await page.getByRole('button', { name: '复数', exact: true }).click();
  await page.waitForFunction(() => (document.querySelector('.science-rows')?.textContent || '').includes('3 + 4i'), null, { timeout: 10000 });
  check(true, 'science tools (complex numbers) work offline');
} catch (error) {
  fail('offline science tools failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
}

try {
  await page.goto(base + '/#/calc', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('math-field', { timeout: 10000 });
  await page.getByRole('button', { name: '历史记录', exact: true }).first().click();
  await page.waitForSelector('.history-toolbar', { timeout: 10000 });
  check(await page.locator('.history-item').count() > 0, 'history opens offline with saved entries');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '设置', exact: true }).first().click();
  await page.waitForSelector('.model-pack', { timeout: 10000 });
  check(await page.locator('.model-pack.is-complete').count() === packCount, 'settings shows both cached model packs offline');
  await page.keyboard.press('Escape');
} catch (error) {
  fail('offline history/settings failed: ' + (error instanceof Error ? error.message.slice(0, 300) : String(error)));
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

check((await page.locator('.katex-error').count()) === 0, 'no KaTeX errors during the offline run');
check(errors.length === 0, 'no page errors during the offline run: ' + JSON.stringify(errors.slice(0, 4)));
console.log('OFFLINE_SUMMARY', JSON.stringify({ failed, failures, pageErrors: errors.length }));
await browser.close();
if (failed) process.exitCode = 1;
