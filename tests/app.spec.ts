import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test.describe('LeCalc core workspaces', () => {
  test('calculator, copy and share work together', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    for (const label of ['2', '加上', '3', '乘以', '4', '等于']) {
    await page.getByRole('button', { name: label, exact: true }).click();
    }
    await expect(page.locator('.result-panel__value')).toContainText('14', { timeout: 8000 });
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: async () => undefined, configurable: true });
      Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    });
    await page.locator('.calc-result .copy-menu__split .tool-button').first().click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('14');
    await page.getByRole('button', { name: '分享', exact: true }).click();
    await expect(page.locator('.share-sheet')).toBeVisible();
    await expect(page.locator('.share-preview__text')).toHaveText('2 + 3 * 4 = 14');
    await page.getByRole('tab', { name: '图片卡片' }).click();
    const preview = page.locator('.share-card-image');
    await expect(preview).toBeVisible({ timeout: 15000 });
    expect(await preview.getAttribute('src')).toMatch(/^data:image\/png/);
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.getByRole('button', { name: /保存图片/ }).click()
    ]);
    expect(download.suggestedFilename()).toBe('lecalc-result.png');
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: () => Promise.reject(new Error('sharing unavailable')), configurable: true });
      Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    });
    const [shareDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.locator('.share-sheet').getByRole('button', { name: '分享', exact: true }).click()
    ]);
    expect(shareDownload.suggestedFilename()).toBe('lecalc-result.png');
    await page.locator('.share-sheet .modal__close').click();
    await page.getByRole('button', { name: '历史记录', exact: true }).click();
    await expect(page.locator('.history-item')).toHaveCount(1);
  });

  test('share image keeps the whole expression inside a stable card width', async ({ page }) => {
    await page.addInitScript(() => {
      const nativeSetTimeout = window.setTimeout.bind(window);
      window.setTimeout = ((handler: TimerHandler, timeout?: number, ...args: any[]) => {
        if (timeout === 80) return nativeSetTimeout(handler, 2000, ...args);
        return nativeSetTimeout(handler, timeout, ...args);
      }) as typeof window.setTimeout;
    });
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    for (const label of ['5', '乘以', '3', '等于']) await page.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('15', { timeout: 8000 });
    await page.getByRole('button', { name: '分享', exact: true }).click();
    await page.getByRole('tab', { name: '图片卡片' }).click();
    const layout = await page.locator('.share-card__expression').evaluate(el => {
      const body = el.closest('.share-card__body');
      const container = el.getBoundingClientRect();
      const bases = Array.from(el.querySelectorAll('.katex-base')).map(base => {
        const rect = base.getBoundingClientRect();
        return { top: Math.round(rect.top), left: rect.left, right: rect.right };
      });
      return {
        width: container.width,
        containerLeft: container.left,
        containerRight: container.right,
        bodyWidth: body?.getBoundingClientRect().width ?? 0,
        bases
      };
    });
    expect(layout.bases.length).toBeGreaterThan(0);
    expect(layout.width).toBeGreaterThan(layout.bodyWidth * 0.9);
    expect(new Set(layout.bases.map(base => base.top)).size).toBe(1);
    expect(layout.bases.every(base => base.left >= layout.containerLeft && base.right <= layout.containerRight + 0.5)).toBe(true);
    await expect(page.locator('.share-card-image')).toBeVisible({ timeout: 15000 });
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

    await page.goto('/#/tools');
    const input = page.locator('#convert-value');
    await input.fill('2');
    await expect(page.locator('.convert-result__number')).toContainText('200');
    await input.fill('3');
    await expect(page.locator('.convert-result__number')).toContainText('300');
  });

  test('notes math keyboard opens from the toolbar and writes into the active math block', async ({ page }) => {
    await page.goto('/#/notes');
    await page.waitForSelector('.note-block--math math-field');
    const keyboardButton = page.locator('.note-toolbar').getByRole('button', { name: '键盘输入', exact: true });
    const keypad = page.locator('.note-keypad');
    await expect(keypad).toHaveCount(0);
    await keyboardButton.click();
    await expect(keypad).toBeVisible();
    await expect(keyboardButton).toHaveAttribute('aria-expanded', 'true');
    await keypad.locator('.keypad').getByRole('button', { name: '7', exact: true }).click();
    await expect.poll(async () => page.locator('.note-block--math math-field').first().evaluate((el: any) => el.getValue('latex'))).toContain('7');
    await keyboardButton.click();
    await expect(keypad).toHaveCount(0);
    await expect(keyboardButton).toHaveAttribute('aria-expanded', 'false');

    const addMath = page.locator('.note-toolbar').getByRole('button', { name: '数学', exact: true });
    await addMath.click();
    await addMath.click();
    const mathBlocks = page.locator('.note-block--math');
    await expect(mathBlocks).toHaveCount(3);
    await mathBlocks.nth(2).locator('math-field').click();
    await keyboardButton.click();
    await expect(keypad).toBeVisible();
    const thirdBlockId = await mathBlocks.nth(2).getAttribute('data-block-id');
    expect(await keypad.evaluate(el => el.previousElementSibling?.getAttribute('data-block-id'))).toBe(thirdBlockId);
    await keypad.locator('.keypad').getByRole('button', { name: '8', exact: true }).click();
    await expect.poll(async () => mathBlocks.nth(2).locator('math-field').evaluate((el: any) => el.getValue('latex'))).toContain('8');
    await mathBlocks.nth(0).locator('math-field').click();
    const firstBlockId = await mathBlocks.nth(0).getAttribute('data-block-id');
    await expect.poll(async () => keypad.evaluate(el => el.previousElementSibling?.getAttribute('data-block-id'))).toBe(firstBlockId);
    await keyboardButton.click();
    await expect(keypad).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.waitForSelector('.note-block--math math-field');
    await page.locator('.note-toolbar').getByRole('button', { name: '键盘输入', exact: true }).click();
    await expect(page.locator('.note-keypad')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test('smart input panels insert editable formulas', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: '粘贴 LaTeX' }).click();
    await page.locator('.latex-paste-input').fill('$$\\frac{1}{3}+\\sqrt{x}$$');
    await expect(page.locator('.latex-paste-wrap + .panel-preview .math-formula')).toBeVisible();
    await page.getByRole('button', { name: /插入公式/ }).click();
    await expect.poll(async () => page.locator('math-field').first().evaluate(el => el.value)).toContain('\\frac{1}{3}');
  });

  test('custom functions and arbitrary-base logarithms work from the UI', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const setField = async (selector: string, latex: string) => {
      await page.locator(selector).first().evaluate((el: any, value: string) => {
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, latex);
    };

    await page.getByRole('button', { name: /自定义函数/ }).click();
    await setField('.function-editor math-field', 'f\\left(x\\right)=x^{2}');
    await expect(page.locator('.function-editor__preview .math-formula')).toBeVisible();
    await page.getByRole('button', { name: /保存函数/ }).click();
    await expect(page.locator('.function-list')).toContainText('f');
    await page.keyboard.press('Escape');
    await expect(page.locator('.function-list')).toBeHidden();

    await setField('.calc-stage math-field', 'f\\left(3\\right)');
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('9', { timeout: 8000 });

    await page.getByRole('button', { name: /自定义函数/ }).click();
    await setField('.function-editor math-field', 'g\\left(x\\right)=2x');
    await page.getByRole('button', { name: /保存函数/ }).click();
    await expect(page.locator('.function-list')).toContainText('g');
    await page.keyboard.press('Escape');
    await setField('.calc-stage math-field', 'g\\left(f\\left(3\\right)\\right)');
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('18', { timeout: 8000 });

    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    await page.getByRole('tab', { name: '对数', exact: true }).click();
    await page.getByRole('button', { name: '任意底数对数' }).first().click();
    await expect.poll(async () => page.locator('.calc-stage math-field').evaluate((el: any) => el.value)).toContain('\\log_');
    await setField('.calc-stage math-field', '\\log_{2}\\left(8\\right)');
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('3', { timeout: 8000 });
  });

  test('unbraced function scripts parse without spurious multiplication', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const setField = async (selector: string, latex: string) => {
      await page.locator(selector).first().evaluate((el: any, value: string) => {
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, latex);
    };
    const press = async (name: string) => { await page.getByRole('button', { name, exact: true }).click(); };
    const cases: Array<[string, string]> = [
      ['\\log_8(8)', '1'],
      ['\\log_2(8)', '3'],
      ['\\log_2 8', '3'],
      ['\\log_2^2(8)', '9'],
      ['\\sin^2\\left(\\frac{\\pi}{2}\\right)', '1']
    ];
    for (const [latex, expected] of cases) {
      await setField('.calc-stage math-field', latex);
      await press('等于');
      await expect(page.locator('.result-panel__value')).toContainText(expected, { timeout: 8000 });
      await expect(page.locator('.error-banner')).toHaveCount(0);
      await press('全部清除');
    }
    await setField('.calc-stage math-field', '\\sqrt[3](8)');
    await press('等于');
    await expect(page.locator('.error-banner')).toContainText('无法识别这个数学表达式。');
    await expect(page.locator('.error-banner')).not.toContainText('unexpected-command');
    await expect(page.locator('.error-banner')).not.toContainText('LatexString');
  });

  test('scan panel offers manual crop and multi-formula controls', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: '扫描输入' }).click();
    await page.locator('.modal input[type=file]').nth(1).setInputFiles('fixtures/scan-xplus1.png');
    await expect(page.locator('.scan-crop img')).toBeVisible();
    const overlay = page.locator('.scan-overlay');
    const box = await overlay.boundingBox();
    if (!box) throw new Error('scan overlay not laid out');
    await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.7, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('.scan-selection')).toBeVisible();
    await expect(page.getByRole('button', { name: '识别选区' })).toBeEnabled();
    await expect(page.getByRole('button', { name: '自动拆分并识别' })).toBeEnabled();
    await expect(page.locator('.scan-preview')).toContainText('已框选一个区域');
    await page.getByRole('button', { name: '四角透视', exact: true }).click();
    await expect(page.locator('.scan-quad__handle')).toHaveCount(4);
    await expect(page.getByRole('button', { name: '透视裁剪并识别', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '退出四角透视', exact: true }).click();
    await expect(page.locator('.scan-quad__handle')).toHaveCount(0);
  });

  test('scan panel captures a screen frame and pastes an image from the clipboard', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: '扫描输入' }).click();
    await expect(page.getByRole('button', { name: '粘贴图片', exact: true })).toBeVisible();
    await page.evaluate(() => {
      Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', {
        configurable: true,
        value: async () => {
          const canvas = document.createElement('canvas');
          canvas.width = 640;
          canvas.height = 240;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('no canvas context');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#111111';
          ctx.font = '48px serif';
          ctx.fillText('x + 1 = 2', 40, 140);
          return canvas.captureStream(1);
        }
      });
    });
    await page.getByRole('button', { name: '截屏取题', exact: true }).click();
    await expect(page.locator('.scan-crop img')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: '移除图片', exact: true }).click();
    await expect(page.locator('.scan-crop img')).toHaveCount(0);
    const base64 = fs.readFileSync('fixtures/scan-xplus1.png').toString('base64');
    await page.evaluate((data) => {
      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { read: async () => [{ types: ['image/png'], getType: async () => new Blob([bytes], { type: 'image/png' }) }] }
      });
    }, base64);
    await page.getByRole('button', { name: '粘贴图片', exact: true }).click();
    await expect(page.locator('.scan-crop img')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.scan-quad-status')).toContainText(/纸张边缘|默认四角/);
  });

  test('scanning a formula replaces the existing expression instead of appending', async ({ page }) => {
    test.setTimeout(180000);
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const field = page.locator('math-field').first();
    await field.evaluate((el: any) => {
      el.value = '2+2';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.getByRole('button', { name: '扫描输入', exact: true }).click();
    await page.locator('.modal input[type=file]').nth(1).setInputFiles('fixtures/scan-xplus1.png');
    await expect(page.locator('.scan-crop img')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: '识别整张图', exact: true }).click();
    const result = page.locator('.scan-result textarea');
    await expect(result).toBeVisible({ timeout: 120000 });
    await expect(result).not.toHaveValue('');
    await page.getByRole('button', { name: '插入', exact: true }).click();
    await expect.poll(async () => field.evaluate((el: any) => el.getValue('latex')), { timeout: 10000 }).not.toContain('2+2');
    await expect.poll(async () => field.evaluate((el: any) => el.getValue('latex')), { timeout: 10000 }).toContain('x');
  });

  test('cancelling the scan camera gives feedback', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: '扫描输入', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('扫描公式');
    await dialog.locator('input[type=file][capture="environment"]').evaluate((el) => {
      el.dispatchEvent(new Event('cancel', { bubbles: true }));
    });
    await expect(page.locator('.toast')).toContainText('没有选择图片');
  });

  test('settings lists only the scanning model pack', async ({ page }) => {
    await page.goto('/#/calc');
    await page.getByRole('button', { name: '设置', exact: true }).first().click();
    await expect(page.locator('.model-pack')).toHaveCount(1);
    const scanning = page.locator('.model-pack');
    await expect(scanning).toContainText('公式扫描');
    await expect(scanning).not.toContainText('手写识别');
    await expect(page.getByText('手写识别', { exact: true })).toHaveCount(0);
  });

  test('solver workspace includes scan and expandable local reasoning', async ({ page }) => {
    await page.goto('/#/solve');
    await page.waitForSelector('math-field');
    await expect(page.getByRole('heading', { name: '求解', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /解一元二次方程/ }).first().click();
    await page.getByRole('button', { name: '求解', exact: true }).last().click();
    await expect(page.locator('.solver-result .result-panel__value')).toContainText('2', { timeout: 15000 });
    await expect(page.locator('.solver-result .result-panel__value')).toContainText('3');
    await expect(page.locator('.guide-card')).toHaveCount(0);
    await expect(page.locator('.guide-toggle')).toHaveAttribute('aria-expanded', 'false');
    await page.locator('.guide-toggle').click();
    await expect(page.locator('.guide-card')).toBeVisible();
    await expect(page.locator('.guide-card')).toContainText('解题思路');
    await expect(page.locator('.guide-card')).toContainText('一元二次方程');
    await expect(page.locator('.guide-card')).toContainText('代入求根公式');
    await expect(page.locator('.guide-toggle')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('.guide-toggle').click();
    await expect(page.locator('.guide-card')).toHaveCount(0);

    await page.getByRole('button', { name: '扫描输入', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('扫描公式');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
  test('web shell exposes the Android download and new RAD/14-digit/complex defaults', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const download = page.getByRole('link', { name: '下载 Android 版', exact: true });
    await expect(download).toBeVisible();
    await expect(download).toHaveAttribute('href', 'https://github.com/Lelandycrain/LeCalc/releases/latest');
    await expect(download).toHaveAttribute('target', '_blank');

    await page.getByRole('button', { name: '设置', exact: true }).first().click();
    await expect(page.getByRole('group', { name: '三角单位' }).getByRole('button', { name: 'RAD', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#digit-select')).toHaveValue('14');
    await expect(page.getByRole('switch', { name: '默认复数解' })).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');

    await page.goto('/#/solve');
    await page.waitForSelector('math-field');
    await expect(page.getByRole('button', { name: /包含复数解/ })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('math-field').first().evaluate((el: any) => {
      el.value = 'x^{2}+1=0';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.getByRole('button', { name: '求解', exact: true }).last().click();
    await expect(page.locator('.solver-result .result-panel__value')).toContainText('i', { timeout: 15000 });
  });

  test('keypad groups functions cleanly with non-duplicating second layers', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.locator('math-field').first().click();
    const grid = page.locator('.science-grid');
    const tab = async (name: string) => { await page.getByRole('tab', { name, exact: true }).click(); };

    const utility = page.locator('.keypad-utility');
    await expect(page.locator('.science-constants')).toHaveCount(0);
    await expect(utility.locator('.key')).toHaveCount(6);
    const boxes = await utility.locator('.key').evaluateAll(nodes => nodes.map(node => {
      const rect = node.getBoundingClientRect();
      return { name: node.getAttribute('aria-label'), x: rect.x, y: rect.y, w: rect.width };
    }));
    const box = (name: string) => boxes.find(item => item.name === name)!;
    for (const [left, right] of [['全部清除', '退格'], ['百分号', '分式'], ['圆周率', '自然常数 e']]) {
      const a = box(left);
      const b = box(right);
      expect(Math.abs(a.y - b.y), left + ' / ' + right + ' share a row').toBeLessThan(2);
      expect(b.x, right + ' follows ' + left).toBeGreaterThan(a.x);
      expect(b.x - (a.x + a.w), left + ' / ' + right + ' are adjacent').toBeLessThanOrEqual(12);
    }
    await expect(utility.getByRole('button', { name: '圆周率', exact: true })).toBeVisible();
    await expect(utility.getByRole('button', { name: '自然常数 e', exact: true })).toBeVisible();

    await tab('幂根');
    await expect(grid.getByRole('button', { name: '平方', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '平方根', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '绝对值', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '2nd', exact: true })).toHaveCount(0);

    await tab('微积分');
    await expect(grid.getByRole('button', { name: '求导（自定义变量）', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '不定积分', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '求和', exact: true })).toBeVisible();
    await grid.getByRole('button', { name: '求导（自定义变量）', exact: true }).click();
    await page.keyboard.type('y');
    await page.keyboard.press('Tab');
    await page.keyboard.type('y^3');
    await expect.poll(async () => page.locator('math-field').first().evaluate((el: any) => el.value)).toBe('\\frac{d}{dy}(y^3)');
    const derivativeText = await page.locator('math-field').first().evaluate((el: any) => el.shadowRoot?.querySelector('.ML__content')?.textContent ?? '');
    expect(derivativeText).not.toContain('ight');

    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    await page.getByRole('button', { name: '分式', exact: true }).click();
    await page.keyboard.type('1');
    await page.keyboard.press('Tab');
    await page.keyboard.type('2');
    await expect.poll(async () => page.locator('math-field').first().evaluate((el: any) => el.value)).toContain('\\frac');
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('0.5', { timeout: 8000 });

    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    await page.locator('math-field').first().click();
    await grid.getByRole('button', { name: '求和', exact: true }).click();
    await page.keyboard.type('100');
    await page.keyboard.press('Tab');
    await page.keyboard.type('k');
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('5050', { timeout: 8000 });
    await expect(page.locator('.error-banner')).toHaveCount(0);

    await tab('三角');
    await expect(grid.getByRole('button', { name: '正弦', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '双曲余切', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '2nd', exact: true }).click();
    await expect(page.getByRole('button', { name: '2nd', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(grid.getByRole('button', { name: '反正弦', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '反双曲余切', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '正弦', exact: true })).toHaveCount(0);

    await tab('变量');
    await expect(grid.getByRole('button', { name: '希腊字母 alpha', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '变量 a', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: '2nd', exact: true }).click();
    await expect(grid.getByRole('button', { name: '变量 a', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '自然常数 e', exact: true })).toHaveCount(0);
    await expect(utility.getByRole('button', { name: '自然常数 e', exact: true })).toBeVisible();
    await expect(utility.getByRole('button', { name: '圆周率', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '2nd', exact: true }).click();
    await expect(grid.getByRole('button', { name: '希腊字母 tau', exact: true })).toBeVisible();
    await tab('符号');
    await expect(page.getByRole('button', { name: '2nd', exact: true })).toHaveCount(0);
    await expect(grid.getByRole('button', { name: '虚数单位 i', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '无穷', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '度', exact: true })).toBeVisible();
    await expect(grid.getByRole('button', { name: '自然常数 e', exact: true })).toHaveCount(0);
    await expect(utility.getByRole('button', { name: '圆周率', exact: true })).toBeVisible();
    await tab('幂根');
    await expect(page.getByRole('button', { name: '2nd', exact: true })).toHaveCount(0);
    await expect(grid.getByRole('button', { name: '平方', exact: true })).toBeVisible();
  });

  test('cloud AI only sends after explicit confirmation and renders the structured reply', async ({ page }) => {
    let capturedBody: any = null;
    let capturedHeaders: Record<string, string> = {};
    await page.route('**/mock-ai/chat/completions', async route => {
      const request = route.request();
      capturedBody = request.postDataJSON();
      capturedHeaders = request.headers();
      const content = JSON.stringify({
        title: '一元二次方程',
        approach: '先因式分解，再求根。',
        steps: [
          { title: '因式分解', detail: '把左边分解为两个一次因式。', latex: 'x^{2}-5x+6=(x-2)(x-3)' },
          { title: '求根', detail: '令每个因式等于 0。' }
        ],
        answer: 'x₁=2，x₂=3',
        answerLatex: 'x_{1}=2,\\; x_{2}=3',
        caveats: ['代回原方程检验。']
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ choices: [{ message: { content } }] })
      });
    });

    await page.goto('/#/cloud-ai');
    await expect(page).toHaveURL(/#\/cloud-ai$/);
    await expect(page.getByRole('heading', { name: '云端 AI 讲题' })).toBeVisible();
    await expect(page.locator('.solver-notes')).toContainText('“求解”工作区的本地分步求解');
    await expect(page.locator('.solver-notes')).not.toContainText('智解');

    await page.getByLabel('服务商预设').selectOption('custom');
    await page.getByLabel('接口协议').selectOption('openai');
    await page.getByLabel('接口地址').fill('http://127.0.0.1:4173/mock-ai');
    await page.getByLabel('模型 ID').fill('mock-vision');
    await page.getByLabel('API Key').fill('test-key');
    await page.getByLabel('题目文字').fill('x²-5x+6=0');

    await page.getByRole('button', { name: '让 AI 讲这道题', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('发送到第三方 AI');
    await expect(page.getByRole('dialog')).toContainText('mock-vision');
    expect(capturedBody).toBeNull();

    await page.getByRole('button', { name: '确认发送', exact: true }).click();
    await expect(page.locator('.guide-card')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.guide-card')).toContainText('一元二次方程');
    await expect(page.locator('.guide-card')).toContainText('因式分解');
    await expect(page.locator('.guide-card')).toContainText('代回原方程检验');
    await expect(page.locator('.ai-answer')).toContainText('2');
    await expect(page.locator('.error-banner')).toHaveCount(0);
    await expect(page.locator('.ai-disclaimer')).toContainText('“求解”工作区');
    await expect(page.locator('.ai-disclaimer')).not.toContainText('智解');

    expect(capturedBody.model).toBe('mock-vision');
    expect(capturedBody.messages[0].role).toBe('system');
    expect(capturedBody.messages[1].content).toContain('x²-5x+6=0');
    expect(capturedHeaders.authorization).toBe('Bearer test-key');
    expect(JSON.stringify(capturedBody)).not.toContain('test-key');

    await page.getByRole('button', { name: '历史记录', exact: true }).click();
    await page.getByRole('tab', { name: '云端 AI', exact: true }).click();
    const aiHistory = page.locator('.history-item').first();
    await expect(aiHistory).toContainText('一元二次方程');
    await expect(aiHistory).toContainText('x₁=2，x₂=3');
    await expect(aiHistory).toContainText('mock-vision');
  });

  test('cloud AI offers text-first input and crops question images with perspective', async ({ page }) => {
    let capturedBody: any = null;
    await page.route('**/mock-ai/chat/completions', async route => {
      capturedBody = route.request().postDataJSON();
      const content = JSON.stringify({ title: '图片题', approach: '先看图。', steps: [], answer: '已收到题目图片。', answerLatex: '' });
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ choices: [{ message: { content } }] }) });
    });

    await page.goto('/#/cloud-ai');
    await expect(page.getByLabel('题目文字')).toBeVisible();
    await expect(page.locator('.ai-question-textarea')).toBeVisible();
    await expect(page.locator('.ai-text-meta')).toContainText('支持大段中文题干与多行输入');
    await expect(page.getByRole('button', { name: '添加题目图片', exact: true })).toBeVisible();
    await page.getByLabel('服务商预设').selectOption('custom');
    await page.getByLabel('接口协议').selectOption('openai');
    await page.getByLabel('接口地址').fill('http://127.0.0.1:4173/mock-ai');
    await page.getByLabel('模型 ID').fill('mock-vision');
    await page.getByLabel('API Key').fill('test-key');

    await page.evaluate(() => {
      Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', {
        configurable: true,
        value: async () => {
          const canvas = document.createElement('canvas');
          canvas.width = 360;
          canvas.height = 180;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('no canvas context');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#111111';
          ctx.fillRect(20, 50, 300, 80);
          return canvas.captureStream(1);
        }
      });
    });
    await page.getByRole('button', { name: '添加题目图片', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('裁剪题目图片');
    for (const name of ['拍照', '从相册 / 文件选择', '截屏取题', '粘贴图片']) await expect(dialog.getByRole('button', { name, exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: '截屏取题', exact: true }).click();
    await expect(page.locator('.scan-crop img')).toBeVisible({ timeout: 10000 });
    const preview = page.locator('.question-image-preview img');
    await expect(preview).toBeVisible();
    await expect.poll(async () => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const beforeCrop = await preview.evaluate((img: HTMLImageElement) => img.naturalWidth);
    const overlay = page.locator('.scan-overlay');
    const box = await overlay.boundingBox();
    if (!box) throw new Error('question image not laid out');
    await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.8, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator('.scan-selection')).toBeVisible();
    await dialog.getByRole('button', { name: '裁剪选区', exact: true }).click();
    await expect.poll(async () => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeLessThan(beforeCrop);
    await dialog.getByRole('button', { name: '四角透视', exact: true }).click();
    await expect(page.locator('.scan-quad__handle')).toHaveCount(4);
    const beforeWarp = await preview.evaluate((img: HTMLImageElement) => img.src);
    await dialog.getByRole('button', { name: '透视裁剪', exact: true }).click();
    await expect.poll(async () => preview.evaluate((img: HTMLImageElement) => img.src)).not.toBe(beforeWarp);
    const useButton = dialog.getByRole('button', { name: '使用这张图片', exact: true });
    await expect(useButton).toBeEnabled({ timeout: 10000 });
    await useButton.click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('.ai-image-preview img')).toBeVisible({ timeout: 10000 });

    const prompt = '这是一道带有大段中文题干的题目。';
    await page.getByLabel('题目文字').fill(prompt);
    await expect(page.locator('.ai-text-meta')).toContainText(String(prompt.length) + ' 字');
    await page.getByRole('button', { name: '让 AI 讲这道题', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('题目图片（已压缩）');
    await page.getByRole('button', { name: '确认发送', exact: true }).click();
    await expect(page.locator('.ai-answer')).toContainText('已收到题目图片', { timeout: 10000 });
    const userContent = capturedBody.messages.find((message: any) => message.role === 'user').content;
    expect(Array.isArray(userContent)).toBe(true);
    expect(JSON.stringify(userContent)).toContain('image_url');
    expect(JSON.stringify(userContent)).toContain('大段中文题干');
  });
  test('programmer calculator converts bases, masks word size and evaluates bitwise ops', async ({ page }) => {
    await page.goto('/#/programmer');
    await expect(page.getByRole('heading', { name: '程序员' })).toBeVisible();
    await expect(page.getByRole('link', { name: /程序员/ }).first()).toBeVisible();

    await page.getByRole('button', { name: /以 HEX 为输入进制/ }).click();
    await page.getByRole('button', { name: '十六进制数字 F', exact: true }).click();
    await page.getByRole('button', { name: '0', exact: true }).click();
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 240' })).toBeVisible();

    await page.getByRole('button', { name: /以 DEC 为输入进制/ }).click();
    await page.getByRole('button', { name: '字长 BYTE（8 位）', exact: true }).click();
    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    for (const key of ['2', '5', '5']) await page.getByRole('button', { name: key, exact: true }).click();
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 -1' })).toBeVisible();
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 FF' })).toBeVisible();
    await expect(page.getByRole('button', { name: '以 BIN 为输入进制，当前值 11111111' })).toBeVisible();

    await page.getByRole('button', { name: '翻转第 0 位', exact: true }).click();
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 -2' })).toBeVisible();

    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    for (const key of ['1', '2']) await page.getByRole('button', { name: key, exact: true }).click();
    await page.getByRole('button', { name: '按位与', exact: true }).click();
    for (const key of ['1', '0']) await page.getByRole('button', { name: key, exact: true }).click();
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 8' })).toBeVisible();
    await expect(page.locator('.prog-expression')).toContainText('12 AND 10 =');

    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    await page.getByRole('button', { name: /以 HEX 为输入进制/ }).click();
    await page.keyboard.type('FF');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 -1' })).toBeVisible();
    await expect(page.getByRole('button', { name: '以 OCT 为输入进制，当前值 377' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 0' })).toBeVisible();
  });

  test('programmer calculator adds NAND/NOR, shift modes, carry bit and memory', async ({ page }) => {
    await page.goto('/#/programmer');
    await page.getByRole('button', { name: '字长 BYTE（8 位）', exact: true }).click();
    const press = async (name: string) => { await page.getByRole('button', { name, exact: true }).click(); };
    const typeDigits = async (digits: string) => { for (const digit of digits) await press(digit); };
    const clear = async () => press('全部清除');

    await typeDigits('12');
    await press('按位与非');
    await typeDigits('10');
    await press('等于');
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 F7' })).toBeVisible();
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 -9' })).toBeVisible();

    await clear();
    await typeDigits('12');
    await press('按位或非');
    await typeDigits('10');
    await press('等于');
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 F1' })).toBeVisible();
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 -15' })).toBeVisible();

    await clear();
    await page.getByLabel('移位模式').selectOption('logical');
    await typeDigits('128');
    await press('右移');
    await typeDigits('7');
    await press('等于');
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 1' })).toBeVisible();

    await clear();
    await page.getByLabel('移位模式').selectOption('arithmetic');
    await typeDigits('128');
    await press('右移');
    await typeDigits('7');
    await press('等于');
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 FF' })).toBeVisible();
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 -1' })).toBeVisible();

    await clear();
    await page.getByLabel('移位模式').selectOption('rotate');
    await typeDigits('129');
    await press('左移');
    await typeDigits('1');
    await press('等于');
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 3' })).toBeVisible();

    await clear();
    await page.getByLabel('移位模式').selectOption('rotateCarry');
    await typeDigits('128');
    await press('左移');
    await typeDigits('1');
    await press('等于');
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 0' })).toBeVisible();
    await expect(page.getByRole('button', { name: '进位位，当前 1，点击切换', exact: true })).toBeVisible();
    await press('左移');
    await typeDigits('1');
    await press('等于');
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 1' })).toBeVisible();
    await expect(page.getByRole('button', { name: '进位位，当前 0，点击切换', exact: true })).toBeVisible();

    await clear();
    await typeDigits('42');
    await press('存入记忆');
    await expect(page.locator('.prog-memory__value')).toHaveText('42');
    await clear();
    await typeDigits('8');
    await press('加到记忆');
    await expect(page.locator('.prog-memory__value')).toHaveText('50');
    await clear();
    await press('读取记忆');
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 50' })).toBeVisible();
    await press('从记忆减去');
    await expect(page.locator('.prog-memory__value')).toHaveText('0');
    await press('清除记忆');
    await expect(page.locator('.prog-memory__value')).toHaveText('空');
  });

  test('programmer calculator keeps multiple memories, history and preferences across reload', async ({ page }) => {
    await page.goto('/#/programmer');
    const press = async (name: string) => { await page.getByRole('button', { name, exact: true }).click(); };
    const typeHex = async (digits: string) => { for (const digit of digits) await press(digit === 'F' ? '十六进制数字 F' : digit); };
    await press('字长 BYTE（8 位）');
    await page.getByRole('button', { name: /以 HEX 为输入进制/ }).click();
    await typeHex('FF');
    await press('按位与');
    await typeHex('F');
    await press('等于');
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 F' })).toBeVisible();
    const historyItem = page.locator('.prog-history-item').first();
    await expect(historyItem).toContainText('FF AND F');
    await press('存入记忆');
    await press('全部清除');
    await typeHex('10');
    await press('存入记忆');
    await expect(page.getByRole('button', { name: '打开记忆列表，共 2 条' })).toBeVisible();
    await page.getByLabel('移位模式').selectOption('rotateCarry');
    await page.waitForTimeout(400);
    await page.reload();
    await expect(page.getByRole('button', { name: /以 HEX 为输入进制/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: '字长 BYTE（8 位）', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByLabel('移位模式')).toHaveValue('rotateCarry');
    await expect(page.getByRole('button', { name: '打开记忆列表，共 2 条' })).toBeVisible();
    await expect(page.locator('.prog-history-item')).toHaveCount(1);
    await page.getByRole('button', { name: '打开记忆列表，共 2 条' }).click();
    await expect(page.locator('.prog-memory-item')).toHaveCount(2);
    await page.getByRole('button', { name: '读取记忆值 10' }).click();
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 16' })).toBeVisible();
    await page.getByLabel('移位模式').selectOption('arithmetic');
    await press('左移一位');
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 20' })).toBeVisible();
    await press('全部清除');
    await page.getByLabel('移位模式').selectOption('logical');
    await page.getByRole('button', { name: /以 DEC 为输入进制/ }).click();
    await page.locator('.prog-history-item').first().click();
    await expect(page.getByRole('button', { name: /以 HEX 为输入进制/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: '以 HEX 为输入进制，当前值 F' })).toBeVisible();
  });

  test('calculator memory popover works with MS, M+, M−, MR and MC', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const press = async (name: string) => { await page.getByRole('button', { name, exact: true }).click(); };
    const openMemory = async () => { await page.locator('.status-chip--memory').click(); await expect(page.getByRole('dialog', { name: '内存' })).toBeVisible(); };
    await press('全部清除');
    await press('5');
    await press('等于');
    await expect(page.locator('.result-panel__value')).toContainText('5', { timeout: 8000 });
    await openMemory();
    await page.getByRole('button', { name: 'MS', exact: true }).click();
    await expect(page.locator('.status-chip--memory')).toContainText('5');
    await press('全部清除');
    await press('3');
    await press('等于');
    await openMemory();
    await page.getByRole('button', { name: 'M+', exact: true }).click();
    await expect(page.locator('.status-chip--memory')).toContainText('8');
    await openMemory();
    await page.getByRole('button', { name: 'M−', exact: true }).click();
    await expect(page.locator('.status-chip--memory')).toContainText('5');
    await openMemory();
    await page.getByRole('button', { name: 'MC', exact: true }).click();
    await press('全部清除');
    await press('7');
    await press('等于');
    await openMemory();
    await page.getByRole('button', { name: 'M−', exact: true }).click();
    await expect(page.locator('.status-chip--memory')).toContainText('-7');
    await press('全部清除');
    await openMemory();
    await page.getByRole('button', { name: 'MR', exact: true }).click();
    await expect.poll(async () => page.locator('math-field').first().evaluate((el: any) => el.value)).toContain('-7');
  });

  test('graph page supports the on-screen math keypad and focus', async ({ page }) => {
    await page.goto('/#/graph');
    await page.waitForSelector('math-field');
    const keypad = page.locator('.graph-keypad');
    await expect(keypad).toBeVisible();
    await expect(page.locator('.graph-side .graph-keypad')).toHaveCount(0);
    await expect(keypad.locator('.keypad')).toBeVisible();
    const keypadBefore = await keypad.boundingBox();
    await page.getByRole('button', { name: '添加曲线', exact: true }).click();
    await expect(page.locator('.graph-expr')).toHaveCount(3);
    const keypadAfter = await keypad.boundingBox();
    expect(Math.abs((keypadAfter?.y ?? 0) - (keypadBefore?.y ?? 0))).toBeLessThan(2);
    const lastField = page.locator('.graph-expr math-field').last();
    await lastField.click();
    await page.getByRole('button', { name: '7', exact: true }).click();
    await expect.poll(async () => lastField.evaluate((el: any) => el.value)).toContain('7');
    await page.getByRole('button', { name: '键盘输入', exact: true }).click();
    await expect.poll(async () => page.evaluate(() => document.activeElement?.tagName)).toBe('MATH-FIELD');
  });

  test('graph trace reads every visible curve', async ({ page }) => {
    await page.goto('/#/graph');
    await page.waitForSelector('canvas.graph-canvas');
    await expect(page.locator('.graph-trace')).toHaveCount(0);
    await page.getByRole('button', { name: '追踪', exact: true }).click();
    const canvas = page.locator('canvas.graph-canvas');
    const box = await canvas.boundingBox();
    if (!box) throw new Error('graph canvas is not laid out');
    await page.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.3);
    await expect(page.locator('.graph-trace')).toBeVisible();
    await expect(page.locator('.graph-trace__row')).toHaveCount(2);
    const rows = page.locator('.graph-trace__row');
    await expect(rows.nth(0)).toContainText('y =');
    await expect(rows.nth(1)).toContainText('y =');
    const firstX = await page.locator('.graph-trace__x').innerText();
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
    await expect.poll(async () => page.locator('.graph-trace__x').innerText()).not.toBe(firstX);
    await page.getByRole('button', { name: '追踪', exact: true }).click();
    await expect(page.locator('.graph-trace')).toHaveCount(0);
  });

  test('history drawer includes programmer entries and restores them', async ({ page }) => {
    await page.goto('/#/programmer');
    const press = async (name: string) => { await page.getByRole('button', { name, exact: true }).click(); };
    await press('5');
    await press('加');
    await press('3');
    await press('等于');
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 8' })).toBeVisible();
    await press('全部清除');
    await page.getByRole('button', { name: '历史记录', exact: true }).click();
    await expect(page.locator('.history-toolbar .chip-row [role="tab"]')).toHaveText(['全部', '计算', '程序员', '求解', '云端 AI']);
    await page.getByRole('tab', { name: '程序员', exact: true }).click();
    const item = page.locator('.history-item').first();
    await expect(item).toContainText('5 + 3');
    await expect(item).toContainText('8');
    await item.getByRole('button', { name: '回填', exact: true }).click();
    await expect(page).toHaveURL(/#\/programmer$/);
    await expect(page.getByRole('button', { name: '以 DEC 为输入进制，当前值 8' })).toBeVisible();
  });
  test('mobile shell keeps calc and programmer one-screen and tucks other workspaces into a menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const primary = page.locator('.topbar__nav--primary');
    await expect(primary).toContainText('计算');
    await expect(primary).toContainText('程序员');
    await expect(primary).not.toContainText('求解');
    await expect(page.getByRole('button', { name: '基础', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '科学', exact: true })).toHaveCount(0);
    for (const label of ['2', '加上', '3', '乘以', '4', '等于']) await page.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('.result-panel__value').first()).toContainText('14', { timeout: 8000 });
    const fits = async () => page.evaluate(() => {
      const content = document.querySelector('.workspace-content');
      return !!content && content.scrollHeight <= content.clientHeight + 1;
    });
    const fills = async (selector: string) => page.evaluate((target) => {
      const card = document.querySelector(target);
      return !!card && card.getBoundingClientRect().bottom >= window.innerHeight - 16;
    }, selector);
    const fillsWidth = async (selector: string) => page.evaluate((target) => {
      const card = document.querySelector(target);
      const pageEl = document.querySelector('.page');
      return !!card && !!pageEl && Math.abs(card.getBoundingClientRect().width - pageEl.getBoundingClientRect().width) <= 1;
    }, selector);
    expect(await fits()).toBe(true);
    expect(await fills('.calculator-card')).toBe(true);
    expect(await fillsWidth('.calculator-card')).toBe(true);
    expect(await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('.calculator-card .keypad .key')];
      const labels = buttons.map(button => button.getAttribute('aria-label') ?? button.textContent?.trim() ?? '');
      return labels.indexOf('小数点') === labels.indexOf('0') + 1;
    })).toBe(true);

    await page.getByRole('button', { name: '打开菜单', exact: true }).click();
    const menu = page.getByRole('dialog');
    await expect(menu).toContainText('求解');
    await expect(menu).toContainText('云端 AI');
    await expect(menu).toContainText('历史记录');
    await expect(menu).toContainText('汇总计算、程序员、求解与云端 AI 的记录');
    await menu.getByRole('link', { name: /^求解/ }).click();
    await expect(page).toHaveURL(/#\/solve$/);
    await page.getByRole('button', { name: '打开菜单', exact: true }).click();
    await page.getByRole('dialog').getByRole('link', { name: /^云端 AI/ }).click();
    await expect(page).toHaveURL(/#\/cloud-ai$/);

    for (const size of [{ width: 390, height: 844 }, { width: 360, height: 800 }]) {
      await page.setViewportSize(size);
      await page.goto('/#/calc');
      await page.waitForSelector('math-field');
      await page.getByRole('button', { name: '全部清除', exact: true }).click();
        for (const label of ['2', '加上', '3', '乘以', '4', '等于']) await page.getByRole('button', { name: label, exact: true }).click();
      await expect(page.locator('.result-panel__value').first()).toContainText('14', { timeout: 8000 });
      expect(await fits(), 'calc ' + size.width + 'x' + size.height).toBe(true);
      expect(await fills('.calculator-card'), 'calc fill ' + size.width + 'x' + size.height).toBe(true);
      expect(await fillsWidth('.calculator-card'), 'calc width ' + size.width + 'x' + size.height).toBe(true);
      await page.goto('/#/programmer');
      await expect(page.locator('.prog-keypad-wrap')).toBeVisible();
      expect(await fits(), 'programmer ' + size.width + 'x' + size.height).toBe(true);
      expect(await fills('.programmer-card'), 'programmer fill ' + size.width + 'x' + size.height).toBe(true);
      expect(await fillsWidth('.programmer-card'), 'programmer width ' + size.width + 'x' + size.height).toBe(true);
      await page.getByRole('button', { name: /以 HEX 为输入进制/ }).click();
      expect(await fillsWidth('.programmer-card'), 'programmer HEX width ' + size.width + 'x' + size.height).toBe(true);
    }

    await page.getByRole('button', { name: '打开程序员工具', exact: true }).click();
    const tools = page.getByRole('dialog');
    await expect(tools).toContainText('位视图');
    await expect(tools).toContainText('计算历史');
    await expect(tools).toContainText('运算约定');
    await page.keyboard.press('Escape');
    await expect(page.locator('.programmer-side')).toBeHidden();
  });

  test('copy format menu stays on screen above the keypad', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    for (const label of ['1', '小数点', '5', '加上', '2', '等于']) await page.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('.result-panel__value').first()).toContainText('3.5', { timeout: 8000 });
    await page.getByRole('button', { name: '选择复制格式', exact: true }).click();
    const popover = page.locator('.copy-menu__popover');
    await expect(popover).toBeVisible();
    const box = await popover.boundingBox();
    expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
    await popover.getByRole('menuitem', { name: /纯文本/ }).click();
    await expect(popover).toHaveCount(0);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('3.5');
  });

  test('convert tools provide tax, mortgage, kinship, uppercase and BMI calculators', async ({ page }) => {
    await page.goto('/#/tools');
    await expect(page.locator('.convert-tool')).toHaveCount(18);
    const pick = async (name: string) => {
      await page.getByRole('tab', { name, exact: true }).click();
      const panel = page.locator('.convert-tool-panel');
      await expect(panel).toBeVisible();
      return panel;
    };
    await expect(await pick('大写数字')).toContainText('壹仟贰佰叁拾肆元伍角陆分');
    await expect(await pick('个税计算')).toContainText('1,590.00');
    await expect(await pick('房贷计算')).toContainText('4,774.15');
    await expect(await pick('称呼计算')).toContainText('伯父');
    const bmi = await pick('BMI计算');
    await expect(bmi).toContainText('22.5');
    await expect(bmi).toContainText('正常');
    await page.getByRole('tab', { name: '汇率转换', exact: true }).click();
    await expect(page.locator('#convert-from')).toHaveValue('CNY');
    await expect(page.locator('#convert-to')).toHaveValue('CNY');
    await expect(page.locator('.convert-result__number')).toContainText('1');
    await page.getByRole('tab', { name: '长度转换', exact: true }).click();
    await expect(page.locator('#convert-value')).toHaveValue('1');
    await page.locator('#convert-to').selectOption('cm');
    await expect(page.locator('.convert-result__number')).toContainText('100');
  });

  test('handwriting recognition is removed while notes keep freehand ink', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await expect(page.getByRole('button', { name: '手写输入', exact: true })).toHaveCount(0);
    await page.goto('/#/notes');
    await page.waitForSelector('.note-block--math math-field');
    await page.locator('.note-toolbar').getByRole('button', { name: '墨迹', exact: true }).click();
    const canvas = page.locator('.ink-block canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width * 0.2, box!.y + box!.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width * 0.5, box!.y + box!.height * 0.6, { steps: 8 });
    await page.mouse.up();
    await expect(page.locator('.ink-block').getByRole('button', { name: '撤销笔画', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: '识别为数学块', exact: true })).toHaveCount(0);
    await page.reload();
    await page.waitForSelector('.ink-block canvas');
    await expect(page.locator('.ink-block').getByRole('button', { name: '撤销笔画', exact: true })).toBeEnabled();
  });

  test('old local notes survive the LeCalc storage rename', async ({ page }) => {
    await page.goto('/favicon.svg');
    await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('lecal-storage', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('kv');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction('kv', 'readwrite');
        transaction.objectStore('kv').put(JSON.stringify({
          state: {
            notePages: [{ id: 'legacy-note', title: '旧版 LeCal 笔记', blocks: [], createdAt: 1, updatedAt: 1 }],
            activePageId: 'legacy-note'
          },
          version: 2
        }), 'lecal-state-v1');
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
      db.close();
    });
    await page.goto('/#/notes');
    await expect(page.locator('#note-title')).toHaveValue('旧版 LeCalc 笔记');
    await expect(page.locator('.note-result, .empty-state__title')).toBeVisible();
  });

  test('solver evaluates iterated triple integral notation from the UI', async ({ page }) => {
    await page.goto('/#/solve');
    await page.waitForSelector('math-field');
    const bs = String.fromCharCode(92);
    const latex = bs + 'int_0^1 dx ' + bs + 'int_0^{(1-x)/2} dy ' + bs + 'int_0^{1-x-2y} z' + bs + ',dz';
    await page.locator('.solver-stage math-field').evaluate((el: any, value: string) => {
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, latex);
    await page.getByRole('button', { name: '求解', exact: true }).last().click();
    await expect(page.locator('.solver-result')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.solver-result .result-panel__value')).toContainText('0.020833', { timeout: 10000 });
    await expect(page.locator('.solver-result .math-formula[aria-label="1/48"]').first()).toBeVisible();
  });

  test('settings switch the interface to English and back', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: '设置', exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    const toEnglish = page.waitForEvent('framenavigated');
    await dialog.getByRole('button', { name: 'English', exact: true }).click();
    await toEnglish;
    await page.waitForSelector('math-field');
    await expect(page).toHaveTitle('LeCalc · Math Workbench');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.side-rail').getByRole('link', { name: /Calculate/ }).first()).toBeVisible();
    await expect(page.getByRole('group', { name: 'Operations and constants', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Symbols', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Scientific constants', exact: true })).toBeVisible();
    await expect(page.locator('.keypad-utility').getByRole('button', { name: 'Pi', exact: true })).toBeVisible();
    await expect(page.locator('.keypad-utility').getByRole('button', { name: "Euler's number e", exact: true })).toBeVisible();
    for (const name of ['2', 'Add', '3', 'Multiply by', '4', 'Equals']) await page.getByRole('button', { name, exact: true }).click();
    await expect(page.locator('.result-panel__value').first()).toContainText('14', { timeout: 8000 });
    await page.getByRole('button', { name: 'Scientific constants', exact: true }).click();
    const constantsDialog = page.getByRole('dialog');
    await expect(constantsDialog.locator('.constants-item')).toHaveCount(36);
    await expect(constantsDialog).toContainText('CODATA 2022');
    await constantsDialog.getByLabel('Search scientific constants', { exact: true }).fill('fine-structure');
    await expect(constantsDialog.locator('.constants-item')).toContainText('Fine-structure constant');
    await expect(constantsDialog.locator('.constants-item')).toContainText('Dimensionless');
    await expect(constantsDialog.locator('.constants-item')).toContainText('±');
    await constantsDialog.getByLabel('Search scientific constants', { exact: true }).fill('molar volume');
    await expect(constantsDialog.locator('.constants-item')).toContainText('Molar volume of ideal gas');
    await expect(constantsDialog.locator('.constants-item')).toContainText('Exact value');
    await constantsDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(constantsDialog).toBeHidden();

    await page.goto('/#/stats');
    await expect(page.locator('.page--stats h1')).toHaveText('Statistics');
    await expect(page.getByRole('tab', { name: 'Data & regression', exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Probability distributions', exact: true }).click();
    await expect(page.getByLabel('Distribution type')).toBeVisible();
    await expect(page.locator('.stats-input')).toContainText('Binomial · exactly x');
    await expect(page.locator('.stats-results')).toContainText('Result');

    await page.goto('/#/matrix');
    await expect(page.locator('.page--matrix h1')).toHaveText('Matrices & vectors');
    await expect(page.getByRole('tab', { name: 'Matrix', exact: true })).toBeVisible();
    await expect(page.getByLabel('Matrix operation type')).toBeVisible();
    await page.getByRole('tab', { name: 'Vector', exact: true }).click();
    await expect(page.getByLabel('Vector operation type')).toBeVisible();
    await expect(page.getByRole('button', { name: '2D', exact: true })).toBeVisible();

    await page.goto('/#/table');
    await expect(page.locator('.page--table h1')).toHaveText('Data table');
    await expect(page.getByLabel('Cell content')).toBeVisible();
    await expect(page.locator('.data-cell')).toHaveCount(225);
    await page.locator('.data-cell[data-address="A3"]').click();
    await expect(page.locator('.table-address')).toHaveText('A3');
    await expect(page.getByRole('button', { name: 'Copy cell', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bulk paste', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy used range', exact: true })).toBeVisible();
    await expect(page.locator('.table-toolbar')).toContainText('Result:');
    await expect(page.locator('.table-toolbar')).toContainText('PRODUCT, MEDIAN');
    await expect(page.locator('.table-toolbar')).toContainText('LOG is base 10');
    await page.getByRole('button', { name: 'Bulk paste', exact: true }).click();
    const bulkDialog = page.getByRole('dialog');
    await expect(bulkDialog.getByLabel('Bulk paste text', { exact: true })).toBeVisible();
    await expect(bulkDialog).toContainText('TSV (tabs) and CSV (commas)');
    await bulkDialog.getByLabel('Bulk paste text', { exact: true }).fill('1\t2\n3\t4');
    await expect(bulkDialog).toContainText('TSV (tabs)');
    await expect(bulkDialog).toContainText('Non-empty cells overwritten:');
    await expect(bulkDialog.getByRole('button', { name: 'Paste into table', exact: true })).toBeEnabled();
    await bulkDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(bulkDialog).toBeHidden();

    await page.goto('/#/tools');
    await expect(page.locator('.page--tools h1')).toHaveText('Tools');
    await page.getByRole('button', { name: 'Science & math', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Engineering', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Engineering', exact: true }).click();
    await expect(page.getByLabel('Number to convert')).toBeVisible();
    await expect(page.locator('.science-rows')).toContainText('× 10^3');
    await page.getByRole('button', { name: 'Complex numbers', exact: true }).click();
    await expect(page.locator('.science-rows')).toContainText('3 + 4i');
    await expect(page.locator('.science-rows')).toContainText('Conjugate');
    await expect(page.locator('.science-rows')).toContainText('Reciprocal 1/z');
    await page.getByRole('button', { name: 'Arithmetic', exact: true }).click();
    await page.getByLabel('Complex operation').selectOption('^');
    await expect(page.getByLabel('Exponent n (integer)')).toBeVisible();
    await expect(page.getByLabel('Exponent n (integer)')).toHaveAttribute('placeholder', 'e.g. 2 or -3');
    await expect(page.locator('.linear-card').first()).toContainText('Power (integer exponent)');
    await expect(page.locator('.linear-card').first()).toContainText('polar forms, polar angles and arguments are shown in this mode');

    // 360px English: translated menu hints, no overlapping keypad categories, singular/plural page count.
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await expect(page.locator('.page--calc .science-tab')).toHaveCount(7);
    const tabLayout = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('.page--calc .science-tab')];
      const boxes = tabs.map(tab => tab.getBoundingClientRect());
      return {
        rows: new Set(boxes.map(box => Math.round(box.top))).size,
        overlaps: boxes.some((box, index) => index > 0 && box.left < boxes[index - 1].right - 0.5),
        clipped: tabs.some(tab => tab.scrollWidth > tab.clientWidth + 1)
      };
    });
    expect(tabLayout).toEqual({ rows: 1, overlaps: false, clipped: false });
    await page.getByRole('button', { name: 'Open menu', exact: true }).click();
    const englishMenu = page.getByRole('dialog');
    await expect(englishMenu).toContainText('Data, regression, and probability distributions');
    await expect(englishMenu).toContainText('Matrix operations and 2D/3D vectors');
    await expect(englishMenu).toContainText('Formulas, references, and automatic recalculation');
    await expect(englishMenu).not.toContainText('数据、回归');
    await englishMenu.getByRole('button', { name: /^History/ }).click();
    await expect(page.locator('.modal-count')).toHaveText('1 entry');
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal-count')).toHaveCount(0);
    await page.goto('/#/notes');
    const pageCount = page.locator('.page--notes .page-header__status .status-pill').last();
    await expect(pageCount).toHaveText('1 page');
    await page.getByRole('button', { name: 'New note page', exact: true }).click();
    await expect(pageCount).toHaveText('2 pages');
    await page.setViewportSize({ width: 1280, height: 950 });

    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
    const EnglishDialog = page.getByRole('dialog');
    await EnglishDialog.waitFor();
    await expect(EnglishDialog.getByRole('group', { name: 'Number display format', exact: true })).toBeVisible();
    const toChinese = page.waitForEvent('framenavigated');
    await EnglishDialog.getByRole('button', { name: 'Chinese', exact: true }).click();
    await toChinese;
    await page.waitForSelector('math-field');
    await expect(page).toHaveTitle('LeCalc · 数学工作台');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.locator('.side-rail').getByRole('link', { name: /计算/ }).first()).toBeVisible();
  });

  test('cloud AI ships the DeepSeek preset and only needs an API key', async ({ page }) => {
    await page.goto('/#/cloud-ai');
    await expect(page.getByLabel('服务商预设')).toHaveValue('deepseek');
    await expect(page.getByLabel('接口协议')).toHaveValue('openai');
    await expect(page.getByLabel('接口地址')).toHaveValue('https://api.deepseek.com');
    await expect(page.getByLabel('模型 ID')).toHaveValue('deepseek-flash');
    await expect(page.locator('.ai-model-chip')).toHaveText(['deepseek-flash', 'deepseek-v4-pro']);
    await expect(page.locator('.ai-ready')).toContainText('尚未配置');
    await expect(page.locator('.ai-ready')).toContainText('填写 API Key');
    await expect(page.locator('.ai-settings')).toContainText('deepseek-flash 支持图片输入');

    // Switching away and back restores the preset model instead of leaving it blank.
    await page.getByLabel('服务商预设').selectOption('custom');
    await expect(page.getByLabel('模型 ID')).toHaveValue('');
    await page.getByLabel('服务商预设').selectOption('deepseek');
    await expect(page.getByLabel('接口地址')).toHaveValue('https://api.deepseek.com');
    await expect(page.getByLabel('模型 ID')).toHaveValue('deepseek-flash');

    await page.getByLabel('API Key').fill('sk-test');
    await expect(page.locator('.ai-ready')).toContainText('已配置：DeepSeek · deepseek-flash');
  });

  test('solver provides a three-variable system example and solves it', async ({ page }) => {
    await page.goto('/#/solve');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: /三元方程组/ }).first().click();
    await page.getByRole('button', { name: '求解', exact: true }).last().click();
    await expect(page.locator('.solver-result')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('.error-banner')).toHaveCount(0);
    await expect(page.locator('.solver-result')).toContainText('x');
    await expect(page.locator('.solver-result')).toContainText('y');
    await expect(page.locator('.solver-result')).toContainText('z');
  });

  test('function editor keypad builds, saves and inserts a function call', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.locator('.calc-stage math-field').click();
    await page.getByRole('button', { name: /自定义函数/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const keypad = dialog.locator('.function-editor__keypad');
    await expect(keypad).toBeVisible();
    const key = async (name: string) => { await keypad.getByRole('button', { name, exact: true }).click(); };
    const tab = async (name: string) => { await keypad.getByRole('tab', { name, exact: true }).click(); };
    const utility = keypad.locator('.keypad-utility');
    await expect(utility.getByRole('button', { name: '圆周率', exact: true })).toBeVisible();
    await expect(utility.getByRole('button', { name: '自然常数 e', exact: true })).toBeVisible();

    await key('全部清除');
    await tab('变量');
    await key('变量 g');
    await key('左括号');
    await key('变量 x');
    await key('右括号');
    await key('等于');
    await key('变量 x');
    await tab('幂根');
    await key('平方');
    const draftField = dialog.locator('.function-editor math-field');
    await expect.poll(async () => draftField.evaluate((el: any) => el.value)).toContain('x^2');
    await expect.poll(async () => draftField.evaluate((el: any) => el.value)).toContain('=');
    await expect(dialog.locator('.function-editor__preview .math-formula')).toBeVisible();

    await dialog.getByRole('button', { name: /保存函数/ }).click();
    await expect(dialog.locator('.function-list')).toContainText('g');
    await dialog.getByRole('button', { name: '插入函数 g 的调用', exact: true }).click();
    await expect(dialog).toBeHidden();
    const calcField = page.locator('.calc-stage math-field');
    await expect.poll(async () => calcField.evaluate((el: any) => el.value)).toContain('g\\left(');
    await page.keyboard.type('3');
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('9', { timeout: 8000 });
  });

  test('numeric constants sit with arithmetic keys and other symbols use the Symbols tab', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const utility = page.locator('.keypad-utility');
    const grid = page.locator('.science-grid');
    const field = page.locator('.calc-stage math-field');
    await expect(page.locator('.science-constants')).toHaveCount(0);
    for (const name of ['圆周率', '自然常数 e']) {
      await expect(utility.getByRole('button', { name, exact: true })).toBeVisible();
    }
    for (const name of ['虚数单位 i', '无穷', '度']) {
      await expect(utility.getByRole('button', { name, exact: true })).toHaveCount(0);
    }

    await utility.getByRole('button', { name: '圆周率', exact: true }).click();
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('3.14159', { timeout: 8000 });
    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    await utility.getByRole('button', { name: '自然常数 e', exact: true }).click();
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('2.71828', { timeout: 8000 });

    await page.getByRole('tab', { name: '符号', exact: true }).click();
    for (const name of ['虚数单位 i', '无穷', '度']) {
      await expect(grid.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(grid.getByRole('button', { name: '自然常数 e', exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    await grid.getByRole('button', { name: '虚数单位 i', exact: true }).click();
    await expect.poll(async () => field.evaluate((el: any) => el.value)).toContain('i');
    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    await grid.getByRole('button', { name: '无穷', exact: true }).click();
    await expect.poll(async () => field.evaluate((el: any) => el.value)).toContain('\\infty');
    await page.getByRole('button', { name: '全部清除', exact: true }).click();
    await grid.getByRole('button', { name: '度', exact: true }).click();
    await expect.poll(async () => field.evaluate((el: any) => el.value)).toContain('^{\\circ}');
  });

  test('solver builds a multi-row system with the add-row button and shortcut', async ({ page }) => {
    await page.goto('/#/solve');
    await page.waitForSelector('math-field');
    const field = page.locator('.solver-stage math-field');
    const addRowKeys = process.platform === 'darwin' ? 'Meta+Enter' : 'Control+Enter';
    await field.click();
    await page.waitForTimeout(250);
    const emptyValue = await field.evaluate((el: any) => el.value);
    await page.getByRole('button', { name: '添加方程行', exact: true }).click();
    await expect(page.locator('.toast')).toContainText('先把光标放到 cases 方程组的一行内');
    expect(await field.evaluate((el: any) => el.value)).toBe(emptyValue);
    await page.getByRole('button', { name: '插入方程组模板', exact: true }).click();
    await expect.poll(async () => field.evaluate((el: any) => el.value)).toContain('\\begin{cases}');
    expect(await field.evaluate((el: any) => el.value)).toContain('\\\\');
    await page.keyboard.type('x+y=1');
    await page.keyboard.press('Tab');
    await page.keyboard.type('x-y=3');
    await page.getByRole('button', { name: '添加方程行', exact: true }).click();
    await expect.poll(async () => field.evaluate((el: any) => el.value)).toContain('x-y=3\\\\ ');
    await page.keyboard.type('x+z=2');
    await page.keyboard.press(addRowKeys);
    await page.keyboard.type('w=5');
    const fourRows = await field.evaluate((el: any) => el.value);
    expect(fourRows).toContain('x+z=2');
    expect(fourRows).toContain('w=5');
    await page.getByRole('button', { name: '添加方程行', exact: true }).click();
    expect(await field.evaluate((el: any) => el.value)).toMatch(/w=5\\\\ \\placeholder\{\}\s*\\end\{cases\}/);
    await page.getByRole('button', { name: '求解', exact: true }).last().click();
    await expect(page.locator('.solver-result')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('.error-banner')).toHaveCount(0);
    await expect(page.locator('.solver-result')).toContainText('x');
    await expect(page.locator('.solver-result')).toContainText('y');
    await expect(page.locator('.solver-result')).toContainText('z');
    await expect(page.locator('.solver-result')).toContainText('w');
  });

  test('function table lists f and g values for a chosen range', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const setField = async (selector: string, latex: string) => {
      await page.locator(selector).first().evaluate((el: any, value: string) => {
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, latex);
    };
    await page.getByRole('button', { name: /自定义函数/ }).click();
    await setField('.function-editor math-field', 'f\\left(x\\right)=x^{2}');
    await page.getByRole('button', { name: /保存函数/ }).click();
    await setField('.function-editor math-field', 'g\\left(x\\right)=2x');
    await page.getByRole('button', { name: /保存函数/ }).click();
    await page.keyboard.press('Escape');

    await page.goto('/#/graph');
    await page.waitForSelector('.graph-canvas');
    await page.locator('.graph-toolbar').getByRole('button', { name: '函数表格', exact: true }).click();
    await expect(page.locator('#function-table-title')).toBeVisible();
    const table = page.locator('.function-table');
    await expect(table.locator('select').nth(0)).toHaveValue('f');
    await expect(table.locator('select').nth(1)).toHaveValue('g');
    await table.getByLabel('起始 x', { exact: true }).fill('-1');
    await table.getByLabel('结束 x', { exact: true }).fill('1');
    await table.getByLabel('步长', { exact: true }).fill('0.5');
    const rows = table.locator('.function-table__table tbody tr');
    await expect(rows).toHaveCount(5, { timeout: 20000 });
    const rowText = async (index: number) => (await rows.nth(index).innerText()).trim().split(/\s+/);
    expect(await rowText(0)).toEqual(['-1', '1', '-2']);
    expect(await rowText(1)).toEqual(['-0.5', '0.25', '-1']);
    expect(await rowText(2)).toEqual(['0', '0', '0']);
    expect(await rowText(3)).toEqual(['0.5', '0.25', '1']);
    expect(await rowText(4)).toEqual(['1', '1', '2']);
    await expect(table.locator('.function-table__table thead')).toContainText('f(x)');
    await expect(table.locator('.function-table__table thead')).toContainText('g(x)');
    await table.getByRole('button', { name: '返回坐标图', exact: true }).click();
    await expect(page.locator('.graph-canvas')).toBeVisible();
  });

  test('empty function table can open the function editor and pick up a new definition', async ({ page }) => {
    await page.goto('/#/graph');
    await page.waitForSelector('.graph-canvas');
    await page.locator('.graph-toolbar').getByRole('button', { name: '函数表格', exact: true }).click();
    const table = page.locator('.function-table');
    await expect(table.locator('.function-table__empty')).toBeVisible();
    await table.locator('.function-table__empty').getByRole('button', { name: '定义函数', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.locator('.function-editor math-field').evaluate((el: any) => {
      el.value = 'f\\left(x\\right)=x^{2}';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await dialog.getByRole('button', { name: /保存函数/ }).click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(table.locator('select').nth(0)).toHaveValue('f');
    await expect(table.getByLabel('函数 2', { exact: true })).toHaveValue('');
    await expect(table.locator('.function-table__table tbody tr')).toHaveCount(9, { timeout: 20000 });
    await expect(table.locator('.function-table__table thead')).toContainText('f(x)');
  });

  test('ratio tool finds X in both proportion layouts', async ({ page }) => {
    await page.goto('/#/solve');
    await page.waitForSelector('math-field');
    const ratio = page.locator('.ratio-tool');
    await expect(ratio).toBeVisible();
    const inputs = ratio.locator('input');
    await inputs.nth(0).fill('3');
    await inputs.nth(1).fill('8');
    await inputs.nth(2).fill('12');
    await expect(ratio.locator('.ratio-tool__result')).toContainText('4.5');
    await ratio.getByRole('button', { name: 'A:B = C:X', exact: true }).click();
    await inputs.nth(0).fill('1');
    await inputs.nth(1).fill('2');
    await inputs.nth(2).fill('10');
    await expect(ratio.locator('.ratio-tool__result')).toContainText('20');
  });


  test('data table selection copies and clears a rectangular range', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/#/table');
    const cell = (address: string) => page.locator('.data-cell[data-address="' + address + '"]');
    await cell('A1').click();
    await cell('B2').click({ modifiers: ['Shift'] });
    await expect(page.locator('.table-toolbar')).toContainText('选区：A1–B2');
    await page.getByRole('button', { name: '复制选区', exact: true }).click();
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(copied).toBe('10\t3\n20\t=A1*B1');
    await page.getByRole('button', { name: '清空选区', exact: true }).click();
    await expect(cell('A1')).toHaveText('');
    await expect(cell('B2')).toHaveText('');
  });

  test('data table undo and redo restore edits and bulk paste', async ({ page }) => {
    await page.goto('/#/table');
    const cell = (address: string) => page.locator('.data-cell[data-address="' + address + '"]');
    await cell('A1').click();
    await page.getByLabel('单元格内容').fill('77');
    await expect(cell('A1')).toHaveText('77');
    await page.getByRole('button', { name: '撤销', exact: true }).click();
    await expect(cell('A1')).toHaveText('10');
    await page.getByRole('button', { name: '重做', exact: true }).click();
    await expect(cell('A1')).toHaveText('77');
    await cell('B2').click();
    await page.getByRole('button', { name: '批量粘贴', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('批量粘贴文本', { exact: true }).fill('1\t2');
    await dialog.getByRole('button', { name: '粘贴到表格', exact: true }).click();
    await expect(cell('B2')).toHaveText('1');
    await page.getByRole('button', { name: '撤销', exact: true }).click();
    await expect(cell('B2')).toHaveText('231');
  });

  test('data table imports CSV files and exports the used range as CSV', async ({ page }) => {
    await page.goto('/#/table');
    const cell = (address: string) => page.locator('.data-cell[data-address="' + address + '"]');
    await page.getByRole('button', { name: '批量粘贴', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('选择 CSV 或 TSV 文件', { exact: true }).setInputFiles({ name: 'data.csv', mimeType: 'text/csv', buffer: Buffer.from('5,6\n7,8') });
    await expect(dialog.getByLabel('批量粘贴文本', { exact: true })).toHaveValue('5,6\n7,8');
    await expect(dialog).toContainText('CSV（逗号）');
    await dialog.getByRole('button', { name: '粘贴到表格', exact: true }).click();
    await expect(cell('A1')).toHaveText('5');
    await expect(cell('B1')).toHaveText('6');
    await expect(cell('A2')).toHaveText('7');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: '导出 CSV', exact: true }).click()
    ]);
    const filePath = await download.path();
    const content = filePath ? fs.readFileSync(filePath, 'utf8') : '';
    expect(content.charCodeAt(0)).toBe(0xFEFF);
    expect(content).toContain('5,6');
    expect(content).toContain('7,8');
    expect(download.suggestedFilename()).toBe('lecalc-table.csv');
  });

  test('data table expands rows and columns and evaluates formulas in the new area', async ({ page }) => {
    await page.goto('/#/table');
    await page.getByRole('button', { name: '添加 10 行', exact: true }).click();
    await page.getByRole('button', { name: '添加 1 列', exact: true }).click();
    const cell = (address: string) => page.locator('.data-cell[data-address="' + address + '"]');
    await cell('F1').click();
    await page.getByLabel('单元格内容').fill('=A1+1');
    await expect(cell('F1')).toHaveText('11');
    await cell('A55').click();
    await page.getByLabel('单元格内容').fill('5');
    await page.reload();
    await expect(page.locator('.data-cell')).toHaveCount(55 * 6);
    await expect(page.locator('.data-cell[data-address="A55"]')).toHaveText('5');
    await expect(page.locator('.data-cell[data-address="F1"]')).toHaveText('11');
  });

  test('main calculator evaluates i^i and complex transcendent functions', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: '粘贴 LaTeX' }).click();
    await page.locator('.latex-paste-input').fill('$i^{i}$');
    await page.getByRole('button', { name: /插入公式/ }).click();
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('0.207879', { timeout: 8000 });
  });

  test('exact complex results and upright variables use standard math notation', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.getByRole('button', { name: '粘贴 LaTeX' }).click();
    await page.locator('.latex-paste-input').fill('$(-3i+1)(2i-3)$');
    await page.getByRole('button', { name: /插入公式/ }).click();
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value .math-formula')).toHaveAttribute('aria-label', /11i/, { timeout: 8000 });
    await expect(page.locator('.result-panel__value .katex-error')).toHaveCount(0);
    await expect(page.locator('.result-panel__value')).not.toContainText('imaginaryI');

    await page.goto('/#/solve');
    await page.waitForSelector('math-field');
    const system = '\\begin{cases}\\mathrm{x}+\\mathrm{y}+\\mathrm{z}=3\\\\\\mathrm{x}^{2}+\\mathrm{y}^{2}+\\mathrm{z}^{2}=5\\\\\\mathrm{x}^{3}+\\mathrm{y}^{3}+\\mathrm{z}^{3}=9\\end{cases}';
    await page.locator('.solver-stage math-field').evaluate((el: any, value: string) => { el.value = value; }, system);
    await page.getByRole('button', { name: '求解', exact: true }).last().click();
    await expect(page.locator('.solver-result')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('.variable-picker button')).toHaveText(['x', 'y', 'z']);
    await expect(page.locator('.solver-result')).not.toContainText('upright');
    await expect(page.locator('.solver-result .katex-error')).toHaveCount(0);
  });

  test('number notation setting switches numeric displays without changing raw results', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    for (const digit of ['1', '2', '3', '4', '5']) await page.getByRole('button', { name: digit, exact: true }).click();
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('12345', { timeout: 8000 });
    await page.getByRole('button', { name: '设置', exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    const notationGroup = dialog.getByRole('group', { name: '数值显示格式', exact: true });
    await notationGroup.getByRole('button', { name: '工程', exact: true }).click();
    await dialog.getByRole('button', { name: '完成', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('.result-panel__value')).toContainText('12.345×10³', { timeout: 8000 });
    await page.goto('/#/table');
    await page.locator('.data-cell[data-address="A1"]').click();
    await page.getByLabel('单元格内容').fill('12345');
    await expect(page.locator('.data-cell[data-address="A1"]')).toHaveText('12.345×10³');
    await page.getByRole('button', { name: '设置', exact: true }).first().click();
    const secondDialog = page.getByRole('dialog');
    await secondDialog.getByRole('group', { name: '数值显示格式', exact: true }).getByRole('button', { name: '科学', exact: true }).click();
    await secondDialog.getByRole('button', { name: '完成', exact: true }).click();
    await expect(page.locator('.data-cell[data-address="A1"]')).toHaveText('1.2345×10⁴');
    await page.reload();
    await expect(page.locator('.data-cell[data-address="A1"]')).toHaveText('1.2345×10⁴', { timeout: 10000 });
  });

  test('scientific constants library searches and inserts an SI value', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const field = page.locator('.calc-stage math-field');
    await field.click();
    await page.waitForTimeout(250);
    await page.getByRole('button', { name: '科学常数库', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: '科学常数库', exact: true })).toBeVisible();
    await dialog.getByLabel('搜索科学常数', { exact: true }).fill('光速');
    await expect(dialog.locator('.constants-item')).toHaveCount(1);
    await expect(dialog.locator('.constants-item')).toContainText('真空光速');
    await expect(dialog.locator('.constants-item')).toContainText('精确值');
    await dialog.locator('.constants-item').click();
    await expect(dialog).toBeHidden();
    await expect.poll(async () => field.evaluate((el: any) => el.value)).toContain('299792458');
    await page.getByRole('button', { name: '科学常数库', exact: true }).click();
    const expanded = page.getByRole('dialog');
    await expect(expanded.locator('.constants-item')).toHaveCount(36);
    await expect(expanded).toContainText('CODATA 2022');
    await expanded.getByLabel('搜索科学常数', { exact: true }).fill('精细结构');
    await expect(expanded.locator('.constants-item')).toHaveCount(1);
    await expect(expanded.locator('.constants-item')).toContainText('精细结构常数');
    await expect(expanded.locator('.constants-item')).toContainText('无量纲');
    await expect(expanded.locator('.constants-item')).toContainText('±');
    await expanded.locator('.constants-item').click();
    await expect(expanded).toBeHidden();
    await expect.poll(async () => field.evaluate((el: any) => el.value)).toContain('7.2973525643');
  });

  test('statistics workspace computes descriptive stats and regressions from pasted data', async ({ page }) => {
    await page.goto('/#/stats');
    await expect(page.locator('.page--stats')).toBeVisible();
    await expect(page.locator('.page--stats h1')).toHaveText('统计');
    const results = page.locator('.stats-results');
    const table = results.locator('.stats-table');
    await expect(table.locator('tbody tr', { hasText: '平均数' })).toContainText('3');
    await expect(table.locator('tbody tr', { hasText: '中位数' })).toContainText('3');
    await expect(results.locator('.stats-summary')).toContainText('权重和 5');

    await page.getByRole('button', { name: '双变量', exact: true }).click();
    const data = page.getByLabel('统计数据');
    await data.fill('1 2\n2 4\n3 6\n4 8\n5 10');
    await expect(page.locator('.stats-regression')).toBeVisible();
    await expect(page.locator('.stats-coefficients')).toContainText('a = 2');
    await expect(page.locator('.stats-coefficients')).toContainText('b = 0');
    await expect(page.locator('.stats-coefficients')).toContainText('决定系数 R² = 1');
    await expect(page.locator('.stats-regression__equation .math-formula')).toBeVisible();
    await page.getByLabel('回归模型').selectOption('quadratic');
    await expect(page.locator('.stats-coefficients')).toContainText('c = 0');
    await expect(page.locator('.stats-coefficients')).toContainText('a = 0');

    await data.fill('1 2\n3');
    await expect(page.locator('.stats-input .panel-error')).toContainText('行号：2');

    await page.getByRole('button', { name: '单变量', exact: true }).click();
    await page.getByLabel('带频数').check();
    await data.fill('1 2\n2 2');
    await expect(results.locator('.stats-summary')).toContainText('权重和 4');
    await expect(results.locator('.stats-table tbody tr', { hasText: '平均数' })).toContainText('1.5');

    await page.getByRole('tab', { name: '概率分布' }).click();
    await page.getByRole('tab', { name: '数据与回归' }).click();
    await expect(data).toHaveValue('1 2\n2 2');
  });

  test('statistics workspace evaluates binomial, normal and Poisson distributions', async ({ page }) => {
    await page.goto('/#/stats');
    await page.getByRole('tab', { name: '概率分布' }).click();
    const result = page.locator('.stats-results');
    await expect(result.locator('.stats-table')).toContainText('f(1.96)');
    await expect(result.locator('.stats-table')).toContainText('0.05844094433');

    await page.getByLabel('分布类型').selectOption('binomial-pmf');
    await page.getByLabel('x 值').fill('2');
    await page.getByLabel('试验次数 N').fill('5');
    await page.getByLabel('成功概率 p').fill('0.5');
    await expect(result.locator('.stats-table')).toContainText('P(X = 2)');
    await expect(result.locator('.stats-table')).toContainText('0.3125');
    await page.getByLabel('x 值').fill('6');
    await expect(result.locator('.panel-error')).toContainText('0 到 N 之间');

    await page.getByLabel('分布类型').selectOption('normal-inv');
    await page.getByLabel('左侧概率 p').fill('0.975');
    await expect(result.locator('.stats-table')).toContainText('1.959963985');

    await page.getByLabel('分布类型').selectOption('normal-cdf');
    await page.getByLabel('下限').fill('-1.96');
    await page.getByLabel('上限').fill('1.96');
    await expect(result.locator('.stats-table')).toContainText('0.9500042097');

    await page.getByLabel('分布类型').selectOption('poisson-cdf');
    await page.getByLabel('x 值').fill('1');
    await page.getByLabel('平均发生次数 λ').fill('2');
    await expect(result.locator('.stats-table')).toContainText('0.4060058497');

    await page.reload();
    await expect(page.locator('.page--stats')).toBeVisible();
    await expect(page.getByLabel('分布类型')).toHaveValue('poisson-cdf', { timeout: 10000 });
    await expect(page.getByLabel('x 值')).toHaveValue('1');
    await expect(page.getByRole('tab', { name: '概率分布' })).toHaveAttribute('aria-selected', 'true');
  });

  test('matrix workspace multiplies, inverts and evaluates matrices', async ({ page }) => {
    await page.goto('/#/matrix');
    await expect(page.locator('.page--matrix')).toBeVisible();
    await expect(page.locator('.page--matrix h1')).toHaveText('矩阵与向量');
    const resultCard = page.locator('.linear-card').nth(1);
    await expect(resultCard.locator('.linear-result .math-formula')).toBeVisible();
    await expect(resultCard.locator('.linear-result')).toContainText('19');
    await expect(resultCard.locator('.linear-result')).toContainText('50');

    await page.getByLabel('矩阵运算类型').selectOption('determinant');
    await expect(resultCard.locator('.linear-result--scalar')).toHaveText('-2');
    await page.getByLabel('矩阵运算类型').selectOption('inverse');
    await expect(resultCard.locator('.linear-result')).toContainText('-2');
    await expect(resultCard.locator('.linear-result')).toContainText('1.5');
    await page.getByLabel('矩阵运算类型').selectOption('add');
    await expect(resultCard.locator('.linear-result')).toContainText('6');
    await expect(resultCard.locator('.linear-result')).toContainText('12');
    await page.getByLabel('矩阵运算类型').selectOption('scalar');
    await page.getByLabel('标量 k').fill('3');
    await expect(resultCard.locator('.linear-result')).toContainText('12');

    await page.getByLabel('矩阵运算类型').selectOption('identity');
    await page.getByLabel('阶数 n', { exact: true }).fill('5');
    await expect(resultCard.locator('.panel-error')).toContainText('1 到 4');
    await page.getByLabel('阶数 n', { exact: true }).fill('3');
    await expect(resultCard.locator('.linear-result .math-formula')).toBeVisible();

    await page.getByLabel('矩阵运算类型').selectOption('multiply');
    await page.getByLabel('矩阵 A').fill('1 2\n3');
    await expect(page.locator('.linear-card').first().locator('.panel-error').first()).toContainText('行号：2');
    await page.getByRole('button', { name: '填入示例', exact: true }).click();
    await expect(resultCard.locator('.linear-result .math-formula')).toBeVisible();
    await page.getByRole('tab', { name: '向量', exact: true }).click();
    await page.getByRole('tab', { name: '矩阵', exact: true }).click();
    await expect(page.getByLabel('矩阵 A')).toHaveValue('1 2\n3 4');
  });

  test('vector workspace computes dot, cross, magnitude and angle', async ({ page }) => {
    await page.goto('/#/matrix');
    await page.getByRole('tab', { name: '向量', exact: true }).click();
    const resultCard = page.locator('.linear-card').nth(1);
    await expect(resultCard.locator('.linear-result--scalar')).toHaveText('12');

    await page.getByLabel('向量运算类型').selectOption('cross');
    await expect(resultCard.locator('.linear-result .math-formula')).toBeVisible();
    await expect(resultCard.locator('.linear-result')).toContainText('27');
    await expect(resultCard.locator('.linear-result')).toContainText('-13');

    await page.getByLabel('向量运算类型').selectOption('magnitude');
    await page.getByLabel('向量 A').fill('3, 4, 0');
    await expect(resultCard.locator('.linear-result--scalar')).toHaveText('5');

    await page.getByLabel('向量运算类型').selectOption('angle');
    await page.getByLabel('向量 A').fill('1, 0, 0');
    await page.getByLabel('向量 B').fill('0, 1, 0');
    await expect(resultCard.locator('.linear-result--scalar')).toHaveText('1.570796327 rad');
    await page.getByRole('button', { name: '设置', exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('group', { name: '三角单位' }).getByRole('button', { name: 'DEG', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(resultCard.locator('.linear-result--scalar')).toHaveText('90°');

    await page.getByRole('button', { name: '2D', exact: true }).click();
    await page.getByLabel('向量运算类型').selectOption('cross');
    await page.getByRole('button', { name: '填入示例', exact: true }).click();
    await expect(resultCard.locator('.panel-error')).toContainText('叉积只对 3 维向量有定义。');
    await page.getByLabel('向量运算类型').selectOption('magnitude');
    await expect(resultCard.locator('.linear-result--scalar')).toHaveText('5');

    await page.reload();
    await expect(page.locator('.page--matrix')).toBeVisible();
    await expect(page.getByRole('tab', { name: '向量', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 10000 });
    await expect(page.getByRole('button', { name: '2D', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.linear-card').nth(1).locator('.linear-result--scalar')).toHaveText('5');
  });

  test('data table evaluates formulas, detects cycles and adjusts references on paste', async ({ page }) => {
    await page.goto('/#/table');
    await expect(page.locator('.page--table')).toBeVisible();
    await expect(page.locator('.page--table h1')).toHaveText('数据表格');
    await expect(page.locator('.data-cell')).toHaveCount(225);
    const cell = (address: string) => page.locator('.data-cell[data-address="' + address + '"]');
    await expect(cell('A1')).toHaveText('10');
    await expect(cell('A3')).toHaveText('30');
    await expect(cell('B3')).toHaveText('13');
    await expect(cell('C1')).toHaveText('63');

    await cell('A3').click();
    await expect(page.getByLabel('单元格内容')).toHaveValue('=A1+A2');
    await expect(page.locator('.table-address')).toHaveText('A3');

    await cell('A1').click();
    await page.getByLabel('单元格内容').fill('15');
    await expect(cell('A3')).toHaveText('35');
    await expect(cell('B2')).toHaveText('45');
    await expect(cell('B3')).toHaveText('18');
    await expect(cell('C1')).toHaveText('83');

    await cell('B2').click();
    await page.getByRole('button', { name: '复制单元格', exact: true }).click();
    await expect(page.locator('.table-toolbar')).toContainText('剪贴板：B2');
    await cell('C2').click();
    await page.getByRole('button', { name: '粘贴', exact: true }).click();
    await expect(page.getByLabel('单元格内容')).toHaveValue('=B1*C1');
    await expect(cell('C2')).toHaveText('249');

    await cell('D1').click();
    await page.getByLabel('单元格内容').fill('=D2');
    await cell('D2').click();
    await page.getByLabel('单元格内容').fill('=D1');
    await expect(cell('D1')).toHaveText('错误');
    await expect(cell('D2')).toHaveText('错误');
    await cell('D1').click();
    await expect(page.locator('.table-toolbar .panel-error')).toContainText('循环引用。');
    await cell('D2').click();
    await page.getByLabel('单元格内容').fill('5');
    await expect(cell('D1')).toHaveText('5');

    await cell('E1').click();
    await page.getByLabel('单元格内容').fill('=1/0');
    await expect(cell('E1')).toHaveText('错误');
    await expect(page.locator('.table-toolbar .panel-error')).toContainText('不能除以零。');

    await cell('A1').click();
    await page.getByLabel('单元格内容').fill('21');
    await expect(cell('A1')).toHaveText('21');
    await page.reload();
    await expect(page.locator('.page--table')).toBeVisible();
    await expect(cell('A1')).toHaveText('21', { timeout: 10000 });
    await expect(page.getByLabel('单元格内容')).toHaveValue('21');
    await expect(cell('C1')).toHaveText('107');
    await expect(cell('C2')).toHaveText('321');
  });


  test('data table bulk pastes TSV/CSV, truncates and copies the used range', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/#/table');
    await expect(page.locator('.page--table')).toBeVisible();
    const cell = (address: string) => page.locator('.data-cell[data-address="' + address + '"]');
    await page.getByRole('button', { name: '清空表格', exact: true }).click();
    await expect(cell('A1')).toHaveText('');
    await cell('B2').click();
    await page.getByRole('button', { name: '批量粘贴', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: '粘贴到表格', exact: true })).toBeDisabled();
    const textarea = dialog.getByLabel('批量粘贴文本', { exact: true });
    await textarea.fill('2\t=A1+1\n3\t4');
    await expect(dialog).toContainText('TSV（制表符）');
    await expect(dialog).toContainText(/将粘贴：\s*2\s*行 ×\s*2\s*列/);
    await expect(dialog).toContainText(/覆盖非空单元格：\s*0/);
    await expect(dialog).toContainText(/截断丢弃单元格：\s*0/);
    await dialog.getByRole('button', { name: '粘贴到表格', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(cell('B2')).toHaveText('2');
    await expect(cell('C2')).toHaveText('3');
    await expect(cell('B3')).toHaveText('3');
    await expect(cell('C3')).toHaveText('4');
    await cell('C2').click();
    await expect(page.getByLabel('单元格内容')).toHaveValue('=B2+1');
    await expect(page.locator('.table-notice')).toContainText('已粘贴所选区域。');

    await page.getByRole('button', { name: '复制已用区域', exact: true }).click();
    await expect(page.locator('.table-notice')).toContainText('已复制已用区域为 TSV。');
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(copied).toBe('2\t=B2+1\n3\t4');

    await cell('B2').click();
    await page.getByRole('button', { name: '批量粘贴', exact: true }).click();
    const csvDialog = page.getByRole('dialog');
    await csvDialog.getByLabel('批量粘贴文本', { exact: true }).fill('"5","6"\n7,8');
    await expect(csvDialog).toContainText('CSV（逗号）');
    await expect(csvDialog).toContainText(/将粘贴：\s*2\s*行 ×\s*2\s*列/);
    await expect(csvDialog).toContainText(/覆盖非空单元格：\s*4/);
    await csvDialog.getByRole('button', { name: '取消', exact: true }).click();
    await expect(csvDialog).toBeHidden();
    await expect(cell('C2')).toHaveText('3');

    await page.getByRole('button', { name: '批量粘贴', exact: true }).click();
    const invalidDialog = page.getByRole('dialog');
    await invalidDialog.getByLabel('批量粘贴文本', { exact: true }).fill('1\t"broken');
    await expect(invalidDialog.locator('.panel-error')).toContainText('文本中的引号格式不正确。');
    await expect(invalidDialog.getByRole('button', { name: '粘贴到表格', exact: true })).toBeDisabled();
    await invalidDialog.getByRole('button', { name: '取消', exact: true }).click();
    await expect(invalidDialog).toBeHidden();

    await cell('E45').click();
    await page.getByRole('button', { name: '批量粘贴', exact: true }).click();
    const truncatedDialog = page.getByRole('dialog');
    await truncatedDialog.getByLabel('批量粘贴文本', { exact: true }).fill('7\t8\n9\t10');
    await expect(truncatedDialog).toContainText(/粘贴区域：\s*E45/);
    await expect(truncatedDialog).toContainText(/截断丢弃单元格：\s*3/);
    await expect(truncatedDialog).toContainText(/截断（行\/列）：\s*1 \/ 1/);
    await truncatedDialog.getByRole('button', { name: '粘贴到表格', exact: true }).click();
    await expect(truncatedDialog).toBeHidden();
    await expect(cell('E45')).toHaveText('7');
    await expect(cell('C2')).toHaveText('3');
  });

  test('science tools convert DMS, polar coordinates, recurring decimals and numbers', async ({ page }) => {
    await page.goto('/#/tools');
    await expect(page.locator('.page--tools')).toBeVisible();
    await expect(page.locator('.page--tools h1')).toHaveText('工具');
    await page.getByRole('button', { name: '科学与数学', exact: true }).click();
    const rows = page.locator('.science-rows');
    await expect(rows).toContainText('12°30′00″');
    await expect(rows).toContainText('十进制度');

    await page.getByRole('button', { name: '度分秒 → 十进制度', exact: true }).click();
    await page.getByLabel('度分秒', { exact: true }).fill('12°34′56″');
    await expect(rows).toContainText('12.5822222222');

    await page.getByRole('button', { name: '极坐标', exact: true }).click();
    await expect(rows).toContainText('1.414213562');
    await page.getByRole('button', { name: '直角坐标 → 极坐标', exact: true }).click();
    await page.getByRole('button', { name: '填入示例', exact: true }).click();
    await expect(rows).toContainText('极径 r');
    await expect(rows).toContainText('0.7853981634 rad');
    await page.getByRole('button', { name: '设置', exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('group', { name: '三角单位' }).getByRole('button', { name: 'DEG', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(rows).toContainText('45°');

    await page.getByRole('button', { name: '循环小数', exact: true }).click();
    await expect(rows).toContainText('1/6');
    await page.getByRole('button', { name: '分数 → 小数', exact: true }).click();
    await page.getByRole('button', { name: '填入示例', exact: true }).click();
    await expect(rows).toContainText('0.1(6)');
    await page.getByLabel('分数', { exact: true }).fill('22/7');
    await expect(rows).toContainText('3.(142857)');

    await page.getByRole('button', { name: '质因数分解', exact: true }).click();
    await expect(rows).toContainText('360 = 2^3 × 3^2 × 5');
    await page.getByLabel('待分解的整数').fill('97');
    await expect(rows).toContainText('97 = 97');

    await page.getByRole('button', { name: '工程记数', exact: true }).click();
    await expect(rows).toContainText('12.345 × 10^3');
    await page.getByLabel('待转换的数字').fill('999.99999999');
    await expect(rows).toContainText('1 × 10^3');

    await page.getByRole('button', { name: '余数', exact: true }).click();
    await expect(rows).toContainText('商（向零截断）');
    await expect(rows).toContainText('余数');
    await expect(rows).toContainText('2');
    await page.getByLabel('被除数 a').fill('-7');
    await page.getByLabel('除数 b').fill('3');
    await expect(rows).toContainText('-1');

    await page.getByRole('button', { name: '工程记数', exact: true }).click();
    await page.getByLabel('待转换的数字').fill('0.00456');
    await expect(page.locator('.science-rows')).toContainText('4.56 × 10^-3');
    await page.reload();
    await expect(page.locator('.page--tools')).toBeVisible();
    await expect(page.locator('.science-rows')).toContainText('4.56 × 10^-3', { timeout: 10000 });
    await expect(page.getByRole('button', { name: '工程记数', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('science tools compute complex numbers in rectangular, polar and arithmetic modes', async ({ page }) => {
    await page.goto('/#/tools');
    await page.getByRole('button', { name: '科学与数学', exact: true }).click();
    await page.getByRole('button', { name: '复数', exact: true }).click();
    const rows = page.locator('.science-rows');
    await expect(rows).toContainText('3 + 4i');
    await expect(rows).toContainText('0.927295218 rad');
    await expect(rows).toContainText('5 ∠ 0.927295218 rad');
    await expect(rows).toContainText('3 - 4i');
    await expect(rows).toContainText('0.12 - 0.16i');
    await page.getByLabel('实部 a').fill('1');
    await page.getByLabel('虚部 b').fill('-1');
    await expect(rows).toContainText('1 - i');
    await expect(rows).toContainText('1.414213562');
    await page.getByRole('button', { name: '极坐标形式', exact: true }).click();
    await page.getByRole('button', { name: '填入示例', exact: true }).click();
    await expect(rows).toContainText('3 + 4i');
    await page.getByRole('button', { name: '四则运算', exact: true }).click();
    await expect(rows).toContainText('11 - 2i');
    await page.getByLabel('复数运算').selectOption('^');
    await expect(page.getByLabel('指数 n（整数）')).toBeVisible();
    await page.getByLabel('指数 n（整数）').fill('2');
    await expect(rows).toContainText('-7 + 24i');
    await expect(rows).toContainText('-7 - 24i');
    await page.getByLabel('指数 n（整数）').fill('0.5');
    await expect(page.locator('.linear-card .panel-error')).toContainText('幂指数需要是整数');
    await page.getByLabel('复数运算').selectOption('/');
    await page.getByLabel('复数 B').fill('0');
    await expect(page.locator('.linear-card .panel-error')).toContainText('不能除以零。');
    await page.getByLabel('复数 B').fill('1-2i');
    await expect(rows).toContainText('-1 + 2i');
    await page.reload();
    await expect(page.locator('.page--tools')).toBeVisible();
    await expect(page.locator('.science-rows')).toContainText('-1 + 2i', { timeout: 10000 });
    await expect(page.getByRole('button', { name: '复数', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('sidebar scrolls workspaces while keeping the download and version footer pinned', async ({ page }) => {
    for (const viewport of [{ width: 1280, height: 720 }, { width: 900, height: 650 }]) {
      await page.setViewportSize(viewport);
      await page.goto('/#/calc');
      await page.waitForSelector('math-field');
      const nav = page.locator('.rail-nav');
      const footer = page.locator('.rail-footer');
      await expect(nav).toBeVisible();
      await expect(footer).toBeVisible();
      const before = await page.evaluate(() => {
        const navEl = document.querySelector('.rail-nav') as HTMLElement;
        const footerEl = document.querySelector('.rail-footer') as HTMLElement;
        const note = document.querySelector('.rail-note') as HTMLElement;
        return {
          overflowY: getComputedStyle(navEl).overflowY,
          navScrollable: navEl.scrollHeight > navEl.clientHeight,
          navBottom: navEl.getBoundingClientRect().bottom,
          footerTop: footerEl.getBoundingClientRect().top,
          footerBottom: footerEl.getBoundingClientRect().bottom,
          noteBottom: note.getBoundingClientRect().bottom,
          viewportHeight: window.innerHeight,
        };
      });
      expect(before.overflowY).toBe('auto');
      expect(before.navScrollable).toBe(true);
      expect(before.footerBottom).toBeLessThanOrEqual(before.viewportHeight + 1);
      expect(before.noteBottom).toBeLessThanOrEqual(before.viewportHeight + 1);
      expect(before.footerTop).toBeGreaterThanOrEqual(before.navBottom - 1);
      const lastLink = nav.locator('.nav-link').last();
      await lastLink.scrollIntoViewIfNeeded();
      await expect(lastLink).toBeVisible();
      const after = await page.evaluate(() => {
        const navEl = document.querySelector('.rail-nav') as HTMLElement;
        const footerEl = document.querySelector('.rail-footer') as HTMLElement;
        const note = document.querySelector('.rail-note') as HTMLElement;
        return {
          navScrollTop: navEl.scrollTop,
          footerBottom: footerEl.getBoundingClientRect().bottom,
          noteBottom: note.getBoundingClientRect().bottom,
          viewportHeight: window.innerHeight,
        };
      });
      expect(after.navScrollTop).toBeGreaterThan(0);
      expect(after.footerBottom).toBeLessThanOrEqual(after.viewportHeight + 1);
      expect(after.noteBottom).toBeLessThanOrEqual(after.viewportHeight + 1);
    }
  });

  test('history restores a calc entry without leaving the previous result', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    const press = async (name: string) => { await page.getByRole('button', { name, exact: true }).click(); await page.waitForTimeout(60); };
    for (const key of ['2', '加上', '2', '等于']) await press(key);
    await expect(page.locator('.result-panel__value')).toContainText('4', { timeout: 8000 });
    await press('全部清除');
    for (const key of ['3', '加上', '3', '等于']) await press(key);
    await expect(page.locator('.result-panel__value')).toContainText('6', { timeout: 8000 });
    await page.getByRole('button', { name: '历史记录', exact: true }).first().click();
    const entry = page.locator('.history-item').filter({ hasText: '2+2' }).first();
    await entry.getByRole('button', { name: '回填', exact: true }).click();
    await expect.poll(async () => page.locator('.calc-stage math-field').evaluate((el: any) => el.getValue('latex'))).toBe('2+2');
    await expect(page.locator('.result-panel__value')).toHaveCount(0);
    await page.getByRole('button', { name: '等于', exact: true }).last().click();
    await expect(page.locator('.result-panel__value')).toContainText('4', { timeout: 8000 });
  });

  test('all workspace default screens render without page or KaTeX errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const workspaces: Array<[string, string]> = [
      ['calc', '.page--calc'], ['programmer', '.page--programmer'], ['solve', '.page--solver'],
      ['graph', '.page--graph'], ['stats', '.page--stats'], ['matrix', '.page--matrix'],
      ['table', '.page--table'], ['tools', '.page--tools'], ['notes', '.page--notes'], ['cloud-ai', '.page--cloud-ai'],
    ];
    for (const [route, selector] of workspaces) {
      await page.goto('/#/' + route);
      await page.waitForSelector(selector, { timeout: 15000 });
      await expect(page.locator('.katex-error')).toHaveCount(0);
      await expect(page.locator('.math-fallback')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });

  test('every solver example returns its expected exact result', async ({ page }) => {
    const examples: Array<[string, string]> = [
      ['解一元二次方程', 'x ∈ {2, 3}'],
      ['一元一次方程', 'x = 4'],
      ['分式方程', '1/2 * (1 - sqrt(5))'],
      ['解方程组', 'x = 2, y = 1'],
      ['三元方程组', 'x = 1, y = 2, z = 0'],
      ['解不等式', 'x ∈ (-2, 2)'],
      ['定积分', '2'],
      ['极限', '1'],
      ['求导', '3x^2 + cos(x)'],
      ['符号求和', '(1/6)*n*(1+n)*(1+2*n)'],
      ['复根', 'x ∈ {-i, i}'],
    ];
    await page.goto('/#/solve');
    await page.waitForSelector('math-field');
    const field = page.locator('.solver-stage math-field');
    for (const [label, expected] of examples) {
      await page.getByRole('button', { name: new RegExp(label) }).first().click();
      await expect(page.locator('.solver-result')).toHaveCount(0);
      await page.getByRole('button', { name: '求解', exact: true }).last().click();
      await expect(page.locator('.solver-result')).toBeVisible({ timeout: 20000 });
      await expect(page.locator('.solver-result .result-panel__value .math-formula').first()).toBeVisible();
      await expect.poll(async () => page.locator('.solver-result .result-panel__value .math-formula').first().getAttribute('aria-label'), { timeout: 20000 }).toContain(expected);
      await expect(page.locator('.solver-result .katex-error')).toHaveCount(0);
      await expect(page.locator('.error-banner')).toHaveCount(0);
      expect(await field.evaluate((el: any) => el.getValue('latex'))).not.toBe('');
    }
  });

});

test.describe('mobile WeChat share fallback', () => {
  test.use({
    userAgent: 'Mozilla/5.0 (Linux; Android 15; V2443A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.71 Mobile Safari/537.36 MicroMessenger/8.0.50.2701(0x28003253) WeChat/arm64 Weixin NetType/WIFI Language/zh_CN ABI/arm64',
    viewport: { width: 360, height: 800 }
  });

  test('copies text with clear guidance and offers long-press image sharing', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
      Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    });
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    for (const label of ['2', '加上', '3', '乘以', '4', '等于']) {
      await page.getByRole('button', { name: label, exact: true }).click();
    }
    await expect(page.locator('.result-panel__value')).toContainText('14', { timeout: 8000 });
    await page.getByRole('button', { name: '分享', exact: true }).click();
    await expect(page.locator('.share-sheet')).toBeVisible();
    await expect(page.locator('.share-hint')).toContainText('微信内请这样分享');
    await expect(page.locator('.share-hint')).not.toContainText('在浏览器中打开');
    await expect(page.locator('.share-actions').getByRole('button', { name: '分享', exact: true })).toHaveCount(0);
    await page.locator('.share-actions').getByRole('button', { name: '复制内容', exact: true }).click();
    await expect(page.locator('.share-feedback')).toContainText('已复制。回到聊天窗口');
    await expect(page.locator('.share-actions').getByRole('button', { name: '已复制', exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('14');
    await page.getByRole('tab', { name: '图片卡片' }).click();
    await expect(page.locator('.share-card-image')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.share-hint')).toContainText('长按下方图片');
    await expect(page.locator('.share-note')).toContainText('转发给朋友');
    await expect(page.locator('.share-actions').getByRole('button', { name: '分享', exact: true })).toHaveCount(0);
    await expect(page.locator('.share-actions')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '保存图片' })).toHaveCount(0);
  });
});

test.describe('definite integral from the keypad', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('keeps the differential separate and evaluates', async ({ page }) => {
    await page.goto('/#/calc');
    await page.waitForSelector('math-field');
    await page.locator('math-field').first().click();
    await page.getByRole('tab', { name: '微积分', exact: true }).click();
    await page.locator('.science-grid').getByRole('button', { name: '定积分', exact: true }).click();
    await page.keyboard.type('1');
    await page.keyboard.press('Tab');
    await page.keyboard.type('5');
    await page.keyboard.press('Tab');
    await page.keyboard.type('x^2');
    const latex = await page.locator('math-field').first().evaluate((el: any) => el.value);
    expect(latex).toContain('\\,dx');
    await page.getByRole('button', { name: '等于', exact: true }).click();
    await expect(page.locator('.result-panel__value')).toContainText('41.333333333333', { timeout: 8000 });
    await expect(page.locator('.error-banner')).toHaveCount(0);
  });
});
