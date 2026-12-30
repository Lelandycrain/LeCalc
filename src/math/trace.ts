import type { SampledCurve } from './types';

/**
 * Values of a sampled curve where it crosses the vertical line x = x0.
 * Explicit functions are linearly interpolated between neighbouring samples;
 * implicit relations return every segment intersection (e.g. both sides of a circle).
 */
export function traceCurveAtX(curve: SampledCurve, x0: number, limit = 8): number[] {
  if (!Number.isFinite(x0)) return [];
  if (curve.explicit) {
    const points = curve.points ?? [];
    if (points.length === 0) return [];
    if (x0 < points[0].x - 1e-12 || x0 > points[points.length - 1].x + 1e-12) return [];
    if (points.length === 1) {
      const only = points[0];
      return Math.abs(only.x - x0) < 1e-9 && only.y !== null && Number.isFinite(only.y) ? [only.y] : [];
    }
    let lo = 0;
    let hi = points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (points[mid].x <= x0) lo = mid; else hi = mid;
    }
    const a = points[lo];
    const b = points[hi];
    if (a.y === null || b.y === null || !Number.isFinite(a.y) || !Number.isFinite(b.y)) {
      const exact = Math.abs(a.x - x0) < 1e-9 ? a : Math.abs(b.x - x0) < 1e-9 ? b : null;
      return exact && exact.y !== null && Number.isFinite(exact.y) ? [exact.y] : [];
    }
    const dx = b.x - a.x;
    const t = dx === 0 ? 0 : Math.min(1, Math.max(0, (x0 - a.x) / dx));
    const y = a.y + (b.y - a.y) * t;
    return Number.isFinite(y) ? [y] : [];
  }

  const raw: number[] = [];
  const eps = 1e-9;
  for (const [x1, y1, x2, y2] of curve.segments ?? []) {
    const dx = x2 - x1;
    if (Math.abs(dx) < eps) {
      if (Math.abs(x1 - x0) < 1e-7) raw.push(y1, y2);
      continue;
    }
    const t = (x0 - x1) / dx;
    if (t < -eps || t > 1 + eps) continue;
    const tc = Math.min(1, Math.max(0, t));
    const y = y1 + (y2 - y1) * tc;
    if (Number.isFinite(y)) raw.push(y);
  }
  if (raw.length === 0) return [];
  raw.sort((left, right) => left - right);
  const scale = Math.max(1, ...raw.map(value => Math.abs(value)));
  const tolerance = scale * 1e-6;
  const deduped: number[] = [];
  for (const value of raw) {
    if (deduped.length === 0 || Math.abs(value - deduped[deduped.length - 1]) > tolerance) deduped.push(value);
  }
  return deduped.slice(0, Math.max(1, limit));
}
