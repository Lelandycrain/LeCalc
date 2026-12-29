import { describe, expect, it } from 'vitest';
import { buildSolutionGuide } from './solutionGuide';
import type { MathSuccess } from './types';

function success(overrides: Partial<MathSuccess> = {}): MathSuccess {
  return {
    ok: true,
    kind: 'solution',
    exactLatex: 'x=2',
    exactPlain: 'x=2',
    variables: ['x'],
    ...overrides
  };
}

describe('local solution guide', () => {
  it('plans a quadratic by standard form, discriminant and root formula', () => {
    const guide = buildSolutionGuide('x^{2}-5x+6=0', success({ exactLatex: 'x\\in\\{2,3\\}', exactPlain: 'x ∈ {2, 3}' }), 'RAD');
    expect(guide.kind).toBe('quadratic');
    expect(guide.label).toBe('一元二次方程');
    expect(guide.steps.map(step => step.title)).toContain('代入求根公式');
    expect(guide.steps.some(step => step.title === '必要时计算判别式' && step.latex === '\\Delta=b^{2}-4ac')).toBe(true);
    expect(guide.steps.some(step => step.latex?.includes('\\frac{-b\\pm\\sqrt{\\Delta}}{2a}'))).toBe(true);
    expect(guide.steps[guide.steps.length - 1].title).toBe('回代检验');
  });

  it('recognises rational, radical and transcendental equations', () => {
    const rational = buildSolutionGuide('\\frac{1}{x}+\\frac{1}{x+1}=1', success());
    expect(rational.kind).toBe('rational');
    expect(rational.label).toBe('分式方程');
    expect(rational.steps.map(step => step.title)).toContain('写出限制条件');
    expect(rational.steps.map(step => step.title)).toContain('检验并排除增根');

    const radical = buildSolutionGuide('\\sqrt{x+1}=2', success());
    expect(radical.kind).toBe('radical');
    expect(radical.label).toBe('根式方程');
    expect(radical.steps[0].title).toBe('先确定定义域');

    const trig = buildSolutionGuide('\\sin x=0', success(), 'DEG');
    expect(trig.kind).toBe('transcendental');
    expect(trig.label).toBe('超越方程');
    expect(trig.caveats.join(' ')).toContain('DEG');

    const exponential = buildSolutionGuide('2^{x}=8', success());
    expect(exponential.kind).toBe('transcendental');
  });

  it('covers equation systems and inequalities, including sign reversal and endpoints', () => {
    const system = buildSolutionGuide('\\begin{cases}x+y=3\\\\x-y=1\\end{cases}', success({
      kind: 'system', exactLatex: 'x=2, y=1', exactPlain: 'x=2, y=1', variables: ['x', 'y']
    }));
    expect(system.kind).toBe('system');
    expect(system.label).toBe('方程组');
    expect(system.steps[0].detail).toContain('x 和 y');
    expect(system.caveats.join(' ')).toContain('原方程组');

    const inequality = buildSolutionGuide('x^{2}<4', success({ kind: 'inequality', exactLatex: '-2<x<2', exactPlain: '-2 < x < 2' }));
    expect(inequality.kind).toBe('inequality');
    expect(inequality.label).toBe('一元二次不等式');
    expect(inequality.steps.map(step => step.title)).toContain('画符号表或草图');
    expect(inequality.caveats.join(' ')).toContain('不等号方向要反转');

    const inequalitySystem = buildSolutionGuide('\\begin{cases}x>1\\\\x<3\\end{cases}', success({ kind: 'inequality-system', exactLatex: '1<x<3', exactPlain: '1 < x < 3' }));
    expect(inequalitySystem.kind).toBe('inequality-system');
    expect(inequalitySystem.steps.map(step => step.title)).toContain('画数轴取交集');
  });

  it('covers calculus, sums, limits and integral-constant conventions', () => {
    const derivative = buildSolutionGuide('\\frac{d}{dx}\\left(x^{3}+\\sin x\\right)', success({ kind: 'symbolic', variables: ['x'] }));
    expect(derivative.kind).toBe('derivative');
    expect(derivative.label).toBe('求导');
    expect(derivative.steps.some(step => step.latex?.includes('\\frac{d}{dx}'))).toBe(true);

    const definite = buildSolutionGuide('\\int_0^{\\pi}\\sin x\\,dx', success({ kind: 'number', variables: [], exactLatex: '2', exactPlain: '2' }));
    expect(definite.kind).toBe('integral');
    expect(definite.label).toBe('定积分');
    expect(definite.steps.some(step => step.title === '代入上下限' && step.latex?.includes('F(b)-F(a)'))).toBe(true);

    const indefinite = buildSolutionGuide('\\int x^{2}\\,dx', success({ kind: 'symbolic', variables: ['x'] }));
    expect(indefinite.label).toBe('不定积分');
    expect(indefinite.caveats.join(' ')).toContain('+C');

    const limit = buildSolutionGuide('\\lim_{x\\to0}\\frac{\\sin x}{x}', success({ kind: 'number', variables: [], exactLatex: '1', exactPlain: '1' }));
    expect(limit.kind).toBe('limit');
    expect(limit.label).toBe('极限');
    expect(limit.steps.map(step => step.title)).toContain('检查左右极限');

    const sum = buildSolutionGuide('\\sum_{k=1}^{n}k^{2}', success({ kind: 'symbolic', variables: ['k', 'n'] }));
    expect(sum.kind).toBe('sum');
    expect(sum.label).toBe('求和');

    const product = buildSolutionGuide('\\prod_{k=1}^{n}k', success({ kind: 'symbolic', variables: ['k', 'n'] }));
    expect(product.kind).toBe('product');
    expect(product.label).toBe('连乘');
  });

  it('falls back to arithmetic or symbolic simplification outside equations', () => {
    const numeric = buildSolutionGuide('2+3\\times4', success({ kind: 'number', variables: [], exactLatex: '14', exactPlain: '14' }));
    expect(numeric.kind).toBe('numeric');
    expect(numeric.label).toBe('数值计算');
    expect(numeric.steps[0].title).toBe('识别运算结构');

    const symbolic = buildSolutionGuide('\\sin x', success({ kind: 'symbolic', variables: ['x'], exactLatex: '\\sin(x)', exactPlain: 'sin(x)' }), 'RAD');
    expect(symbolic.kind).toBe('symbolic');
    expect(symbolic.label).toBe('代数化简');
    expect(symbolic.caveats.join(' ')).toContain('RAD');
  });
});
