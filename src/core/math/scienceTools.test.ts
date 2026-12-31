import { describe, expect, it } from 'vitest';
import {
  DEFAULT_REGISTERS,
  DEFAULT_SCIENCE_TOOLS_STATE,
  executeStatements,
  verifyRelation,
  type ScienceToolsState,
  decimalToDms,
  evaluateScienceTool,
  fractionToRecurringDecimal,
  integerRemainder,
  parseDms,
  parseFraction,
  polarToRectangular,
  primeFactorize,
  randomInteger,
  rectangularToPolar,
  recurringDecimalToFraction,
  rndFix,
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

  it('rounds to fixed decimal places or significant digits', () => {
    expect(rndFix(3.14159, 2, 'decimals')).toMatchObject({ ok: true, value: 3.14, text: '3.14' });
    expect(rndFix(-2.5, 0, 'decimals')).toMatchObject({ ok: true, value: -3, text: '-3' });
    expect(rndFix(1.005, 2, 'decimals')).toMatchObject({ ok: true, value: 1.01 });
    expect(rndFix(123456, 3, 'significant')).toMatchObject({ ok: true, value: 123000 });
    expect(rndFix(0.00123456, 3, 'significant')).toMatchObject({ ok: true, value: 0.00123 });
    expect(rndFix(1, -1, 'decimals')).toMatchObject({ ok: false });
    expect(rndFix(1, 0, 'significant')).toMatchObject({ ok: false });
    expect(rndFix(1, 1.5, 'decimals')).toMatchObject({ ok: false });
    expect(rndFix(Number.NaN, 2, 'decimals')).toMatchObject({ ok: false });
  });

  it('computes truncated integer division and remainders', () => {
    expect(integerRemainder(17, 5)).toEqual({ ok: true, quotient: 3, remainder: 2 });
    expect(integerRemainder(-7, 3)).toEqual({ ok: true, quotient: -2, remainder: -1 });
    expect(integerRemainder(7, -3)).toEqual({ ok: true, quotient: -2, remainder: 1 });
    expect(integerRemainder(0, 5)).toEqual({ ok: true, quotient: 0, remainder: 0 });
    expect(integerRemainder(5.5, 2)).toMatchObject({ ok: false });
    expect(integerRemainder(1, 0)).toMatchObject({ ok: false });
  });

  it('generates random integers with inclusive bounds and deterministic sources', () => {
    expect(randomInteger(1, 6, () => 0)).toEqual({ ok: true, value: 1 });
    expect(randomInteger(1, 6, () => 0.999999)).toEqual({ ok: true, value: 6 });
    expect(randomInteger(1, 6, () => 0.5)).toEqual({ ok: true, value: 4 });
    expect(randomInteger(5, 5, () => 0.2)).toEqual({ ok: true, value: 5 });
    expect(randomInteger(1, 6, () => 1)).toEqual({ ok: true, value: 6 });
    expect(randomInteger(6, 1)).toMatchObject({ ok: false });
    expect(randomInteger(1.5, 4)).toMatchObject({ ok: false });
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
    expect(run({ tool: 'rndfix' })).toEqual({ ok: true, rows: [{ label: '结果', value: '3.14' }] });
    expect(run({ tool: 'remainder' })).toEqual({ ok: true, rows: [{ label: '商（向零截断）', value: '3' }, { label: '余数', value: '2' }] });
    expect(run({ tool: 'random' })).toEqual({ ok: true, rows: [] });
    expect(run({ tool: 'random', randomResult: '4' })).toEqual({ ok: true, rows: [{ label: '随机整数', value: '4' }] });
    expect(run({ tool: 'random', randomMin: '7', randomMax: '2' })).toMatchObject({ ok: false });
    expect(run({ tool: 'prime', primeInput: '' })).toMatchObject({ ok: false });
  });

describe('operation verification', () => {
  it('verifies equalities and inequalities with tolerance', () => {
    expect(verifyRelation('1/3+1/6=0.5')).toMatchObject({ ok: true, relation: '=', holds: true });
    expect(verifyRelation('0.1+0.2=0.3')).toMatchObject({ ok: true, holds: true });
    expect(verifyRelation('1/3=0.333')).toMatchObject({ ok: true, holds: false });
    expect(verifyRelation('2^10=1024')).toMatchObject({ ok: true, holds: true });
    expect(verifyRelation('2+2>3')).toMatchObject({ ok: true, relation: '>', holds: true });
    expect(verifyRelation('2+2≤4')).toMatchObject({ ok: true, relation: '≤', holds: true });
    expect(verifyRelation('3≠3')).toMatchObject({ ok: true, relation: '≠', holds: false });
    expect(verifyRelation('2<2')).toMatchObject({ ok: true, relation: '<', holds: false });
    expect(verifyRelation('sqrt(4)=2')).toMatchObject({ ok: true, holds: true });
    expect(verifyRelation('A+B=5', { ...DEFAULT_REGISTERS, A: 2, B: 3 })).toMatchObject({ ok: true, holds: true });
  });

  it('reports malformed relations and expression errors', () => {
    expect(verifyRelation('1+1')).toMatchObject({ ok: false });
    expect(verifyRelation('=2')).toMatchObject({ ok: false });
    expect(verifyRelation('1/0=2')).toMatchObject({ ok: false, message: '不能除以零。' });
    expect(verifyRelation('2+2==4')).toMatchObject({ ok: true, relation: '=', holds: true });
    expect(verifyRelation('2+2!=5')).toMatchObject({ ok: true, relation: '≠', holds: true });
  });
});

describe('multi-statement execution and A-F registers', () => {
  it('executes assignments, arrows and final expressions sequentially', () => {
    const first = executeStatements('A=2\nB=A^2+1\nA+B', DEFAULT_REGISTERS);
    expect(first).toMatchObject({ ok: true, result: 7, statementCount: 3 });
    if (first.ok) { expect(first.registers.A).toBe(2); expect(first.registers.B).toBe(5); }
    const second = executeStatements('A=1; B=2; C=A+B', DEFAULT_REGISTERS);
    expect(second).toMatchObject({ ok: true, result: 3 });
    if (second.ok) expect(second.registers.C).toBe(3);
    const arrow = executeStatements('5→A\nA*2', DEFAULT_REGISTERS);
    expect(arrow).toMatchObject({ ok: true, result: 10 });
    if (arrow.ok) expect(arrow.registers.A).toBe(5);
    const asciiArrow = executeStatements('7 -> B\nB+1', DEFAULT_REGISTERS);
    expect(asciiArrow).toMatchObject({ ok: true, result: 8 });
    const continued = executeStatements('A=A+1\nA+B', { ...DEFAULT_REGISTERS, A: 10, B: 4 });
    expect(continued).toMatchObject({ ok: true, result: 15 });
    if (continued.ok) expect(continued.registers.A).toBe(11);
    expect(executeStatements('E=5\nE+1', DEFAULT_REGISTERS)).toMatchObject({ ok: true, result: 6 });
  });

  it('reports the failing statement and rejects empty input', () => {
    expect(executeStatements('A=1\nB=1/0', DEFAULT_REGISTERS)).toMatchObject({ ok: false, message: '不能除以零。', statement: 2 });
    expect(executeStatements('', DEFAULT_REGISTERS)).toMatchObject({ ok: false });
    expect(executeStatements('   \n ; ', DEFAULT_REGISTERS)).toMatchObject({ ok: false });
    expect(executeStatements('A=1+', DEFAULT_REGISTERS)).toMatchObject({ ok: false, statement: 1 });
  });
});

describe('verification, statements and complex dispatch', () => {
  it('returns rows for verification and statements', () => {
    const verify = evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'verify' }, 'RAD');
    expect(verify).toMatchObject({ ok: true });
    if (verify.ok) {
      expect(verify.rows.map(row => row.label)).toEqual(['左式', '右式', '验证结果']);
      expect(verify.rows[2].value).toBe('成立');
    }
    expect(evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'statements' }, 'RAD')).toEqual({ ok: true, rows: [] });
    const executed = executeStatements(DEFAULT_SCIENCE_TOOLS_STATE.statementInput, DEFAULT_REGISTERS);
    if (!executed.ok) throw new Error(executed.message);
    const state: ScienceToolsState = { ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'statements', registers: executed.registers, statementResult: String(executed.result), statementError: '', statementErrorIndex: 0, statementExecuted: true };
    const result = evaluateScienceTool(state, 'RAD');
    expect(result).toMatchObject({ ok: true });
    if (result.ok) {
      expect(result.rows[0]).toEqual({ label: '结果', value: '7' });
      expect(result.rows).toHaveLength(7);
      expect(result.rows.find(row => row.label === 'B')?.value).toBe('5');
    }
    expect(evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'statements', statementError: '不能除以零。', statementErrorIndex: 2 }, 'RAD')).toMatchObject({ ok: false, message: '不能除以零。', statement: 2 });
  });

  it('dispatches complex rectangular, polar and arithmetic modes', () => {
    expect(evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex' }, 'RAD')).toEqual({
      ok: true,
      rows: [
        { label: '直角形式', value: '3 + 4i' },
        { label: '模 |z|', value: '5' },
        { label: '辐角 arg z', value: '0.927295218 rad' }
      ]
    });
    const degree = evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex' }, 'DEG');
    expect(degree).toMatchObject({ ok: true });
    if (degree.ok) expect(degree.rows[2].value).toBe('53.13010235°');
    const polar = evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'polar', complexR: '2', complexAngle: '0' }, 'RAD');
    expect(polar).toMatchObject({ ok: true });
    if (polar.ok) expect(polar.rows[0].value).toBe('2');
    const arithmetic = evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'arithmetic' }, 'RAD');
    expect(arithmetic).toMatchObject({ ok: true });
    if (arithmetic.ok) expect(arithmetic.rows[0].value).toBe('11 - 2i');
    expect(evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'arithmetic', complexB: '0', complexOperator: '/' }, 'RAD')).toMatchObject({ ok: false, message: '不能除以零。' });
    expect(evaluateScienceTool({ ...DEFAULT_SCIENCE_TOOLS_STATE, tool: 'complex', complexMode: 'arithmetic', complexA: 'oops' }, 'RAD')).toMatchObject({ ok: false });
  });
});

});
