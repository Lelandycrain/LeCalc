import { test, expect } from '@playwright/test';

test.describe('LeCal core workspaces', () => {
  test('calculator, copy and share work together', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    for (const label of ['2', '加上', '3', '乘以', '4', '等于']) {
      await page.getByRole('button', { name: label, exact: true }).click();
    }
    await expect(page.locator('.result-panel__value')).toContainText('14', { timeout: 8000 });
    await page.locator('.calc-result .copy-menu__split .tool-button').first().click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('14');
    await page.getByRole('button', { name: '分享', exact: true }).click();
    await expect(page.locator('.share-sheet')).toBeVisible();
    await page.getByRole('tab', { name: '图片卡片' }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.getByRole('button', { name: /保存图片/ }).click()
    ]);
    expect(download.suggestedFilename()).toBe('lecal-result.png');
    await page.locator('.share-sheet .modal__close').click();
    await page.getByRole('button', { name: '历史记录', exact: true }).click();
    await expect(page.locator('.history-item')).toHaveCount(1);
  });

  test('equation solving, graphing, notes and conversion are functional', async ({ page }) => {
    await page.goto('/#/solve');
    await page.getByRole('button', { name: /解一元二次方程/ }).click();
    await page.getByRole('button', { name: '求解', exact: true }).last().click();
    await expect(page.locator('.solver-result')).toContainText('2', { timeout: 8000 });
    await expect(page.locator('.solver-result')).toContainText('3');
    await page.getByRole('button', { name: '画图', exact: true }).click();
    await page.waitForURL('**/#/graph');
    await expect(page.locator('.graph-expr')).toHaveCount(3);
    await expect(page.locator('canvas.graph-canvas')).toBeVisible();

    await page.goto('/#/notes');
    await expect(page.locator('.note-result')).toContainText('3', { timeout: 8000 });
    await page.getByRole('button', { name: '图形', exact: true }).click();
    await expect(page.locator('.note-graph')).toBeVisible();

    await page.goto('/#/convert');
    const input = page.locator('#convert-value');
    await input.fill('2');
    await expect(page.locator('.convert-result__number')).toContainText('200');
    await input.fill('3');
    await expect(page.locator('.convert-result__number')).toContainText('300');
  });

  test('smart input panels insert editable formulas', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: '粘贴 LaTeX' }).click();
    await page.locator('.latex-paste-input').fill('$$\\frac{1}{3}+\\sqrt{x}$$');
    await expect(page.locator('.latex-paste-wrap + .panel-preview .math-formula')).toBeVisible();
    await page.getByRole('button', { name: /插入公式/ }).click();
    await expect.poll(async () => page.locator('math-field').first().evaluate(el => el.value)).toContain('\\frac{1}{3}');
    await page.getByRole('button', { name: '语音输入' }).click();
    await page.getByRole('button', { name: '三加五乘以二', exact: true }).click();
    await expect(page.locator('.voice-preview .math-formula')).toContainText('5');
    await expect(page.locator('.voice-preview .panel-preview__code')).toContainText('3+5');
    await page.getByRole('button', { name: /插入公式/ }).click();
    await expect.poll(async () => page.locator('math-field').first().evaluate(el => el.value)).toContain('3+5');
  });
});
