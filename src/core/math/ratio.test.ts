import { describe, expect, it } from 'vitest';
import { solveRatio } from './ratio';

describe('ratio solver', () => {
  it('finds a third or fourth proportional', () => {
    expect(solveRatio('find-third', 3, 8, 12)).toEqual({ ok: true, value: 4.5 });
    expect(solveRatio('find-fourth', 1, 2, 10)).toEqual({ ok: true, value: 20 });
    expect(solveRatio('find-third', 0, 8, 12)).toEqual({ ok: true, value: 0 });
  });

  it('rejects zero divisors and non-finite input', () => {
    expect(solveRatio('find-third', 3, 0, 12)).toMatchObject({ ok: false });
    expect(solveRatio('find-fourth', 0, 2, 10)).toMatchObject({ ok: false });
    expect(solveRatio('find-fourth', 1, NaN, 10)).toMatchObject({ ok: false });
    expect(solveRatio('find-third', 1, 3, Infinity)).toMatchObject({ ok: false });
  });
});
