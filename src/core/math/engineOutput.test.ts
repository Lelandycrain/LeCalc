import { describe, expect, it } from 'vitest';
import { normalizeEngineLatex, normalizeEngineMacros, normalizeEnginePlain, normalizeEngineSymbol, normalizeStyledSymbols } from './engineOutput';

describe('engine output normalization', () => {
  it('strips styled symbol suffixes without touching plain names', () => {
    expect(normalizeEngineSymbol('x_upright')).toBe('x');
    expect(normalizeEngineSymbol('ab_bold')).toBe('ab');
    expect(normalizeEngineSymbol('x')).toBe('x');
    expect(normalizeEngineSymbol('_n')).toBe('_n');
  });

  it('normalizes styled symbols recursively but keeps operator heads', () => {
    expect(normalizeStyledSymbols(['Add', 'x_upright', ['Power', 'y_bold', 2]])).toEqual(['Add', 'x', ['Power', 'y', 2]]);
    expect(normalizeStyledSymbols(['Multiply', 'd_upright', 'x'])).toEqual(['Multiply', 'd', 'x']);
  });

  it('rewrites engine-only LaTeX macros and special constant names', () => {
    expect(normalizeEngineLatex('3+11\\imaginaryI')).toBe('3+11i');
    expect(normalizeEngineLatex('\\exponentialE^{2}')).toBe('e^{2}');
    expect(normalizeEngineLatex('\\operatorname{EulerGamma}+1')).toBe('\\gamma+1');
    expect(normalizeEngineMacros('\\mathit{x}')).toBe('\\mathit{x}');
  });

  it('cleans legacy styled symbols and quoted plain names', () => {
    expect(normalizeEngineLatex('x_{upright} &= 1')).toBe('x &= 1');
    expect(normalizeEngineLatex('y_bold^2')).toBe('y^2');
    expect(normalizeEnginePlain('"x_upright" + 1')).toBe('x + 1');
    expect(normalizeEnginePlain('y_bold = 2')).toBe('y = 2');
    expect(normalizeEnginePlain('"EulerGamma"')).toBe('γ');
  });
});
