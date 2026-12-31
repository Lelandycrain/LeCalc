import type { AngleMode } from './types';

export interface ComplexNumber {
  re: number;
  im: number;
}

export type ComplexParseOutcome =
  | { ok: true; value: ComplexNumber }
  | { ok: false; message: string };

export type ComplexOperator = '+' | '-' | '*' | '/' | '^';

function formatNumber(value: number, digits = 10): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Number(value.toPrecision(digits));
  return Object.is(rounded, -0) ? '0' : rounded.toString();
}

export function parseComplex(text: string): ComplexParseOutcome {
  const compact = text.trim().replace(/\s+/g, '').replace(/[jJ]/g, 'i').replace(/I/g, 'i');
  if (!compact) return { ok: false, message: '请输入复数，例如 3+4i。' };
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(compact)) return { ok: true, value: { re: Number(compact), im: 0 } };
  const imaginaryOnly = /^([+-]?)(\d*\.?\d*)i$/.exec(compact);
  if (imaginaryOnly) {
    const digits = imaginaryOnly[2];
    let coefficient = digits === '' ? 1 : Number(digits);
    if (imaginaryOnly[1] === '-') coefficient = -coefficient;
    if (!Number.isFinite(coefficient)) return { ok: false, message: '复数格式不正确，例如 3+4i。' };
    return { ok: true, value: { re: 0, im: coefficient } };
  }
  const both = /^([+-]?(?:\d+\.?\d*|\.\d+))([+-])(\d*\.?\d*)i$/.exec(compact);
  if (both) {
    const re = Number(both[1]);
    let im = both[3] === '' ? 1 : Number(both[3]);
    if (both[2] === '-') im = -im;
    if (!Number.isFinite(re) || !Number.isFinite(im)) return { ok: false, message: '复数格式不正确，例如 3+4i。' };
    return { ok: true, value: { re, im } };
  }
  return { ok: false, message: '复数格式不正确，例如 3+4i。' };
}

export function formatComplex(value: ComplexNumber, digits = 10): string {
  const reText = formatNumber(value.re, digits);
  const imAbsText = formatNumber(Math.abs(value.im), digits);
  if (imAbsText === '0') return reText;
  const imaginary = imAbsText === '1' ? 'i' : imAbsText + 'i';
  if (reText === '0') return (value.im < 0 ? '-' : '') + imaginary;
  return reText + (value.im < 0 ? ' - ' : ' + ') + imaginary;
}

export type ComplexOutcome =
  | { ok: true; value: ComplexNumber }
  | { ok: false; message: string };

export function complexArithmetic(a: ComplexNumber, b: ComplexNumber, operator: Exclude<ComplexOperator, '^'>): ComplexOutcome {
  let result: ComplexNumber;
  if (operator === '+') result = { re: a.re + b.re, im: a.im + b.im };
  else if (operator === '-') result = { re: a.re - b.re, im: a.im - b.im };
  else if (operator === '*') result = { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
  else {
    const denominator = b.re * b.re + b.im * b.im;
    if (denominator === 0) return { ok: false, message: '不能除以零。' };
    result = { re: (a.re * b.re + a.im * b.im) / denominator, im: (a.im * b.re - a.re * b.im) / denominator };
  }
  if (!Number.isFinite(result.re) || !Number.isFinite(result.im)) return { ok: false, message: '结果不是有限数字。' };
  return { ok: true, value: result };
}


export function complexConjugate(value: ComplexNumber): ComplexNumber {
  return { re: value.re, im: -value.im };
}

export function complexReciprocal(value: ComplexNumber): ComplexOutcome {
  const denominator = value.re * value.re + value.im * value.im;
  if (denominator === 0) return { ok: false, message: '不能除以零。' };
  const result = { re: value.re / denominator, im: -value.im / denominator };
  if (!Number.isFinite(result.re) || !Number.isFinite(result.im)) return { ok: false, message: '结果不是有限数字。' };
  return { ok: true, value: result };
}

export function complexPower(base: ComplexNumber, exponent: number): ComplexOutcome {
  if (!Number.isInteger(exponent)) return { ok: false, message: '幂指数需要是整数，例如 2 或 -3。' };
  if (Math.abs(exponent) > 1000) return { ok: false, message: '幂指数过大，绝对值不能超过 1000。' };
  if (base.re === 0 && base.im === 0) {
    if (exponent < 0) return { ok: false, message: '不能除以零。' };
    if (exponent === 0) return { ok: false, message: '0 的 0 次幂没有定义。' };
    return { ok: true, value: { re: 0, im: 0 } };
  }
  if (exponent === 0) return { ok: true, value: { re: 1, im: 0 } };
  const factor = exponent < 0 ? complexReciprocal(base) : { ok: true as const, value: base };
  if (!factor.ok) return factor;
  let count = Math.abs(exponent);
  let result: ComplexNumber = { re: 1, im: 0 };
  let current = factor.value;
  while (count > 0) {
    if (count % 2 === 1) {
      const multiplied = complexArithmetic(result, current, '*');
      if (!multiplied.ok) return multiplied;
      result = multiplied.value;
    }
    count = Math.floor(count / 2);
    if (count > 0) {
      const squared = complexArithmetic(current, current, '*');
      if (!squared.ok) return squared;
      current = squared.value;
    }
  }
  return { ok: true, value: result };
}
export function complexFromPolar(radius: number, angle: number, angleMode: AngleMode): ComplexOutcome {
  if (!Number.isFinite(radius) || !Number.isFinite(angle)) return { ok: false, message: '请输入有限数字。' };
  const radians = angleMode === 'DEG' ? angle * Math.PI / 180 : angle;
  const value = { re: radius * Math.cos(radians), im: radius * Math.sin(radians) };
  if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) return { ok: false, message: '结果不是有限数字。' };
  return { ok: true, value };
}

export function complexModulus(value: ComplexNumber): number {
  return Math.hypot(value.re, value.im);
}

/** Argument in radians, range (-pi, pi]. */
export function complexArgument(value: ComplexNumber): number {
  return Math.atan2(value.im, value.re);
}

/** Format a complex value as r ∠ θ using the current angle mode. */
export function formatComplexPolar(value: ComplexNumber, angleMode: AngleMode, digits = 10): string {
  const angle = angleMode === 'DEG' ? complexArgument(value) * 180 / Math.PI : complexArgument(value);
  return formatNumber(complexModulus(value), digits) + ' ∠ ' + formatNumber(angle, digits) + (angleMode === 'DEG' ? '°' : ' rad');
}
