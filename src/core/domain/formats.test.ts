import { describe, expect, it } from 'vitest';
import { HISTORY_SOURCE_LABEL, buildSharePayloadFromHistoryEntry, historyEntryToResult, historyLatex, historyMarkdown, historyPlain, notesMarkdown, notesLatex, pickResultForm, plainInputForHistoryEntry, wrapMath } from './formats';
import { chooseBetterRecognizedLatex, isUncertainRecognizedLatex, normalizeRecognizedLatex, recognizedLatexQuality } from '../input/latexText';
import { HISTORY_WORKSPACES, type HistoryEntry, type MathSuccess } from '../math/types';
import type { NotePage } from '../model/app';

const result: MathSuccess = {
  ok: true, kind: 'number', exactLatex: '\\frac{1}{3}', exactPlain: '1/3',
  approxLatex: '0.333333333333', approxPlain: '0.333333333333', preferApprox: true, label: '≈'
};

describe('copy and export formats', () => {
  it('wraps math in dollar or paren delimiters', () => {
    expect(wrapMath('x^2', false, 'dollar')).toBe('$x^2$');
    expect(wrapMath('x^2', true, 'dollar')).toBe('$$\nx^2\n$$');
    expect(wrapMath('x^2', false, 'paren')).toBe('\\(x^2\\)');
  });
  it('picks approximate and exact forms', () => {
    expect(pickResultForm(result, true)).toMatchObject({ plain: '0.333333333333', label: '≈' });
    expect(pickResultForm(result, false)).toMatchObject({ latex: '\\frac{1}{3}', label: '=' });
  });
  it('exports selected history as Markdown and LaTeX', () => {
    const entry: HistoryEntry = {
      id: 'h1', workspace: 'calc', inputLatex: '1\\div3', inputPlain: '1/3', label: '≈',
      exactLatex: '\\frac{1}{3}', exactPlain: '1/3', approxLatex: '0.333333333333',
      approxPlain: '0.333333333333', preferApprox: true, createdAt: 0, angleMode: 'DEG', kind: 'number'
    };
    const md = historyMarkdown([entry], 'dollar');
    expect(md).toContain('| 时间 | 来源 | 表达式 | 结果 |');
    expect(md).toContain('$1\\div3$');
    expect(md).toContain('\\approx');
  });
  it('lists only submitted-result history sources in sidebar order', () => {
    expect(HISTORY_WORKSPACES).toEqual(['calc', 'programmer', 'solve', 'ai']);
    expect(Object.keys(HISTORY_SOURCE_LABEL)).toEqual([...HISTORY_WORKSPACES]);
    expect(HISTORY_SOURCE_LABEL).toMatchObject({ calc: '计算', programmer: '程序员', solve: '求解', ai: '云端 AI' });
  });
  it('exports programmer and AI history entries as plain records', () => {
    const programmer: HistoryEntry = {
      id: 'p1', workspace: 'programmer', inputLatex: '5 + 3', inputPlain: '5 + 3', label: '=',
      exactLatex: '8', exactPlain: '8', createdAt: 0, angleMode: 'RAD', kind: 'number',
      programmer: { expression: '5 + 3', value: '8', base: 10, width: 64 }
    };
    const ai: HistoryEntry = {
      id: 'a1', workspace: 'ai', inputLatex: 'solve x', inputPlain: 'solve x', label: '=',
      exactLatex: 'x=2', exactPlain: 'x=2', createdAt: 0, angleMode: 'RAD', kind: 'expression',
      ai: { provider: 'DeepSeek', model: 'deepseek-chat', question: 'solve x', image: false, answer: 'x=2' }
    };
    const md = historyMarkdown([programmer, ai], 'dollar');
    expect(md).toContain('| 程序员 |');
    expect(md).toContain('| 云端 AI |');
    expect(md).toContain('5 + 3');
    expect(historyPlain([programmer, ai])).toContain('[程序员] 5 + 3 = 8');
    expect(historyPlain([programmer, ai])).toContain('[云端 AI] solve x = x=2');
    expect(historyLatex([programmer])).toContain('\\text{5 + 3}');
  });

  it('exports notes Markdown and LaTeX with relative image paths', () => {
    const page: NotePage = {
      id: 'p1', title: '测试笔记', createdAt: 0, updatedAt: 0,
      blocks: [
        { id: 'b1', type: 'text', text: '一段说明' },
        { id: 'b2', type: 'math', latex: 'x^2', result: { ok: true, kind: 'symbolic', exactLatex: 'x^2', exactPlain: 'x^2', label: '=' } },
        { id: 'b3', type: 'graph', graphExpressions: ['y=x^2'] },
        { id: 'b4', type: 'ink', ink: { width: 100, height: 100, strokes: [] } }
      ]
    };
    const md = notesMarkdown(page, 'dollar');
    expect(md).toContain('# 测试笔记');
    expect(md).toContain('一段说明');
    expect(md).toContain('![图形：y=x^2](assets/graph-b3.png)');
    expect(md).toContain('![手写：b4](assets/ink-b4.png)');
    const tex = notesLatex(page);
    expect(tex).toContain('\\documentclass{article}');
    expect(tex).toContain('\\includegraphics');
    expect(tex).toContain('assets/graph-b3.png');
  });
  it('normalizes whole-formula mathrm wrappers from OCR', () => {
    expect(normalizeRecognizedLatex('\\mathrm { x + 1 = 2 }')).toBe('x + 1 = 2');
    expect(normalizeRecognizedLatex('x ^ { 2 } + 1')).toBe('x^{2} + 1');
    expect(normalizeRecognizedLatex('\\frac{\\mathrm{a}}{2}')).toBe('\\frac{\\mathrm{a}}{2}');
  });
  it('unwraps single-row aligned/array OCR output but keeps real matrices', () => {
    expect(normalizeRecognizedLatex('\\begin{aligned} { \\boxed { \\int _ { 0}^{1} d x } } \\\\ \\hline {} \\\\ \\end{aligned}'))
      .toBe('\\int _ { 0}^{1} d x');
    expect(normalizeRecognizedLatex('\\begin{array} { c } { \\int _ { 0}^{1} d x } \\\\ { \\hspace { 2 c m}} \\\\ \\end{array}'))
      .toBe('\\int _ { 0}^{1} d x');
    const matrix = '\\begin{array}{cc} a & b \\\\ c & d \\end{array}';
    expect(normalizeRecognizedLatex(matrix)).toContain('\\begin{array}{cc}');
    expect(normalizeRecognizedLatex(matrix)).toContain('c & d');
  });
  it('flags suspicious OCR output and prefers a clean retry candidate', () => {
    const good = '\\int _ { 0}^{1} d x \\int _ { 0}^{( 1 - x ) / 2} d y \\int _ { 0}^{1 - x - 2 y} z \\, d z';
    const bad = '\\int _ { 10}^{1} d \\theta = \\int _ { 10}^{( 2 - \\theta ) / 2} d \\theta d \\theta \\int _ { 10}^{1} d \\theta = - 2 \\theta =';
    expect(recognizedLatexQuality(good)).toBe(100);
    expect(recognizedLatexQuality('x=2')).toBe(100);
    expect(recognizedLatexQuality(bad)).toBeLessThan(100);
    expect(isUncertainRecognizedLatex(bad)).toBe(true);
    expect(isUncertainRecognizedLatex('\\frac{1}{}')).toBe(true);
    expect(chooseBetterRecognizedLatex(bad, good)).toBe(good);
    expect(chooseBetterRecognizedLatex(good, bad)).toBe(good);
  });
});
describe('legacy engine names in saved results', () => {
  it('cleans copied, shared and exported results from older versions', () => {
    const legacy: MathSuccess = { ok: true, kind: 'number', exactLatex: '3+11\\imaginaryI', exactPlain: '(3 + 11i)', label: '=' };
    expect(pickResultForm(legacy, false).latex).toBe('3+11i');
    const entry: HistoryEntry = {
      id: 'old', workspace: 'solve', inputLatex: '\\mathrm{x}=1', inputPlain: '"x_upright" = 1', label: '=',
      exactLatex: 'x_upright = 1', exactPlain: 'x_upright = 1', createdAt: 0, angleMode: 'DEG', kind: 'solution'
    };
    expect(historyEntryToResult(entry).exactLatex).toBe('x = 1');
    expect(historyEntryToResult(entry).exactPlain).toBe('x = 1');
    expect(historyPlain([entry])).not.toContain('upright');
    expect(historyMarkdown([entry], 'dollar')).not.toContain('upright');
    expect(historyLatex([entry])).not.toContain('upright');
    expect(historyLatex([entry])).toContain('x = 1');
    const ai: HistoryEntry = {
      id: 'ai-old', workspace: 'ai', inputLatex: 'solve x', inputPlain: '"solve" x', label: '=',
      exactLatex: '', exactPlain: 'He said "GoldenRatio".', createdAt: 0, angleMode: 'DEG', kind: 'expression',
      ai: { provider: 'DeepSeek', model: 'deepseek-chat', question: 'solve x', image: false, answer: 'He said "GoldenRatio".' }
    };
    expect(historyEntryToResult(ai).exactPlain).toBe('He said "GoldenRatio".');
    expect(historyPlain([ai])).toContain('He said "GoldenRatio".');
    expect(historyMarkdown([ai], 'dollar')).toContain('"solve" x');
  });
});

describe('share text for calculate and solve history', () => {
  const calc: HistoryEntry = {
    id: 'sum', workspace: 'calc', inputLatex: '2+2', inputPlain: '4', label: '=',
    exactLatex: '4', exactPlain: '4', createdAt: 0, angleMode: 'RAD', kind: 'number'
  };

  it('restores the expression for entries saved before the fix', () => {
    expect(plainInputForHistoryEntry(calc)).toBe('2 + 2');
    expect(buildSharePayloadFromHistoryEntry(calc).plain).toBe('2 + 2 = 4');
    expect(buildSharePayloadFromHistoryEntry(calc).card?.expressionPlain).toBe('2 + 2');
    expect(historyPlain([calc])).toContain('[计算] 2 + 2 = 4');
  });

  it('handles multiplication, division and styled solve input', () => {
    const product: HistoryEntry = {
      id: 'product', workspace: 'calc', inputLatex: '5\\times 3', inputPlain: '15', label: '=',
      exactLatex: '15', exactPlain: '15', createdAt: 0, angleMode: 'RAD', kind: 'number'
    };
    expect(buildSharePayloadFromHistoryEntry(product).plain).toBe('5 * 3 = 15');
    const solve: HistoryEntry = {
      id: 'solve', workspace: 'solve', inputLatex: '\\mathrm{x}=1', inputPlain: 'x_upright = 1', label: '=',
      exactLatex: 'x = 1', exactPlain: 'x = 1', createdAt: 0, angleMode: 'DEG', kind: 'solution'
    };
    expect(plainInputForHistoryEntry(solve)).toBe('x = 1');
  });

  it('leaves programmer and Cloud AI input untouched', () => {
    const programmer: HistoryEntry = {
      id: 'p1', workspace: 'programmer', inputLatex: '5 + 3', inputPlain: '5 + 3', label: '=',
      exactLatex: '8', exactPlain: '8', createdAt: 0, angleMode: 'RAD', kind: 'number'
    };
    expect(plainInputForHistoryEntry(programmer)).toBe('5 + 3');
    expect(buildSharePayloadFromHistoryEntry(programmer).plain).toBe('5 + 3 = 8');
  });
});
