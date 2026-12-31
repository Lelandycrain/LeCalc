import type { AngleMode } from './types';
import { evaluateNumericExpression } from './dataTable';
import {
  complexArithmetic,
  complexArgument,
  complexFromPolar,
  complexModulus,
  formatComplex,
  parseComplex,
  type ComplexOperator
} from './complexNumbers';

export type ScienceToolId = 'dms' | 'polar' | 'recurring' | 'prime' | 'engineering' | 'rndfix' | 'remainder' | 'random' | 'verify' | 'statements' | 'complex';

export const SCIENCE_TOOL_IDS: ScienceToolId[] = ['dms', 'polar', 'recurring', 'prime', 'engineering', 'rndfix', 'remainder', 'random', 'verify', 'statements', 'complex'];

export type DmsMode = 'decimal-to-dms' | 'dms-to-decimal';
export type PolarMode = 'polar-to-rectangular' | 'rectangular-to-polar';
export type RecurringMode = 'recurring-to-fraction' | 'fraction-to-decimal';
export type RndFixMode = 'decimals' | 'significant';
export type ComplexMode = 'rectangular' | 'polar' | 'arithmetic';
export type RelationOperator = '=' | '≠' | '<' | '≤' | '>' | '≥';

export interface Registers {
  A: number;
  B: number;
  C: number;
  D: number;
  E: number;
  F: number;
}

export const DEFAULT_REGISTERS: Registers = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };

export interface ScienceToolsState {
  tool: ScienceToolId;
  dmsMode: DmsMode;
  dmsInput: string;
  polarMode: PolarMode;
  polarFirst: string;
  polarSecond: string;
  recurringMode: RecurringMode;
  recurringInput: string;
  primeInput: string;
  engineeringInput: string;
  rndfixInput: string;
  rndfixDigits: string;
  rndfixMode: RndFixMode;
  remainderA: string;
  remainderB: string;
  randomMin: string;
  randomMax: string;
  randomResult: string;
  verifyInput: string;
  statementInput: string;
  registers: Registers;
  statementResult: string;
  statementError: string;
  statementErrorIndex: number;
  statementExecuted: boolean;
  complexMode: ComplexMode;
  complexRe: string;
  complexIm: string;
  complexR: string;
  complexAngle: string;
  complexA: string;
  complexB: string;
  complexOperator: ComplexOperator;
}

export const DEFAULT_SCIENCE_TOOLS_STATE: ScienceToolsState = {
  tool: 'dms',
  dmsMode: 'decimal-to-dms',
  dmsInput: '12.5',
  polarMode: 'polar-to-rectangular',
  polarFirst: '2',
  polarSecond: '0.7853981634',
  recurringMode: 'recurring-to-fraction',
  recurringInput: '0.1(6)',
  primeInput: '360',
  engineeringInput: '12345',
  rndfixInput: '3.14159',
  rndfixDigits: '2',
  rndfixMode: 'decimals',
  remainderA: '17',
  remainderB: '5',
  randomMin: '1',
  randomMax: '6',
  randomResult: '',
  verifyInput: '1/3+1/6=0.5',
  statementInput: 'A=2\nB=A^2+1\nA+B',
  registers: DEFAULT_REGISTERS,
  statementResult: '',
  statementError: '',
  statementErrorIndex: 0,
  statementExecuted: false,
  complexMode: 'rectangular',
  complexRe: '3',
  complexIm: '4',
  complexR: '5',
  complexAngle: '0.927295218',
  complexA: '3+4i',
  complexB: '1-2i',
  complexOperator: '*'
};

export interface ScienceRow {
  label: string;
  value: string;
}

export type ScienceOutcome =
  | { ok: true; rows: ScienceRow[] }
  | { ok: false; message: string; statement?: number };

function formatNumber(value: number, digits = 10): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Number(value.toPrecision(digits));
  return Object.is(rounded, -0) ? '0' : rounded.toString();
}

function pad2(value: number): string {
  return value < 10 ? '0' + value : String(value);
}

function secondsText(seconds: number): string {
  const rounded = Number(seconds.toFixed(4));
  const [whole, fraction] = rounded.toString().split('.');
  return pad2(Number(whole)) + (fraction ? '.' + fraction : '');
}

export interface DmsParts {
  degrees: number;
  minutes: number;
  seconds: number;
  negative: boolean;
}

export type DmsOutcome =
  | { ok: true; parts: DmsParts; text: string; decimal: number }
  | { ok: false; message: string };

function dmsText(parts: DmsParts): string {
  const sign = parts.negative ? '-' : '';
  return sign + String(parts.degrees) + '°' + pad2(parts.minutes) + '′' + secondsText(parts.seconds) + '″';
}

function roundSeconds(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function decimalToDms(value: number): DmsOutcome {
  if (!Number.isFinite(value)) return { ok: false, message: '请输入有限数字。' };
  const negative = value < 0;
  const absolute = Math.abs(value);
  let degrees = Math.floor(absolute);
  let minutes = Math.floor((absolute - degrees) * 60);
  let seconds = roundSeconds((absolute - degrees - minutes / 60) * 3600);
  if (seconds >= 60) { seconds -= 60; minutes += 1; }
  if (minutes >= 60) { minutes -= 60; degrees += 1; }
  const parts = { degrees, minutes, seconds, negative };
  return { ok: true, parts, text: dmsText(parts), decimal: value };
}

function normalizeDmsText(text: string): string {
  return text.trim().replace(/[º°度]/g, '°').replace(/[′']/g, "'").replace(/[″\"]/g, '"').replace(/：/g, ':');
}

export function parseDms(text: string): DmsOutcome {
  const normalized = normalizeDmsText(text);
  if (!normalized) return { ok: false, message: '请输入度分秒。' };
  if (!/^[0-9+\-.\s°':"]*$/.test(normalized)) return { ok: false, message: '度分秒格式不正确。' };
  let negative = false;
  let body = normalized;
  if (body.startsWith('-')) { negative = true; body = body.slice(1); }
  else if (body.startsWith('+')) body = body.slice(1);
  const tokens = body.split(/[\s°':"]+/).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 3) return { ok: false, message: '度分秒最多包含度、分、秒三个部分。' };
  const values = tokens.map(Number);
  if (values.some(value => !Number.isFinite(value) || value < 0)) return { ok: false, message: '度分秒格式不正确。' };
  const degrees = values[0] ?? 0;
  const minutes = values[1] ?? 0;
  const seconds = values[2] ?? 0;
  if (minutes >= 60 || seconds >= 60) return { ok: false, message: '分和秒必须小于 60。' };
  const decimal = (negative ? -1 : 1) * (degrees + minutes / 60 + seconds / 3600);
  const parts = { degrees, minutes, seconds, negative };
  return { ok: true, parts, text: dmsText(parts), decimal };
}

export type PolarOutcome =
  | { ok: true; first: number; second: number; angleRadians: number }
  | { ok: false; message: string };

export function polarToRectangular(radius: number, angle: number, angleMode: AngleMode): PolarOutcome {
  if (!Number.isFinite(radius) || !Number.isFinite(angle)) return { ok: false, message: '请输入有限数字。' };
  const radians = angleMode === 'DEG' ? angle * Math.PI / 180 : angle;
  return { ok: true, first: radius * Math.cos(radians), second: radius * Math.sin(radians), angleRadians: radians };
}

export function rectangularToPolar(x: number, y: number): PolarOutcome {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { ok: false, message: '请输入有限数字。' };
  const angleRadians = Math.atan2(y, x);
  return { ok: true, first: Math.hypot(x, y), second: angleRadians, angleRadians };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) { const next = x % y; x = y; y = next; }
  return x || 1;
}

export type FractionOutcome =
  | { ok: true; numerator: number; denominator: number; text: string }
  | { ok: false; message: string };

export function recurringDecimalToFraction(text: string): FractionOutcome {
  const trimmed = text.trim();
  const match = /^([+-]?)(\d+)(?:\.(\d*))?(?:\((\d+)\))?$/.exec(trimmed);
  if (!match) return { ok: false, message: '循环小数格式不正确，例如 0.1(6)。' };
  const sign = match[1] === '-' ? -1 : 1;
  const integerText = match[2];
  const nonRepeating = match[3] ?? '';
  const repeating = match[4] ?? '';
  if (nonRepeating.length + repeating.length > 15) return { ok: false, message: '小数位数过多，最多支持 15 位。' };
  const m = nonRepeating.length;
  const n = repeating.length;
  const tenM = Math.pow(10, m);
  const tenN = Math.pow(10, n);
  const integerPart = Number(integerText);
  const nonRepeatingValue = nonRepeating === '' ? 0 : Number(nonRepeating);
  let numerator: number;
  let denominator: number;
  if (n > 0) {
    const repeatingValue = Number(repeating);
    numerator = integerPart * tenM * (tenN - 1) + nonRepeatingValue * (tenN - 1) + repeatingValue;
    denominator = tenM * (tenN - 1);
  } else {
    numerator = integerPart * tenM + nonRepeatingValue;
    denominator = tenM;
  }
  numerator *= sign;
  const divisor = gcd(numerator, denominator);
  numerator /= divisor;
  denominator /= divisor;
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) return { ok: false, message: '数字过大，无法转换。' };
  return { ok: true, numerator, denominator, text: denominator === 1 ? String(numerator) : numerator + '/' + denominator };
}

export type ParsedFraction =
  | { ok: true; numerator: number; denominator: number }
  | { ok: false; message: string };

export function parseFraction(text: string): ParsedFraction {
  const match = /^([+-]?\d+)(?:\s*\/\s*([+-]?\d+))?$/.exec(text.trim());
  if (!match) return { ok: false, message: '请输入分数或整数，例如 1/6。' };
  const numerator = Number(match[1]);
  const denominator = match[2] ? Number(match[2]) : 1;
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) return { ok: false, message: '请输入安全整数。' };
  if (denominator === 0) return { ok: false, message: '分母不能为 0。' };
  return { ok: true, numerator, denominator };
}

export type DecimalOutcome =
  | { ok: true; text: string }
  | { ok: false; message: string };

export function fractionToRecurringDecimal(numerator: number, denominator: number): DecimalOutcome {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) return { ok: false, message: '请输入安全整数。' };
  if (denominator === 0) return { ok: false, message: '分母不能为 0。' };
  const sign = numerator === 0 ? '' : (numerator < 0) !== (denominator < 0) ? '-' : '';
  const absoluteNumerator = Math.abs(numerator);
  const absoluteDenominator = Math.abs(denominator);
  const integerPart = Math.floor(absoluteNumerator / absoluteDenominator);
  let remainder = absoluteNumerator % absoluteDenominator;
  if (remainder === 0) return { ok: true, text: sign + String(integerPart) };
  const seen = new Map<number, number>();
  const digits: string[] = [];
  let repeatingIndex = -1;
  while (remainder !== 0) {
    const previous = seen.get(remainder);
    if (previous != null) { repeatingIndex = previous; break; }
    seen.set(remainder, digits.length);
    remainder *= 10;
    digits.push(String(Math.floor(remainder / absoluteDenominator)));
    remainder %= absoluteDenominator;
    if (digits.length > 2000) return { ok: false, message: '小数的循环节过长，无法显示。' };
  }
  let text = sign + String(integerPart) + '.';
  if (repeatingIndex >= 0) text += digits.slice(0, repeatingIndex).join('') + '(' + digits.slice(repeatingIndex).join('') + ')';
  else text += digits.join('');
  return { ok: true, text };
}

export interface PrimeFactor {
  prime: number;
  exponent: number;
}

export type PrimeOutcome =
  | { ok: true; factors: PrimeFactor[]; text: string }
  | { ok: false; message: string };

export function primeFactorize(value: number): PrimeOutcome {
  if (!Number.isInteger(value) || value < 1) return { ok: false, message: '请输入正整数。' };
  if (value > 1e12) return { ok: false, message: '输入过大，最大支持 1000000000000。' };
  if (value === 1) return { ok: true, factors: [], text: '1' };
  let remaining = value;
  const factors: PrimeFactor[] = [];
  let count = 0;
  while (remaining % 2 === 0) { remaining /= 2; count += 1; }
  if (count > 0) factors.push({ prime: 2, exponent: count });
  for (let candidate = 3; candidate * candidate <= remaining; candidate += 2) {
    count = 0;
    while (remaining % candidate === 0) { remaining /= candidate; count += 1; }
    if (count > 0) factors.push({ prime: candidate, exponent: count });
  }
  if (remaining > 1) factors.push({ prime: remaining, exponent: 1 });
  const text = factors.map(factor => factor.exponent > 1 ? factor.prime + '^' + factor.exponent : String(factor.prime)).join(' × ');
  return { ok: true, factors, text };
}

export type EngineeringOutcome =
  | { ok: true; coefficient: number; exponent: number; text: string }
  | { ok: false; message: string };

export function toEngineering(value: number, digits = 10): EngineeringOutcome {
  if (!Number.isFinite(value)) return { ok: false, message: '请输入有限数字。' };
  if (value === 0) return { ok: true, coefficient: 0, exponent: 0, text: '0' };
  const precision = Math.max(1, Math.min(15, digits));
  let exponent = Math.floor(Math.log10(Math.abs(value)) / 3) * 3;
  let coefficient = value / Math.pow(10, exponent);
  let rounded = Number(coefficient.toPrecision(precision));
  if (Math.abs(rounded) >= 1000) { exponent += 3; rounded = Number((rounded / 1000).toPrecision(precision)); }
  if (Math.abs(rounded) < 1) { exponent -= 3; rounded = Number((rounded * 1000).toPrecision(precision)); }
  const text = formatNumber(rounded, precision) + ' × 10^' + exponent;
  return { ok: true, coefficient: rounded, exponent, text };
}

export type RndFixOutcome =
  | { ok: true; value: number; text: string }
  | { ok: false; message: string };

export function rndFix(value: number, digits: number, mode: RndFixMode): RndFixOutcome {
  if (!Number.isFinite(value)) return { ok: false, message: '请输入有限数字。' };
  if (!Number.isInteger(digits)) {
    return { ok: false, message: mode === 'decimals' ? '小数位数必须是 0 到 12 的整数。' : '有效数字位数必须是 1 到 12 的整数。' };
  }
  if (mode === 'decimals') {
    if (digits < 0 || digits > 12) return { ok: false, message: '小数位数必须是 0 到 12 的整数。' };
    const factor = Math.pow(10, digits);
    const rounded = Math.sign(value) * Math.round(Math.abs(value) * factor + 1e-12) / factor;
    return { ok: true, value: rounded, text: formatNumber(rounded, 12) };
  }
  if (digits < 1 || digits > 12) return { ok: false, message: '有效数字位数必须是 1 到 12 的整数。' };
  if (value === 0) return { ok: true, value: 0, text: '0' };
  const rounded = Number(value.toPrecision(digits));
  return { ok: true, value: rounded, text: formatNumber(rounded, 12) };
}

export type RemainderOutcome =
  | { ok: true; quotient: number; remainder: number }
  | { ok: false; message: string };

export function integerRemainder(a: number, b: number): RemainderOutcome {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) return { ok: false, message: '只能输入安全整数。' };
  if (b === 0) return { ok: false, message: '除数不能为 0。' };
  const quotient = Math.trunc(a / b);
  return { ok: true, quotient, remainder: a - b * quotient };
}

export type RandomOutcome =
  | { ok: true; value: number }
  | { ok: false; message: string };

export function randomInteger(min: number, max: number, random: () => number = Math.random): RandomOutcome {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max)) return { ok: false, message: '只能输入安全整数。' };
  if (min > max) return { ok: false, message: '最小值不能大于最大值。' };
  if (max - min + 1 > Number.MAX_SAFE_INTEGER) return { ok: false, message: '取值范围过大。' };
  const value = min + Math.floor(random() * (max - min + 1));
  return { ok: true, value: Math.min(max, Math.max(min, value)) };
}

function numberInput(text: string): { ok: true; value: number } | { ok: false; message: string } {
  if (text.trim() === '') return { ok: false, message: '请输入数值。' };
  const value = Number(text);
  return Number.isFinite(value) ? { ok: true, value } : { ok: false, message: '请输入有限数字。' };
}

function integerInput(text: string): { ok: true; value: number } | { ok: false; message: string } {
  if (text.trim() === '') return { ok: false, message: '请输入数值。' };
  const value = Number(text);
  return Number.isInteger(value) ? { ok: true, value } : { ok: false, message: '请输入整数。' };
}

function variablesOf(registers: Registers): Record<string, number> {
  return { A: registers.A, B: registers.B, C: registers.C, D: registers.D, E: registers.E, F: registers.F };
}

export type VerifyOutcome =
  | { ok: true; relation: RelationOperator; left: number; right: number; holds: boolean }
  | { ok: false; message: string };

/** Verify one relation such as 1/3+1/6=0.5; A-F are read from the shared registers. */
export function verifyRelation(text: string, variables: Registers = DEFAULT_REGISTERS): VerifyOutcome {
  const match = /(<=|>=|!=|<>|==|≠|≤|≥|=|<|>)/.exec(text);
  if (!match || match.index == null) return { ok: false, message: '请输入带关系符的式子，例如 1+1=2。' };
  const raw = match[1];
  const relation: RelationOperator = raw === '=' || raw === '==' ? '=' : raw === '!=' || raw === '<>' ? '≠' : raw === '<=' ? '≤' : raw === '>=' ? '≥' : raw as RelationOperator;
  const leftText = text.slice(0, match.index).trim();
  const rightText = text.slice(match.index + raw.length).trim();
  if (!leftText || !rightText) return { ok: false, message: '关系符两边都需要表达式。' };
  const registers = variablesOf(variables);
  const left = evaluateNumericExpression(leftText, registers);
  if (!left.ok) return { ok: false, message: left.message };
  const right = evaluateNumericExpression(rightText, registers);
  if (!right.ok) return { ok: false, message: right.message };
  const tolerance = 1e-10 * Math.max(1, Math.abs(left.value), Math.abs(right.value));
  const difference = left.value - right.value;
  const holds = relation === '=' ? Math.abs(difference) <= tolerance
    : relation === '≠' ? Math.abs(difference) > tolerance
    : relation === '<' ? difference < -tolerance
    : relation === '≤' ? difference <= tolerance
    : relation === '>' ? difference > tolerance
    : difference >= -tolerance;
  return { ok: true, relation, left: left.value, right: right.value, holds };
}

export type StatementOutcome =
  | { ok: true; registers: Registers; result: number; statementCount: number }
  | { ok: false; message: string; statement?: number };

/** Execute up to arbitrary ;/newline separated statements. Assignments accept A=expr and expr→A. */
export function executeStatements(text: string, initial: Registers = DEFAULT_REGISTERS): StatementOutcome {
  const lines = text.split(/[\n;；:：]+/).map(line => line.trim()).filter(Boolean);
  if (lines.length === 0) return { ok: false, message: '请输入至少一条语句。' };
  const registers: Registers = { ...initial };
  let result = 0;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const assignment = /^([A-Fa-f])\s*=\s*(.+)$/.exec(line);
    const arrow = /^(.+?)\s*(?:→|->)\s*([A-Fa-f])$/.exec(line);
    if (assignment) {
      const name = assignment[1].toUpperCase() as keyof Registers;
      const value = evaluateNumericExpression(assignment[2], variablesOf(registers));
      if (!value.ok) return { ok: false, message: value.message, statement: index + 1 };
      registers[name] = value.value;
      result = value.value;
    } else if (arrow) {
      const name = arrow[2].toUpperCase() as keyof Registers;
      const value = evaluateNumericExpression(arrow[1], variablesOf(registers));
      if (!value.ok) return { ok: false, message: value.message, statement: index + 1 };
      registers[name] = value.value;
      result = value.value;
    } else {
      const value = evaluateNumericExpression(line, variablesOf(registers));
      if (!value.ok) return { ok: false, message: value.message, statement: index + 1 };
      result = value.value;
    }
  }
  return { ok: true, registers, result, statementCount: lines.length };
}

export function evaluateScienceTool(input: ScienceToolsState, angleMode: AngleMode): ScienceOutcome {
  if (input.tool === 'dms') {
    if (input.dmsMode === 'decimal-to-dms') {
      const value = numberInput(input.dmsInput);
      if (!value.ok) return value;
      const result = decimalToDms(value.value);
      if (!result.ok) return result;
      return { ok: true, rows: [{ label: '度分秒', value: result.text }, { label: '十进制度', value: formatNumber(result.decimal) }] };
    }
    const result = parseDms(input.dmsInput);
    if (!result.ok) return result;
    return { ok: true, rows: [{ label: '十进制度', value: formatNumber(result.decimal, 12) }, { label: '度分秒', value: result.text }] };
  }
  if (input.tool === 'polar') {
    const first = numberInput(input.polarFirst);
    if (!first.ok) return first;
    const second = numberInput(input.polarSecond);
    if (!second.ok) return second;
    if (input.polarMode === 'polar-to-rectangular') {
      const result = polarToRectangular(first.value, second.value, angleMode);
      if (!result.ok) return result;
      return { ok: true, rows: [{ label: 'x', value: formatNumber(result.first) }, { label: 'y', value: formatNumber(result.second) }] };
    }
    const result = rectangularToPolar(first.value, second.value);
    if (!result.ok) return result;
    const angle = angleMode === 'DEG' ? result.angleRadians * 180 / Math.PI : result.angleRadians;
    return { ok: true, rows: [{ label: '极径 r', value: formatNumber(result.first) }, { label: '极角 θ', value: formatNumber(angle) + (angleMode === 'DEG' ? '°' : ' rad') }] };
  }
  if (input.tool === 'recurring') {
    if (input.recurringMode === 'recurring-to-fraction') {
      const result = recurringDecimalToFraction(input.recurringInput);
      if (!result.ok) return result;
      return { ok: true, rows: [{ label: '分数', value: result.text }] };
    }
    const fraction = parseFraction(input.recurringInput);
    if (!fraction.ok) return fraction;
    const result = fractionToRecurringDecimal(fraction.numerator, fraction.denominator);
    if (!result.ok) return result;
    return { ok: true, rows: [{ label: '小数', value: result.text }] };
  }
  if (input.tool === 'prime') {
    const value = integerInput(input.primeInput);
    if (!value.ok) return value;
    const result = primeFactorize(value.value);
    if (!result.ok) return result;
    const text = value.value === 1 ? '1' : value.value + ' = ' + result.text;
    return { ok: true, rows: [{ label: '质因数分解', value: text }] };
  }
  if (input.tool === 'engineering') {
    const value = numberInput(input.engineeringInput);
    if (!value.ok) return value;
    const result = toEngineering(value.value);
    if (!result.ok) return result;
    return { ok: true, rows: [{ label: '工程记数', value: result.text }] };
  }
  if (input.tool === 'rndfix') {
    const value = numberInput(input.rndfixInput);
    if (!value.ok) return value;
    const digits = integerInput(input.rndfixDigits);
    if (!digits.ok) return digits;
    const result = rndFix(value.value, digits.value, input.rndfixMode);
    if (!result.ok) return result;
    return { ok: true, rows: [{ label: '结果', value: result.text }] };
  }
  if (input.tool === 'remainder') {
    const first = integerInput(input.remainderA);
    if (!first.ok) return first;
    const second = integerInput(input.remainderB);
    if (!second.ok) return second;
    const result = integerRemainder(first.value, second.value);
    if (!result.ok) return result;
    return { ok: true, rows: [{ label: '商（向零截断）', value: String(result.quotient) }, { label: '余数', value: String(result.remainder) }] };
  }
  if (input.tool === 'verify') {
    const result = verifyRelation(input.verifyInput, input.registers);
    if (!result.ok) return result;
    return { ok: true, rows: [
      { label: '左式', value: formatNumber(result.left) },
      { label: '右式', value: formatNumber(result.right) },
      { label: '验证结果', value: result.holds ? '成立' : '不成立' }
    ] };
  }
  if (input.tool === 'statements') {
    if (input.statementError) return { ok: false, message: input.statementError, statement: input.statementErrorIndex > 0 ? input.statementErrorIndex : undefined };
    if (!input.statementExecuted) return { ok: true, rows: [] };
    const rows: ScienceRow[] = [{ label: '结果', value: input.statementResult }];
    for (const name of ['A', 'B', 'C', 'D', 'E', 'F'] as const) rows.push({ label: name, value: formatNumber(input.registers[name]) });
    return { ok: true, rows };
  }
  if (input.tool === 'complex') {
    const angleText = (radians: number) => angleMode === 'DEG' ? formatNumber(radians * 180 / Math.PI) + '°' : formatNumber(radians) + ' rad';
    if (input.complexMode === 'rectangular') {
      const re = numberInput(input.complexRe);
      if (!re.ok) return re;
      const im = numberInput(input.complexIm);
      if (!im.ok) return im;
      const value = { re: re.value, im: im.value };
      return { ok: true, rows: [
        { label: '直角形式', value: formatComplex(value) },
        { label: '模 |z|', value: formatNumber(complexModulus(value)) },
        { label: '辐角 arg z', value: angleText(complexArgument(value)) }
      ] };
    }
    if (input.complexMode === 'polar') {
      const radius = numberInput(input.complexR);
      if (!radius.ok) return radius;
      const angle = numberInput(input.complexAngle);
      if (!angle.ok) return angle;
      const converted = complexFromPolar(radius.value, angle.value, angleMode);
      if (!converted.ok) return converted;
      return { ok: true, rows: [
        { label: '直角形式', value: formatComplex(converted.value) },
        { label: '模 r', value: formatNumber(radius.value) },
        { label: '辐角 θ', value: formatNumber(angle.value) + (angleMode === 'DEG' ? '°' : ' rad') }
      ] };
    }
    const first = parseComplex(input.complexA);
    if (!first.ok) return first;
    const second = parseComplex(input.complexB);
    if (!second.ok) return second;
    const computed = complexArithmetic(first.value, second.value, input.complexOperator);
    if (!computed.ok) return computed;
    return { ok: true, rows: [
      { label: '结果', value: formatComplex(computed.value) },
      { label: '模 |z|', value: formatNumber(complexModulus(computed.value)) },
      { label: '辐角 arg z', value: angleText(complexArgument(computed.value)) }
    ] };
  }
  const minimum = integerInput(input.randomMin);
  if (!minimum.ok) return minimum;
  const maximum = integerInput(input.randomMax);
  if (!maximum.ok) return maximum;
  const check = randomInteger(minimum.value, maximum.value, () => 0);
  if (!check.ok) return check;
  if (input.randomResult.trim() === '') return { ok: true, rows: [] };
  return { ok: true, rows: [{ label: '随机整数', value: input.randomResult }] };
}
