import { describe, expect, it } from 'vitest';
import {
  applyBinary,
  evaluateTokens,
  expressionDisplay,
  formatBase,
  isValidDigit,
  maskToWidth,
  parseBaseDigits,
  toSigned,
  type ProgrammerToken
} from './programmer';

const num = (value: bigint): ProgrammerToken => ({ type: 'num', value });
const op = (value: '&' | '|' | '^' | '+' | '-' | '*' | '/' | '%' | '<<' | '>>'): ProgrammerToken => ({ type: 'op', op: value });

describe('programmer calculator', () => {
  it('masks values to the selected width and shows two-complement decimals', () => {
    expect(maskToWidth(-1n, 8)).toBe(255n);
    expect(toSigned(255n, 8)).toBe(-1n);
    expect(formatBase(255n, 16, 8)).toBe('FF');
    expect(formatBase(255n, 10, 8)).toBe('-1');
    expect(formatBase(255n, 8, 8)).toBe('377');
    expect(formatBase(255n, 2, 8)).toBe('11111111');
    expect(formatBase(0x8000000000000000n, 10, 64)).toBe('-9223372036854775808');
  });

  it('parses and validates digits per base', () => {
    expect(parseBaseDigits('ff', 16)).toBe(255n);
    expect(parseBaseDigits('1 010', 2)).toBe(10n);
    expect(parseBaseDigits('778', 8)).toBeNull();
    expect(parseBaseDigits('1F', 10)).toBeNull();
    expect(parseBaseDigits('19', 10)).toBe(19n);
    expect(parseBaseDigits('G', 16)).toBeNull();
    expect(isValidDigit(16, 'F')).toBe(true);
    expect(isValidDigit(10, 'F')).toBe(false);
    expect(isValidDigit(8, '8')).toBe(false);
    expect(isValidDigit(2, '1')).toBe(true);
  });

  it('runs bitwise and shift operations on the current width', () => {
    expect(applyBinary('&', 12n, 10n, 64)).toEqual({ ok: true, value: 8n });
    expect(applyBinary('|', 12n, 10n, 64)).toEqual({ ok: true, value: 14n });
    expect(applyBinary('^', 12n, 10n, 64)).toEqual({ ok: true, value: 6n });
    expect(applyBinary('<<', 1n, 7n, 8)).toEqual({ ok: true, value: 128n });
    expect(applyBinary('<<', 1n, 8n, 8)).toEqual({ ok: true, value: 0n });
    expect(applyBinary('>>', 0x80n, 7n, 8)).toEqual({ ok: true, value: 255n });
    expect(formatBase(applyBinary('>>', 0x80n, 7n, 8).ok ? 255n : 0n, 10, 8)).toBe('-1');
  });

  it('divides and takes remainders as signed integers', () => {
    const minusSix = maskToWidth(-6n, 8);
    expect(formatBase(applyBinary('/', minusSix, 2n, 8).ok ? (applyBinary('/', minusSix, 2n, 8) as { ok: true; value: bigint }).value : 0n, 10, 8)).toBe('-3');
    const minusSeven = maskToWidth(-7n, 8);
    const mod = applyBinary('%', minusSeven, 3n, 8);
    expect(mod.ok && formatBase(mod.value, 10, 8)).toBe('-1');
    expect(applyBinary('/', 5n, 0n, 64)).toEqual({ ok: false, message: '除数不能为 0' });
  });

  it('evaluates expressions with precedence and parentheses', () => {
    expect(evaluateTokens([num(1n), op('+'), num(2n), op('*'), num(3n)], 64)).toEqual({ ok: true, value: 7n });
    const grouped: ProgrammerToken[] = [{ type: 'lparen' }, num(1n), op('+'), num(2n), { type: 'rparen' }, op('*'), num(3n)];
    expect(evaluateTokens(grouped, 64)).toEqual({ ok: true, value: 9n });
    expect(evaluateTokens([num(12n), op('&'), num(10n)], 64)).toEqual({ ok: true, value: 8n });
    expect(evaluateTokens([num(1n), op('+'), num(2n), op('<<'), num(3n)], 64)).toEqual({ ok: true, value: 24n });
    expect(evaluateTokens([num(1n), op('|'), num(2n), op('&'), num(0n)], 64)).toEqual({ ok: true, value: 1n });
    expect(evaluateTokens([num(1n), op('+'), num(2n)], 8)).toEqual({ ok: true, value: 3n });
    expect(evaluateTokens([num(1n), op('+'), num(2n)], 8).ok).toBe(true);
  });

  it('reports malformed expressions and formats labels', () => {
    expect(evaluateTokens([], 64)).toEqual({ ok: false, message: '请输入表达式' });
    expect(evaluateTokens([num(1n), op('+')], 64)).toEqual({ ok: false, message: '表达式不完整' });
    expect(evaluateTokens([{ type: 'lparen' }, num(1n), op('+'), num(2n)], 64)).toEqual({ ok: false, message: '括号不匹配' });
    expect(expressionDisplay([num(255n), { type: 'op', op: '&' }, num(10n)], 16, 8)).toBe('FF AND A');
  });
});
