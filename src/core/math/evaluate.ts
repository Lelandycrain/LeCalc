import { ComputeEngine, type Expression as BoxedExpression } from '@cortex-js/compute-engine';
import nerdamer from 'nerdamer';
import type { AngleMode, MathOutcome, MathSuccess, SolveOptions, ResultKind, UserFunction } from './types';
import { fail } from './types';
import {
  collectErrors,
  collectRelationNodes,
  containsAnyHead,
  hasAdvancedHead,
  headOf,
  toNerdamer,
  UnsupportedMathError,
  type MathJson
} from './mathjson';
import { prepareLatexForParsing, rewritePercents } from './percent';
import { formatComplex, trimDecimal } from './format';
import { translateError } from './errors';
import { findUndefinedFunction, rewriteUserFunctions, UserFunctionError } from './userFunctions';
import { normalizeIteratedIntegral } from './iteratedIntegrals';
import { normalizeEquationSystemLatex } from './equationSystems';
import { normalizeEngineLatex, normalizeEnginePlain, normalizeEngineSymbol, normalizeStyledSymbols } from './engineOutput';

const PRECISION = 32;
/** Standard display LaTeX for Compute Engine's special constants (i and e). */
const DISPLAY_LATEX = { imaginaryUnit: 'i', exponentialE: 'e' };
const engines = new Map<AngleMode, ComputeEngine>();

function getEngine(angleMode: AngleMode): ComputeEngine {
  let engine = engines.get(angleMode);
  if (!engine) {
    engine = new ComputeEngine({ precision: PRECISION });
    engine.angularUnit = angleMode === 'DEG' ? 'deg' : 'rad';
    engines.set(angleMode, engine);
  }
  return engine;
}

function radEngine(): ComputeEngine {
  return getEngine('RAD');
}

interface ParsedInput {
  engine: ComputeEngine;
  expr: BoxedExpression;
  json: MathJson;
  unknowns: string[];
  canonicalLatex: string;
  preparedLatex: string;
}

function looksIncomplete(latex: string): boolean {
  const t = latex.trim();
  if (!t) return false;
  if (/\\placeholder\b/.test(t)) return true;
  if (/(?:[+\-*/(=<>,]|\\times|\\div|\\cdot|\\le|\\ge|\\ne|\\lt|\\gt)\s*$/.test(t)) return true;
  let braces = 0;
  let parens = 0;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === '\\') { i++; continue; }
    if (ch === '{') braces++;
    else if (ch === '}') braces--;
    else if (ch === '(') parens++;
    else if (ch === ')') parens--;
    if (braces < 0 || parens < 0) return true;
  }
  return braces !== 0 || parens !== 0;
}

function parseInput(latex: string, angleMode: AngleMode, percentMode: 'calculator' | 'absolute', functions: readonly UserFunction[] = []): ParsedInput | ReturnType<typeof fail> {
  if (!latex.trim()) return fail('empty');
  const engine = getEngine(angleMode);
  const prepared = normalizeEquationSystemLatex(prepareLatexForParsing(latex, percentMode, functions.length ? new Set(functions.map(fn => fn.name)) : undefined));
  let expr: BoxedExpression;
  try {
    expr = engine.parse(prepared);
  } catch (error) {
    return fail(looksIncomplete(latex) ? 'incomplete' : 'syntax');
  }
  let json = expr.json as unknown as MathJson;
  const errors = collectErrors(json);
  if (!expr.isValid || errors.length > 0) {
    return fail(looksIncomplete(latex) ? 'incomplete' : 'syntax');
  }
  // \mathrm{x}, \mathbf{x}, ... arrive as x_upright, x_bold, ... . Treat them
  // as their plain variables before solving/evaluating so internal names never
  // reach Nerdamer, the variable picker or saved results.
  const styledJson = normalizeStyledSymbols(json);
  if (styledJson !== json) {
    json = styledJson;
    expr = engine.box(json as never);
  }
  const normalizedJson = normalizeIteratedIntegral(json, prepared);
  if (normalizedJson !== json) {
    json = normalizedJson;
    expr = engine.box(json as never);
    if (!expr.isValid || collectErrors(json).length > 0) return fail('syntax');
  }
  if (functions.length > 0) {
    try {
      const rewritten = rewriteUserFunctions(json, functions, engine);
      if (rewritten !== json) {
        expr = engine.box(rewritten as never);
        json = rewritten;
      }
    } catch (error) {
      if (error instanceof UserFunctionError) return fail('unsupported', error.message);
      return fail('unsupported', '自定义函数的定义无法应用。', error instanceof Error ? error.message : String(error));
    }
    const rewrittenErrors = collectErrors(json);
    if (!expr.isValid || rewrittenErrors.length > 0) {
      return fail('syntax', '自定义函数展开后的表达式无法解析。');
    }
  }
  const undefinedFunction = findUndefinedFunction(json);
  if (undefinedFunction) {
    return fail('unsupported', `函数 ${undefinedFunction}(…) 还没有定义。请先在“函数”面板定义它，或检查函数名。`);
  }
  const unknowns = Array.from(expr.unknowns ?? []).filter((x): x is string => typeof x === 'string');
  return { engine, expr, json, unknowns, canonicalLatex: expr.toLatex(DISPLAY_LATEX), preparedLatex: prepared };
}

function scalarNumber(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    if (value === 'NaN' || value === 'undefined') return NaN;
    const n = Number(value);
    return Number.isNaN(n) && !/^NaN$/.test(value) ? null : n;
  }
  if (value && typeof value === 'object') {
    const v = value as { num?: string; re?: number; im?: number; complexInfinity?: boolean };
    if (v.complexInfinity) return Infinity;
    if (typeof v.num === 'string') return Number(v.num);
    if (typeof v.re === 'number') return v.re;
  }
  return null;
}

interface NumericParts {
  re: number;
  im: number;
}

function numericParts(expr: BoxedExpression): NumericParts | null {
  const n = expr.N();
  const nv: unknown = (n as unknown as { numericValue?: unknown }).numericValue;
  if (typeof nv === 'number') return { re: nv, im: 0 };
  if (typeof nv === 'string') {
    const lower = nv.toLowerCase();
    if (lower === 'nan' || lower.includes('infinity') || lower.includes('complex')) return { re: NaN, im: NaN };
    return null;
  }
  if (Array.isArray(nv) && nv[0] === 'Complex') {
    const re = scalarNumber(nv[1]);
    const im = scalarNumber(nv[2]);
    if (re === null || im === null) return null;
    return { re, im };
  }
  if (nv && typeof nv === 'object') {
    const rePart = (nv as { re?: unknown }).re;
    const imPart = (nv as { im?: unknown }).im;
    if (typeof rePart === 'number' && typeof imPart === 'number' && (Number.isFinite(rePart) || Number.isFinite(imPart))) {
      return { re: rePart, im: imPart };
    }
    const re = scalarNumber(nv);
    if (re !== null) return { re, im: 0 };
  }
  // Some complex values (for example a lone i) are BoxedExpressions whose
  // numericValue is another expression object; their real/imaginary parts are
  // exposed directly on the numeric expression.
  const reDirect = (n as unknown as { re?: unknown }).re;
  const imDirect = (n as unknown as { im?: unknown }).im;
  if (typeof reDirect === 'number' && typeof imDirect === 'number' && (Number.isFinite(reDirect) || Number.isFinite(imDirect))) {
    return { re: reDirect, im: imDirect };
  }
  return null;
}

function isScalarLiteral(value: unknown): boolean {
  return typeof value === 'number' || (!!value && typeof value === 'object' && typeof (value as { num?: string }).num === 'string');
}

function isNumericLiteral(node: MathJson): boolean {
  if (typeof node === 'number') return true;
  if (node && !Array.isArray(node) && typeof node === 'object' && typeof node.num === 'string') return true;
  if (Array.isArray(node) && node[0] === 'Complex' && isScalarLiteral(node[1]) && isScalarLiteral(node[2])) return true;
  return false;
}

function hasInvalidNumber(parts: NumericParts | null): boolean {
  return !!parts && (!Number.isFinite(parts.re) || !Number.isFinite(parts.im));
}

function formatParts(parts: NumericParts, digits: number): { plain: string; latex: string } {
  return formatComplex(parts, digits);
}

function buildFromEvaluated(evaluated: BoxedExpression, digits: number, kind?: ResultKind): MathSuccess {
  const json = evaluated.json as unknown as MathJson;
  const parts = numericParts(evaluated);
  const literal = isNumericLiteral(json);
  const exactLatex = normalizeEngineLatex(evaluated.toLatex(DISPLAY_LATEX));
  const exactPlain = normalizeEnginePlain(evaluated.toString());
  let approxPlain: string | undefined;
  let approxLatex: string | undefined;
  if (parts && Number.isFinite(parts.re) && Number.isFinite(parts.im)) {
    const f = formatParts(parts, digits);
    approxPlain = f.plain;
    approxLatex = f.latex;
  }
  const preferApprox = !!approxPlain && !literal;
  return {
    ok: true,
    kind: kind ?? (parts ? 'number' : 'symbolic'),
    exactLatex,
    exactPlain,
    approxPlain,
    approxLatex,
    preferApprox,
    label: preferApprox ? '≈' : '=',
    numeric: parts && Number.isFinite(parts.re) && Number.isFinite(parts.im) ? { re: parts.re, im: parts.im } : undefined,
    numericLiteral: literal,
    variables: (Array.from(evaluated.unknowns ?? []) as string[]).map(normalizeEngineSymbol)
  };
}

function invalidReason(evaluated: BoxedExpression, inputLatex: string): ReturnType<typeof fail> | null {
  const text = evaluated.N().toString();
  const parts = numericParts(evaluated);
  const badParts = hasInvalidNumber(parts);
  const hasInfinityWord = /ComplexInfinity|Infinity|undefined|NaN|~oo|\u221e/.test(text);
  if (!badParts && !hasInfinityWord) {
    if (parts && Math.abs(parts.re) > 1e14 && /\\tan\b/.test(inputLatex)) {
      return fail('domain', '正切函数在这里没有定义。');
    }
    return null;
  }
  const regexOps = /\\frac|\\div|\\over|\//;
  if (/ComplexInfinity/.test(text) || (regexOps.test(inputLatex) && /~oo|Infinity|∞/.test(text))) {
    return fail('division-by-zero');
  }
  if (regexOps.test(inputLatex) && badParts) {
    return fail('division-by-zero');
  }
  if (/\\ln\b|\\log\b|\\sqrt\b|\\tan\b/.test(inputLatex)) {
    return fail('domain', '这个函数在当前取值处没有实数定义。');
  }
  return fail('overflow');
}

function specialNodeFailure(node: MathJson, ce: ComputeEngine): ReturnType<typeof fail> | null {
  if (!Array.isArray(node)) return null;
  const head = headOf(node);
  if (head === 'Power') {
    const base = node[1];
    const exponent = node[2];
    try {
      const b = ce.box(base as never).evaluate().N();
      const e = ce.box(exponent as never).evaluate().N();
      const baseParts = numericParts(b);
      const exponentParts = numericParts(e);
      if (baseParts && exponentParts
        && baseParts.re === 0 && baseParts.im === 0
        && exponentParts.re === 0 && exponentParts.im === 0) {
        return fail('domain', '0 的 0 次方没有定义。');
      }
    } catch {
      // leave validation to the evaluator
    }
  }
  if (head === 'Factorial') {
    try {
      const arg = ce.box(node[1] as never).evaluate().N();
      const value = scalarNumber((arg as unknown as { numericValue?: unknown }).numericValue);
      if (value !== null) {
        if (value < 0 || Math.abs(value - Math.round(value)) > 1e-10) {
          return fail('domain', '阶乘只定义在非负整数上。');
        }
        if (value > 1000) return fail('limit', '阶乘参数太大，请输入不超过 1000 的非负整数。');
      }
    } catch {
      // ignore and let the engine handle symbols
    }
  }
  for (let i = 1; i < node.length; i++) {
    const child = specialNodeFailure(node[i] as MathJson, ce);
    if (child) return child;
  }
  return null;
}

function safeNerdamer(text: string): any {
  return nerdamer(text);
}

function canonicalExpression(entity: any): { parts: NumericParts | null; latex: string; plain: string } {
  let simplified = entity;
  try {
    if (entity && typeof entity.simplify === 'function') simplified = entity.simplify();
  } catch {
    // Keep the raw Nerdamer expression when simplification is unavailable.
  }
  let latex = simplified && typeof simplified.toTeX === 'function' ? simplified.toTeX() : '';
  let plain = simplified && typeof simplified.text === 'function' ? simplified.text() : String(simplified);
  if (!latex) {
    const rawLatex = entity && typeof entity.toTeX === 'function' ? entity.toTeX() : '';
    const rawPlain = entity && typeof entity.text === 'function' ? entity.text() : String(entity);
    return { parts: null, latex: normalizeEngineLatex(rawLatex), plain: normalizeEnginePlain(rawPlain) };
  }
  try {
    const expr = radEngine().parse(latex);
    if (!expr.isValid) return { parts: null, latex: normalizeEngineLatex(latex), plain: normalizeEnginePlain(plain) };
    const evaluated = expr.evaluate();
    const parts = numericParts(evaluated);
    // Real numeric roots are normalised for display: remove double negatives and
    // combine fractions such as -(-sqrt(5)-1)/2 into (1+sqrt(5))/2. Complex roots
    // keep their already-readable Nerdamer form (instead of CE's \imaginaryI).
    if (parts && Number.isFinite(parts.re) && Number.isFinite(parts.im) && Math.abs(parts.im) <= 1e-9) {
      const exactLatex = evaluated.toLatex(DISPLAY_LATEX);
      if (exactLatex) {
        latex = exactLatex;
        plain = evaluated.toString();
      }
    }
    return { parts, latex: normalizeEngineLatex(latex), plain: normalizeEnginePlain(plain) };
  } catch {
    return { parts: null, latex: normalizeEngineLatex(latex), plain: normalizeEnginePlain(plain) };
  }
}

function entityToParts(entity: any): { parts: NumericParts | null; latex: string; plain: string } {
  return canonicalExpression(entity);
}

function nerdamerExpressionOutcome(json: MathJson, angleMode: AngleMode, digits: number): MathOutcome {
  let serialized: string;
  try {
    serialized = toNerdamer(json, angleMode);
  } catch (error) {
    return translateError(error);
  }
  let result: any;
  try {
    result = safeNerdamer(serialized);
    if (typeof result.simplify === 'function') result = result.simplify();
  } catch (error) {
    return translateError(error);
  }
  if (!result || typeof result.toTeX !== 'function') {
    return fail('unsupported');
  }
  let exactLatex: string;
  let exactPlain: string;
  try {
    exactLatex = normalizeEngineLatex(result.toTeX());
    exactPlain = normalizeEnginePlain(result.text());
  } catch (error) {
    return translateError(error);
  }
  let approxPlain: string | undefined;
  let approxLatex: string | undefined;
  let numeric: { re: number; im: number } | undefined;
  let numericLiteral = false;
  let preferApprox = false;
  let labels: '=' | '≈' = '=';
  try {
    const expr = radEngine().parse(exactLatex);
    if (expr.isValid) {
      const evaluated = expr.evaluate();
      const parts = numericParts(evaluated);
      if (parts && Number.isFinite(parts.re) && Number.isFinite(parts.im)) {
        const formatted = formatParts(parts, digits);
        approxPlain = formatted.plain;
        approxLatex = formatted.latex;
        numeric = { re: parts.re, im: parts.im };
        numericLiteral = isNumericLiteral(evaluated.json as unknown as MathJson);
        preferApprox = !numericLiteral;
        labels = preferApprox ? '≈' : '=';
      }
    }
  } catch {
    // keep exact only
  }
  return {
    ok: true,
    kind: 'symbolic',
    exactLatex,
    exactPlain,
    approxPlain,
    approxLatex,
    preferApprox,
    label: labels,
    numeric,
    numericLiteral
  };
}

export function calculateLatex(latex: string, angleMode: AngleMode, digits = 12, functions: readonly UserFunction[] = []): MathOutcome {
  const parsed = parseInput(latex, angleMode, 'calculator', functions);
  if ('ok' in parsed) return parsed;
  if (collectRelationNodes(parsed.json).length > 0) {
    return fail('unsupported', '这是方程或不等式，请到“求解”工作区计算。');
  }
  if (/(?<![0-9.])0(?:\.0+)?\s*\^\s*\{?\s*0(?:\.0+)?\s*\}?/.test(parsed.preparedLatex)) {
    return fail('domain', '0 的 0 次方没有定义。');
  }
  const special = specialNodeFailure(parsed.json, parsed.engine);
  if (special) return special;

  let evaluated: BoxedExpression;
  try {
    evaluated = parsed.expr.evaluate();
  } catch (error) {
    return translateError(error);
  }
  const evalJson = evaluated.json as unknown as MathJson;
  const evalErrors = collectErrors(evalJson);
  if (evalErrors.length > 0) return fail('engine-error');

  const invalid = invalidReason(evaluated, parsed.preparedLatex);
  if (invalid) return invalid;

  if (hasAdvancedHead(evalJson)) {
    const symbolic = nerdamerExpressionOutcome(parsed.json, angleMode, digits);
    if (!symbolic.ok) return symbolic;
    return { ...symbolic, kind: numericPartsFromLatex(symbolic.exactLatex) ? 'number' : symbolic.kind };
  }
  return buildFromEvaluated(evaluated, digits);
}

function numericPartsFromLatex(latex: string): NumericParts | null {
  try {
    const parsed = radEngine().parse(latex);
    if (!parsed.isValid) return null;
    const evaluated = parsed.evaluate();
    const parts = numericParts(evaluated);
    if (!parts || !Number.isFinite(parts.re) || !Number.isFinite(parts.im)) return null;
    return parts;
  } catch {
    return null;
  }
}

function preferredVariable(unknowns: string[], preferred?: string): string | undefined {
  if (preferred) {
    const normalized = normalizeEngineSymbol(preferred);
    const found = unknowns.find(name => name === preferred || normalizeEngineSymbol(name) === normalized);
    if (found) return found;
  }
  const order = ['x', 'y', 'z', 't', 'n', 'k', 'a', 'b', 'c', 'u', 'v'];
  for (const name of order) if (unknowns.includes(name)) return name;
  return unknowns[0];
}

interface RootEntity {
  latex: string;
  plain: string;
  parts: NumericParts | null;
}

interface SolutionEntity {
  latex: string;
  plain: string;
}

function solutionSetToOutcome(
  solutions: any,
  variable: string,
  opts: { complex: boolean; digits: number; equationInput: string; unknowns: string[] }
): MathOutcome {
  let elements: any[] = [];
  if (solutions && Array.isArray(solutions.elements)) elements = solutions.elements;
  else if (Array.isArray(solutions)) elements = solutions;
  else if (solutions != null) elements = [solutions];

  const roots: RootEntity[] = elements.map(entityToParts);
  const hasParametric = roots.some(root => /_n\b/.test(root.plain) || root.parts === null && !root.latex);
  const complexRoots = roots.filter(root => root.parts && Math.abs(root.parts.im) > 1e-9);
  const unknownRoots = roots.filter(root => !root.parts);
  const realRoots = roots.filter(root => root.parts && Math.abs(root.parts.im) <= 1e-9);

  let visible = roots;
  if (!opts.complex) {
    visible = realRoots.concat(unknownRoots);
    if (visible.length === 0 && complexRoots.length > 0) {
      return fail('no-solution', '在实数范围内没有解；存在复数解，请开启“复数解”后查看。');
    }
  }
  if (visible.length === 0) return fail('no-solution');

  const numericSort = (a: RootEntity, b: RootEntity) => {
    if (a.parts && b.parts) {
      const dr = a.parts.re - b.parts.re;
      if (Math.abs(dr) > 1e-9) return dr;
      return a.parts.im - b.parts.im;
    }
    return a.plain.localeCompare(b.plain);
  };
  visible = [...visible].sort(numericSort);

  const unique: RootEntity[] = [];
  for (const root of visible) {
    const duplicate = unique.some(existing => {
      if (!existing.parts || !root.parts) return existing.latex === root.latex;
      return Math.abs(existing.parts.re - root.parts.re) < 1e-8 && Math.abs(existing.parts.im - root.parts.im) < 1e-8;
    });
    if (!duplicate) unique.push(root);
  }

  const domain = unique.some(r => r.parts && Math.abs(r.parts.im) > 1e-9)
    ? (realRoots.length > 0 || unknownRoots.length > 0 ? 'mixed' : 'complex')
    : 'real';
  const onlyOne = unique.length === 1;
  const displayVariable = normalizeEngineSymbol(variable);
  const exactLatex = onlyOne
    ? displayVariable + ' = ' + unique[0].latex
    : displayVariable + ' \\in \\left\\{' + unique.map(r => r.latex).join(',\\; ') + '\\right\\}';
  const exactPlain = onlyOne
    ? displayVariable + ' = ' + unique[0].plain
    : displayVariable + ' ∈ {' + unique.map(r => r.plain).join(', ') + '}';
  let note: string | undefined;
  if (hasParametric) note = '结果包含整数参数 _n 的解族；它表示一族解，不是有限个根。';
  else if (unique.length !== roots.length && opts.complex) note = '部分解因高度重复或无法数值化而未展开。';
  else if (unknownRoots.length > 0) note = '部分解含有参数，未过滤其定义域。';
  else if (complexRoots.length > 0) note = '包含复数解；显示为 a+bi 形式。';
  return {
    ok: true,
    kind: 'solution',
    exactLatex,
    exactPlain,
    label: '=',
    variables: opts.unknowns.map(normalizeEngineSymbol),
    domain,
    note
  };
}

function systemOutcome(solutions: any, variables: string[]): MathOutcome {
  const elements: any[] = solutions && Array.isArray(solutions.elements) ? solutions.elements : [];
  if (elements.length === 0) return fail('no-solution');
  const cases: string[] = [];
  const plains: string[] = [];
  for (const dict of elements) {
    let entries: Array<[string, any]> = [];
    if (dict && typeof dict.entries === 'function') {
      const raw = dict.entries();
      if (Array.isArray(raw)) entries = raw;
    }
    if (entries.length === 0 && dict && typeof dict.forEach === 'function') {
      entries = [];
      dict.forEach((value: any, key: string) => entries.push([key, value]));
    }
    if (entries.length === 0) {
      try {
        const parsed = nerdamer(dict.text()) as any;
        if (parsed && typeof parsed.entries === 'function') entries = parsed.entries();
      } catch {
        // handled below
      }
    }
    if (entries.length === 0) continue;
    const order = new Map(variables.map((v, i) => [v, i]));
    entries.sort((a, b) => (order.get(a[0]) ?? 99) - (order.get(b[0]) ?? 99));
    const resolved = entries.map(([key, value]) => [key, canonicalExpression(value)] as [string, { parts: NumericParts | null; latex: string; plain: string }]);
    const lines = resolved.map(([key, value]) => normalizeEngineSymbol(key) + ' &= ' + value.latex);
    cases.push('\\begin{cases}\n' + lines.join(' \\\\ ') + '\n\\end{cases}');
    plains.push(resolved.map(([key, value]) => normalizeEngineSymbol(key) + ' = ' + value.plain).join(', '));
  }
  if (cases.length === 0) return fail('no-solution');
  return {
    ok: true,
    kind: 'system',
    exactLatex: cases.join(' \\quad \\text{或} \\quad '),
    exactPlain: plains.join('；或；'),
    label: '=',
    variables: variables.map(normalizeEngineSymbol)
  };
}

type InequalityOp = '<' | '<=' | '>' | '>=' | '!=';

interface BoundPoint {
  kind: 'point';
  value: number;
  latex: string;
  plain: string;
  pole: boolean;
}

interface InfiniteBound {
  kind: 'neg-inf' | 'pos-inf';
}

type Bound = BoundPoint | InfiniteBound;

interface Interval {
  lo: Bound;
  hi: Bound;
  loClosed: boolean;
  hiClosed: boolean;
}

function relationToInequality(rel: MathJson): { lhs: MathJson; rhs: MathJson; op: InequalityOp } | null {
  if (!Array.isArray(rel)) return null;
  const head = headOf(rel);
  const a = rel[1] as MathJson;
  const b = rel[2] as MathJson;
  switch (head) {
    case 'Less': return { lhs: a, rhs: b, op: '<' };
    case 'LessEqual': return { lhs: a, rhs: b, op: '<=' };
    case 'Greater': return { lhs: a, rhs: b, op: '>' };
    case 'GreaterEqual': return { lhs: a, rhs: b, op: '>=' };
    case 'NotEqual': return { lhs: a, rhs: b, op: '!=' };
    default: return null;
  }
}

function collectDenominators(node: MathJson, out: MathJson[] = []): MathJson[] {
  if (!Array.isArray(node)) return out;
  const head = headOf(node);
  if (head === 'Divide') out.push(node[2] as MathJson);
  if (head === 'Power') {
    const exponent = node[2];
    if (typeof exponent === 'number' && exponent < 0) out.push(node[1] as MathJson);
    else if (Array.isArray(exponent) && headOf(exponent) === 'Negate') out.push(node[1] as MathJson);
  }
  for (let i = 1; i < node.length; i++) collectDenominators(node[i] as MathJson, out);
  return out;
}

function nerdamerRoots(expressionText: string, variable: string): RootEntity[] | null {
  try {
    const equation = safeNerdamer(expressionText);
    const set = equation.solveFor(variable);
    if (!set || !Array.isArray(set.elements)) return null;
    const roots: RootEntity[] = [];
    for (const element of set.elements) {
      const info = entityToParts(element);
      if (info.parts === null) return null;
      if (Math.abs(info.parts.im) > 1e-8) continue;
      if (!Number.isFinite(info.parts.re)) return null;
      roots.push({ latex: info.latex, plain: info.plain, parts: info.parts });
    }
    return roots;
  } catch {
    return null;
  }
}

function pointFromRoot(root: RootEntity, pole: boolean): BoundPoint {
  return {
    kind: 'point',
    value: root.parts ? root.parts.re : 0,
    latex: root.latex,
    plain: root.plain,
    pole
  };
}

function boundValue(bound: Bound): number {
  if (bound.kind === 'neg-inf') return -Infinity;
  if (bound.kind === 'pos-inf') return Infinity;
  return (bound as BoundPoint).value;
}

function compareBounds(a: Bound, b: Bound): number {
  const av = boundValue(a);
  const bv = boundValue(b);
  if (av === bv) return 0;
  return av < bv ? -1 : 1;
}

function mergeIntervals(input: Interval[]): Interval[] {
  const sorted = [...input].sort((a, b) => compareBounds(a.lo, b.lo) || compareBounds(a.hi, b.hi));
  const out: Interval[] = [];
  for (const interval of sorted) {
    const last = out[out.length - 1];
    if (!last) { out.push(interval); continue; }
    const cmp = compareBounds(interval.lo, last.hi);
    const touching = cmp < 0 || (cmp === 0 && (interval.loClosed || last.hiClosed));
    if (touching) {
      const hiCmp = compareBounds(interval.hi, last.hi);
      if (hiCmp > 0) {
        last.hi = interval.hi;
        last.hiClosed = interval.hiClosed;
      } else if (hiCmp === 0) {
        last.hiClosed = last.hiClosed || interval.hiClosed;
      }
    } else {
      out.push(interval);
    }
  }
  return out;
}

function intersectIntervalSets(a: Interval[], b: Interval[]): Interval[] {
  const out: Interval[] = [];
  for (const x of a) {
    for (const y of b) {
      const loCmp = compareBounds(x.lo, y.lo);
      const hiCmp = compareBounds(x.hi, y.hi);
      const lo = loCmp >= 0 ? x.lo : y.lo;
      const hi = hiCmp <= 0 ? x.hi : y.hi;
      const loClosed = loCmp > 0 ? x.loClosed : loCmp < 0 ? y.loClosed : x.loClosed && y.loClosed;
      const hiClosed = hiCmp < 0 ? x.hiClosed : hiCmp > 0 ? y.hiClosed : x.hiClosed && y.hiClosed;
      const cmp = compareBounds(lo, hi);
      if (cmp < 0 || (cmp === 0 && loClosed && hiClosed)) out.push({ lo, hi, loClosed, hiClosed });
    }
  }
  return mergeIntervals(out);
}

function intervalValueHolds(op: InequalityOp, value: number): boolean {
  const eps = 1e-10;
  switch (op) {
    case '<': return value < -eps;
    case '<=': return value <= eps;
    case '>': return value > eps;
    case '>=': return value >= -eps;
    case '!=': return Math.abs(value) > eps;
  }
}

function intervalSetLatex(variable: string, intervals: Interval[]): { latex: string; plain: string } {
  if (intervals.length === 0) {
    return { latex: variable + ' \\in \\varnothing', plain: variable + ' ∈ ∅' };
  }
  const boundLatex = (bound: Bound) => bound.kind === 'neg-inf' ? '-\\infty' : bound.kind === 'pos-inf' ? '\\infty' : (bound as BoundPoint).latex;
  const boundPlain = (bound: Bound) => bound.kind === 'neg-inf' ? '-∞' : bound.kind === 'pos-inf' ? '∞' : (bound as BoundPoint).plain;
  const partsLatex = intervals.map(i => {
    const l = (i.loClosed ? '[' : '(') + boundLatex(i.lo) + ', ' + boundLatex(i.hi) + (i.hiClosed ? ']' : ')');
    return l;
  });
  const partsPlain = intervals.map(i => (i.loClosed ? '[' : '(') + boundPlain(i.lo) + ', ' + boundPlain(i.hi) + (i.hiClosed ? ']' : ')'));
  return {
    latex: variable + ' \\in ' + partsLatex.join(' \\cup '),
    plain: variable + ' ∈ ' + partsPlain.join(' ∪ ')
  };
}

function solveSingleInequality(ce: ComputeEngine, rel: MathJson, variable: string, angleMode: AngleMode): { ok: true; intervals: Interval[]; note?: string } | ReturnType<typeof fail> {
  const parsedRel = relationToInequality(rel);
  if (!parsedRel) return fail('unsupported', '这不是可求解的不等式。');
  const { lhs, rhs, op } = parsedRel;
  const zeroForm: MathJson = ['Subtract', lhs, rhs];
  let serialized: string;
  try {
    serialized = toNerdamer(zeroForm, angleMode);
  } catch (error) {
    return translateError(error);
  }
  const roots = nerdamerRoots(serialized, variable);
  if (roots === null) {
    return fail('unsupported', '当前只能符号求解可化为多项式、有理式等的不等式；请改用可符号求解的形式。');
  }
  const pointsMap = new Map<string, BoundPoint>();
  const addPoint = (point: BoundPoint) => {
    const existing = [...pointsMap.values()].find(p => Math.abs(p.value - point.value) < 1e-8);
    if (existing) {
      if (point.pole) existing.pole = true;
      return;
    }
    pointsMap.set(point.latex + '|' + point.value, point);
  };
  for (const root of roots) addPoint(pointFromRoot(root, false));

  const denominators = collectDenominators(zeroForm);
  for (const denom of denominators) {
    let denomStr: string;
    try {
      denomStr = toNerdamer(denom, angleMode);
    } catch {
      continue;
    }
    const poleRoots = nerdamerRoots(denomStr, variable);
    if (poleRoots) for (const root of poleRoots) addPoint(pointFromRoot(root, true));
  }

  const points = [...pointsMap.values()].sort((a, b) => a.value - b.value);
  const evalZeroForm = (x: number): number | null => {
    try {
      const substituted = ce.box(zeroForm as never).subs({ [variable]: ce.number(x) });
      const evaluated = substituted.evaluate().N();
      const parts = numericParts(evaluated);
      if (!parts || Math.abs(parts.im) > 1e-8 || !Number.isFinite(parts.re)) return null;
      return parts.re;
    } catch {
      return null;
    }
  };
  const holdsAt = (x: number): boolean | null => {
    const value = evalZeroForm(x);
    if (value === null) return null;
    return intervalValueHolds(op, value);
  };
  const sampleGap = (lo: number, hi: number): number => {
    if (Number.isNaN(lo) && Number.isNaN(hi)) return 0;
    if (Number.isNaN(lo)) return hi - Math.max(1, Math.abs(hi) * 0.25 || 1);
    if (Number.isNaN(hi)) return lo + Math.max(1, Math.abs(lo) * 0.25 || 1);
    return lo + (hi - lo) / 2;
  };

  const bounds: Array<{ lo: number; hi: number }> = [];
  if (points.length === 0) bounds.push({ lo: NaN, hi: NaN });
  else {
    bounds.push({ lo: NaN, hi: points[0].value });
    for (let i = 0; i < points.length - 1; i++) bounds.push({ lo: points[i].value, hi: points[i + 1].value });
    bounds.push({ lo: points[points.length - 1].value, hi: NaN });
  }

  const intervals: Interval[] = [];
  for (const gap of bounds) {
    let holds: boolean | null = null;
    const candidates = Number.isFinite(gap.lo) && Number.isFinite(gap.hi)
      ? [sampleGap(gap.lo, gap.hi), gap.lo + (gap.hi - gap.lo) * 0.25, gap.lo + (gap.hi - gap.lo) * 0.75]
      : [sampleGap(gap.lo, gap.hi), sampleGap(gap.lo, gap.hi) + Math.sign(sampleGap(gap.lo, gap.hi) || 1) * 2];
    for (const sample of candidates) {
      holds = holdsAt(sample);
      if (holds !== null) break;
    }
    if (!holds) continue;
    const getBound = (value: number): BoundPoint | null => points.find(p => Math.abs(p.value - value) < 1e-8) ?? null;
    const loPoint = Number.isFinite(gap.lo) ? getBound(gap.lo) : null;
    const hiPoint = Number.isFinite(gap.hi) ? getBound(gap.hi) : null;
    const closureAllowed = op === '<=' || op === '>=';
    const lo: Bound = Number.isFinite(gap.lo) && loPoint ? loPoint : { kind: 'neg-inf' };
    const hi: Bound = Number.isFinite(gap.hi) && hiPoint ? hiPoint : { kind: 'pos-inf' };
    intervals.push({
      lo,
      hi,
      loClosed: closureAllowed && !!loPoint && !loPoint.pole,
      hiClosed: closureAllowed && !!hiPoint && !hiPoint.pole
    });
  }
  const merged = mergeIntervals(intervals);
  const note = op === '!=' && merged.length > 0 ? undefined : undefined;
  return { ok: true, intervals: merged, note };
}

function solveInequalities(ce: ComputeEngine, relations: MathJson[], variable: string, angleMode: AngleMode): MathOutcome {
  let result: Interval[] | null = null;
  for (const rel of relations) {
    const solved = solveSingleInequality(ce, rel, variable, angleMode);
    if (!solved.ok) return solved;
    result = result === null ? solved.intervals : intersectIntervalSets(result, solved.intervals);
  }
  const intervals = result ?? [];
  const displayVariable = normalizeEngineSymbol(variable);
  const formatted = intervalSetLatex(displayVariable, intervals);
  const single = relations.length === 1;
  const kind: ResultKind = single ? 'inequality' : 'inequality-system';
  return {
    ok: true,
    kind,
    exactLatex: formatted.latex,
    exactPlain: formatted.plain,
    label: '=',
    variables: [displayVariable],
    note: intervals.length === 0 ? '在实数范围内没有满足全部条件的值。' : undefined
  };
}

export function solveLatex(latex: string, angleMode: AngleMode, options: SolveOptions = {}, digits = 12, functions: readonly UserFunction[] = []): MathOutcome {
  const parsed = parseInput(latex, angleMode, 'absolute', functions);
  if ('ok' in parsed) return parsed;
  const relations = collectRelationNodes(parsed.json);
  if (relations.length === 0) return calculateLatex(latex, angleMode, digits, functions);

  const allUnknowns: string[] = [];
  for (const rel of relations) {
    try {
      const names = Array.from(parsed.engine.box(rel as never).unknowns ?? []) as string[];
      for (const name of names) if (typeof name === 'string' && !allUnknowns.includes(name)) allUnknowns.push(name);
    } catch {
      // ignore a node that cannot report unknowns
    }
  }
  const complex = options.complex ?? /\\imaginaryI|\\mathrm\{i\}|(^|[^a-zA-Z])i([^a-zA-Z]|$)/.test(latex);
  const variable = preferredVariable(allUnknowns, options.variable);
  const heads = relations.map(r => headOf(r));
  const allEqual = heads.every(h => h === 'Equal');
  const allInequality = heads.every(h => ['Less', 'LessEqual', 'Greater', 'GreaterEqual', 'NotEqual'].includes(h));

  if (allInequality) {
    if (!variable) return fail('unsupported', '不等式里没有可求解的变量。');
    for (const rel of relations) {
      const names = Array.from(parsed.engine.box(rel as never).unknowns ?? []) as string[];
      if (names.some(name => name !== variable)) {
        return fail('unsupported', '当前不等式求解仅支持一个变量；多变量不等式组暂无法给出可靠解集。');
      }
    }
    return solveInequalities(parsed.engine, relations, variable, angleMode);
  }

  if (!allEqual) {
    return fail('unsupported', '方程组中混有不等式或暂不支持的关系类型。');
  }
  if (relations.length === 1) {
    if (!variable) return fail('unsupported', '方程里没有需要求解的变量。');
    let equation: any;
    try {
      equation = safeNerdamer(toNerdamer(relations[0], angleMode));
      if (typeof equation.solveFor !== 'function') {
        return fail('unsupported', '这个关系不是可求解的方程。');
      }
    } catch (error) {
      return translateError(error);
    }
    let solutions: any;
    try {
      solutions = equation.solveFor(variable);
      if (!solutions) return fail('no-solution');
    } catch (error) {
      return translateError(error);
    }
    return solutionSetToOutcome(solutions, variable, { complex, digits, equationInput: latex, unknowns: allUnknowns });
  }

  if (allUnknowns.length === 0) return fail('unsupported', '方程组里没有需要求解的变量。');
  const vars = variablesForSystem(allUnknowns);
  let systems: any;
  try {
    const eqStrings = relations.map(rel => toNerdamer(rel, angleMode));
    systems = nerdamer.solveSystem(eqStrings, vars);
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    if (/finite isolated solution|infinite|infinite solutions/i.test(text)) {
      return fail('no-solution', '这个方程组没有有限个孤立解，或无法确定有限解集。', text);
    }
    if (/equation|Expected|parse|syntax/i.test(text)) {
      return fail('syntax', '方程组里有无法识别的方程。', text);
    }
    return translateError(error);
  }
  return systemOutcome(systems, vars);
}

function variablesForSystem(unknowns: string[]): string[] {
  const order = ['x', 'y', 'z', 't', 'n', 'k', 'a', 'b', 'c', 'u', 'v'];
  return [...unknowns].sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.localeCompare(b);
  });
}

export function inputTextFromLatex(latex: string, angleMode: AngleMode): string {
  try {
    const engine = getEngine(angleMode);
    // Keep the submitted expression in the text saved to history and used by
    // share/copy. A fully canonical parse evaluates 2+2 to 4, which used to turn
    // the shared text "2 + 2 = 4" into "4 = 4". Only resolve implicit
    // multiplication; the arithmetic structure and relations stay as entered.
    // Compute Engine supports partial canonicalization at runtime; its parse()
    // option type omits it, hence the narrow cast.
    const parseOptions = { canonical: ['InvisibleOperator'] } as unknown as Parameters<ComputeEngine['parse']>[1];
    let expr = engine.parse(prepareLatexForParsing(latex, 'absolute'), parseOptions);
    if (!expr.isValid) return latex;
    const json = expr.json as unknown as MathJson;
    const normalized = normalizeStyledSymbols(json);
    if (normalized !== json) expr = engine.box(normalized as never);
    // Non-canonical Equal serializes as "=="; history/copy text uses "=".
    return normalizeEnginePlain(expr.toString()).replace(/\s*==\s*/g, ' = ');
  } catch {
    return latex;
  }
}

export interface FunctionDefinition {
  name: string;
  params: string[];
  body: string;
}

/** Used in tests and by the future expression preprocessor. */
export function toNerdamerForTest(latex: string, angleMode: AngleMode): string {
  const engine = getEngine(angleMode);
  const expr = engine.parse(rewritePercents(latex, 'absolute'));
  return toNerdamer(expr.json as unknown as MathJson, angleMode);
}
