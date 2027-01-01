import { calculateLatex } from './evaluate';
import type { AngleMode, UserFunction } from './types';

export const FUNCTION_TABLE_ONE_LIMIT = 45;
export const FUNCTION_TABLE_TWO_LIMIT = 30;

export interface FunctionTableCell {
  text: string;
  error?: string;
  /** Numeric parts for display-only notation changes. */
  numeric?: { re: number; im: number };
}

export interface FunctionTableColumn {
  name: string;
  cells: FunctionTableCell[];
}

export interface FunctionTableSuccess {
  ok: true;
  xs: number[];
  xLabels: string[];
  columns: FunctionTableColumn[];
  limit: number;
}

export interface FunctionTableFailure {
  ok: false;
  message: string;
}

export type FunctionTableOutcome = FunctionTableSuccess | FunctionTableFailure;

export interface FunctionTableOptions {
  functionNames: string[];
  functions: readonly UserFunction[];
  start: number;
  end: number;
  step: number;
  angleMode: AngleMode;
  digits?: number;
}

/** Plain decimal text for a table cell, with short scientific notation for extremes. */
export function formatTableNumber(value: number, precision = 10): string {
  if (!Number.isFinite(value)) return '—';
  if (Object.is(value, -0) || Math.abs(value) < 1e-12) return '0';
  const magnitude = Math.abs(value);
  if (magnitude >= 1e9 || magnitude < 1e-6) {
    const text = value.toExponential(Math.max(0, Math.min(8, precision - 1)));
    return text.replace(/e\+?/, 'e').replace(/(\.\d*?)0+e/, '$1e').replace(/\.e/, 'e');
  }
  return Number(value.toPrecision(precision)).toString();
}

function latexArgument(value: number): string {
  const raw = String(value);
  if (!/[eE]/.test(raw)) return raw;
  const [mantissa, exponent] = raw.toLowerCase().split('e');
  return mantissa + '\\times10^{' + Number(exponent) + '}';
}

/**
 * Build a numeric table for up to two single-parameter user functions.
 * Limits mirror the fx-999CN CW II: 45 rows for one column, 30 for two.
 */
export function buildFunctionTable(options: FunctionTableOptions): FunctionTableOutcome {
  const names = options.functionNames.slice(0, 2);
  if (names.length === 0) return { ok: false, message: '请至少选择一个单参数函数。' };
  if (![options.start, options.end, options.step].every(Number.isFinite)) {
    return { ok: false, message: '起始值、结束值和步长必须是有限数字。' };
  }
  if (options.step === 0) return { ok: false, message: '步长不能为 0。' };
  const span = (options.end - options.start) / options.step;
  if (span < -1e-9) return { ok: false, message: '步长方向与起始/结束范围不一致。' };
  const limit = names.length > 1 ? FUNCTION_TABLE_TWO_LIMIT : FUNCTION_TABLE_ONE_LIMIT;
  const rawRows = Math.floor(span + 1e-9) + 1;
  if (!Number.isSafeInteger(rawRows) || rawRows < 1) {
    return { ok: false, message: '范围无法生成有效的表格。' };
  }
  if (rawRows > limit) {
    return { ok: false, message: '超过行数上限；请缩小范围或增大步长。' };
  }

  const selected: UserFunction[] = [];
  for (const name of names) {
    const fn = options.functions.find(candidate => candidate.name === name && candidate.params.length === 1);
    if (!fn) return { ok: false, message: '找不到可用的单参数函数。' };
    selected.push(fn);
  }

  const xs = Array.from({ length: rawRows }, (_, index) => {
    const value = options.start + options.step * index;
    return Object.is(value, -0) ? 0 : value;
  });
  const columns: FunctionTableColumn[] = selected.map(fn => ({
    name: fn.name,
    cells: xs.map(x => {
      const outcome = calculateLatex(fn.name + '(' + latexArgument(x) + ')', options.angleMode, options.digits ?? 12, options.functions);
      if (!outcome.ok) return { text: '—', error: outcome.message };
      return { text: outcome.approxPlain ?? outcome.exactPlain, numeric: outcome.numeric };
    })
  }));
  return {
    ok: true,
    xs,
    xLabels: xs.map(value => formatTableNumber(value)),
    columns,
    limit
  };
}
