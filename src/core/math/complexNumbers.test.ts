import { describe, expect, it } from 'vitest';
import {
  complexArithmetic,
  complexArgument,
  complexConjugate,
  complexFromPolar,
  complexModulus,
  complexPower,
  complexReciprocal,
  formatComplex,
  formatComplexPolar,
  parseComplex
} from './complexNumbers';

describe('complex number parsing and formatting', () => {
  it('parses rectangular forms including unit and bare-imaginary shortcuts', () => {
    expect(parseComplex('3+4i')).toEqual({ ok: true, value: { re: 3, im: 4 } });
    expect(parseComplex('3 - 4i')).toEqual({ ok: true, value: { re: 3, im: -4 } });
    expect(parseComplex('4')).toEqual({ ok: true, value: { re: 4, im: 0 } });
    expect(parseComplex('-i')).toEqual({ ok: true, value: { re: 0, im: -1 } });
    expect(parseComplex('2i')).toEqual({ ok: true, value: { re: 0, im: 2 } });
    expect(parseComplex('3+i')).toEqual({ ok: true, value: { re: 3, im: 1 } });
    expect(parseComplex('1.5-2.5j')).toEqual({ ok: true, value: { re: 1.5, im: -2.5 } });
    expect(parseComplex('')).toMatchObject({ ok: false });
    expect(parseComplex('3+')).toMatchObject({ ok: false });
    expect(parseComplex('abc')).toMatchObject({ ok: false });
    expect(parseComplex('i4')).toMatchObject({ ok: false });
  });

  it('formats rectangular forms with zero and unit coefficients', () => {
    expect(formatComplex({ re: 3, im: 4 })).toBe('3 + 4i');
    expect(formatComplex({ re: 3, im: -4 })).toBe('3 - 4i');
    expect(formatComplex({ re: 0, im: 1 })).toBe('i');
    expect(formatComplex({ re: 0, im: -1 })).toBe('-i');
    expect(formatComplex({ re: 5, im: 0 })).toBe('5');
    expect(formatComplex({ re: 0, im: 0 })).toBe('0');
    expect(formatComplex({ re: -3, im: -1 })).toBe('-3 - i');
  });
});

describe('complex arithmetic', () => {
  it('adds, subtracts, multiplies and divides', () => {
    const a = { re: 3, im: 4 };
    const b = { re: 1, im: -2 };
    expect(complexArithmetic(a, b, '+')).toEqual({ ok: true, value: { re: 4, im: 2 } });
    expect(complexArithmetic(a, b, '-')).toEqual({ ok: true, value: { re: 2, im: 6 } });
    expect(complexArithmetic(a, b, '*')).toEqual({ ok: true, value: { re: 11, im: -2 } });
    const division = complexArithmetic({ re: 1, im: 2 }, { re: 3, im: -4 }, '/');
    expect(division.ok).toBe(true);
    if (division.ok) {
      expect(division.value.re).toBeCloseTo(-0.2, 12);
      expect(division.value.im).toBeCloseTo(0.4, 12);
    }
    expect(complexArithmetic({ re: 1, im: 1 }, { re: 0, im: 0 }, '/')).toMatchObject({ ok: false });
    expect(complexArithmetic({ re: 1e308, im: 0 }, { re: 1e308, im: 0 }, '*')).toMatchObject({ ok: false });
  });

  it('computes conjugates, reciprocals and integer powers', () => {
    expect(complexConjugate({ re: 3, im: 4 })).toEqual({ re: 3, im: -4 });
    expect(complexConjugate({ re: -1, im: -2 })).toEqual({ re: -1, im: 2 });
    const reciprocal = complexReciprocal({ re: 3, im: 4 });
    expect(reciprocal.ok).toBe(true);
    if (reciprocal.ok) {
      expect(reciprocal.value.re).toBeCloseTo(0.12, 12);
      expect(reciprocal.value.im).toBeCloseTo(-0.16, 12);
    }
    expect(complexReciprocal({ re: 0, im: 0 })).toEqual({ ok: false, message: '不能除以零。' });

    expect(complexPower({ re: 3, im: 4 }, 2)).toEqual({ ok: true, value: { re: -7, im: 24 } });
    expect(complexPower({ re: 1, im: 1 }, 0)).toEqual({ ok: true, value: { re: 1, im: 0 } });
    expect(complexPower({ re: 0, im: 0 }, 3)).toEqual({ ok: true, value: { re: 0, im: 0 } });
    const negative = complexPower({ re: 1, im: 1 }, -2);
    expect(negative.ok).toBe(true);
    if (negative.ok) {
      expect(negative.value.re).toBeCloseTo(0, 12);
      expect(negative.value.im).toBeCloseTo(-0.5, 12);
    }
    const thousand = complexPower({ re: 1, im: 1 }, 1000);
    expect(thousand.ok).toBe(true);
    expect(complexPower({ re: 2, im: 0 }, 1.5)).toEqual({ ok: false, message: '幂指数需要是整数，例如 2 或 -3。' });
    expect(complexPower({ re: 2, im: 0 }, 1001)).toEqual({ ok: false, message: '幂指数过大，绝对值不能超过 1000。' });
    expect(complexPower({ re: 2, im: 0 }, -1001)).toEqual({ ok: false, message: '幂指数过大，绝对值不能超过 1000。' });
    expect(complexPower({ re: 0, im: 0 }, -1)).toEqual({ ok: false, message: '不能除以零。' });
    expect(complexPower({ re: 0, im: 0 }, 0)).toEqual({ ok: false, message: '0 的 0 次幂没有定义。' });
    expect(complexPower({ re: 1e308, im: 0 }, 2)).toEqual({ ok: false, message: '结果不是有限数字。' });
  });

  it('formats polar forms in degrees and radians', () => {
    expect(formatComplexPolar({ re: 3, im: 4 }, 'DEG')).toBe('5 ∠ 53.13010235°');
    expect(formatComplexPolar({ re: 3, im: 4 }, 'RAD')).toBe('5 ∠ 0.927295218 rad');
    expect(formatComplexPolar({ re: 0, im: 0 }, 'RAD')).toBe('0 ∠ 0 rad');
    expect(formatComplexPolar({ re: -1, im: 0 }, 'DEG')).toBe('1 ∠ 180°');
    expect(formatComplexPolar({ re: 0, im: -1 }, 'DEG')).toBe('1 ∠ -90°');
  });

  it('converts from polar form and computes modulus and argument', () => {
    const degree = complexFromPolar(2, 60, 'DEG');
    expect(degree.ok).toBe(true);
    if (degree.ok) {
      expect(degree.value.re).toBeCloseTo(1, 12);
      expect(degree.value.im).toBeCloseTo(Math.sqrt(3), 12);
    }
    const radian = complexFromPolar(2, Math.PI / 2, 'RAD');
    if (radian.ok) {
      expect(radian.value.re).toBeCloseTo(0, 12);
      expect(radian.value.im).toBeCloseTo(2, 12);
    }
    expect(complexFromPolar(Number.NaN, 0, 'RAD')).toMatchObject({ ok: false });
    expect(complexModulus({ re: 3, im: 4 })).toBe(5);
    expect(complexArgument({ re: 1, im: 1 })).toBeCloseTo(Math.PI / 4, 12);
    expect(complexArgument({ re: -1, im: 0 })).toBeCloseTo(Math.PI, 12);
  });
});
