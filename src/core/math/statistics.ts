export type StatsMode = 'single' | 'dual';

export type RegressionType = 'linear' | 'quadratic' | 'logarithmic' | 'exponential' | 'exponential-ab' | 'power' | 'inverse';

export interface StatsPoint {
  x: number;
  y?: number;
  /** Positive integer frequency used as a regression weight. */
  freq: number;
}

export type DatasetParseOutcome =
  | { ok: true; points: StatsPoint[]; columns: number; limit: number; isList: boolean }
  | { ok: false; message: string; line?: number };

export const REGRESSION_TYPES: RegressionType[] = ['linear', 'quadratic', 'logarithmic', 'exponential', 'exponential-ab', 'power', 'inverse'];

function columnSpec(mode: StatsMode, frequency: boolean): { columns: number; limit: number; message: string } {
  if (mode === 'single' && !frequency) return { columns: 1, limit: 160, message: '单变量数据每行只能写 1 个数字（x）。' };
  if (mode === 'single') return { columns: 2, limit: 80, message: '带频数的单变量数据每行需要 2 个数字（x 和频数）。' };
  if (!frequency) return { columns: 2, limit: 80, message: '双变量数据每行需要 2 个数字（x 和 y）。' };
  return { columns: 3, limit: 53, message: '带频数的双变量数据每行需要 3 个数字（x、y 和频数）。' };
}

function parseNumericTokens(text: string): string[] {
  return text.split(/[,，;；\s]+/).filter(Boolean);
}

/**
 * Parse pasted statistics data. Semicolons, commas, spaces and tabs separate
 * columns; rows are newline-separated except for a plain single-variable list,
 * where the whole text is one list of x values.
 */
export function parseStatsDataset(text: string, mode: StatsMode, frequency: boolean): DatasetParseOutcome {
  const spec = columnSpec(mode, frequency);
  if (!text.trim()) return { ok: false, message: '请输入至少一行数据。' };
  if (mode === 'single' && !frequency) {
    const values = parseNumericTokens(text).map(Number);
    if (values.length === 0) return { ok: false, message: '请输入至少一行数据。' };
    if (values.some(value => !Number.isFinite(value))) return { ok: false, message: '数据中有无法识别的数字。' };
    if (values.length > spec.limit) return { ok: false, message: '数据行数超过上限。' };
    return { ok: true, points: values.map(x => ({ x, freq: 1 })), columns: 1, limit: spec.limit, isList: true };
  }

  const points: StatsPoint[] = [];
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index++) {
    const raw = lines[index].trim();
    if (!raw) continue;
    const tokens = parseNumericTokens(raw);
    if (tokens.length !== spec.columns) return { ok: false, message: spec.message, line: index + 1 };
    const values = tokens.map(Number);
    if (values.some(value => !Number.isFinite(value))) return { ok: false, message: '数据中有无法识别的数字。', line: index + 1 };
    if (points.length >= spec.limit) return { ok: false, message: '数据行数超过上限。' };
    const freq = frequency ? values[values.length - 1] : 1;
    if (!Number.isInteger(freq) || freq < 1) return { ok: false, message: '频数必须是正整数。', line: index + 1 };
    if (mode === 'single') points.push({ x: values[0], freq });
    else points.push({ x: values[0], y: values[1], freq });
  }
  if (points.length === 0) return { ok: false, message: '请输入至少一行数据。' };
  return { ok: true, points, columns: spec.columns, limit: spec.limit, isList: false };
}

export interface StatsColumn {
  n: number;
  sum: number;
  sumSquares: number;
  mean: number;
  populationVariance: number;
  populationSd: number;
  sampleVariance: number | null;
  sampleSd: number | null;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
}

export interface DescriptiveStats {
  mode: StatsMode;
  rows: number;
  n: number;
  x: StatsColumn;
  y?: StatsColumn;
  /** Sample covariance when n > 1. */
  covariance: number | null;
  /** Weighted Pearson correlation when both columns vary. */
  correlation: number | null;
}

interface WeightedValue { value: number; weight: number; }

function weightedQuantile(sorted: WeightedValue[], total: number, probability: number): number {
  const position = (total - 1) * probability + 1;
  const lowerRank = Math.floor(position);
  const upperRank = Math.ceil(position);
  const atRank = (rank: number) => {
    let cumulative = 0;
    for (const item of sorted) {
      cumulative += item.weight;
      if (cumulative >= rank) return item.value;
    }
    return sorted[sorted.length - 1]?.value ?? 0;
  };
  const lower = atRank(lowerRank);
  if (upperRank === lowerRank) return lower;
  return lower + (position - lowerRank) * (atRank(upperRank) - lower);
}

function summarizeColumn(values: WeightedValue[]): { column: StatsColumn; centeredSum: number } {
  const total = values.reduce((sum, item) => sum + item.weight, 0);
  const sum = values.reduce((acc, item) => acc + item.value * item.weight, 0);
  const sumSquares = values.reduce((acc, item) => acc + item.value * item.value * item.weight, 0);
  const mean = sum / total;
  const centeredSum = values.reduce((acc, item) => { const d = item.value - mean; return acc + d * d * item.weight; }, 0);
  const populationVariance = centeredSum / total;
  const sampleVariance = total > 1 ? centeredSum / (total - 1) : null;
  const sorted = [...values].sort((a, b) => a.value - b.value);
  const column: StatsColumn = {
    n: total,
    sum,
    sumSquares,
    mean,
    populationVariance,
    populationSd: Math.sqrt(populationVariance),
    sampleVariance,
    sampleSd: sampleVariance == null ? null : Math.sqrt(sampleVariance),
    min: sorted[0].value,
    q1: weightedQuantile(sorted, total, 0.25),
    median: weightedQuantile(sorted, total, 0.5),
    q3: weightedQuantile(sorted, total, 0.75),
    max: sorted[sorted.length - 1].value
  };
  return { column, centeredSum };
}

export function describeDataset(points: readonly StatsPoint[], mode: StatsMode): DescriptiveStats {
  if (points.length === 0) throw new RangeError('No data points');
  const xValues = points.map(point => ({ value: point.x, weight: point.freq }));
  const xSummary = summarizeColumn(xValues);
  const n = xSummary.column.n;
  if (mode === 'single') {
    return { mode, rows: points.length, n, x: xSummary.column, covariance: null, correlation: null };
  }
  const yPoints = points.map(point => ({ value: point.y as number, weight: point.freq }));
  const ySummary = summarizeColumn(yPoints);
  const xMean = xSummary.column.mean;
  const yMean = ySummary.column.mean;
  const cross = points.reduce((acc, point) => acc + (point.x - xMean) * ((point.y as number) - yMean) * point.freq, 0);
  const covariance = n > 1 ? cross / (n - 1) : null;
  const correlation = xSummary.centeredSum > 0 && ySummary.centeredSum > 0
    ? cross / Math.sqrt(xSummary.centeredSum * ySummary.centeredSum)
    : null;
  return { mode, rows: points.length, n, x: xSummary.column, y: ySummary.column, covariance, correlation };
}

export interface RegressionCoefficients { a: number; b: number; c?: number; }

export interface RegressionSuccess {
  ok: true;
  type: RegressionType;
  coefficients: RegressionCoefficients;
  /** R² on the original y scale, or null when y does not vary. */
  r2: number | null;
  equationLatex: string;
}

export type RegressionOutcome = RegressionSuccess | { ok: false; message: string };

interface WeightedFit { intercept: number; slope: number; }

function linearWeightedFit(us: number[], vs: number[], weights: number[]): WeightedFit | null {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const uBar = us.reduce((acc, value, index) => acc + value * weights[index], 0) / total;
  const vBar = vs.reduce((acc, value, index) => acc + value * weights[index], 0) / total;
  let sxx = 0;
  let sxy = 0;
  for (let index = 0; index < us.length; index++) {
    const du = us[index] - uBar;
    sxx += du * du * weights[index];
    sxy += du * (vs[index] - vBar) * weights[index];
  }
  if (!(sxx > 0) || !Number.isFinite(sxx) || !Number.isFinite(sxy)) return null;
  const slope = sxy / sxx;
  const intercept = vBar - slope * uBar;
  return Number.isFinite(slope) && Number.isFinite(intercept) ? { intercept, slope } : null;
}

function solve3(matrix: number[][], rhs: number[]): number[] | null {
  const a = matrix.map((row, index) => [...row, rhs[index]]);
  for (let column = 0; column < 3; column++) {
    let pivot = column;
    for (let row = column + 1; row < 3; row++) if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row;
    if (Math.abs(a[pivot][column]) < 1e-14) return null;
    [a[column], a[pivot]] = [a[pivot], a[column]];
    const divisor = a[column][column];
    for (let j = column; j < 4; j++) a[column][j] /= divisor;
    for (let row = 0; row < 3; row++) {
      if (row === column) continue;
      const factor = a[row][column];
      for (let j = column; j < 4; j++) a[row][j] -= factor * a[column][j];
    }
  }
  return [a[0][3], a[1][3], a[2][3]];
}

function quadraticWeightedFit(xs: number[], ys: number[], weights: number[]): RegressionCoefficients | null {
  if (new Set(xs).size < 3) return null;
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const xBar = xs.reduce((acc, value, index) => acc + value * weights[index], 0) / total;
  const zs = xs.map(value => value - xBar);
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
  for (let index = 0; index < zs.length; index++) {
    const z = zs[index]; const w = weights[index]; const y = ys[index];
    const z2 = z * z;
    s0 += w; s1 += w * z; s2 += w * z2; s3 += w * z2 * z; s4 += w * z2 * z2;
    t0 += w * y; t1 += w * z * y; t2 += w * z2 * y;
  }
  const solution = solve3([[s0, s1, s2], [s1, s2, s3], [s2, s3, s4]], [t0, t1, t2]);
  if (!solution) return null;
  const [c, bCentered, a] = solution;
  const b = bCentered - 2 * a * xBar;
  const cOriginal = c - bCentered * xBar + a * xBar * xBar;
  if (![a, b, cOriginal].every(Number.isFinite)) return null;
  return { a, b, c: cOriginal };
}

function formatNumber(value: number): string {
  const rounded = Number(value.toPrecision(10));
  const text = rounded.toString();
  if (!/[eE]/.test(text)) return Object.is(rounded, -0) ? '0' : text;
  const [mantissa, exponent] = text.toLowerCase().split('e');
  return mantissa + '\\times10^{' + Number(exponent) + '}';
}

function additiveTerms(terms: Array<{ value: number; body: string }>): string {
  let out = '';
  for (const term of terms) {
    if (term.value === 0) continue;
    const sign = term.value < 0 ? '-' : (out ? '+' : '');
    const magnitude = Math.abs(term.value);
    if (term.body && magnitude === 1) out += sign + term.body;
    else out += sign + formatNumber(magnitude) + term.body;
  }
  return out || '0';
}

function regressionEquation(type: RegressionType, coefficients: RegressionCoefficients): string {
  if (type === 'linear') return 'y\\approx ' + additiveTerms([{ value: coefficients.a, body: 'x' }, { value: coefficients.b, body: '' }]);
  if (type === 'quadratic') return 'y\\approx ' + additiveTerms([{ value: coefficients.a, body: 'x^{2}' }, { value: coefficients.b, body: 'x' }, { value: coefficients.c ?? 0, body: '' }]);
  if (type === 'logarithmic') return 'y\\approx ' + additiveTerms([{ value: coefficients.a, body: '' }, { value: coefficients.b, body: '\\ln x' }]);
  if (type === 'exponential') return 'y\\approx ' + formatNumber(coefficients.a) + 'e^{' + formatNumber(coefficients.b) + 'x}';
  if (type === 'exponential-ab') return 'y\\approx ' + formatNumber(coefficients.a) + '\\cdot ' + formatNumber(coefficients.b) + '^{x}';
  if (type === 'power') return 'y\\approx ' + formatNumber(coefficients.a) + 'x^{' + formatNumber(coefficients.b) + '}';
  const sign = coefficients.b < 0 ? '-' : '+';
  return 'y\\approx ' + formatNumber(coefficients.a) + sign + formatNumber(Math.abs(coefficients.b)) + '/x';
}

export function regressionFit(points: readonly StatsPoint[], type: RegressionType): RegressionOutcome {
  if (points.length === 0) return { ok: false, message: '请输入至少一行数据。' };
  if (points.some(point => point.y == null || !Number.isFinite(point.y))) return { ok: false, message: '回归计算需要双变量数据。' };
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y as number);
  const weights = points.map(point => point.freq);
  if (xs.some(x => !Number.isFinite(x)) || ys.some(y => !Number.isFinite(y))) return { ok: false, message: '数据中有无法识别的数字。' };
  let coefficients: RegressionCoefficients | null = null;
  let valid = true;
  if (type === 'linear') {
    const fit = linearWeightedFit(xs, ys, weights);
    coefficients = fit ? { a: fit.slope, b: fit.intercept } : null;
  } else if (type === 'quadratic') {
    coefficients = quadraticWeightedFit(xs, ys, weights);
  } else if (type === 'logarithmic') {
    valid = xs.every(x => x > 0);
    if (valid) { const fit = linearWeightedFit(xs.map(Math.log), ys, weights); coefficients = fit ? { a: fit.intercept, b: fit.slope } : null; }
  } else if (type === 'exponential') {
    valid = ys.every(y => y > 0);
    if (valid) { const fit = linearWeightedFit(xs, ys.map(Math.log), weights); coefficients = fit ? { a: Math.exp(fit.intercept), b: fit.slope } : null; }
  } else if (type === 'exponential-ab') {
    valid = ys.every(y => y > 0);
    if (valid) { const fit = linearWeightedFit(xs, ys.map(Math.log), weights); coefficients = fit ? { a: Math.exp(fit.intercept), b: Math.exp(fit.slope) } : null; }
  } else if (type === 'power') {
    valid = xs.every(x => x > 0) && ys.every(y => y > 0);
    if (valid) { const fit = linearWeightedFit(xs.map(Math.log), ys.map(Math.log), weights); coefficients = fit ? { a: Math.exp(fit.intercept), b: fit.slope } : null; }
  } else {
    valid = xs.every(x => x !== 0);
    if (valid) { const fit = linearWeightedFit(xs.map(x => 1 / x), ys, weights); coefficients = fit ? { a: fit.intercept, b: fit.slope } : null; }
  }
  if (!valid) {
    return { ok: false, message: type === 'logarithmic' ? '对数回归要求所有 x > 0。' : type === 'exponential' || type === 'exponential-ab' ? '指数回归要求所有 y > 0。' : type === 'power' ? '乘方回归要求所有 x > 0 且 y > 0。' : '逆回归要求所有 x ≠ 0。' };
  }
  if (!coefficients) return { ok: false, message: '数据不足以拟合该回归模型。' };
  const predicts = points.map(point => {
    const x = point.x;
    if (type === 'linear') return coefficients!.a * x + coefficients!.b;
    if (type === 'quadratic') return coefficients!.a * x * x + coefficients!.b * x + (coefficients!.c ?? 0);
    if (type === 'logarithmic') return coefficients!.a + coefficients!.b * Math.log(x);
    if (type === 'exponential') return coefficients!.a * Math.exp(coefficients!.b * x);
    if (type === 'exponential-ab') return coefficients!.a * Math.pow(coefficients!.b, x);
    if (type === 'power') return coefficients!.a * Math.pow(x, coefficients!.b);
    return coefficients!.a + coefficients!.b / x;
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const yBar = ys.reduce((acc, y, index) => acc + y * weights[index], 0) / total;
  const sse = ys.reduce((acc, y, index) => acc + weights[index] * Math.pow(y - predicts[index], 2), 0);
  const sst = ys.reduce((acc, y, index) => acc + weights[index] * Math.pow(y - yBar, 2), 0);
  const r2 = sst > 0 && Number.isFinite(sse) && Number.isFinite(sst) ? 1 - sse / sst : null;
  return { ok: true, type, coefficients, r2, equationLatex: regressionEquation(type, coefficients) };
}
