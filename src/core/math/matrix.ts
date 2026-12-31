export type Matrix = number[][];

export type MatrixOperation = 'add' | 'subtract' | 'multiply' | 'scalar' | 'transpose' | 'determinant' | 'inverse' | 'identity';

export const MATRIX_OPERATIONS: MatrixOperation[] = ['add', 'subtract', 'multiply', 'scalar', 'transpose', 'determinant', 'inverse', 'identity'];

export const MAX_MATRIX_DIMENSION = 4;

export type MatrixParseOutcome =
  | { ok: true; matrix: Matrix; rows: number; cols: number }
  | { ok: false; message: string; line?: number };

export type MatrixOutcome = { ok: true; matrix: Matrix } | { ok: false; message: string };
export type ScalarOutcome = { ok: true; value: number } | { ok: false; message: string };

export type MatrixOperationOutcome =
  | { ok: true; kind: 'matrix'; matrix: Matrix; latex: string }
  | { ok: true; kind: 'scalar'; value: number }
  | { ok: false; message: string };

function finiteEntries(matrix: Matrix): boolean {
  return matrix.every(row => row.every(value => Number.isFinite(value)));
}

function entriesText(value: number): string {
  const rounded = Number(value.toPrecision(10));
  if (Object.is(rounded, -0)) return '0';
  const text = rounded.toString();
  if (!/[eE]/.test(text)) return text;
  const [mantissa, exponent] = text.toLowerCase().split('e');
  return mantissa + '\\times10^{' + Number(exponent) + '}';
}

export function matrixToLatex(matrix: Matrix): string {
  const body = matrix.map(row => row.map(entriesText).join(' & ')).join(' \\\\ ');
  return '\\begin{pmatrix}' + body + '\\end{pmatrix}';
}

/** Parse rows separated by newlines or semicolons; columns by spaces or commas. */
export function parseMatrix(text: string): MatrixParseOutcome {
  if (!text.trim()) return { ok: false, message: '请输入矩阵数据。' };
  const lines = text.split(/[\n;；]+/).map(line => line.trim()).filter(Boolean);
  if (lines.length === 0) return { ok: false, message: '请输入矩阵数据。' };
  if (lines.length > MAX_MATRIX_DIMENSION) return { ok: false, message: '矩阵最多 4 行。' };
  const matrix: Matrix = [];
  let columns = 0;
  for (let index = 0; index < lines.length; index++) {
    const tokens = lines[index].split(/[\s,，]+/).filter(Boolean);
    if (tokens.length === 0) continue;
    if (tokens.length > MAX_MATRIX_DIMENSION) return { ok: false, message: '矩阵最多 4 列。', line: index + 1 };
    if (index === 0) columns = tokens.length;
    else if (tokens.length !== columns) return { ok: false, message: '矩阵每一行的列数必须相同。', line: index + 1 };
    const values = tokens.map(Number);
    if (values.some(value => !Number.isFinite(value))) return { ok: false, message: '矩阵中有无法识别的数字。', line: index + 1 };
    matrix.push(values);
  }
  if (matrix.length === 0) return { ok: false, message: '请输入矩阵数据。' };
  return { ok: true, matrix, rows: matrix.length, cols: columns };
}

export function addMatrices(a: Matrix, b: Matrix): MatrixOutcome {
  if (a.length !== b.length || a[0].length !== b[0].length) return { ok: false, message: '矩阵 A 与 B 的尺寸必须相同。' };
  return { ok: true, matrix: a.map((row, r) => row.map((value, c) => value + b[r][c])) };
}

export function subtractMatrices(a: Matrix, b: Matrix): MatrixOutcome {
  if (a.length !== b.length || a[0].length !== b[0].length) return { ok: false, message: '矩阵 A 与 B 的尺寸必须相同。' };
  return { ok: true, matrix: a.map((row, r) => row.map((value, c) => value - b[r][c])) };
}

export function multiplyMatrices(a: Matrix, b: Matrix): MatrixOutcome {
  if (a[0].length !== b.length) return { ok: false, message: '矩阵 A 的列数必须等于矩阵 B 的行数。' };
  const result: Matrix = Array.from({ length: a.length }, () => Array.from({ length: b[0].length }, () => 0));
  for (let r = 0; r < a.length; r++) {
    for (let c = 0; c < b[0].length; c++) {
      let sum = 0;
      for (let k = 0; k < a[0].length; k++) sum += a[r][k] * b[k][c];
      result[r][c] = sum;
    }
  }
  return { ok: true, matrix: result };
}

export function scalarMultiplyMatrix(a: Matrix, scalar: number): MatrixOutcome {
  if (!Number.isFinite(scalar)) return { ok: false, message: '标量必须是有限数字。' };
  return { ok: true, matrix: a.map(row => row.map(value => value * scalar)) };
}

export function transposeMatrix(a: Matrix): MatrixOutcome {
  return { ok: true, matrix: a[0].map((_, c) => a.map(row => row[c])) };
}

function squareCheck(a: Matrix, message: string): { ok: false; message: string } | null {
  if (a.length !== a[0].length) return { ok: false, message };
  return null;
}

export function determinant(a: Matrix): ScalarOutcome {
  const invalid = squareCheck(a, '行列式只对方阵有定义。');
  if (invalid) return invalid;
  const n = a.length;
  const m = a.map(row => [...row]);
  let det = 1;
  for (let column = 0; column < n; column++) {
    let pivot = column;
    for (let row = column + 1; row < n; row++) if (Math.abs(m[row][column]) > Math.abs(m[pivot][column])) pivot = row;
    if (Math.abs(m[pivot][column]) < 1e-12) return { ok: true, value: 0 };
    if (pivot !== column) { [m[column], m[pivot]] = [m[pivot], m[column]]; det = -det; }
    det *= m[column][column];
    for (let row = column + 1; row < n; row++) {
      const factor = m[row][column] / m[column][column];
      for (let c = column + 1; c < n; c++) m[row][c] -= factor * m[column][c];
    }
  }
  return { ok: true, value: Object.is(det, -0) ? 0 : det };
}

export function inverseMatrix(a: Matrix): MatrixOutcome {
  const invalid = squareCheck(a, '逆矩阵只对非奇异方阵有定义。');
  if (invalid) return invalid;
  const n = a.length;
  const m = a.map((row, index) => [...row, ...Array.from({ length: n }, (_, c) => (c === index ? 1 : 0))]);
  for (let column = 0; column < n; column++) {
    let pivot = column;
    for (let row = column + 1; row < n; row++) if (Math.abs(m[row][column]) > Math.abs(m[pivot][column])) pivot = row;
    if (Math.abs(m[pivot][column]) < 1e-12) return { ok: false, message: '矩阵是奇异的，无法求逆。' };
    [m[column], m[pivot]] = [m[pivot], m[column]];
    const divisor = m[column][column];
    for (let c = 0; c < 2 * n; c++) m[column][c] /= divisor;
    for (let row = 0; row < n; row++) {
      if (row === column) continue;
      const factor = m[row][column];
      if (factor === 0) continue;
      for (let c = 0; c < 2 * n; c++) m[row][c] -= factor * m[column][c];
    }
  }
  return { ok: true, matrix: m.map(row => row.slice(n)) };
}

export function identityMatrix(size: number): MatrixOutcome {
  if (!Number.isInteger(size) || size < 1 || size > MAX_MATRIX_DIMENSION) return { ok: false, message: '阶数必须是 1 到 4 的整数。' };
  return { ok: true, matrix: Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => (r === c ? 1 : 0))) };
}

export interface MatrixOperationInput {
  operation: MatrixOperation;
  a?: Matrix;
  b?: Matrix;
  scalar?: number;
  size?: number;
}

export function evaluateMatrixOperation(input: MatrixOperationInput): MatrixOperationOutcome {
  const matrixResult = (outcome: MatrixOutcome): MatrixOperationOutcome => outcome.ok
    ? { ok: true, kind: 'matrix', matrix: outcome.matrix, latex: matrixToLatex(outcome.matrix) }
    : outcome;
  const scalarResult = (outcome: ScalarOutcome): MatrixOperationOutcome => outcome.ok
    ? { ok: true, kind: 'scalar', value: outcome.value }
    : outcome;
  if (input.operation === 'identity') return matrixResult(identityMatrix(input.size ?? NaN));
  if (!input.a) return { ok: false, message: '请输入矩阵 A。' };
  if (input.operation === 'scalar') return matrixResult(scalarMultiplyMatrix(input.a, input.scalar ?? NaN));
  if (input.operation === 'transpose') return matrixResult(transposeMatrix(input.a));
  if (input.operation === 'determinant') return scalarResult(determinant(input.a));
  if (input.operation === 'inverse') return matrixResult(inverseMatrix(input.a));
  if (!input.b) return { ok: false, message: '请输入矩阵 B。' };
  if (input.operation === 'add') return matrixResult(addMatrices(input.a, input.b));
  if (input.operation === 'subtract') return matrixResult(subtractMatrices(input.a, input.b));
  return matrixResult(multiplyMatrices(input.a, input.b));
}

export function matricesFinite(matrix: Matrix): boolean {
  return finiteEntries(matrix);
}
