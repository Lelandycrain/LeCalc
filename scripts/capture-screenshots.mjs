import { chromium } from '@playwright/test';
import fs from 'node:fs';
fs.mkdirSync('docs/screenshots', { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true });
async function newPage(width, height, mobile = false) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: 'light', serviceWorkers: 'block', deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  page.on('pageerror', err => console.log('PAGEERROR', err.message.slice(0, 200)));
  return { context, page };
}
async function pressCalc(page) {
  await page.waitForSelector('math-field');
  for (const label of ['2', '加上', '3', '乘以', '4', '等于']) { await page.getByRole('button', { name: label, exact: true }).click(); await page.waitForTimeout(70); }
  await page.waitForSelector('.result-panel__value', { timeout: 8000 });
}
// Desktop screenshots follow the sidebar workspace order:
// 计算 → 程序员 → 求解 → 云端 AI → 绘图 → 笔记 → 换算 → 统计 → 矩阵与向量 → 数据表格 → 科学工具. All use the light theme.
{
  const { context, page } = await newPage(1440, 1000);
  await page.goto('http://127.0.0.1:4173/#/calc', { waitUntil: 'networkidle' });
  await pressCalc(page);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'docs/screenshots/calc-light.png', fullPage: true });
  await page.getByRole('button', { name: '分享', exact: true }).click();
  await page.getByRole('tab', { name: '图片卡片' }).click();
  await page.locator('.share-card-image').waitFor({ state: 'visible', timeout: 15000 });
  await page.screenshot({ path: 'docs/screenshots/share-sheet.png' });
  await page.locator('.share-sheet .modal__close').click();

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

  await page.goto('http://127.0.0.1:4173/#/solve', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /解一元二次方程/ }).click();
  await page.getByRole('button', { name: '求解', exact: true }).last().click();
  await page.waitForSelector('.solver-result', { timeout: 8000 });
  await page.waitForTimeout(300);
  await page.locator('.guide-toggle').click();
  await page.waitForSelector('.guide-card', { timeout: 8000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/solver.png', fullPage: true });

  await page.goto('http://127.0.0.1:4173/#/cloud-ai', { waitUntil: 'networkidle' });
  await page.waitForSelector('.page--cloud-ai', { timeout: 8000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/cloud-ai.png', fullPage: true });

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

  await page.goto('http://127.0.0.1:4173/#/stats', { waitUntil: 'networkidle' });
  await page.waitForSelector('.page--stats');
  await page.getByRole('button', { name: '双变量', exact: true }).click();
  await page.getByLabel('统计数据').fill('1 2\n2 4\n3 6\n4 8\n5 10');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/stats.png', fullPage: true });
  await page.getByRole('tab', { name: '概率分布' }).click();
  await page.getByLabel('分布类型').selectOption('normal-cdf');
  await page.getByLabel('下限').fill('-1.96');
  await page.getByLabel('上限').fill('1.96');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/stats-distribution.png', fullPage: true });

  await page.goto('http://127.0.0.1:4173/#/matrix', { waitUntil: 'networkidle' });
  await page.waitForSelector('.page--matrix');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/matrix.png', fullPage: true });
  await page.getByRole('tab', { name: '向量', exact: true }).click();
  await page.getByLabel('向量运算类型').selectOption('cross');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/matrix-vector.png', fullPage: true });

  await page.goto('http://127.0.0.1:4173/#/table', { waitUntil: 'networkidle' });
  await page.waitForSelector('.page--table');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/table.png', fullPage: true });
  await page.locator('.data-cell[data-address="A3"]').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/table-selected.png', fullPage: true });

  await page.goto('http://127.0.0.1:4173/#/tools', { waitUntil: 'networkidle' });
  await page.waitForSelector('.page--tools');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/tools.png', fullPage: true });
  await page.getByRole('button', { name: '极坐标', exact: true }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/tools-polar.png', fullPage: true });
  await page.getByRole('button', { name: '多语句/寄存器', exact: true }).click();
  await page.getByRole('button', { name: '执行语句', exact: true }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/tools-statements.png', fullPage: true });
  await page.getByRole('button', { name: '复数', exact: true }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/tools-complex.png', fullPage: true });
  await context.close();
}
// A light-theme phone screenshot for the responsive layout. The README uses
// the same light palette as the desktop gallery.
{
  const { context, page } = await newPage(390, 844, true);
  await page.goto('http://127.0.0.1:4173/#/calc', { waitUntil: 'networkidle' });
  await pressCalc(page);
  await page.waitForTimeout(500);
  console.log('MOBILE_OVERFLOW', await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, bodyWidth: document.body.scrollWidth })));
  await page.screenshot({ path: 'docs/screenshots/calc-mobile.png', fullPage: false });
  await context.close();
}
await browser.close();
console.log('screenshots done');
