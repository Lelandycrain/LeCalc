import { describe, expect, it } from 'vitest';
import { describeDataset, parseStatsDataset, regressionFit, type StatsPoint } from './statistics';

const points = (values: number[]): StatsPoint[] => values.map(x => ({ x, freq: 1 }));

describe('statistics data parser', () => {
  it('accepts a plain x list, newline data and frequency rows', () => {
    const list = parseStatsDataset('1, 2 3\n4', 'single', false);
    expect(list.ok).toBe(true);
    if (list.ok) expect(list.points.map(point => point.x)).toEqual([1, 2, 3, 4]);
    const frequencies = parseStatsDataset('1 2\n2 3\n3 1', 'single', true);
    expect(frequencies).toMatchObject({ ok: true, columns: 2 });
    if (frequencies.ok) expect(frequencies.points[1]).toEqual({ x: 2, freq: 3 });
    const dual = parseStatsDataset('1,2\n2,4\n3,6', 'dual', false);
    expect(dual).toMatchObject({ ok: true });
    if (dual.ok) expect(dual.points[2]).toEqual({ x: 3, y: 6, freq: 1 });
  });

  it('rejects column mismatches, non-numeric cells, zero frequencies and oversized lists', () => {
    expect(parseStatsDataset('1', 'dual', false)).toMatchObject({ ok: false });
    expect(parseStatsDataset('1 2', 'single', false)).toMatchObject({ ok: true });
    expect(parseStatsDataset('1 2\n3', 'single', true)).toMatchObject({ ok: false, line: 2 });
    expect(parseStatsDataset('1 x', 'dual', false)).toMatchObject({ ok: false, line: 1 });
    expect(parseStatsDataset('1 0', 'single', true)).toMatchObject({ ok: false, line: 1 });
    expect(parseStatsDataset(Array.from({ length: 161 }, (_, index) => index + 1).join(' '), 'single', false)).toMatchObject({ ok: false });
    expect(parseStatsDataset('', 'single', false)).toMatchObject({ ok: false });
  });
});

describe('descriptive statistics', () => {
  it('computes mean, deviations, quartiles and sums for single-variable data', () => {
    const result = describeDataset(points([1, 2, 3, 4, 5]), 'single');
    expect(result.n).toBe(5);
    expect(result.x.mean).toBe(3);
    expect(result.x.populationSd).toBeCloseTo(Math.sqrt(2), 12);
    expect(result.x.sampleSd).toBeCloseTo(Math.sqrt(2.5), 12);
    expect(result.x.q1).toBe(2);
    expect(result.x.median).toBe(3);
    expect(result.x.q3).toBe(4);
    expect(result.x.sum).toBe(15);
    expect(result.x.sumSquares).toBe(55);
  });

  it('honours frequencies and reports dual covariance/correlation', () => {
    const weighted = describeDataset([{ x: 1, freq: 2 }, { x: 2, freq: 3 }, { x: 3, freq: 1 }], 'single');
    expect(weighted.n).toBe(6);
    expect(weighted.x.mean).toBeCloseTo(11 / 6, 12);
    const dual = describeDataset([{ x: 1, y: 2, freq: 1 }, { x: 2, y: 4, freq: 1 }, { x: 3, y: 6, freq: 1 }], 'dual');
    expect(dual.correlation).toBeCloseTo(1, 12);
    expect(dual.covariance).toBeCloseTo(2, 12);
    expect(dual.y?.mean).toBe(4);
  });
});

function fit(values: Array<[number, number]>, type: Parameters<typeof regressionFit>[1]) {
  const result = regressionFit(values.map(([x, y]) => ({ x, y, freq: 1 })), type);
  if (!result.ok) throw new Error(type + ': ' + result.message);
  return result;
}

describe('regression models', () => {
  it('fits linear and quadratic models', () => {
    const linear = fit([[1, 3], [2, 5], [3, 7], [4, 9]], 'linear');
    expect(linear.coefficients.a).toBeCloseTo(2, 10);
    expect(linear.coefficients.b).toBeCloseTo(1, 10);
    expect(linear.r2).toBeCloseTo(1, 10);
    const quadratic = fit([[-2, 3], [-1, 2], [0, 3], [1, 6], [2, 11]], 'quadratic');
    expect(quadratic.coefficients.a).toBeCloseTo(1, 9);
    expect(quadratic.coefficients.b).toBeCloseTo(2, 9);
    expect(quadratic.coefficients.c).toBeCloseTo(3, 9);
    expect(quadratic.r2).toBeCloseTo(1, 9);
  });

  it('fits logarithmic, exponential, power and inverse models', () => {
    const xs = [1, 2, 4, 8];
    const log = fit(xs.map(x => [x, 2 + 3 * Math.log(x)]), 'logarithmic');
    expect(log.coefficients.a).toBeCloseTo(2, 9);
    expect(log.coefficients.b).toBeCloseTo(3, 9);
    expect(log.r2).toBeCloseTo(1, 9);
    const exp = fit([1, 2, 3, 4].map(x => [x, 2 * Math.exp(0.5 * x)]), 'exponential');
    expect(exp.coefficients.a).toBeCloseTo(2, 8);
    expect(exp.coefficients.b).toBeCloseTo(0.5, 8);
    const expAb = fit([1, 2, 3, 4].map(x => [x, 2 * Math.pow(3, x)]), 'exponential-ab');
    expect(expAb.coefficients.a).toBeCloseTo(2, 8);
    expect(expAb.coefficients.b).toBeCloseTo(3, 8);
    const power = fit([1, 2, 3, 4].map(x => [x, 2 * Math.pow(x, 3)]), 'power');
    expect(power.coefficients.a).toBeCloseTo(2, 8);
    expect(power.coefficients.b).toBeCloseTo(3, 8);
    const inverse = fit([1, 2, 4, 8].map(x => [x, 2 + 3 / x]), 'inverse');
    expect(inverse.coefficients.a).toBeCloseTo(2, 9);
    expect(inverse.coefficients.b).toBeCloseTo(3, 9);
    expect(inverse.equationLatex).toContain('y\\approx');
  });

  it('rejects invalid domains and unstable designs', () => {
    expect(regressionFit([{ x: 0, y: 1, freq: 1 }, { x: 1, y: 2, freq: 1 }], 'logarithmic')).toMatchObject({ ok: false });
    expect(regressionFit([{ x: 1, y: -1, freq: 1 }, { x: 2, y: 2, freq: 1 }], 'exponential')).toMatchObject({ ok: false });
    expect(regressionFit([{ x: -1, y: 2, freq: 1 }, { x: 2, y: 4, freq: 1 }], 'power')).toMatchObject({ ok: false });
    expect(regressionFit([{ x: 0, y: 2, freq: 1 }, { x: 2, y: 4, freq: 1 }], 'inverse')).toMatchObject({ ok: false });
    expect(regressionFit([{ x: 1, y: 2, freq: 1 }, { x: 1, y: 4, freq: 1 }], 'linear')).toMatchObject({ ok: false });
    expect(regressionFit([{ x: 1, y: 2, freq: 1 }, { x: 2, y: 4, freq: 1 }], 'quadratic')).toMatchObject({ ok: false });
  });
});
