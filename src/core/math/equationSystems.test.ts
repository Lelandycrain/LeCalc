import { describe, expect, it } from 'vitest';
import { solveLatex } from './evaluate';
import { normalizeEquationSystemLatex } from './equationSystems';
import { normalizeRecognizedLatex } from '../input/latexText';
import type { MathOutcome } from './types';

function ok(outcome: MathOutcome, label: string) {
  if (!outcome.ok) throw new Error(label + ' failed: ' + outcome.code + ' ' + outcome.message + ' ' + (outcome.detail ?? ''));
  return outcome;
}

const triple = '\\begin{cases}x+y+z=3\\\\x^{2}+y^{2}+z^{2}=5\\\\x^{3}+y^{3}+z^{3}=9\\end{cases}';
const aligned = '\\begin{aligned} x+y+z&=3\\\\x^{2}+y^{2}+z^{2}&=5\\\\x^{3}+y^{3}+z^{3}&=9\\end{aligned}';
const ocrAligned = '\\begin{aligned} {} & {} \\mathbf { \\acute { H}} \\mathbf { \\ddot { s }} \\\\ {} & {} x+y+z=3 \\\\ {} & {} x^{2}+y^{2}+z^{2}=5 \\\\ {} & {} x^{3}+y^{3}+z^{3}=9\\\\ \\end{aligned}';
const matrix = '\\begin{array}{cc}1&2\\\\3&4\\end{array}';

describe('equation-system normalization', () => {
  it('turns aligned equations into a cases system', () => {
    const normalized = normalizeEquationSystemLatex(aligned);
    expect(normalized).toContain('\\begin{cases}');
    expect(normalized).toContain('x+y+z=3');
    expect(normalized).not.toContain('&');
  });

  it('keeps matrices untouched', () => {
    expect(normalizeEquationSystemLatex(matrix)).toBe(matrix);
    expect(normalizeEquationSystemLatex(matrix, { dropNonRelationRows: true })).toBe(matrix);
  });

  it('does not silently drop manual non-relation rows', () => {
    const withCondition = '\\begin{aligned} x+y=3\\\\x-y=1\\\\x\\in R\\end{aligned}';
    expect(normalizeEquationSystemLatex(withCondition)).toBe(withCondition);
  });

  it('drops empty editor placeholder rows but keeps equations around them', () => {
    const withBlank = '\\begin{cases}x+y=1\\\\ \\placeholder{}\\\\x-y=3\\end{cases}';
    const normalized = normalizeEquationSystemLatex(withBlank);
    expect(normalized).toBe('\\begin{cases}x+y=1 \\\\ x-y=3\\end{cases}');
    const result = ok(solveLatex(normalized, 'RAD'), normalized);
    expect(result.kind).toBe('system');
    expect((result.exactLatex.match(/\\begin\{cases\}/g) || []).length).toBe(1);
  });

  it('filters a title/garbage OCR row and keeps the equations in cases', () => {
    const normalized = normalizeRecognizedLatex(ocrAligned);
    expect(normalized).toContain('\\begin{cases}');
    expect(normalized).toContain('x+y+z=3');
    expect(normalized).toContain('x^{2}+y^{2}+z^{2}=5');
    expect(normalized).not.toContain('acute');
    expect(normalized).not.toContain('&');
  });

  it('solves the triple system after normalization and from aligned input', () => {
    for (const latex of [triple, aligned, normalizeRecognizedLatex(ocrAligned)]) {
      const result = ok(solveLatex(latex, 'RAD'), latex);
      expect(result.kind).toBe('system');
      expect((result.exactLatex.match(/\\begin\{cases\}/g) || []).length).toBe(6);
    }
  });
});
