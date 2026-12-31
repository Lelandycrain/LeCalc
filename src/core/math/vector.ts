export type Vector = number[];

export type VectorOperation = 'add' | 'subtract' | 'scalar' | 'dot' | 'cross' | 'magnitude' | 'unit' | 'angle';

export const VECTOR_OPERATIONS: VectorOperation[] = ['add', 'subtract', 'scalar', 'dot', 'cross', 'magnitude', 'unit', 'angle'];

export type VectorParseOutcome = { ok: true; vector: Vector } | { ok: false; message: string };
export type VectorOutcome = { ok: true; vector: Vector } | { ok: false; message: string };
export type VectorScalarOutcome = { ok: true; value: number } | { ok: false; message: string };

export type VectorOperationOutcome =
  | { ok: true; kind: 'vector'; vector: Vector; latex: string }
  | { ok: true; kind: 'scalar'; value: number; quantity: 'scalar' | 'radians' }
  | { ok: false; message: string };

function scalarText(value: number): string {
  const rounded = Number(value.toPrecision(10));
  if (Object.is(rounded, -0)) return '0';
  const text = rounded.toString();
  if (!/[eE]/.test(text)) return text;
  const [mantissa, exponent] = text.toLowerCase().split('e');
  return mantissa + '\\times10^{' + Number(exponent) + '}';
}

export function vectorToLatex(vector: Vector): string {
  return '\\begin{pmatrix}' + vector.map(scalarText).join(' \\\\ ') + '\\end{pmatrix}';
}

/** Parse 2D or 3D vector components; optionally require a specific dimension. */
export function parseVector(text: string, dimension?: 2 | 3): VectorParseOutcome {
  const tokens = text.split(/[\s,，;；]+/).filter(Boolean);
  if (tokens.length === 0) return { ok: false, message: '请输入向量分量。' };
  if (dimension != null && tokens.length !== dimension) {
    return { ok: false, message: dimension === 2 ? '2D 向量需要 2 个分量（用逗号或空格分隔）。' : '3D 向量需要 3 个分量（用逗号或空格分隔）。' };
  }
  if (dimension == null && tokens.length !== 2 && tokens.length !== 3) return { ok: false, message: '向量需要 2 或 3 个分量（用逗号或空格分隔）。' };
  const vector = tokens.map(Number);
  if (vector.some(value => !Number.isFinite(value))) return { ok: false, message: '向量中有无法识别的数字。' };
  return { ok: true, vector };
}

function sameDimension(a: Vector, b: Vector): boolean {
  return a.length === b.length;
}

export function addVectors(a: Vector, b: Vector): VectorOutcome {
  if (!sameDimension(a, b)) return { ok: false, message: '两个向量的维数必须相同。' };
  return { ok: true, vector: a.map((value, index) => value + b[index]) };
}

export function subtractVectors(a: Vector, b: Vector): VectorOutcome {
  if (!sameDimension(a, b)) return { ok: false, message: '两个向量的维数必须相同。' };
  return { ok: true, vector: a.map((value, index) => value - b[index]) };
}

export function scalarMultiplyVector(a: Vector, scalar: number): VectorOutcome {
  if (!Number.isFinite(scalar)) return { ok: false, message: '标量必须是有限数字。' };
  return { ok: true, vector: a.map(value => value * scalar) };
}

export function dotProduct(a: Vector, b: Vector): VectorScalarOutcome {
  if (!sameDimension(a, b)) return { ok: false, message: '两个向量的维数必须相同。' };
  let sum = 0;
  for (let index = 0; index < a.length; index++) sum += a[index] * b[index];
  return { ok: true, value: sum };
}

export function crossProduct(a: Vector, b: Vector): VectorOutcome {
  if (a.length !== 3 || b.length !== 3) return { ok: false, message: '叉积只对 3 维向量有定义。' };
  return { ok: true, vector: [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ] };
}

export function vectorMagnitude(a: Vector): VectorScalarOutcome {
  return { ok: true, value: Math.sqrt(a.reduce((sum, value) => sum + value * value, 0)) };
}

export function unitVector(a: Vector): VectorOutcome {
  const magnitude = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0));
  if (!(magnitude > 1e-12)) return { ok: false, message: '零向量没有单位向量。' };
  return { ok: true, vector: a.map(value => value / magnitude) };
}

/** Angle between two vectors in radians, clamped to [0, pi]. */
export function vectorAngle(a: Vector, b: Vector): VectorScalarOutcome {
  if (!sameDimension(a, b)) return { ok: false, message: '两个向量的维数必须相同。' };
  const ma = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0));
  const mb = Math.sqrt(b.reduce((sum, value) => sum + value * value, 0));
  if (!(ma > 1e-12) || !(mb > 1e-12)) return { ok: false, message: '零向量没有定义的夹角。' };
  let dot = 0;
  for (let index = 0; index < a.length; index++) dot += a[index] * b[index];
  const cosine = Math.max(-1, Math.min(1, dot / (ma * mb)));
  return { ok: true, value: Math.acos(cosine) };
}

export interface VectorOperationInput {
  operation: VectorOperation;
  a?: Vector;
  b?: Vector;
  scalar?: number;
}

export function evaluateVectorOperation(input: VectorOperationInput): VectorOperationOutcome {
  const vectorResult = (outcome: VectorOutcome): VectorOperationOutcome => outcome.ok
    ? { ok: true, kind: 'vector', vector: outcome.vector, latex: vectorToLatex(outcome.vector) }
    : outcome;
  if (!input.a) return { ok: false, message: '请输入向量 A。' };
  if (input.operation === 'scalar') return vectorResult(scalarMultiplyVector(input.a, input.scalar ?? NaN));
  if (input.operation === 'magnitude') {
    const outcome = vectorMagnitude(input.a);
    return outcome.ok ? { ok: true, kind: 'scalar', value: outcome.value, quantity: 'scalar' } : outcome;
  }
  if (input.operation === 'unit') return vectorResult(unitVector(input.a));
  if (!input.b) return { ok: false, message: '请输入向量 B。' };
  if (input.operation === 'add') return vectorResult(addVectors(input.a, input.b));
  if (input.operation === 'subtract') return vectorResult(subtractVectors(input.a, input.b));
  if (input.operation === 'cross') return vectorResult(crossProduct(input.a, input.b));
  if (input.operation === 'dot') {
    const outcome = dotProduct(input.a, input.b);
    return outcome.ok ? { ok: true, kind: 'scalar', value: outcome.value, quantity: 'scalar' } : outcome;
  }
  const outcome = vectorAngle(input.a, input.b);
  return outcome.ok ? { ok: true, kind: 'scalar', value: outcome.value, quantity: 'radians' } : outcome;
}
