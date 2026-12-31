import { describe, expect, it } from 'vitest';
import { buildFunctionTable, formatTableNumber } from './functionTable';
import type { UserFunction } from './types';

const f: UserFunction = { name: 'f', params: ['x'], body: 'x^{2}' };
const g: UserFunction = { name: 'g', params: ['x'], body: '2x' };
const twoArgs: UserFunction = { name: 'h', params: ['x', 'y'], body: 'x+y' };

describe('function table', () => {
  it('builds x values and up to two function columns within the pair limit', () => {
    const result = buildFunctionTable({
      functionNames: ['f', 'g'], functions: [f, g], start: -1, end: 1, step: 0.5, angleMode: 'DEG'
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.xLabels).toEqual(['-1', '-0.5', '0', '0.5', '1']);
    expect(result.columns.map(column => column.name)).toEqual(['f', 'g']);
    expect(result.columns[0].cells.map(cell => cell.text)).toEqual(['1', '0.25', '0', '0.25', '1']);
    expect(result.columns[1].cells.map(cell => cell.text)).toEqual(['-2', '-1', '0', '1', '2']);
    expect(result.limit).toBe(30);
  });

  it('supports a descending range with a negative step and a single column limit', () => {
    const result = buildFunctionTable({
      functionNames: ['f'], functions: [f], start: 1, end: -1, step: -0.5, angleMode: 'RAD'
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.xLabels).toEqual(['1', '0.5', '0', '-0.5', '-1']);
    expect(result.limit).toBe(45);
  });

  it('enforces the 45/30 row limits and reports direction/input errors', () => {
    const one = buildFunctionTable({ functionNames: ['f'], functions: [f], start: 0, end: 44, step: 1, angleMode: 'DEG' });
    expect(one.ok).toBe(true);
    if (one.ok) expect(one.xs).toHaveLength(45);
    expect(buildFunctionTable({ functionNames: ['f'], functions: [f], start: 0, end: 45, step: 1, angleMode: 'DEG' })).toMatchObject({ ok: false });
    expect(buildFunctionTable({ functionNames: ['f', 'g'], functions: [f, g], start: 0, end: 29, step: 1, angleMode: 'DEG' })).toMatchObject({ ok: true });
    expect(buildFunctionTable({ functionNames: ['f', 'g'], functions: [f, g], start: 0, end: 30, step: 1, angleMode: 'DEG' })).toMatchObject({ ok: false });
    expect(buildFunctionTable({ functionNames: ['f'], functions: [f], start: 0, end: 1, step: -1, angleMode: 'DEG' })).toMatchObject({ ok: false });
    expect(buildFunctionTable({ functionNames: ['f'], functions: [f], start: 0, end: 1, step: 0, angleMode: 'DEG' })).toMatchObject({ ok: false });
    expect(buildFunctionTable({ functionNames: [], functions: [f], start: 0, end: 1, step: 1, angleMode: 'DEG' })).toMatchObject({ ok: false });
  });

  it('only accepts single-parameter functions and marks individual evaluation failures', () => {
    expect(buildFunctionTable({ functionNames: ['h'], functions: [twoArgs], start: 0, end: 1, step: 1, angleMode: 'DEG' })).toMatchObject({ ok: false });
    const broken: UserFunction = { name: 'b', params: ['x'], body: '\\frac{1}{x}' };
    const result = buildFunctionTable({ functionNames: ['b'], functions: [broken], start: 0, end: 1, step: 1, angleMode: 'DEG' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.columns[0].cells[0].text).toBe('—');
    expect(result.columns[0].cells[0].error).toBeTruthy();
    expect(result.columns[0].cells[1].text).toBe('1');
  });

  it('formats table numbers without floating dust', () => {
    expect(formatTableNumber(0.30000000000000004)).toBe('0.3');
    expect(formatTableNumber(-0)).toBe('0');
    expect(formatTableNumber(1e-7)).toMatch(/^1e-7$/);
  });
});
