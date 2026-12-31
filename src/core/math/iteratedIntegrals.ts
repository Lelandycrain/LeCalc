import { headOf, type MathJson } from './mathjson';

/**
 * Some textbooks write iterated integrals with the differential immediately
 * after its integral sign, e.g. int_0^1 dx int_0^y f(x,y) dy.
 * MathLive parses that form as a product of separate integrals. Detect that
 * shape and rebuild the proper nested Integrate nodes.
 */
export function normalizeIteratedIntegral(node: MathJson, preparedLatex: string): MathJson {
  if (!Array.isArray(node) || headOf(node) !== 'Multiply') return node;
  const factors = node.slice(1);
  if (factors.length < 2 || !factors.every(isIntegrateNode)) return node;

  const variables: string[] = [];
  const limitsByVariable = new Map<string, MathJson>();
  let innermostIntegrand: MathJson | null = null;
  let innermostVariable: string | null = null;

  for (const factor of factors) {
    const integrand = factor[1];
    const limits = factor[2];
    if (!Array.isArray(limits) || limits[0] !== 'Limits' || typeof limits[1] !== 'string') return node;
    const variable = limits[1];
    if (limitsByVariable.has(variable)) return node;
    variables.push(variable);
    limitsByVariable.set(variable, limits);
    const body = unwrapIntegrand(integrand);
    if (!isOne(body)) {
      if (innermostIntegrand !== null) return node;
      innermostIntegrand = body;
      innermostVariable = variable;
    }
  }

  const ordered = orderByDifferential(preparedLatex, variables);
  if (!ordered) return node;
  if (innermostVariable && ordered[ordered.length - 1] !== innermostVariable) return node;

  let nested: MathJson = innermostIntegrand ?? 1;
  for (let index = ordered.length - 1; index >= 0; index--) {
    const variable = ordered[index];
    const limits = limitsByVariable.get(variable)!;
    nested = index === ordered.length - 1
      ? ['Integrate', nested, limits]
      : ['Integrate', ['Function', ['Block', nested], variable], limits];
  }
  return nested;
}

function isIntegrateNode(value: MathJson): value is MathJson[] {
  return Array.isArray(value) && headOf(value) === 'Integrate' && value.length >= 3;
}

function unwrapIntegrand(value: MathJson): MathJson {
  if (Array.isArray(value) && headOf(value) === 'Function') {
    const fn = value[1];
    if (Array.isArray(fn) && headOf(fn) === 'Block') return fn[1] as MathJson;
    return fn as MathJson;
  }
  return value;
}

function isOne(value: MathJson): boolean {
  return value === 1 || (typeof value === 'object' && value !== null && !Array.isArray(value) && (value as { num?: string }).num === '1');
}

function orderByDifferential(latex: string, variables: string[]): string[] | null {
  if (!variables.every(variable => /^[A-Za-z]$/.test(variable))) return null;
  const positions = variables.map(variable => {
    const pattern = new RegExp('(^|[^A-Za-z\\\\])(?:d\\s*' + variable + '|\\\\mathrm\\{d\\}\\s*' + variable + '|\\\\text\\{d\\}\\s*' + variable + ')(?![A-Za-z])');
    const match = pattern.exec(latex);
    return match ? match.index + match[1].length : -1;
  });
  if (positions.some(position => position < 0)) return null;
  return variables.map((variable, index) => ({ variable, position: positions[index] }))
    .sort((a, b) => a.position - b.position)
    .map(item => item.variable);
}
