export type DistributionType =
  | 'binomial-pmf' | 'binomial-cdf'
  | 'normal-pdf' | 'normal-cdf' | 'normal-inv'
  | 'poisson-pmf' | 'poisson-cdf';

export type DistributionInput =
  | { type: 'binomial-pmf' | 'binomial-cdf'; xs: number[]; n: number; p: number }
  | { type: 'normal-pdf'; xs: number[]; mu: number; sigma: number }
  | { type: 'normal-cdf'; lower?: number; upper?: number; mu: number; sigma: number }
  | { type: 'normal-inv'; probability: number; mu: number; sigma: number }
  | { type: 'poisson-pmf' | 'poisson-cdf'; xs: number[]; lambda: number };

export interface DistributionRow {
  label: string;
  value: number;
}

export type DistributionOutcome =
  | { ok: true; rows: DistributionRow[] }
  | { ok: false; message: string };

const MAX_LIST = 45;

function lgamma(x: number): number {
  const coefficients = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  const shifted = x - 1;
  let sum = coefficients[0];
  const t = shifted + 7.5;
  for (let index = 1; index < 9; index++) sum += coefficients[index] / (shifted + index);
  return 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t + Math.log(sum);
}

function erfSmall(x: number): number {
  // Maclaurin series: erf(x) = 2/sqrt(pi) * sum (-1)^n x^(2n+1)/(n!(2n+1)).
  let term = x;
  let sum = term;
  const xx = x * x;
  for (let n = 1; n < 300; n++) {
    term *= -xx / n;
    const contribution = term / (2 * n + 1);
    sum += contribution;
    if (Math.abs(contribution) < 1e-18 * Math.abs(sum)) break;
  }
  return (2 / Math.sqrt(Math.PI)) * sum;
}

function erfcLarge(x: number): number {
  // Modified Lentz evaluation of erfc(x) = exp(-x^2)/sqrt(pi) / (x + (1/2)/(x + 1/(x + (3/2)/(x + ...)))).
  const tiny = 1e-300;
  let f = x;
  if (f === 0) f = tiny;
  let c = f;
  let d = 0;
  for (let i = 1; i < 400; i++) {
    const a = i / 2;
    d = x + a * d; if (Math.abs(d) < tiny) d = tiny;
    c = x + a / c; if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const delta = c * d;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return Math.exp(-x * x) / (Math.sqrt(Math.PI) * f);
}

function erf(x: number): number {
  if (!Number.isFinite(x)) return x < 0 ? -1 : 1;
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  return sign * (ax < 2 ? erfSmall(ax) : 1 - erfcLarge(ax));
}

function normalCdfStandard(x: number): number {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

function normalPdfStandard(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function normalQuantileStandard(p: number): number {
  // Peter Acklam's rational approximation, followed by a Halley refinement.
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  let x: number;
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 0.97575) {
    const q = p - 0.5;
    const r = q * q;
    x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const error = normalCdfStandard(x) - p;
  const derivative = normalPdfStandard(x);
  if (derivative > 0 && Number.isFinite(error)) x -= error / derivative;
  return x;
}

function betacf(a: number, b: number, x: number): number {
  const maxIterations = 200;
  const eps = 3e-14;
  const tiny = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - qab * x / qap;
  if (Math.abs(d) < tiny) d = tiny;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= maxIterations; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const step = d * c;
    h *= step;
    if (Math.abs(step - 1) < eps) break;
  }
  return h;
}

function regularizedIncompleteBeta(x: number, a: number, b: number): number {
  if (!(x > 0)) return 0;
  if (x >= 1) return 1;
  const factor = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log1p(-x));
  if (x < (a + 1) / (a + b + 2)) return factor * betacf(a, b, x) / a;
  return 1 - factor * betacf(b, a, 1 - x) / b;
}

function regularizedIncompleteGammaP(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let sum = 1 / a;
    let term = sum;
    for (let n = 1; n <= 300; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
  }
  const tiny = 1e-300;
  let b = x + 1 - a;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 300; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b; if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c; if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const step = d * c;
    h *= step;
    if (Math.abs(step - 1) < 1e-15) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
}

function binomialPmf(n: number, p: number, k: number): number {
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  return Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log1p(-p));
}

function binomialCdf(n: number, p: number, k: number): number {
  if (k >= n) return 1;
  if (p === 0) return 1;
  if (p === 1) return k >= n ? 1 : 0;
  return regularizedIncompleteBeta(1 - p, n - k, k + 1);
}

function poissonPmf(lambda: number, k: number): number {
  return Math.exp(-lambda + k * Math.log(lambda) - lgamma(k + 1));
}

/** Upper regularized incomplete gamma Q(a, x), evaluated directly for x >= a + 1. */
function regularizedIncompleteGammaQ(a: number, x: number): number {
  if (x <= 0) return 1;
  if (x < a + 1) return 1 - regularizedIncompleteGammaP(a, x);
  const tiny = 1e-300;
  let b = x + 1 - a;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 300; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b; if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c; if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const step = d * c;
    h *= step;
    if (Math.abs(step - 1) < 1e-15) break;
  }
  return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
}

function numberText(value: number): string {
  const rounded = Number(value.toPrecision(10));
  return Object.is(rounded, -0) ? '0' : rounded.toString();
}

function listX(xs: number[]): DistributionOutcome | null {
  if (xs.length === 0) return { ok: false, message: '请输入至少一个 x 值。' };
  if (xs.length > MAX_LIST) return { ok: false, message: '最多输入 45 个 x 值。' };
  if (xs.some(x => !Number.isFinite(x))) return { ok: false, message: '参数必须是有限数字。' };
  return null;
}

export function evaluateDistribution(input: DistributionInput): DistributionOutcome {
  if (input.type === 'binomial-pmf' || input.type === 'binomial-cdf') {
    const invalid = listX(input.xs);
    if (invalid) return invalid;
    if (!Number.isFinite(input.n) || !Number.isInteger(input.n) || input.n < 0) return { ok: false, message: '二项分布的 N 必须是非负整数。' };
    if (!Number.isFinite(input.p) || input.p < 0 || input.p > 1) return { ok: false, message: '二项分布的成功概率 p 必须在 0 到 1 之间。' };
    if (input.xs.some(x => !Number.isInteger(x) || x < 0 || x > input.n)) return { ok: false, message: '二项分布的 x 必须是 0 到 N 之间的整数。' };
    const rows = input.xs.map(x => ({
      label: input.type === 'binomial-pmf' ? 'P(X = ' + numberText(x) + ')' : 'P(X ≤ ' + numberText(x) + ')',
      value: input.type === 'binomial-pmf' ? binomialPmf(input.n, input.p, x) : binomialCdf(input.n, input.p, x)
    }));
    return { ok: true, rows };
  }
  if (input.type === 'poisson-pmf' || input.type === 'poisson-cdf') {
    const invalid = listX(input.xs);
    if (invalid) return invalid;
    if (!Number.isFinite(input.lambda) || input.lambda <= 0) return { ok: false, message: '泊松分布的 λ 必须大于 0。' };
    if (input.xs.some(x => !Number.isInteger(x) || x < 0)) return { ok: false, message: '泊松分布的 x 必须是非负整数。' };
    const rows = input.xs.map(x => ({
      label: input.type === 'poisson-pmf' ? 'P(X = ' + numberText(x) + ')' : 'P(X ≤ ' + numberText(x) + ')',
      value: input.type === 'poisson-pmf' ? poissonPmf(input.lambda, x) : regularizedIncompleteGammaQ(x + 1, input.lambda)
    }));
    return { ok: true, rows };
  }
  // The discrete branches use grouped literal unions, so narrow the remaining
  // normal types explicitly before reading their shared parameters.
  if (input.type !== 'normal-pdf' && input.type !== 'normal-cdf' && input.type !== 'normal-inv') {
    return { ok: false, message: '未知的分布类型。' };
  }
  if (!Number.isFinite(input.mu) || !Number.isFinite(input.sigma)) return { ok: false, message: '参数必须是有限数字。' };
  if (!(input.sigma > 0)) return { ok: false, message: '正态分布的标准差 σ 必须大于 0。' };
  if (input.type === 'normal-pdf') {
    const invalid = listX(input.xs);
    if (invalid) return invalid;
    return { ok: true, rows: input.xs.map(x => ({ label: 'f(' + numberText(x) + ')', value: normalPdfStandard((x - input.mu) / input.sigma) / input.sigma })) };
  }
  if (input.type === 'normal-inv') {
    if (!Number.isFinite(input.probability) || input.probability <= 0 || input.probability >= 1) return { ok: false, message: '正态分位数的概率必须在 0 到 1 之间。' };
    return { ok: true, rows: [{ label: 'x (p = ' + numberText(input.probability) + ')', value: input.mu + input.sigma * normalQuantileStandard(input.probability) }] };
  }
  if (input.lower != null && !Number.isFinite(input.lower)) return { ok: false, message: '参数必须是有限数字。' };
  if (input.upper != null && !Number.isFinite(input.upper)) return { ok: false, message: '参数必须是有限数字。' };
  if (input.lower != null && input.upper != null && input.lower > input.upper) return { ok: false, message: '正态分布 CDF 的下限不能大于上限。' };
  const lower = input.lower ?? -Infinity;
  const upper = input.upper ?? Infinity;
  const value = normalCdfStandard((upper - input.mu) / input.sigma) - normalCdfStandard((lower - input.mu) / input.sigma);
  const lowerLabel = input.lower == null ? '-∞' : numberText(input.lower);
  const upperLabel = input.upper == null ? '∞' : numberText(input.upper);
  const label = input.lower == null && input.upper == null ? 'P(-∞ < X < ∞)' : input.lower == null ? 'P(X ≤ ' + upperLabel + ')' : input.upper == null ? 'P(X > ' + lowerLabel + ')' : 'P(' + lowerLabel + ' < X ≤ ' + upperLabel + ')';
  return { ok: true, rows: [{ label, value }] };
}
