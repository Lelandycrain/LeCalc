import { ComputeEngine, type Expression } from '@cortex-js/compute-engine';
import nerdamer from 'nerdamer';
import type { AngleMode, SampledCurve, UserFunction } from './types';
import { prepareLatexForParsing } from './percent';
import { collectErrors, headOf, toNerdamer, type MathJson } from './mathjson';
import { rewriteUserFunctions } from './userFunctions';
import { normalizeStyledSymbols } from './engineOutput';

interface GraphViewport {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

const engines = new Map<AngleMode, ComputeEngine>();
function engineFor(mode: AngleMode): ComputeEngine {
  let engine = engines.get(mode);
  if (!engine) {
    engine = new ComputeEngine({ precision: 24 });
    engine.angularUnit = mode === 'DEG' ? 'deg' : 'rad';
    engines.set(mode, engine);
  }
  return engine;
}

function symbolNames(expr: Expression): string[] {
  return Array.from(expr.unknowns ?? []).filter((x): x is string => typeof x === 'string');
}

function marchSquares(values: number[][], xs: number[], ys: number[]): Array<[number, number, number, number]> {
  const segments: Array<[number, number, number, number]> = [];
  const nx = xs.length;
  const ny = ys.length;
  const at = (i: number, j: number) => values[j][i];
  const between = (a: number, b: number) => {
    const denominator = a - b;
    if (!Number.isFinite(denominator) || Math.abs(denominator) < 1e-14) return 0.5;
    const t = a / denominator;
    return Math.max(0, Math.min(1, t));
  };
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const v00 = at(i, j);
      const v10 = at(i + 1, j);
      const v11 = at(i + 1, j + 1);
      const v01 = at(i, j + 1);
      if (![v00, v10, v11, v01].every(Number.isFinite)) continue;
      const corners = [v00, v10, v11, v01];
      const crossings: Array<[number, number]> = [];
      const addIfCross = (a: number, b: number, x1: number, y1: number, x2: number, y2: number) => {
        if ((a < 0 && b >= 0) || (a >= 0 && b < 0)) {
          const t = between(a, b);
          crossings.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
        }
      };
      const x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1];
      addIfCross(v00, v10, x0, y0, x1, y0);
      addIfCross(v10, v11, x1, y0, x1, y1);
      addIfCross(v11, v01, x1, y1, x0, y1);
      addIfCross(v01, v00, x0, y1, x0, y0);
      if (crossings.length === 2) {
        segments.push([crossings[0][0], crossings[0][1], crossings[1][0], crossings[1][1]]);
      } else if (crossings.length === 4) {
        const center = (v00 + v10 + v11 + v01) / 4;
        if (center >= 0) {
          segments.push([crossings[0][0], crossings[0][1], crossings[1][0], crossings[1][1]]);
          segments.push([crossings[2][0], crossings[2][1], crossings[3][0], crossings[3][1]]);
        } else {
          segments.push([crossings[0][0], crossings[0][1], crossings[3][0], crossings[3][1]]);
          segments.push([crossings[1][0], crossings[1][1], crossings[2][0], crossings[2][1]]);
        }
      }
    }
  }
  return segments;
}

export function sampleGraphExpressions(
  expressions: Array<{ id: string; latex: string }>,
  viewport: GraphViewport,
  angleMode: AngleMode,
  samples = 480,
  functions: readonly UserFunction[] = []
): SampledCurve[] {
  const ce = engineFor(angleMode);
  const out: SampledCurve[] = [];
  for (const item of expressions) {
    try {
      if (!item.latex.trim()) { out.push({ id: item.id, error: '还没有表达式' }); continue; }
      let expr = ce.parse(prepareLatexForParsing(item.latex, 'absolute', functions.length ? new Set(functions.map(fn => fn.name)) : undefined));
      let json = expr.json as unknown as MathJson;
      if (!expr.isValid || collectErrors(json).length > 0) {
        out.push({ id: item.id, error: '表达式无法解析' });
        continue;
      }
      const styledJson = normalizeStyledSymbols(json);
      if (styledJson !== json) {
        json = styledJson;
        expr = ce.box(json as never);
      }
      if (functions.length > 0) {
        try {
          const rewritten = rewriteUserFunctions(json, functions, ce);
          if (rewritten !== json) {
            expr = ce.box(rewritten as never);
            json = rewritten;
          }
        } catch (error) {
          out.push({ id: item.id, error: error instanceof Error ? error.message : '自定义函数无法应用' });
          continue;
        }
        if (!expr.isValid || collectErrors(json).length > 0) {
          out.push({ id: item.id, error: '自定义函数展开后的表达式无法解析' });
          continue;
        }
      }
      const unknowns = symbolNames(expr);
      const head = headOf(json);
      let explicit = false;
      let explicitExpr: Expression | null = null;
      let zeroJson: MathJson | null = null;

      if (head === 'Equal') {
        const lhs = (json as MathJson[])[1] as MathJson;
        const rhs = (json as MathJson[])[2] as MathJson;
        const rhsSymbols = symbolNames(ce.box(rhs as never));
        const lhsIsY = lhs === 'y' || headOf(lhs) === 'y';
        if (lhsIsY && !rhsSymbols.includes('y')) {
          explicit = true;
          explicitExpr = ce.box(rhs as never);
        } else {
          zeroJson = ['Subtract', lhs, rhs];
        }
      } else if (['Less', 'Greater', 'LessEqual', 'GreaterEqual', 'NotEqual'].includes(head)) {
        out.push({ id: item.id, error: '绘图暂只支持函数与等式' });
        continue;
      } else {
        if (unknowns.includes('y')) {
          zeroJson = json;
        } else {
          explicit = true;
          explicitExpr = expr;
        }
      }

      if (explicit && explicitExpr) {
        const names = symbolNames(explicitExpr).filter(name => name !== 'x');
        if (names.length > 0) {
          out.push({ id: item.id, error: '含未知参数 ' + names.join('、') + '，无法单独绘制' });
          continue;
        }
        const serialized = toNerdamer(explicitExpr.json as unknown as MathJson, angleMode);
        const fn = nerdamer(serialized).buildFunction(['x']) as (x: number) => number;
        const points: Array<{ x: number; y: number | null }> = [];
        const step = (viewport.xMax - viewport.xMin) / Math.max(1, samples - 1);
        let lastY: number | null = null;
        for (let index = 0; index < samples; index++) {
          const x = viewport.xMin + step * index;
          let y: number | null = null;
          try {
            const raw = fn(x);
            if (typeof raw === 'number' && Number.isFinite(raw)) y = raw;
          } catch {
            y = null;
          }
          if (y !== null && lastY !== null) {
            const vertical = Math.abs(y - lastY);
            const height = viewport.yMax - viewport.yMin;
            if (vertical > height * 1.8 && ((y > viewport.yMax && lastY < viewport.yMin) || (y < viewport.yMin && lastY > viewport.yMax))) {
              y = null;
            }
          }
          points.push({ x, y });
          lastY = y;
        }
        out.push({ id: item.id, explicit: true, points });
      } else if (zeroJson) {
        const names = symbolNames(ce.box(zeroJson as never)).filter(name => name !== 'x' && name !== 'y');
        if (names.length > 0) {
          out.push({ id: item.id, error: '含未知参数 ' + names.join('、') + '，无法单独绘制' });
          continue;
        }
        const serialized = toNerdamer(zeroJson, angleMode);
        const fn = nerdamer(serialized).buildFunction(['x', 'y']) as (x: number, y: number) => number;
        const nx = 88, ny = 64;
        const xs = Array.from({ length: nx }, (_, i) => viewport.xMin + ((viewport.xMax - viewport.xMin) * i) / (nx - 1));
        const ys = Array.from({ length: ny }, (_, j) => viewport.yMin + ((viewport.yMax - viewport.yMin) * j) / (ny - 1));
        const values: number[][] = [];
        for (let j = 0; j < ny; j++) {
          const row: number[] = [];
          for (let i = 0; i < nx; i++) {
            let value = NaN;
            try {
              const raw = fn(xs[i], ys[j]);
              if (typeof raw === 'number' && Number.isFinite(raw)) value = raw;
            } catch { value = NaN; }
            row.push(value);
          }
          values.push(row);
        }
        out.push({ id: item.id, explicit: false, segments: marchSquares(values, xs, ys) });
      }
    } catch (error) {
      out.push({ id: item.id, error: '这个表达式暂时无法绘制' });
    }
  }
  return out;
}
