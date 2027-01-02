import { describe, expect, it } from 'vitest';
import { calculateLatex, inputTextFromLatex, solveLatex } from './evaluate';
import { prepareLatexForParsing, rewritePercents } from './percent';
import { formatComplex, formatNumber } from './format';
import type { AngleMode, MathOutcome } from './types';

function ok(outcome: MathOutcome, label: string) {
  if (!outcome.ok) throw new Error(label + ' failed: ' + outcome.code + ' ' + outcome.message + ' ' + (outcome.detail ?? ''));
  return outcome;
}

const calc = (latex: string, angle: AngleMode = 'DEG') => ok(calculateLatex(latex, angle, 12), latex);
const solve = (latex: string, angle: AngleMode = 'DEG', complex = false) => ok(solveLatex(latex, angle, { complex }, 12), latex);

describe('percent rewriting', () => {
  it('rewrites additive percentages relative to accumulated left value', () => {
    expect(rewritePercents('200+10\\%', 'calculator')).toContain('\\times (200)');
    expect(rewritePercents('50\\%', 'calculator')).toContain('frac{1}{100}');
    expect(rewritePercents('x+10\\%', 'absolute')).not.toContain('* (x)');
  });
  it('evaluates calculator percentage examples', () => {
    expect(calc('200+10\\%').exactPlain).toContain('220');
    expect(calc('200-10\\%').exactPlain).toContain('180');
    expect(calc('100+10\\%+10\\%').exactPlain).toContain('121');
    expect(calc('200\\times10\\%').exactPlain).toContain('20');
    expect(calc('50\\%').approxPlain).toBe('0.5');
  });
});

describe('function scripts and implicit multiplication', () => {
  it('does not multiply the argument of an unbraced function script', () => {
    expect(calc('\\log_8(8)').exactPlain).toContain('1');
    expect(calc('\\log_2(8)').exactPlain).toContain('3');
    expect(calc('\\log_{2}(8)').exactPlain).toContain('3');
    expect(calc('\\log_2\\left(8\\right)').exactPlain).toContain('3');
    expect(calc('\\log_2 8').exactPlain).toContain('3');
    expect(calc('\\log_2\\sin(30)').exactPlain).toContain('-1');
    expect(calc('\\sin^2(30)').exactPlain.replace(/\s/g, '')).toContain('1/4');
    expect(calc('\\cos^2(30)+\\sin^2(30)').exactPlain).toContain('1');
    expect(prepareLatexForParsing('\\log_8(8)', 'absolute')).toBe('\\log_8(8)');
    expect(prepareLatexForParsing('\\sin^2(x)', 'absolute')).toBe('\\sin^2(x)');
    expect(prepareLatexForParsing('\\log_2\\left(8\\right)', 'absolute')).toBe('\\log_2(8)');
  });
  it('still inserts explicit multiplication for standalone digit factors', () => {
    expect(calc('2(3+4)').exactPlain).toContain('14');
    expect(calc('2^{2}(3)').exactPlain).toContain('12');
    expect(calc('(2)(3)').exactPlain).toContain('6');
    expect(prepareLatexForParsing('2(3+4)', 'absolute')).toContain('2\\times (3+4)');
    expect(prepareLatexForParsing('(2)(3)', 'absolute')).toContain('(2)\\times (3)');
  });
  it('does not expose raw engine error JSON as user detail', () => {
    const failed = calculateLatex('\\sqrt[3](8)', 'RAD', 12);
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.code).toBe('syntax');
      expect(failed.message).toBe('无法识别这个数学表达式。');
      expect(failed.detail).toBeUndefined();
    }
  });
});

describe('numeric calculation', () => {
  it('respects precedence and associativity', () => {
    expect(calc('2+3\\times4').exactPlain).toContain('14');
    expect(calc('(2+3)\\times4').exactPlain).toContain('20');
    expect(calc('-3^{2}').exactPlain.replace(/\s/g, '')).toContain('-9');
    expect(calc('2^{3^{2}}').exactPlain).toContain('512');
    expect(calc('6\\div2(1+2)').exactPlain).toContain('9');
  });
  it('handles decimals, fractions and scientific notation', () => {
    expect(calc('0.1+0.2').exactPlain).toBe('0.3');
    const third = calc('\\frac{1}{3}');
    expect(third.preferApprox).toBe(true);
    expect(third.label).toBe('≈');
    expect(third.approxPlain).toBe('0.333333333333');
    expect(calc('10^{12}').approxPlain).toBe('1×10^12');
    expect(calc('10^{-10}').approxPlain).toBe('1×10^-10');
  });
  it('evaluates complex powers and transcendent functions numerically', () => {
    const ii = calc('i^i');
    expect(ii.approxPlain).toContain('0.207879576');
    expect(calc('i^2').exactPlain).toContain('-1');
    expect(calc('2^i').approxPlain).toContain('0.769238901');
    expect(calc('i^{1/2}').approxPlain).toContain('0.707106781');
    expect(calc('(1+i)^{1+i}').approxPlain).toContain('0.273957253');
    expect(calc('\\ln(-1)').approxPlain).toContain('3.141592653');
    expect(calc('\\sin(i)', 'RAD').approxPlain).toContain('1.175201193');
    expect(calc('\\cos(i)', 'RAD').approxPlain).toContain('1.543080634');
    expect(calc('\\tan(i)', 'RAD').approxPlain).toContain('0.761594155');
    expect(calc('\\sqrt{-1}').exactPlain).toContain('i');
    expect(calculateLatex('0^0', 'RAD', 12)).toMatchObject({ ok: false, code: 'domain' });
  });

  it('supports complex numbers', () => {
    const sq = calc('\\sqrt{-1}');
    expect(sq.exactPlain.toLowerCase()).toContain('i');
    const product = calc('(2+3i)(1-i)');
    expect(product.exactPlain.replace(/\s/g, '')).toContain('5+i');
  });
  it('applies angle mode to numeric and symbolic trig', () => {
    expect(calc('\\sin(30)', 'DEG').exactPlain).toContain('1/2');
    expect(calc('\\sin(\\frac{\\pi}{6})', 'RAD').exactPlain).toContain('1/2');
    expect(calc('\\sin(30^{\\circ})', 'RAD').exactPlain).toContain('1/2');
    expect(calc('\\arcsin(0.5)', 'DEG').exactPlain).toContain('30');
    expect(calc('\\frac{d}{dx}\\sin(x)', 'RAD').exactLatex).toContain('cos');
    const degDerivative = calc('\\frac{d}{dx}\\sin(x)', 'DEG');
    expect(degDerivative.exactLatex).toMatch(/\\frac\{1\}\{180\}|\\frac\{\\pi\}\{180\}|180/);
  });
  it('simplifies symbolic expressions', () => {
    const r = calc('2x+3x');
    expect(r.exactPlain.replace(/\s/g, '')).toContain('5');
    expect(r.exactPlain).toContain('x');
  });
  it('evaluates iterated integrals written with early differentials', () => {
    const triple = calc('\\int_0^1 dx \\int_0^{(1-x)/2} dy \\int_0^{1-x-2y} z\\,dz');
    expect(triple.exactPlain.replace(/\\s/g, '')).toBe('1/48');
    expect(triple.approxPlain).toContain('0.020833333333');
    expect(calc('\\int_0^1 dx \\int_0^x dy').exactPlain.replace(/\\s/g, '')).toBe('1/2');
    expect(calc('\\int_0^1\\int_0^{(1-x)/2}\\int_0^{1-x-2y} z\\,dz\\,dy\\,dx').exactPlain.replace(/\\s/g, '')).toBe('1/48');
    expect(calc('\\int_0^1 x\\,dx \\int_0^1 y\\,dy').exactPlain).toContain('1/4');
  }, 15000);
  it('evaluates calculus', () => {
    expect(calc('\\int_0^1 x^2 dx').exactPlain).toContain('1/3');
    const sum = calc('\\sum_{k=1}^{n}k^2');
    expect(sum.exactLatex.replace(/\s/g, '')).toMatch(/n|frac/);
    expect(calc('\\lim_{x\\to0}\\frac{\\sin x}{x}', 'RAD').exactPlain).toContain('1');
  });
  it('evaluates definite and iterated integrals with OCR differential spellings', () => {
    for (const latex of [
      '\\int_{1}^{8} x^2 \\operatorname{d}x',
      '\\int_{1}^{8} x^2 \\operatorname{d} x',
      '\\int_{1}^{8} x^2 \\operatorname*{d} x',
      '\\int_{1}^{8} x^2 \\operatorname d x',
      '\\int_{1}^{8} x^2 \\mathrm d x',
      '\\int_{1}^{8} x^2 \\textnormal{d} x',
      '\\int_{1}^{8} x^2 {\\rm d} x',
      '\\int_{1}^{8} x^2 \\mathbf{d} x',
      '\\int_{1}^{8} x^2 \\left.dx\\right.',
    ]) expect(calc(latex).exactPlain, latex).toBe('511/3');
    expect(calc('\\int_0^1 x^2 \\text{d}x').exactPlain).toBe('1/3');
    expect(calc('\\int_0^1 x^2 \\mbox{d}x').exactPlain).toBe('1/3');
    // MathLive serializes the keypad's squared placeholder as x^2; the
    // definite-integral template must separate it from the dx template.
    expect(calc('\\int_{1}^{5} x^2\\,dx').exactPlain).toBe('124/3');
    const triple = calc('\\int_0^1 \\operatorname{d}x \\int_0^{(1-x)/2} \\operatorname{d}y \\int_0^{1-x-2y} z \\operatorname{d}z');
    expect(triple.exactPlain.replace(/\\s/g, '')).toBe('1/48');
  });
  it('reports helpful failures', () => {
    expect(calculateLatex('2+', 'DEG')).toMatchObject({ ok: false, code: 'incomplete' });
    expect(calculateLatex('\\frac{1}{0}', 'DEG')).toMatchObject({ ok: false, code: 'division-by-zero' });
    expect(calculateLatex('\\tan(90^{\\circ})', 'DEG')).toMatchObject({ ok: false, code: 'domain' });
    expect(calculateLatex('\\sqrt{-1}', 'DEG').ok).toBe(true);
    expect(calculateLatex('0^{0}', 'DEG')).toMatchObject({ ok: false, code: 'domain' });
    expect(calculateLatex('x^2=1', 'DEG')).toMatchObject({ ok: false });
  });
});

describe('symbolic solving', () => {
  it('solves polynomial equations with real roots', () => {
    const r = solve('x^{2}-5x+6=0');
    expect(r.kind).toBe('solution');
    expect(r.exactPlain).toContain('2');
    expect(r.exactPlain).toContain('3');
    expect(r.exactPlain).not.toContain('i');
  });
  it('distinguishes real and complex solutions', () => {
    expect(solveLatex('x^{2}+1=0', 'DEG', { complex: false })).toMatchObject({ ok: false, code: 'no-solution' });
    const r = solve('x^{2}+1=0', 'DEG', true);
    expect(r.exactPlain).toContain('i');
    expect(r.domain).toBe('complex');
  });
  it('solves systems of equations', () => {
    const r = solve('\\begin{cases}x+y=3\\\\x-y=1\\end{cases}');
    expect(r.kind).toBe('system');
    expect(r.exactPlain).toContain('x = 2');
    expect(r.exactPlain).toContain('y = 1');
  });
  it('solves linear inequalities and systems of inequalities', () => {
    const r = solve('x^{2}<4');
    expect(r.kind).toBe('inequality');
    expect(r.exactPlain).toContain('(-2, 2)');
    const no = solve('x^{2}+1<0');
    expect(no.exactPlain).toContain('∅');
    const sys = solve('x>0, x<3');
    expect(sys.kind).toBe('inequality-system');
    expect(sys.exactPlain).toContain('(0, 3)');
  });
  it('handles a multi-variable equation for a selected variable', () => {
    const r = solveLatex('x+y=3', 'DEG', { variable: 'x' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.exactPlain).toContain('3');
  });
  it('simplifies and orders real roots for written solutions', () => {
    const r = ok(solveLatex('\\frac{1}{x}+\\frac{1}{x+1}=1', 'RAD', { complex: true }, 14), 'rational');
    expect(r.exactLatex).toContain('\\frac{1-\\sqrt{5}}{2}');
    expect(r.exactLatex).toContain('\\frac{1+\\sqrt{5}}{2}');
    expect(r.exactLatex).not.toContain('\\frac{-\\sqrt{5}-1}');
    expect(r.exactLatex.indexOf('1-\\sqrt{5}')).toBeLessThan(r.exactLatex.indexOf('1+\\sqrt{5}'));
  });
});

describe('display number notation', () => {
  it('formats auto, scientific and engineering notation without touching default behavior', () => {
    expect(formatNumber(12345, 12, 'auto').plain).toBe('12345');
    expect(formatNumber(12345, 12, 'scientific').plain).toBe('1.2345×10^4');
    expect(formatNumber(12345, 12, 'engineering').plain).toBe('12.345×10^3');
    expect(formatNumber(0.00123, 12, 'engineering').plain).toBe('1.23×10^-3');
    expect(formatNumber(-12345, 12, 'engineering').plain).toBe('-12.345×10^3');
    expect(formatNumber(12.345, 12, 'engineering').plain).toBe('12.345');
    expect(formatNumber(0, 12, 'engineering').plain).toBe('0');
    expect(formatNumber(1, 12, 'scientific').plain).toBe('1×10^0');
    expect(formatNumber(999.9999999999, 12, 'engineering').plain).toBe('1×10^3');
    expect(formatComplex({ re: 3, im: 4 }, 12, 'engineering').plain).toBe('3 + 4i');
  });
});
describe('engine display notation', () => {
  it('writes complex results and powers of e with standard LaTeX', () => {
    const product = calc('(-3i+1)(2i-3)', 'RAD');
    expect(product.exactLatex).toBe('3+11i');
    expect(product.exactLatex).not.toContain('\\imaginaryI');
    const square = calc('e^{2}', 'RAD');
    expect(square.exactLatex).toBe('e^{2}');
    expect(square.exactLatex).not.toContain('\\exponentialE');
  });

  it('uses the standard gamma symbol instead of the engine constant name', () => {
    const gamma = calc('\\gamma', 'RAD');
    expect(gamma.exactLatex).toBe('\\gamma');
    expect(gamma.exactPlain).toBe('γ');
    expect(calc('\\gamma+1', 'RAD').exactLatex).toBe('1+\\gamma');
  });

  it('treats upright and bold variables as plain variables', () => {
    const upright = calc('\\mathrm{x}+1', 'RAD');
    expect(upright.exactLatex).toBe('x+1');
    expect(upright.exactPlain).toBe('x + 1');
    expect(upright.variables).toEqual(['x']);
    const bold = calc('\\mathbf{x}^{2}', 'RAD');
    expect(bold.exactPlain).not.toContain('_bold');
    expect(bold.exactLatex).not.toContain('_bold');
    expect(inputTextFromLatex('\\mathrm{x}+1', 'RAD')).toBe('x + 1');
  });

  it('keeps the submitted expression text instead of the evaluated result', () => {
    expect(inputTextFromLatex('2+2', 'RAD')).toBe('2 + 2');
    expect(inputTextFromLatex('5\\times 3', 'RAD')).toBe('5 * 3');
    expect(inputTextFromLatex('1\\div3', 'RAD')).toBe('1 / 3');
    expect(inputTextFromLatex('x^{2}+1', 'RAD')).toBe('x^2 + 1');
  });
});
