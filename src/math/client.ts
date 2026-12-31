import type { AngleMode, MathOutcome, SampledCurve, SolveOptions, UserFunction } from '../core/math/types';
import type { MathWorkerRequest, MathWorkerResponse } from './math.worker';
import type { FunctionTableOutcome } from '../core/math/functionTable';

interface Pending {
  resolve: (value: any) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout> | null;
  operationTimeoutMs: number;
}

interface GraphViewportPayload {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

// The worker bundle is about 8 MB. Public static hosting can be slow on first
// visit, so do not reject a still-downloading engine after only 30 seconds.
const BOOT_TIMEOUT_MS = 120000;

let worker: Worker | null = null;
let workerReady = false;
let bootTimer: ReturnType<typeof setTimeout> | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();
const outbox: MathWorkerRequest[] = [];
const readyWaiters = new Set<() => void>();

function notifyReadyWaiters() {
  const waiters = [...readyWaiters];
  readyWaiters.clear();
  for (const resolve of waiters) resolve();
}

function clearBootTimer() {
  if (bootTimer) {
    clearTimeout(bootTimer);
    bootTimer = null;
  }
}

function rejectAll(error: Error) {
  clearBootTimer();
  for (const entry of pending.values()) {
    if (entry.timer) clearTimeout(entry.timer);
    entry.reject(error);
  }
  pending.clear();
  outbox.length = 0;
  workerReady = false;
}

function postNow(instance: Worker, message: MathWorkerRequest) {
  const entry = pending.get(message.id);
  if (!entry) return;
  if (entry.timer) clearTimeout(entry.timer);
  instance.postMessage(message);
  entry.timer = setTimeout(() => {
    pending.delete(message.id);
    entry.reject(new Error('timeout: 计算时间过长'));
  }, entry.operationTimeoutMs);
}

function flushOutbox() {
  if (!workerReady || !worker) return;
  const instance = worker;
  while (outbox.length > 0) {
    const message = outbox.shift();
    if (message) postNow(instance, message);
  }
}

function ensureWorker(): Worker {
  if (worker) return worker;
  workerReady = false;
  const instance = new Worker(new URL('./math.worker.ts', import.meta.url), { type: 'module' });
  worker = instance;
  clearBootTimer();
  bootTimer = setTimeout(() => {
    if (worker === instance && !workerReady) {
      rejectAll(new Error('timeout: 数学引擎启动时间过长，请检查网络后重试'));
      instance.terminate();
      worker = null;
    }
  }, BOOT_TIMEOUT_MS);
  instance.addEventListener('message', (event: MessageEvent<MathWorkerResponse>) => {
    const response = event.data;
    if ('ready' in response) {
      if (worker === instance) {
        workerReady = true;
        clearBootTimer();
        flushOutbox();
        notifyReadyWaiters();
      }
      return;
    }
    const entry = pending.get(response.id);
    if (!entry) return;
    pending.delete(response.id);
    if (entry.timer) clearTimeout(entry.timer);
    if (response.ok) entry.resolve(response.value);
    else entry.reject(new Error(response.error));
  });
  instance.addEventListener('error', (event) => {
    rejectAll(new Error(event.message || '数学 Worker 启动失败'));
    instance.terminate();
    if (worker === instance) worker = null;
  });
  return instance;
}

type WorkerMessage = MathWorkerRequest extends infer T ? T extends MathWorkerRequest ? Omit<T, 'id'> : never : never;

function request(message: WorkerMessage, timeoutMs: number): Promise<any> {
  return new Promise((resolve, reject) => {
    let w: Worker;
    try {
      w = ensureWorker();
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
      return;
    }
    const id = nextId++;
    const fullMessage = { ...message, id } as MathWorkerRequest;
    // While the 8 MB math engine is loading, the request waits without a
    // computation timeout. The actual timeout starts once it is posted.
    pending.set(id, { resolve, reject, timer: null, operationTimeoutMs: timeoutMs });
    if (workerReady) postNow(w, fullMessage);
    else outbox.push(fullMessage);
  });
}

export function warmupMathWorker() {
  try { ensureWorker(); } catch { /* a later request will surface the error */ }
}

/**
 * Resolves once the worker has imported the math engine and is ready for a
 * first request. The web PWA waits for this before registering its service
 * worker, so installing the 145 MB precache cannot starve the initial engine
 * download on a public (non-localhost) connection.
 */
export function waitForMathWorkerReady(): Promise<void> {
  if (workerReady) return Promise.resolve();
  return new Promise<void>(resolve => { readyWaiters.add(resolve); });
}

export function calculate(latex: string, angleMode: AngleMode, digits = 12, functions: readonly UserFunction[] = []): Promise<MathOutcome> {
  return request({ action: 'calculate', latex, angleMode, digits, functions: functions.length ? [...functions] : undefined }, 2200);
}

export function solve(latex: string, angleMode: AngleMode, options: SolveOptions = {}, digits = 12, functions: readonly UserFunction[] = []): Promise<MathOutcome> {
  return request({ action: 'solve', latex, angleMode, options, digits, functions: functions.length ? [...functions] : undefined }, 20000);
}

export function sampleGraph(expressions: Array<{ id: string; latex: string }>, viewport: GraphViewportPayload, angleMode: AngleMode, samples = 480, functions: readonly UserFunction[] = []): Promise<SampledCurve[]> {
  return request({ action: 'sample', expressions, viewport, angleMode, samples, functions: functions.length ? [...functions] : undefined }, 9000);
}

export function functionTable(functionNames: string[], start: number, end: number, step: number, angleMode: AngleMode, digits = 12, functions: readonly UserFunction[] = []): Promise<FunctionTableOutcome> {
  return request({ action: 'table', functionNames, start, end, step, angleMode, digits, functions: functions.length ? [...functions] : undefined }, 15000);
}

export function restartMathWorker() {
  worker?.terminate();
  worker = null;
  rejectAll(new Error('数学 Worker 已重启'));
}
