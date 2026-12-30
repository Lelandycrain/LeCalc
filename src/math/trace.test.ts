import { describe, expect, it } from 'vitest';
import { traceCurveAtX } from './trace';
import type { SampledCurve } from './types';

describe('graph trace sampling', () => {
  it('interpolates explicit curves and ignores gaps', () => {
    const curve: SampledCurve = {
      id: 'a',
      explicit: true,
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 2, y: 4 },
        { x: 3, y: null },
        { x: 4, y: 16 }
      ]
    };
    expect(traceCurveAtX(curve, 0.5)).toEqual([0.5]);
    expect(traceCurveAtX(curve, 1.5)).toEqual([2.5]);
    expect(traceCurveAtX(curve, 3)).toEqual([]);
    expect(traceCurveAtX(curve, 4)).toEqual([16]);
    expect(traceCurveAtX(curve, -1)).toEqual([]);
    expect(traceCurveAtX(curve, 5)).toEqual([]);
  });

  it('returns every implicit intersection, sorted and deduplicated', () => {
    const circle: SampledCurve = {
      id: 'c',
      explicit: false,
      segments: [
        [-1, 2, 1, 2],
        [1, -2, -1, -2],
        [-1, 2, 1, 2],
        [2, 1, 2, 2]
      ]
    };
    expect(traceCurveAtX(circle, 0)).toEqual([-2, 2]);
    expect(traceCurveAtX(circle, 2)).toEqual([1, 2]);
    expect(traceCurveAtX(circle, 3)).toEqual([]);
  });

  it('caps implicit hits and tolerates degenerate segments', () => {
    const curve: SampledCurve = {
      id: 'd',
      segments: [[1, 1, 1, 2], [0, 0, 2, 6], [0, 1, 2, 7], [0, 2, 2, 8]]
    };
    expect(traceCurveAtX(curve, 1, 2)).toEqual([1, 2]);
  });
});
