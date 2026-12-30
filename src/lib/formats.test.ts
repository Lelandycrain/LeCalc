import { describe, expect, it } from 'vitest';
import { historyLatex, historyMarkdown, historyPlain, notesMarkdown, notesLatex, pickResultForm, wrapMath } from './formats';
import { normalizeRecognizedLatex } from '../input/latexText';
import type { HistoryEntry, MathSuccess } from '../math/types';
import type { NotePage } from '../store/appStore';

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
});
