import { describe, expect, it } from 'vitest';
import {
  addVectors,
  crossProduct,
  dotProduct,
  evaluateVectorOperation,
  parseVector,
  scalarMultiplyVector,
  subtractVectors,
  unitVector,
  vectorAngle,
  vectorMagnitude,
  vectorToLatex
} from './vector';

describe('vector calculations', () => {
  it('parses 2D and 3D components and enforces the selected dimension', () => {
    expect(parseVector('3, 4')).toEqual({ ok: true, vector: [3, 4] });
    expect(parseVector('1 2 3', 3)).toEqual({ ok: true, vector: [1, 2, 3] });
    expect(parseVector('1 2 3', 2)).toMatchObject({ ok: false });
    expect(parseVector('1', undefined)).toMatchObject({ ok: false });
    expect(parseVector('x 2')).toMatchObject({ ok: false });
    expect(parseVector('')).toMatchObject({ ok: false });
  });

  it('adds, subtracts and scales vectors', () => {
    expect(addVectors([1, 2, 3], [4, 5, 6])).toEqual({ ok: true, vector: [5, 7, 9] });
    expect(subtractVectors([4, 5, 6], [1, 2, 3])).toEqual({ ok: true, vector: [3, 3, 3] });
    expect(scalarMultiplyVector([1, -2, 3], 2)).toEqual({ ok: true, vector: [2, -4, 6] });
    expect(scalarMultiplyVector([1], Number.NaN)).toMatchObject({ ok: false });
  });

  it('computes dot products, cross products and magnitudes', () => {
    expect(dotProduct([1, 2, 3], [4, -5, 6])).toEqual({ ok: true, value: 12 });
    expect(crossProduct([1, 2, 3], [4, -5, 6])).toEqual({ ok: true, vector: [27, 6, -13] });
    const magnitude = vectorMagnitude([3, 4]);
    expect(magnitude).toEqual({ ok: true, value: 5 });
    const diagonal = vectorMagnitude([1, 2, 2]);
    if (diagonal.ok) expect(diagonal.value).toBeCloseTo(3, 12);
  });

  it('computes unit vectors and clamped angles in radians', () => {
    expect(unitVector([3, 4])).toEqual({ ok: true, vector: [0.6, 0.8] });
    const right = vectorAngle([1, 0], [0, 1]);
    expect(right.ok).toBe(true);
    if (right.ok) expect(right.value).toBeCloseTo(Math.PI / 2, 12);
    const opposite = vectorAngle([1, 0], [-1, 0]);
    if (opposite.ok) expect(opposite.value).toBeCloseTo(Math.PI, 12);
    const parallel = vectorAngle([1, 0], [2, 0]);
    if (parallel.ok) expect(parallel.value).toBeCloseTo(0, 12);
  });

  it('rejects mismatched dimensions, zero vectors and 2D cross products', () => {
    expect(addVectors([1, 2], [1, 2, 3])).toMatchObject({ ok: false });
    expect(dotProduct([1, 2], [1, 2, 3])).toMatchObject({ ok: false });
    expect(crossProduct([1, 2], [3, 4])).toMatchObject({ ok: false });
    expect(unitVector([0, 0])).toMatchObject({ ok: false });
    expect(vectorAngle([0, 0], [1, 2])).toMatchObject({ ok: false });
    expect(vectorAngle([1, 0], [1, 2, 3])).toMatchObject({ ok: false });
  });

  it('returns vector/scalar evaluation outcomes and LaTeX', () => {
    expect(vectorToLatex([1, 2])).toContain('\\begin{pmatrix}');
    expect(evaluateVectorOperation({ operation: 'cross', a: [1, 2, 3], b: [4, -5, 6] })).toMatchObject({ ok: true, kind: 'vector', vector: [27, 6, -13] });
    expect(evaluateVectorOperation({ operation: 'dot', a: [1, 2, 3], b: [4, -5, 6] })).toEqual({ ok: true, kind: 'scalar', value: 12, quantity: 'scalar' });
    const angle = evaluateVectorOperation({ operation: 'angle', a: [1, 0], b: [0, 1] });
    expect(angle).toMatchObject({ ok: true, kind: 'scalar', quantity: 'radians' });
    if (angle.ok && angle.kind === 'scalar') expect(angle.value).toBeCloseTo(Math.PI / 2, 12);
    expect(evaluateVectorOperation({ operation: 'magnitude', a: [3, 4] })).toEqual({ ok: true, kind: 'scalar', value: 5, quantity: 'scalar' });
    expect(evaluateVectorOperation({ operation: 'add' })).toMatchObject({ ok: false });
  });
});
