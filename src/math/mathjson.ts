import type { AngleMode } from './types';

export type MathJson =
  | string
  | number
  | boolean
  | null
  | MathJson[]
  | { num?: string; [key: string]: unknown };

export class UnsupportedMathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedMathError';
  }
}

export function headOf(value: MathJson): string {
  return Array.isArray(value) && typeof value[0] === 'string' ? value[0] : '';
}

const RELATION_HEADS = new Set(['Equal', 'NotEqual', 'Less', 'LessEqual', 'Greater', 'GreaterEqual']);
const ADVANCED_HEADS = new Set(['D', 'Integrate', 'Limit', 'Sum', 'Product', 'Solve', 'RootOf']);
const CONSTANT_NAMES: Record<string, string> = {
  Pi: 'pi',
  ExponentialE: 'e',
  ImaginaryUnit: 'i',
  Infinity: 'Infinity',
  PositiveInfinity: 'Infinity',
  NegativeInfinity: '-Infinity',
  ComplexInfinity: 'Infinity'
};

const NERD_TRIG: Record<string, string> = { Sin: 'sin', Cos: 'cos', Tan: 'tan', Cot: 'cot', Sec: 'sec', Csc: 'csc' };
const NERD_INV_TRIG: Record<string, string> = {
  Arcsin: 'asin', Arccos: 'acos', Arctan: 'atan',
  Arccot: 'acot', Arcsec: 'asec', Arccsc: 'acsc'
};
const NERD_HYPER: Record<string, string> = {
  Sinh: 'sinh', Cosh: 'cosh', Tanh: 'tanh', Coth: 'coth', Sech: 'sech', Csch: 'csch'
};
const NERD_INV_HYPER: Record<string, string> = {
  Arsinh: 'asinh', Arcosh: 'acosh', Artanh: 'atanh',
  Arcsinh: 'asinh', Arccosh: 'acosh', Arctanh: 'atanh',
  AsecH: 'asech', Acsch: 'acsch', Acoth: 'acoth'
};

export function isRelationNode(node: MathJson): boolean {
  return RELATION_HEADS.has(headOf(node));
}

export function isSystemNode(node: MathJson): boolean {
  const h = headOf(node);
  return (h === 'List' || h === 'Tuple') && Array.isArray(node) && node.slice(1).some(isRelationNode);
}

export function containsAnyHead(node: MathJson, heads: Set<string>): boolean {
  if (!Array.isArray(node)) return false;
  if (heads.has(headOf(node))) return true;
  return node.slice(1).some(child => containsAnyHead(child, heads));
}

export function hasAdvancedHead(node: MathJson): boolean {
  return containsAnyHead(node, ADVANCED_HEADS);
}

export function collectErrors(node: MathJson): string[] {
  const errors: string[] = [];
  const visit = (value: MathJson) => {
    if (!Array.isArray(value)) return;
    if (value[0] === 'Error') errors.push(JSON.stringify(value).slice(0, 240));
    value.slice(1).forEach(visit);
  };
  visit(node);
  return errors;
}

export function collectRelationNodes(node: MathJson): MathJson[] {
  if (isRelationNode(node)) return [node];
  const h = headOf(node);
  if ((h === 'List' || h === 'Tuple') && Array.isArray(node)) return node.slice(1).filter(child => isRelationNode(child));
  return [];
}

export function collectFunctionHeads(node: MathJson): string[] {
  const out = new Set<string>();
  const visit = (value: MathJson) => {
    if (!Array.isArray(value)) return;
    const h = headOf(value);
    if (h) out.add(h);
    value.slice(1).forEach(visit);
  };
  visit(node);
  return [...out];
}

function scalarNumber(value: MathJson | undefined): string {
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && !Array.isArray(value) && typeof value.num === 'string') {
    return value.num;
  }
  throw new UnsupportedMathError('Unsupported numeric literal');
}

function unwrapFunction(node: MathJson): { body: MathJson; variable?: string } {
  if (Array.isArray(node) && node[0] === 'Function') {
    const variable = typeof node[2] === 'string' ? node[2] : undefined;
    let body: MathJson = node[1];
    if (Array.isArray(body) && body[0] === 'Block') body = body[1];
    return { body, variable };
  }
  return { body: node };
}

function translateVariableList(value: MathJson): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value) && (value[0] === 'Tuple' || value[0] === 'List')) {
    return value.slice(1).filter((x): x is string => typeof x === 'string');
  }
  return [];
}

function symbol(name: string): string {
  return name in CONSTANT_NAMES ? CONSTANT_NAMES[name] : name;
}

/**
 * Serialize whitelisted MathJSON produced by Compute Engine into Nerdamer
 * Notation. This is not an eval and never passes JavaScript source around.
 */
export function toNerdamer(node: MathJson, angleMode: AngleMode): string {
  if (typeof node === 'number') return '(' + node + ')';
  if (typeof node === 'string') return symbol(node);
  if (node === null || typeof node === 'boolean') throw new UnsupportedMathError('Unsupported literal');
  if (!Array.isArray(node)) {
    if (typeof node.num === 'string') return '(' + node.num + ')';
    throw new UnsupportedMathError('Unsupported literal');
  }
  const head = typeof node[0] === 'string' ? node[0] : '';
  const args = node.slice(1);
  const T = (x: MathJson) => toNerdamer(x, angleMode);
  const deg = angleMode === 'DEG';

  if (NERD_TRIG[head]) {
    const arg = T(args[0]);
    return '(' + NERD_TRIG[head] + '(' + (deg ? '(' + arg + ')*pi/180' : arg) + '))';
  }
  if (NERD_INV_TRIG[head]) {
    const arg = T(args[0]);
    const call = NERD_INV_TRIG[head] + '(' + arg + ')';
    return '(' + (deg ? '(' + call + ')*180/pi' : call) + ')';
  }
  if (NERD_HYPER[head]) return '(' + NERD_HYPER[head] + '(' + T(args[0]) + '))';
  if (NERD_INV_HYPER[head]) return '(' + NERD_INV_HYPER[head] + '(' + T(args[0]) + '))';

  switch (head) {
    case 'Add': return '(' + args.map(T).join(' + ') + ')';
    case 'Subtract': return '(' + T(args[0]) + ' - ' + T(args[1]) + ')';
    case 'Multiply': return '(' + args.map(T).join(' * ') + ')';
    case 'Divide': return '((' + T(args[0]) + ') / (' + T(args[1]) + '))';
    case 'Power': return '((' + T(args[0]) + ')^(' + T(args[1]) + '))';
    case 'Negate': return '(-(' + T(args[0]) + '))';
    case 'Rational': return '((' + scalarNumber(args[0]) + ')/(' + scalarNumber(args[1]) + '))';
    case 'Sqrt': return 'sqrt(' + T(args[0]) + ')';
    case 'Root': return '((' + T(args[0]) + ')^(1/(' + T(args[1]) + ')))';
    case 'Exp': return 'exp(' + T(args[0]) + ')';
    case 'Ln': return 'log(' + T(args[0]) + ')';
    case 'Log': return args.length > 1
      ? '(log(' + T(args[0]) + ')/log(' + T(args[1]) + '))'
      : 'log10(' + T(args[0]) + ')';
    case 'Log10': return 'log10(' + T(args[0]) + ')';
    case 'Abs': return 'abs(' + T(args[0]) + ')';
    case 'Floor': return 'floor(' + T(args[0]) + ')';
    case 'Ceil': return 'ceil(' + T(args[0]) + ')';
    case 'Round': return 'round(' + T(args[0]) + ')';
    case 'Max': return 'max(' + args.map(T).join(',') + ')';
    case 'Min': return 'min(' + args.map(T).join(',') + ')';
    case 'GCD': return 'gcd(' + args.map(T).join(',') + ')';
    case 'LCM': return 'lcm(' + args.map(T).join(',') + ')';
    case 'Factorial': return 'fact(' + T(args[0]) + ')';
    case 'Factorial2': return 'dfactorial(' + T(args[0]) + ')';
    case 'Binomial': return '(fact(' + T(args[0]) + ')/(fact(' + T(args[1]) + ')*fact(((' + T(args[0]) + ')-(' + T(args[1]) + ')))))';
    case 'P': return '(fact(' + T(args[0]) + ')/fact(((' + T(args[0]) + ')-(' + T(args[1]) + '))))';
    case 'C': return '(fact(' + T(args[0]) + ')/(fact(' + T(args[1]) + ')*fact(((' + T(args[0]) + ')-(' + T(args[1]) + ')))))';
    case 'Mod': return 'mod(' + T(args[0]) + ',' + T(args[1]) + ')';
    case 'Complex': {
      const reZero = typeof args[0] === 'number' && args[0] === 0;
      const imZero = typeof args[1] === 'number' && args[1] === 0;
      const re = reZero ? null : T(args[0]);
      const im = imZero ? null : T(args[1]);
      if (re === null && im === null) return '0';
      if (re === null) return '(' + im + ')*i';
      if (im === null) return re;
      return '((' + re + ') + (' + im + ')*i)';
    }
    case 'Equal': return '((' + T(args[0]) + ') = (' + T(args[1]) + '))';
    case 'NotEqual': return '((' + T(args[0]) + ') != (' + T(args[1]) + '))';
    case 'Less': return '((' + T(args[0]) + ') < (' + T(args[1]) + '))';
    case 'LessEqual': return '((' + T(args[0]) + ') <= (' + T(args[1]) + '))';
    case 'Greater': return '((' + T(args[0]) + ') > (' + T(args[1]) + '))';
    case 'GreaterEqual': return '((' + T(args[0]) + ') >= (' + T(args[1]) + '))';
    case 'D': {
      const body = T(args[0]);
      const variables = translateVariableList(args[1]);
      let out = body;
      for (const v of (variables.length ? variables : ['x'])) out = 'diff(' + out + ',' + v + ')';
      return out;
    }
    case 'Integrate': {
      const fn = unwrapFunction(args[0]);
      const limits = args[1];
      if (Array.isArray(limits) && limits[0] === 'Limits') {
        const variable = typeof limits[1] === 'string' ? limits[1] : fn.variable || 'x';
        const lower = limits[2];
        const upper = limits[3];
        const indefinite = lower === 'Nothing' || upper === 'Nothing' || lower === null || upper === null;
        if (indefinite) return 'integrate(' + T(fn.body) + ',' + variable + ')';
        return 'defint(' + T(fn.body) + ',' + variable + ',' + T(lower) + ',' + T(upper) + ')';
      }
      return 'integrate(' + T(fn.body) + ',' + (fn.variable || 'x') + ')';
    }
    case 'Limit': {
      const fn = unwrapFunction(args[0]);
      return 'limit(' + T(fn.body) + ',' + (fn.variable || 'x') + ',' + T(args[1]) + ')';
    }
    case 'Sum':
    case 'Product': {
      const tag = head.toLowerCase();
      const limits = args[1];
      if (Array.isArray(limits) && limits[0] === 'Limits') {
        const variable = typeof limits[1] === 'string' ? limits[1] : 'k';
        return tag + '(' + T(args[0]) + ',' + variable + ',' + T(limits[2]) + ',' + T(limits[3]) + ')';
      }
      return tag + '(' + T(args[0]) + ')';
    }
    case 'Function': return T(unwrapFunction(node).body);
    case 'Block': return T(args[0]);
    case 'Sequence': return args.map(T).join(',');
    case 'List':
    case 'Tuple': return '[' + args.map(T).join(',') + ']';
    case 'Nothing': return 'Nothing';
    case 'Error': throw new UnsupportedMathError('Expression contains an error');
    default:
      throw new UnsupportedMathError('Unsupported function or operator: ' + head);
  }
}
