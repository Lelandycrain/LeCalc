import { describe, expect, it } from 'vitest';
import {
  complexArithmetic,
  complexArgument,
  complexFromPolar,
  complexModulus,
  formatComplex,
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
