import { describe, expect, it } from 'vitest';
import {
  addMatrices,
  determinant,
  evaluateMatrixOperation,
  identityMatrix,
  inverseMatrix,
  matrixToLatex,
  multiplyMatrices,
  parseMatrix,
  scalarMultiplyMatrix,
  subtractMatrices,
  transposeMatrix
} from './matrix';

describe('matrix parsing', () => {
  it('parses newline and semicolon rows with spaces or commas', () => {
    const parsed = parseMatrix('1, 2\n3 4');
    expect(parsed).toMatchObject({ ok: true, rows: 2, cols: 2 });
    if (parsed.ok) expect(parsed.matrix).toEqual([[1, 2], [3, 4]]);
    const semicolon = parseMatrix('1 2; 3 4; 5 6');
    expect(semicolon.ok).toBe(true);
    if (semicolon.ok) expect(semicolon.matrix[2]).toEqual([5, 6]);
  });

  it('rejects jagged rows, non-numbers, empty input and oversized matrices', () => {
    expect(parseMatrix('1 2\n3')).toMatchObject({ ok: false, line: 2 });
    expect(parseMatrix('1 x')).toMatchObject({ ok: false, line: 1 });
    expect(parseMatrix('')).toMatchObject({ ok: false });
    expect(parseMatrix('1 2 3 4 5')).toMatchObject({ ok: false });
    expect(parseMatrix(Array.from({ length: 5 }, () => '1 2').join('\n'))).toMatchObject({ ok: false });
  });
});

describe('matrix arithmetic', () => {
  it('adds, subtracts and multiplies matrices', () => {
    const a = [[1, 2], [3, 4]];
    const b = [[5, 6], [7, 8]];
    expect(addMatrices(a, b)).toEqual({ ok: true, matrix: [[6, 8], [10, 12]] });
    expect(subtractMatrices(b, a)).toEqual({ ok: true, matrix: [[4, 4], [4, 4]] });
    expect(multiplyMatrices([[1, 2, 3], [4, 5, 6]], [[7, 8], [9, 10], [11, 12]]))
      .toEqual({ ok: true, matrix: [[58, 64], [139, 154]] });
  });

  it('scales and transposes matrices', () => {
    expect(scalarMultiplyMatrix([[1, 2], [3, 4]], 2)).toEqual({ ok: true, matrix: [[2, 4], [6, 8]] });
    expect(transposeMatrix([[1, 2, 3], [4, 5, 6]])).toEqual({ ok: true, matrix: [[1, 4], [2, 5], [3, 6]] });
    expect(scalarMultiplyMatrix([[1]], Number.NaN)).toMatchObject({ ok: false });
  });

  it('rejects mismatched sizes', () => {
    expect(addMatrices([[1, 2]], [[1], [2]])).toMatchObject({ ok: false });
    expect(multiplyMatrices([[1, 2]], [[3, 4]])).toMatchObject({ ok: false });
    expect(evaluateMatrixOperation({ operation: 'multiply', a: [[1, 2]], b: [[3, 4]] })).toMatchObject({ ok: false });
  });
});

describe('matrix determinant and inverse', () => {
  it('computes 1x1 to 4x4 determinants', () => {
    expect(determinant([[5]])).toEqual({ ok: true, value: 5 });
    expect(determinant([[2, 1], [1, 3]])).toEqual({ ok: true, value: 5 });
    const d3 = determinant([[6, 1, 1], [4, -2, 5], [2, 8, 7]]);
    expect(d3.ok).toBe(true);
    if (d3.ok) expect(d3.value).toBeCloseTo(-306, 8);
    const d4 = determinant([[3, 2, 0, 1], [4, 0, 1, 2], [3, 0, 2, 1], [9, 2, 3, 1]]);
    expect(d4.ok).toBe(true);
    if (d4.ok) expect(d4.value).toBeCloseTo(24, 8);
  });

  it('inverts non-singular matrices and rejects singular or non-square ones', () => {
    const inverse = inverseMatrix([[4, 7], [2, 6]]);
    expect(inverse.ok).toBe(true);
    if (inverse.ok) {
      expect(inverse.matrix[0][0]).toBeCloseTo(0.6, 10);
      expect(inverse.matrix[0][1]).toBeCloseTo(-0.7, 10);
      expect(inverse.matrix[1][0]).toBeCloseTo(-0.2, 10);
      expect(inverse.matrix[1][1]).toBeCloseTo(0.4, 10);
    }
    expect(inverseMatrix([[1, 2], [2, 4]])).toMatchObject({ ok: false });
    expect(inverseMatrix([[1, 2, 3], [4, 5, 6]])).toMatchObject({ ok: false });
    expect(determinant([[1, 2, 3], [4, 5, 6]])).toMatchObject({ ok: false });
  });

  it('builds identity matrices and validates size', () => {
    expect(identityMatrix(3)).toEqual({ ok: true, matrix: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] });
    expect(identityMatrix(0)).toMatchObject({ ok: false });
    expect(identityMatrix(5)).toMatchObject({ ok: false });
    expect(identityMatrix(1.5)).toMatchObject({ ok: false });
  });
});

describe('matrix evaluation and LaTeX', () => {
  it('returns LaTeX matrices and scalar determinant results', () => {
    const latex = matrixToLatex([[1, 0], [0, 1]]);
    expect(latex).toContain('\\begin{pmatrix}');
    expect(latex).toContain('1 & 0');
    expect(latex).toContain('\\\\');
    expect(evaluateMatrixOperation({ operation: 'determinant', a: [[2, 1], [1, 3]] })).toEqual({ ok: true, kind: 'scalar', value: 5 });
    expect(evaluateMatrixOperation({ operation: 'identity', size: 2 })).toMatchObject({ ok: true, kind: 'matrix', matrix: [[1, 0], [0, 1]] });
    expect(evaluateMatrixOperation({ operation: 'add' })).toMatchObject({ ok: false });
  });
});
