import { chromium } from '@playwright/test';
import fs from 'node:fs';
fs.mkdirSync('docs/screenshots', { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true });
async function newPage(width, height, mobile = false) {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block', deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  page.on('pageerror', err => console.log('PAGEERROR', err.message.slice(0, 200)));
  return { context, page };
}
async function pressCalc(page) {
  await page.waitForSelector('math-field');
  for (const label of ['2', '加上', '3', '乘以', '4', '等于']) { await page.getByRole('button', { name: label, exact: true }).click(); await page.waitForTimeout(70); }
  await page.waitForSelector('.result-panel__value', { timeout: 8000 });
}
{
  const { context, page } = await newPage(1440, 1000);
  await page.goto('http://127.0.0.1:4173/#/calc', { waitUntil: 'networkidle' });
  await pressCalc(page);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'docs/screenshots/calc-light.png', fullPage: true });
  await page.getByRole('button', { name: '分享', exact: true }).click();
  await page.getByRole('tab', { name: '图片卡片' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/share-sheet.png' });
  await page.locator('.share-sheet .modal__close').click();
  await page.goto('http://127.0.0.1:4173/#/ai', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /一元二次方程/ }).first().click();
  await page.getByRole('button', { name: '开始解答', exact: true }).click();
  await page.waitForSelector('.guide-card', { timeout: 20000 });
  await page.waitForSelector('.smart-answer', { timeout: 8000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(400);
  const smartHeight = await page.evaluate(() => {
    const el = document.querySelector('.smart-answer');
    return Math.min(1800, Math.max(1267, Math.ceil((el?.getBoundingClientRect().bottom ?? 0) + window.scrollY + 28)));
  });
  await page.setViewportSize({ width: 1440, height: smartHeight });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/smart-solve.png' });
  await page.setViewportSize({ width: 1440, height: 1000 });

  await page.goto('http://127.0.0.1:4173/#/solve', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /解一元二次方程/ }).click();
  await page.getByRole('button', { name: '求解', exact: true }).last().click();
  await page.waitForSelector('.solver-result', { timeout: 8000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/solver.png', fullPage: true });

  await page.goto('http://127.0.0.1:4173/#/graph', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1800);
  await page.getByRole('button', { name: '追踪', exact: true }).click();
  const graphCanvas = page.locator('canvas.graph-canvas');
  const graphBox = await graphCanvas.boundingBox();
  if (graphBox) await page.mouse.move(graphBox.x + graphBox.width * 0.62, graphBox.y + graphBox.height * 0.32);
  await page.waitForSelector('.graph-trace__row');
  await page.screenshot({ path: 'docs/screenshots/graph.png', fullPage: true });

  await page.goto('http://127.0.0.1:4173/#/notes', { waitUntil: 'networkidle' });
  await page.waitForSelector('.note-result', { timeout: 8000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/notes.png', fullPage: true });

  await page.goto('http://127.0.0.1:4173/#/convert', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/convert.png', fullPage: true });

  await page.goto('http://127.0.0.1:4173/#/programmer', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '字长 WORD（16 位）', exact: true }).click();
  await page.getByRole('button', { name: /以 HEX 为输入进制/ }).click();
  for (const name of ['十六进制数字 F', '0', '十六进制数字 A', '5', '按位异或', '3', '十六进制数字 F', '十六进制数字 F', '等于']) {
    await page.getByRole('button', { name, exact: true }).click();
    await page.waitForTimeout(60);
  }
  await page.getByLabel('移位模式').selectOption('rotateCarry');
  await page.getByRole('button', { name: '存入记忆', exact: true }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/programmer.png', fullPage: true });
  await context.close();
}
{
  const { context, page } = await newPage(390, 844, true);
  await page.goto('http://127.0.0.1:4173/#/calc', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '设置', exact: true }).click();
  await page.getByRole('button', { name: '午夜墨蓝', exact: true }).click();
  await page.getByRole('button', { name: '完成', exact: true }).click();
  await pressCalc(page);
  await page.waitForTimeout(500);
  console.log('MOBILE_OVERFLOW', await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, bodyWidth: document.body.scrollWidth })));
  await page.screenshot({ path: 'docs/screenshots/calc-mobile-dark.png', fullPage: false });
  await context.close();
}
await browser.close();
console.log('screenshots done');
