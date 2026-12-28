import { describe, expect, it } from 'vitest';
import { sampleGraphExpressions } from './graph';

const view = { xMin: -5, xMax: 5, yMin: -5, yMax: 5 };

describe('graph sampling', () => {
  it('samples explicit functions and respects angle mode', () => {
    const [curve] = sampleGraphExpressions([{ id: 'a', latex: 'y=x^2' }], view, 'RAD', 121);
    expect(curve.explicit).toBe(true);
    expect(curve.points?.length).toBe(121);
    const nearTwo = curve.points?.find(point => Math.abs(point.x - 2) < 0.05);
    expect(nearTwo?.y).toBeGreaterThan(3.7);
    expect(nearTwo?.y).toBeLessThan(4.3);
    const [sin] = sampleGraphExpressions([{ id: 's', latex: 'y=\\sin x' }], { xMin: 0, xMax: 1, yMin: -1, yMax: 1 }, 'DEG', 30);
    expect(sin.points?.length).toBe(30);
  });

  it('samples implicit relations as contour segments', () => {
    const [curve] = sampleGraphExpressions([{ id: 'c', latex: 'x^2+y^2=4' }], view, 'RAD', 100);
    expect(curve.explicit).toBe(false);
    expect((curve.segments?.length ?? 0)).toBeGreaterThan(20);
    const sample = curve.segments?.[10];
    expect(sample).toBeDefined();
    if (sample) {
      const radius = Math.hypot((sample[0] + sample[2]) / 2, (sample[1] + sample[3]) / 2);
      expect(radius).toBeGreaterThan(1.7);
      expect(radius).toBeLessThan(2.3);
    }
  }, 20000);

  it('breaks the path at a pole instead of connecting across it', () => {
    const [curve] = sampleGraphExpressions([{ id: 'r', latex: 'y=1/x' }], view, 'RAD', 201);
    const nearZero = curve.points?.filter(point => Math.abs(point.x) < 0.02) ?? [];
    expect(nearZero.some(point => point.y === null)).toBe(true);
    const finiteNearZero = nearZero.filter(point => point.y !== null && Math.abs(point.y) < 10);
    expect(finiteNearZero.length).toBe(0);
  });

  it('reports unsupported or invalid expressions per curve', () => {
    const curves = sampleGraphExpressions([{ id: 'bad', latex: 'y=' }], view, 'RAD', 20);
    expect(curves[0].error).toBeTruthy();
  });
});
