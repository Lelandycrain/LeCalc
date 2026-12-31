import { describe, expect, it } from 'vitest';
import { calculateLatex, solveLatex } from './evaluate';
import { sampleGraphExpressions } from './graph';
import type { AngleMode, MathOutcome, UserFunction } from './types';
import { formatUserFunction, parseFunctionDefinition, rewriteUserFunctions } from './userFunctions';

const f: UserFunction = { name: 'f', params: ['x'], body: 'x^{2}' };
const g: UserFunction = { name: 'g', params: ['x', 'y'], body: 'x+y' };
const h: UserFunction = { name: 'h', params: ['x'], body: 'f(x)+1' };

function ok(outcome: MathOutcome, label: string) {
  if (!outcome.ok) throw new Error(label + ' failed: ' + outcome.code + ' ' + outcome.message + ' ' + (outcome.detail ?? ''));
  return outcome;
}

function calcWith(latex: string, functions: UserFunction[], angle: AngleMode = 'DEG') {
  return ok(calculateLatex(latex, angle, 12, functions), latex);
}

describe('custom function definitions', () => {
  it('recognises single- and multi-parameter definitions from MathLive LaTeX', () => {
    expect(parseFunctionDefinition('f(x)=x^{2}')).toEqual({ ok: true, definition: { name: 'f', params: ['x'], body: 'x^{2}' } });
    expect(parseFunctionDefinition('g\\left(x,y\\right)=x+y')).toEqual({ ok: true, definition: { name: 'g', params: ['x', 'y'], body: 'x+y' } });
    expect(formatUserFunction(f)).toBe('f\\left(x\\right)=x^{2}');
  });

  it('returns null for ordinary equations and rejects malformed definitions', () => {
    expect(parseFunctionDefinition('x^{2}=1')).toBeNull();
    expect(parseFunctionDefinition('2x=4')).toBeNull();
    expect(parseFunctionDefinition('f(x+1)=0')).toMatchObject({ ok: false });
    expect(parseFunctionDefinition('f()=1')).toMatchObject({ ok: false });
    expect(parseFunctionDefinition('f(x,x)=x')).toMatchObject({ ok: false });
    expect(parseFunctionDefinition('e(x)=x')).toMatchObject({ ok: false });
    expect(parseFunctionDefinition('f(x)=x^2=0')).toMatchObject({ ok: false });
    expect(parseFunctionDefinition('f(x)=\\placeholder{}')).toMatchObject({ ok: false });
  });

  it('substitutes arguments, including expressions, and simplifies', () => {
    expect(calcWith('f(3)', [f]).exactPlain).toBe('9');
    expect(calcWith('g(2,3)', [f, g]).exactPlain).toBe('5');
    expect(calcWith('f(1+2)', [f]).exactPlain).toBe('9');
    const symbolic = calcWith('f(x)+1', [f]);
    expect(symbolic.exactPlain.replace(/\s/g, '')).toContain('x^2+1');
    const nested = calcWith('h(2)', [f, h]);
    expect(nested.exactPlain).toBe('5');
    const half = calcWith('f(\\frac{1}{2})', [f]);
    expect(half.exactPlain).toBe('1/4');
  });

  it('composes multiple functions, expressions and powers', () => {
    const plusOne: UserFunction = { name: 'f', params: ['x'], body: 'x+1' };
    const twice: UserFunction = { name: 'g', params: ['x'], body: '2x' };
    const squareCall: UserFunction = { name: 'k', params: ['x'], body: '\\left[f(x)\\right]^{2}' };
    const composed: UserFunction = { name: 'h', params: ['x'], body: 'f(x^{2})' };
    expect(calcWith('f(x^{2})', [plusOne, twice]).exactPlain.replace(/\s/g, '')).toContain('x^2+1');
    expect(calcWith('\\left[f(x)\\right]^{2}', [plusOne, twice]).exactPlain).toContain('x');
    expect(calcWith('g(f(x))', [plusOne, twice]).exactPlain).toContain('x');
    expect(calcWith('g(f(2))', [plusOne, twice]).exactPlain).toBe('6');
    expect(calcWith('f(3)+g(4)', [plusOne, twice]).exactPlain).toBe('12');
    expect(calcWith('h(2)', [plusOne, composed]).exactPlain).toBe('5');
    expect(calcWith('k(2)', [plusOne, squareCall]).exactPlain).toContain('9');
  });

  it('supports functions in calculus and solving', () => {
    const derivative = calcWith('\\frac{d}{dx}f(x)', [f], 'RAD');
    expect(derivative.exactLatex).toMatch(/2.*x|x.*2/);
    const solved = ok(solveLatex('f(x)=0', 'DEG', {}, 12, [f]), 'f(x)=0');
    expect(solved.exactPlain).toContain('x = 0');
    const solvedTwo = ok(solveLatex('f(x)=9', 'DEG', {}, 12, [f]), 'f(x)=9');
    expect(solvedTwo.exactPlain.replace(/\s/g, '')).toContain('-3');
    expect(solvedTwo.exactPlain.replace(/\s/g, '')).toContain('3');
  });

  it('reports useful errors for wrong-arity and cyclic functions', () => {
    expect(calculateLatex('f(1,2)', 'DEG', 12, [f])).toMatchObject({ ok: false, code: 'unsupported' });
    expect(calculateLatex('f()', 'DEG', 12, [f])).toMatchObject({ ok: false, code: 'unsupported' });
    const cyclicF: UserFunction = { name: 'p', params: ['x'], body: 'q(x)' };
    const cyclicG: UserFunction = { name: 'q', params: ['x'], body: 'p(x)' };
    const cyclic = calculateLatex('p(1)', 'DEG', 12, [cyclicF, cyclicG]);
    expect(cyclic).toMatchObject({ ok: false, code: 'unsupported' });
    if (!cyclic.ok) expect(cyclic.message).toContain('循环');
  });

  it('samples graphs that call custom functions', () => {
    const curves = sampleGraphExpressions([{ id: 'c', latex: 'y=f(x)' }], { xMin: -2, xMax: 2, yMin: -1, yMax: 5 }, 'RAD', 5, [f]);
    expect(curves[0].explicit).toBe(true);
    const ys = (curves[0].points ?? []).map(point => point.y);
    expect(ys).toHaveLength(5);
    [4, 1, 0, 1, 4].forEach((expected, index) => expect(ys[index]).toBeCloseTo(expected, 8));
  });

  it('leaves call trees untouched when no definitions are provided', () => {
    const tree = ['Power', 'x', 2] as any;
    expect(rewriteUserFunctions(tree, [], {} as never)).toBe(tree);
  });
});

describe('arbitrary-base logarithms', () => {
  it('evaluates base-2 and symbolic-base logarithms', () => {
    expect(ok(calculateLatex('\\log_{2}(8)', 'DEG'), 'log2').exactPlain).toBe('3');
    expect(ok(calculateLatex('\\log_{2}(\\frac{1}{8})', 'DEG'), 'log2 fraction').exactPlain).toBe('-3');
    const symbolic = ok(calculateLatex('\\log_{3}(x)', 'DEG'), 'log3x');
    expect(symbolic.exactLatex).toContain('\\log');
    expect(symbolic.variables).toContain('x');
  });
});
