import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SCIENCE_TOOLS_STATE,
  type ScienceToolsState,
  decimalToDms,
  evaluateScienceTool,
  fractionToRecurringDecimal,
  integerRemainder,
  parseDms,
  parseFraction,
  polarToRectangular,
  primeFactorize,
  rectangularToPolar,
  recurringDecimalToFraction,
  toEngineering
} from './scienceTools';

describe('degree-minute-second conversion', () => {
  it('converts decimal degrees to DMS and handles rounding carries', () => {
    const half = decimalToDms(12.5);
    expect(half).toMatchObject({ ok: true, text: '12°30′00″', decimal: 12.5 });
    if (half.ok) expect(half.parts).toEqual({ degrees: 12, minutes: 30, seconds: 0, negative: false });
    expect(decimalToDms(-12.5825)).toMatchObject({ ok: true, text: '-12°34′57″' });
    expect(decimalToDms(12.9999999999)).toMatchObject({ ok: true, text: '13°00′00″' });
    expect(decimalToDms(Number.POSITIVE_INFINITY)).toMatchObject({ ok: false });
  });

  it('parses DMS notation, plain degrees and rejects invalid parts', () => {
    const parsed = parseDms('12°34′56″');
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.decimal).toBeCloseTo(12.5822222222, 9);
      expect(parsed.text).toBe('12°34′56″');
      expect(parsed.parts).toMatchObject({ degrees: 12, minutes: 34, seconds: 56 });
    }
    const spaces = parseDms('12 34 56');
    if (spaces.ok) expect(spaces.decimal).toBeCloseTo(12.5822222222, 9);
    const negative = parseDms('-12:30:00');
    if (negative.ok) expect(negative.decimal).toBeCloseTo(-12.5, 12);
    const decimal = parseDms('-12.5');
    if (decimal.ok) expect(decimal.decimal).toBeCloseTo(-12.5, 12);
    expect(parseDms('12°60′')).toMatchObject({ ok: false });
    expect(parseDms('abc')).toMatchObject({ ok: false });
    expect(parseDms('1 2 3 4')).toMatchObject({ ok: false });
  });
});

describe('polar and rectangular coordinates', () => {
  it('converts polar coordinates with degree and radian angles', () => {
    const degrees = polarToRectangular(2, 60, 'DEG');
    expect(degrees.ok).toBe(true);
    if (degrees.ok) {
      expect(degrees.first).toBeCloseTo(1, 12);
      expect(degrees.second).toBeCloseTo(Math.sqrt(3), 12);
    }
    const radians = polarToRectangular(2, Math.PI / 2, 'RAD');
    if (radians.ok) {
      expect(radians.first).toBeCloseTo(0, 12);
      expect(radians.second).toBeCloseTo(2, 12);
    }
    expect(polarToRectangular(Number.NaN, 0, 'RAD')).toMatchObject({ ok: false });
  });

  it('converts rectangular coordinates and keeps the angle in radians', () => {
    const diagonal = rectangularToPolar(1, 1);
    expect(diagonal.ok).toBe(true);
    if (diagonal.ok) {
      expect(diagonal.first).toBeCloseTo(Math.SQRT2, 12);
      expect(diagonal.second).toBeCloseTo(Math.PI / 4, 12);
    }
    const negativeAxis = rectangularToPolar(-1, 0);
    if (negativeAxis.ok) expect(negativeAxis.second).toBeCloseTo(Math.PI, 12);
    expect(rectangularToPolar(0, Number.POSITIVE_INFINITY)).toMatchObject({ ok: false });
  });
});

describe('recurring decimals and fractions', () => {
  it('converts recurring and terminating decimals to reduced fractions', () => {
    expect(recurringDecimalToFraction('0.(3)')).toMatchObject({ ok: true, numerator: 1, denominator: 3, text: '1/3' });
    expect(recurringDecimalToFraction('0.1(6)')).toMatchObject({ ok: true, numerator: 1, denominator: 6, text: '1/6' });
    expect(recurringDecimalToFraction('1.2(34)')).toMatchObject({ ok: true, numerator: 611, denominator: 495, text: '611/495' });
    expect(recurringDecimalToFraction('-0.25')).toMatchObject({ ok: true, numerator: -1, denominator: 4, text: '-1/4' });
    expect(recurringDecimalToFraction('2')).toMatchObject({ ok: true, numerator: 2, denominator: 1, text: '2' });
    expect(recurringDecimalToFraction('0.1(')).toMatchObject({ ok: false });
    expect(recurringDecimalToFraction('0.12345678901234567')).toMatchObject({ ok: false });
  });

  it('parses fractions and marks repeating decimal cycles', () => {
    expect(parseFraction('1/6')).toEqual({ ok: true, numerator: 1, denominator: 6 });
    expect(parseFraction('-7')).toEqual({ ok: true, numerator: -7, denominator: 1 });
    expect(parseFraction('1/0')).toMatchObject({ ok: false });
    expect(parseFraction('abc')).toMatchObject({ ok: false });
    expect(fractionToRecurringDecimal(1, 6)).toEqual({ ok: true, text: '0.1(6)' });
    expect(fractionToRecurringDecimal(1, 8)).toEqual({ ok: true, text: '0.125' });
    expect(fractionToRecurringDecimal(22, 7)).toEqual({ ok: true, text: '3.(142857)' });
    expect(fractionToRecurringDecimal(1, 3)).toEqual({ ok: true, text: '0.(3)' });
    expect(fractionToRecurringDecimal(-1, 6)).toEqual({ ok: true, text: '-0.1(6)' });
    expect(fractionToRecurringDecimal(0, 5)).toEqual({ ok: true, text: '0' });
    expect(fractionToRecurringDecimal(1, 0)).toMatchObject({ ok: false });
  });
});

describe('number tools', () => {
  it('factorizes integers into primes', () => {
    expect(primeFactorize(360)).toEqual({ ok: true, factors: [{ prime: 2, exponent: 3 }, { prime: 3, exponent: 2 }, { prime: 5, exponent: 1 }], text: '2^3 × 3^2 × 5' });
    expect(primeFactorize(97)).toEqual({ ok: true, factors: [{ prime: 97, exponent: 1 }], text: '97' });
    expect(primeFactorize(1048576)).toMatchObject({ ok: true, factors: [{ prime: 2, exponent: 20 }] });
    expect(primeFactorize(1)).toEqual({ ok: true, factors: [], text: '1' });
    expect(primeFactorize(0)).toMatchObject({ ok: false });
    expect(primeFactorize(-5)).toMatchObject({ ok: false });
    expect(primeFactorize(1e12 + 1)).toMatchObject({ ok: false });
  });

  it('formats engineering notation and normalizes coefficient carries', () => {
    expect(toEngineering(12345)).toMatchObject({ ok: true, coefficient: 12.345, exponent: 3, text: '12.345 × 10^3' });
    expect(toEngineering(0.00456)).toMatchObject({ ok: true, coefficient: 4.56, exponent: -3 });
    expect(toEngineering(-1234567)).toMatchObject({ ok: true, coefficient: -1.234567, exponent: 6 });
    expect(toEngineering(0)).toMatchObject({ ok: true, coefficient: 0, exponent: 0, text: '0' });
    expect(toEngineering(999.99999999)).toMatchObject({ ok: true, coefficient: 1, exponent: 3, text: '1 × 10^3' });
    expect(toEngineering(Number.NaN)).toMatchObject({ ok: false });
  });

  it('computes truncated integer division and remainders', () => {
    expect(integerRemainder(17, 5)).toEqual({ ok: true, quotient: 3, remainder: 2 });
    expect(integerRemainder(-7, 3)).toEqual({ ok: true, quotient: -2, remainder: -1 });
    expect(integerRemainder(7, -3)).toEqual({ ok: true, quotient: -2, remainder: 1 });
    expect(integerRemainder(0, 5)).toEqual({ ok: true, quotient: 0, remainder: 0 });
    expect(integerRemainder(5.5, 2)).toMatchObject({ ok: false });
    expect(integerRemainder(1, 0)).toMatchObject({ ok: false });
  });

});

describe('science tool dispatcher', () => {
  it('evaluates each tool with its own mode and reports row labels', () => {
    const run = (patch: Partial<ScienceToolsState>) => evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, ...patch }, 'RAD');
    expect(run({ tool: 'dms' })).toEqual({ ok: true, rows: [{ label: '度分秒', value: '12°30′00″' }, { label: '十进制度', value: '12.5' }] });
    expect(run({ tool: 'dms', dmsMode: 'dms-to-decimal', dmsInput: '12°34′56″' })).toEqual({ ok: true, rows: [{ label: '十进制度', value: '12.5822222222' }, { label: '度分秒', value: '12°34′56″' }] });
    expect(run({ tool: 'polar' })).toMatchObject({ ok: true, rows: [{ label: 'x', value: '1.414213562' }, { label: 'y', value: '1.414213562' }] });
    expect(run({ tool: 'polar', polarMode: 'rectangular-to-polar', polarFirst: '1', polarSecond: '1' })).toEqual({ ok: true, rows: [{ label: '极径 r', value: '1.414213562' }, { label: '极角 θ', value: '0.7853981634 rad' }] });
    const degreeMode = evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'polar', polarMode: 'rectangular-to-polar', polarFirst: '1', polarSecond: '1' }, 'DEG');
    expect(degreeMode).toEqual({ ok: true, rows: [{ label: '极径 r', value: '1.414213562' }, { label: '极角 θ', value: '45°' }] });
    expect(run({ tool: 'recurring' })).toEqual({ ok: true, rows: [{ label: '分数', value: '1/6' }] });
    expect(run({ tool: 'recurring', recurringMode: 'fraction-to-decimal', recurringInput: '22/7' })).toEqual({ ok: true, rows: [{ label: '小数', value: '3.(142857)' }] });
    expect(run({ tool: 'prime' })).toEqual({ ok: true, rows: [{ label: '质因数分解', value: '360 = 2^3 × 3^2 × 5' }] });
    expect(run({ tool: 'engineering' })).toEqual({ ok: true, rows: [{ label: '工程记数', value: '12.345 × 10^3' }] });
    expect(run({ tool: 'remainder' })).toEqual({ ok: true, rows: [{ label: '商（向零截断）', value: '3' }, { label: '余数', value: '2' }] });
    expect(run({ tool: 'prime', primeInput: '' })).toMatchObject({ ok: false });
  });

describe('complex tool dispatcher', () => {
  it('dispatches complex rectangular, polar and arithmetic modes', () => {
    expect(evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex' }, 'RAD')).toEqual({
      ok: true,
      rows: [
        { label: '直角形式', value: '3 + 4i' },
        { label: '极坐标形式', value: '5 ∠ 0.927295218 rad' },
        { label: '共轭', value: '3 - 4i' },
        { label: '倒数 1/z', value: '0.12 - 0.16i' },
        { label: '模 |z|', value: '5' },
        { label: '辐角 arg z', value: '0.927295218 rad' }
      ]
    });
    const degree = evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex' }, 'DEG');
    expect(degree).toMatchObject({ ok: true });
    if (degree.ok) {
      expect(degree.rows[1].value).toBe('5 ∠ 53.13010235°');
      expect(degree.rows[5].value).toBe('53.13010235°');
    }
    const polar = evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'polar', complexR: '2', complexAngle: '0' }, 'RAD');
    expect(polar).toMatchObject({ ok: true });
    if (polar.ok) expect(polar.rows[0].value).toBe('2');
    const arithmetic = evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'arithmetic' }, 'RAD');
    expect(arithmetic).toMatchObject({ ok: true });
    if (arithmetic.ok) expect(arithmetic.rows[0].value).toBe('11 - 2i');
    expect(evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'arithmetic', complexB: '0', complexOperator: '/' }, 'RAD')).toMatchObject({ ok: false, message: '不能除以零。' });
    expect(evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'arithmetic', complexA: 'oops' }, 'RAD')).toMatchObject({ ok: false });
  });

  it('computes integer powers and reports zero reciprocal as undefined', () => {
    const run = (patch: Partial<ScienceToolsState>) => evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'arithmetic', ...patch }, 'RAD');
    expect(run({ complexA: '1+i', complexB: '2', complexOperator: '^' })).toEqual({
      ok: true,
      rows: [
        { label: '结果', value: '2i' },
        { label: '极坐标形式', value: '2 ∠ 1.570796327 rad' },
        { label: '共轭', value: '-2i' },
        { label: '倒数 1/z', value: '-0.5i' },
        { label: '模 |z|', value: '2' },
        { label: '辐角 arg z', value: '1.570796327 rad' }
      ]
    });
    expect(run({ complexA: '3+4i', complexB: '-1', complexOperator: '^' })).toMatchObject({ ok: true });
    expect(run({ complexA: '3+4i', complexB: '1.5', complexOperator: '^' })).toEqual({ ok: false, message: '幂指数需要是整数，例如 2 或 -3。' });
    expect(run({ complexA: '3+4i', complexB: '2+i', complexOperator: '^' })).toEqual({ ok: false, message: '幂指数需要是整数，例如 2 或 -3。' });
    expect(run({ complexA: '3+4i', complexB: '1001', complexOperator: '^' })).toEqual({ ok: false, message: '幂指数过大，绝对值不能超过 1000。' });
    expect(run({ complexA: '0', complexB: '-1', complexOperator: '^' })).toEqual({ ok: false, message: '不能除以零。' });
    expect(run({ complexA: '0', complexB: '0', complexOperator: '^' })).toEqual({ ok: false, message: '0 的 0 次幂没有定义。' });
    const zero = evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'rectangular', complexRe: '0', complexIm: '0' }, 'RAD');
    expect(zero).toMatchObject({ ok: true });
    if (zero.ok) {
      expect(zero.rows.find(row => row.label === '倒数 1/z')).toEqual({ label: '倒数 1/z', value: '无定义（z = 0）' });
      expect(zero.rows.find(row => row.label === '共轭')).toEqual({ label: '共轭', value: '0' });
    }
  });
});

});
