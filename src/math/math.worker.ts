import { calculateLatex, inputTextFromLatex, solveLatex } from '../core/math/evaluate';
import { sampleGraphExpressions } from '../core/math/graph';
import { buildFunctionTable, type FunctionTableOutcome } from '../core/math/functionTable';
import type { AngleMode, MathOutcome, SampledCurve, SolveOptions, UserFunction } from '../core/math/types';

interface GraphViewportPayload {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export type MathWorkerRequest =
  | { id: number; action: 'calculate'; latex: string; angleMode: AngleMode; digits?: number; functions?: UserFunction[] }
  | { id: number; action: 'solve'; latex: string; angleMode: AngleMode; digits?: number; options?: SolveOptions; functions?: UserFunction[] }
  | { id: number; action: 'sample'; angleMode: AngleMode; expressions: Array<{ id: string; latex: string }>; viewport: GraphViewportPayload; samples?: number; functions?: UserFunction[] }
  | { id: number; action: 'table'; angleMode: AngleMode; functionNames: string[]; start: number; end: number; step: number; digits?: number; functions?: UserFunction[] };

export type MathWorkerResponse =
  | { id: number; ok: true; value: MathOutcome | SampledCurve[] | FunctionTableOutcome }
  | { id: number; ok: false; error: string }
  | { ready: true };

self.onmessage = (event: MessageEvent<MathWorkerRequest>) => {
  const request = event.data;
  try {
    let value: MathOutcome | SampledCurve[] | FunctionTableOutcome;
    if (request.action === 'table') {
      value = buildFunctionTable({
        functionNames: request.functionNames,
        functions: request.functions ?? [],
        start: request.start,
        end: request.end,
        step: request.step,
        angleMode: request.angleMode,
        digits: request.digits ?? 12
      });
    } else if (request.action === 'sample') {
      value = sampleGraphExpressions(request.expressions, request.viewport, request.angleMode, request.samples ?? 480, request.functions ?? []);
    } else if (request.action === 'solve') {
      value = solveLatex(request.latex, request.angleMode, request.options, request.digits ?? 12, request.functions ?? []);
    } else {
      value = calculateLatex(request.latex, request.angleMode, request.digits ?? 12, request.functions ?? []);
    }
    if ((request.action === 'calculate' || request.action === 'solve') && value && 'ok' in value && value.ok && 'exactLatex' in value) {
      value = {
        ...value,
        inputLatex: value.inputLatex ?? request.latex,
        inputPlain: value.inputPlain ?? inputTextFromLatex(request.latex, request.angleMode)
      };
    }
    const response: MathWorkerResponse = { id: request.id, ok: true, value };
    self.postMessage(response);
  } catch (error) {
    const response: MathWorkerResponse = { id: request.id, ok: false, error: error instanceof Error ? error.message : String(error) };
    self.postMessage(response);
  }
};

// Tell the client that module loading finished, so the first calculation is
// not posted into a worker whose message handler is not installed yet.
self.postMessage({ ready: true });
