import type { ComputeEngine } from '@cortex-js/compute-engine';
import { prepareLatexForParsing, stripSizeCommands } from './percent';
import { collectErrors, headOf, type MathJson } from './mathjson';
import type { UserFunction } from './types';
import { normalizeStyledSymbols } from './engineOutput';

export class UserFunctionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserFunctionError';
  }
}

const RESERVED_NAMES = new Set(['e', 'i', 'P', 'C', 'D']);
const PARAM_RESERVED = new Set(['e', 'i']);
const RELATION_RE = /(?:^|[^\\])(?:=|<|>)|\\le\b|\\ge\b|\\ne\b|\\lt\b|\\gt\b|≤|≥|≠/;

export type FunctionDefinitionParse =
  | { ok: true; definition: UserFunction }
  | { ok: false; error: string };

/**
 * Recognise a single-expression definition like f(x)=x^2 from MathLive LaTeX.
 * Returns null when the input is not shaped like a function definition at all,
 * so ordinary equations keep their existing error path in the calculator.
 */
export function parseFunctionDefinition(latex: string): FunctionDefinitionParse | null {
  const source = stripSizeCommands(latex).trim();
  const loose = /^([A-Za-z])\s*\(([\s\S]*?)\)\s*=\s*([\s\S]+)$/.exec(source);
  if (!loose) return null;
  const name = loose[1];
  const rawParams = loose[2].trim();
  const body = loose[3].trim();
  if (RESERVED_NAMES.has(name)) {
    return { ok: false, error: `函数名 ${name} 会与内置常数或运算冲突，请换一个字母（例如 f、g、h）。` };
  }
  if (!rawParams) return { ok: false, error: '函数需要至少一个参数，例如 f(x)=x^2。' };
  const params = rawParams.split(',').map(part => part.trim());
  if (params.some(part => !/^[A-Za-z]$/.test(part))) {
    return { ok: false, error: '参数只能是单个字母，多个参数用逗号分隔，例如 g(x,y)=x+y。' };
  }
  if (new Set(params).size !== params.length) return { ok: false, error: '参数名不能重复。' };
  const badParam = params.find(part => PARAM_RESERVED.has(part));
  if (badParam) return { ok: false, error: `参数 ${badParam} 会与内置常数冲突，请换一个参数名。` };
  if (params.includes(name)) return { ok: false, error: '参数不能和函数名相同。' };
  if (!body) return { ok: false, error: '等号右边还不能为空，请写出函数表达式。' };
  if (/\\placeholder\b/.test(body)) return { ok: false, error: '函数定义还没写完，请补全参数和表达式。' };
  if (RELATION_RE.test(body)) return { ok: false, error: '函数定义右边只能是一个表达式，不能再包含等号或不等号。' };
  if (!balanced(body)) return { ok: false, error: '括号或花括号没有配对，请检查函数定义。' };
  return { ok: true, definition: { name, params, body } };
}

function balanced(value: string): boolean {
  let braces = 0;
  let parens = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\\') { i++; continue; }
    if (ch === '{') braces++;
    else if (ch === '}') braces--;
    else if (ch === '(') parens++;
    else if (ch === ')') parens--;
    if (braces < 0 || parens < 0) return false;
  }
  return braces === 0 && parens === 0;
}

/** Canonical LaTeX for display and for loading an existing definition into the editor. */
export function formatUserFunction(def: UserFunction): string {
  return def.name + '\\left(' + def.params.join(',') + '\\right)=' + def.body;
}

/** A stable dependency signature for memoisation and effect keys. */
export function userFunctionsSignature(functions: readonly UserFunction[]): string {
  return JSON.stringify(functions.map(fn => [fn.name, fn.params, fn.body]));
}

/** The first unresolved single-letter function application in a parsed tree, if any. */
export function findUndefinedFunction(json: MathJson): string | null {
  const visit = (node: MathJson): string | null => {
    if (!Array.isArray(node)) return null;
    const head = headOf(node);
    if (/^[A-Za-z]$/.test(head) && !['D', 'P', 'C'].includes(head)) return head;
    for (let i = 1; i < node.length; i++) {
      const found = visit(node[i] as MathJson);
      if (found) return found;
    }
    return null;
  };
  return visit(json);
}

/**
 * Replace calls to user-defined functions in a MathJSON tree by their bodies,
 * substituting arguments for parameters. Definitions may call each other but
 * must not be cyclic. Throws UserFunctionError for arity, syntax and cycle errors.
 */
export function rewriteUserFunctions(
  json: MathJson,
  definitions: readonly UserFunction[],
  engine: ComputeEngine
): MathJson {
  if (definitions.length === 0) return json;
  const table = new Map<string, { params: string[]; body: MathJson; bodyLatex: string }>();
  const functionNames = new Set(definitions.map(def => def.name));
  for (const def of definitions) {
    if (table.has(def.name)) throw new UserFunctionError(`函数 ${def.name} 被重复定义了。`);
    let parsed;
    try {
      parsed = engine.parse(prepareLatexForParsing(def.body, 'absolute', functionNames));
    } catch (error) {
      throw new UserFunctionError(`函数 ${def.name} 的定义无法解析：${error instanceof Error ? error.message : '格式错误'}`);
    }
    if (!parsed.isValid || collectErrors(parsed.json as unknown as MathJson).length > 0) {
      throw new UserFunctionError(`函数 ${def.name} 的定义无法解析，请检查表达式。`);
    }
    table.set(def.name, {
      params: def.params,
      body: normalizeStyledSymbols(parsed.json as unknown as MathJson),
      bodyLatex: def.body
    });
  }

  const expand = (node: MathJson, env: Map<string, MathJson>, stack: string[]): MathJson => {
    if (typeof node === 'string') return env.has(node) ? env.get(node)! : node;
    if (node === null || typeof node === 'number' || typeof node === 'boolean') return node;
    if (Array.isArray(node)) {
      const head = typeof node[0] === 'string' ? node[0] : '';
      const fn = table.get(head);
      if (fn) {
        if (stack.includes(head)) throw new UserFunctionError(`函数 ${head} 的调用形成了循环定义。`);
        const args = node.slice(1);
        if (args.length !== fn.params.length) {
          throw new UserFunctionError(`函数 ${head} 需要 ${fn.params.length} 个参数，但这里给了 ${args.length} 个。`);
        }
        const next = new Map<string, MathJson>();
        fn.params.forEach((param, index) => next.set(param, expand(args[index] as MathJson, env, stack)));
        return expand(fn.body, next, [...stack, head]);
      }
      return node.map((child, index) => index === 0 ? child : expand(child as MathJson, env, stack)) as MathJson;
    }
    // Numeric literal wrappers such as { num: "1.5" } contain no function calls.
    return node;
  };

  return expand(json, new Map(), []);
}
