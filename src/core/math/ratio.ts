export type RatioMode = 'find-third' | 'find-fourth';

export interface RatioSuccess {
  ok: true;
  value: number;
}

export interface RatioFailure {
  ok: false;
  message: string;
}

export type RatioOutcome = RatioSuccess | RatioFailure;

/**
 * Solve A:B = X:D (find-third) or A:B = C:X (find-fourth).
 * The third argument is D for find-third and C for find-fourth.
 * Only a zero divisor makes the proportion invalid; a zero numerator is allowed.
 */
export function solveRatio(mode: RatioMode, a: number, b: number, third: number): RatioOutcome {
  if (![a, b, third].every(Number.isFinite)) {
    return { ok: false, message: '比例项必须是有限数字。' };
  }
  const divisor = mode === 'find-third' ? b : a;
  if (divisor === 0) {
    return { ok: false, message: mode === 'find-third' ? 'B 不能为 0。' : 'A 不能为 0。' };
  }
  const value = mode === 'find-third' ? (a * third) / b : (b * third) / a;
  return Number.isFinite(value) ? { ok: true, value } : { ok: false, message: '结果超出可表示范围。' };
}
