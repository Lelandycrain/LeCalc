import { describe, expect, it } from 'vitest';
import { evaluateDistribution } from './distributions';

function value(result: ReturnType<typeof evaluateDistribution>, index = 0): number {
  if (!result.ok) throw new Error(result.message);
  return result.rows[index].value;
}

describe('probability distributions', () => {
  it('computes binomial PMF/CDF for scalar and listed x values', () => {
    expect(value(evaluateDistribution({ type: 'binomial-pmf', xs: [2], n: 5, p: 0.5 }))).toBeCloseTo(0.3125, 10);
    expect(value(evaluateDistribution({ type: 'binomial-cdf', xs: [2], n: 5, p: 0.5 }))).toBeCloseTo(0.5, 10);
    const list = evaluateDistribution({ type: 'binomial-pmf', xs: [0, 1, 2], n: 5, p: 0.5 });
    expect(list.ok).toBe(true);
    if (list.ok) {
      const listed = list.rows.map(row => row.value);
      expect(listed).toHaveLength(3);
      [0.03125, 0.15625, 0.3125].forEach((expected, index) => expect(listed[index]).toBeCloseTo(expected, 10));
    }
    expect(value(evaluateDistribution({ type: 'binomial-cdf', xs: [5], n: 5, p: 0.3 }))).toBeCloseTo(1, 12);
    expect(value(evaluateDistribution({ type: 'binomial-pmf', xs: [0], n: 4, p: 0 }))).toBe(1);
  });

  it('computes normal PDF/CDF and inverse normal quantiles', () => {
    const pdf = value(evaluateDistribution({ type: 'normal-pdf', xs: [0], mu: 0, sigma: 1 }));
    expect(pdf).toBeCloseTo(0.3989422804, 8);
    expect(value(evaluateDistribution({ type: 'normal-cdf', lower: undefined, upper: 0, mu: 0, sigma: 1 }))).toBeCloseTo(0.5, 8);
    expect(value(evaluateDistribution({ type: 'normal-cdf', lower: -1.96, upper: 1.96, mu: 0, sigma: 1 }))).toBeCloseTo(0.950004, 5);
    expect(value(evaluateDistribution({ type: 'normal-inv', probability: 0.975, mu: 0, sigma: 1 }))).toBeCloseTo(1.9599639845, 6);
    expect(value(evaluateDistribution({ type: 'normal-cdf', lower: undefined, upper: undefined, mu: 3, sigma: 2 }))).toBeCloseTo(1, 12);
  });

  it('computes Poisson PMF/CDF and validates parameters', () => {
    expect(value(evaluateDistribution({ type: 'poisson-pmf', xs: [1], lambda: 2 }))).toBeCloseTo(0.2706705665, 9);
    expect(value(evaluateDistribution({ type: 'poisson-cdf', xs: [1], lambda: 2 }))).toBeCloseTo(0.4060058497, 9);
    expect(value(evaluateDistribution({ type: 'poisson-cdf', xs: [0], lambda: 2 }))).toBeCloseTo(0.1353352832, 9);
    expect(evaluateDistribution({ type: 'poisson-pmf', xs: [1.5], lambda: 2 })).toMatchObject({ ok: false });
    expect(evaluateDistribution({ type: 'poisson-pmf', xs: [1], lambda: 0 })).toMatchObject({ ok: false });
  });

  it('rejects invalid bounds, domains, parameter values and oversized lists', () => {
    expect(evaluateDistribution({ type: 'normal-cdf', lower: 2, upper: 1, mu: 0, sigma: 1 })).toMatchObject({ ok: false });
    expect(evaluateDistribution({ type: 'normal-pdf', xs: [0], mu: 0, sigma: 0 })).toMatchObject({ ok: false });
    expect(evaluateDistribution({ type: 'normal-inv', probability: 1, mu: 0, sigma: 1 })).toMatchObject({ ok: false });
    expect(evaluateDistribution({ type: 'binomial-pmf', xs: [-1], n: 5, p: 0.5 })).toMatchObject({ ok: false });
    expect(evaluateDistribution({ type: 'binomial-pmf', xs: [0], n: 5, p: 1.5 })).toMatchObject({ ok: false });
    expect(evaluateDistribution({ type: 'binomial-pmf', xs: Array.from({ length: 46 }, (_, index) => index % 6), n: 5, p: 0.5 })).toMatchObject({ ok: false });
  });
});
