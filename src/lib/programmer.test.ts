import { describe, expect, it } from 'vitest';
import {
  applyBinary,
  applyShift,
  evaluateTokens,
  expressionDisplay,
  formatBase,
  isValidDigit,
  maskToWidth,
  parseBaseDigits,
  toSigned,
  type BinaryOp,
  type ProgrammerToken,
  type ShiftMode
} from './programmer';

const num = (value: bigint): ProgrammerToken => ({ type: 'num', value });
const op = (value: BinaryOp): ProgrammerToken => ({ type: 'op', op: value });
function evalValue(tokens: ProgrammerToken[], width = 64, shiftMode: ShiftMode = 'arithmetic', carry = 0n) {
  const result = evaluateTokens(tokens, width, shiftMode, carry);
  if (!result.ok) throw new Error(result.message);
  return result;
}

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

  it('runs all six bitwise operations on the current width', () => {
    expect(applyBinary('&', 12n, 10n, 64)).toEqual({ ok: true, value: 8n });
    expect(applyBinary('|', 12n, 10n, 64)).toEqual({ ok: true, value: 14n });
    expect(applyBinary('^', 12n, 10n, 64)).toEqual({ ok: true, value: 6n });
    expect(applyBinary('nand', 12n, 10n, 8)).toEqual({ ok: true, value: 0xF7n });
    expect(applyBinary('nor', 12n, 10n, 8)).toEqual({ ok: true, value: 0xF1n });
    expect(applyBinary('<<', 1n, 7n, 8)).toEqual({ ok: true, value: 128n, carry: 0n });
    expect(applyBinary('<<', 1n, 8n, 8)).toEqual({ ok: true, value: 0n, carry: 0n });
  });

  it('supports arithmetic, logical and circular shift modes', () => {
    expect(applyShift(0x80n, 7n, 'right', 8, 'arithmetic')).toEqual({ value: 0xFFn, carry: 0n });
    expect(applyShift(0x80n, 7n, 'right', 8, 'logical')).toEqual({ value: 1n, carry: 0n });
    expect(applyShift(0x81n, 1n, 'left', 8, 'rotate')).toEqual({ value: 0x03n, carry: 0n });
    expect(applyShift(0x81n, 1n, 'right', 8, 'rotate')).toEqual({ value: 0xC0n, carry: 0n });
    expect(applyShift(0x81n, 10n, 'left', 8, 'rotate')).toEqual({ value: 0x06n, carry: 0n });
    expect(applyShift(1n, 10000000000000000000n, 'left', 64, 'arithmetic')).toEqual({ value: 0n, carry: 0n });
  });

  it('rotates through the carry bit and updates it each step', () => {
    const first = applyShift(0x80n, 1n, 'left', 8, 'rotateCarry');
    expect(first).toEqual({ value: 0n, carry: 1n });
    expect(applyShift(first.value, 1n, 'left', 8, 'rotateCarry', first.carry)).toEqual({ value: 1n, carry: 0n });
    expect(applyShift(0x81n, 9n, 'left', 8, 'rotateCarry', 1n)).toEqual({ value: 0x81n, carry: 1n });
    const right = applyShift(0x01n, 1n, 'right', 8, 'rotateCarry');
    expect(right).toEqual({ value: 0n, carry: 1n });
    expect(applyShift(right.value, 1n, 'right', 8, 'rotateCarry', right.carry)).toEqual({ value: 0x80n, carry: 0n });
  });

  it('divides and takes remainders as signed integers', () => {
    const minusSix = maskToWidth(-6n, 8);
    const quotient = applyBinary('/', minusSix, 2n, 8);
    expect(quotient.ok && formatBase(quotient.value, 10, 8)).toBe('-3');
    const minusSeven = maskToWidth(-7n, 8);
    const mod = applyBinary('%', minusSeven, 3n, 8);
    expect(mod.ok && formatBase(mod.value, 10, 8)).toBe('-1');
    expect(applyBinary('/', 5n, 0n, 64)).toEqual({ ok: false, message: '除数不能为 0' });
  });

  it('evaluates expressions with precedence, parentheses, shift modes and carry', () => {
    expect(evalValue([num(1n), op('+'), num(2n), op('*'), num(3n)])).toMatchObject({ value: 7n, carry: 0n });
    const grouped: ProgrammerToken[] = [{ type: 'lparen' }, num(1n), op('+'), num(2n), { type: 'rparen' }, op('*'), num(3n)];
    expect(evalValue(grouped)).toMatchObject({ value: 9n });
    expect(evalValue([num(12n), op('&'), num(10n)])).toMatchObject({ value: 8n });
    expect(evalValue([num(12n), op('nand'), num(10n)], 8)).toMatchObject({ value: 0xF7n });
    expect(evalValue([num(12n), op('nor'), num(10n)], 8)).toMatchObject({ value: 0xF1n });
    expect(evalValue([num(1n), op('+'), num(2n), op('<<'), num(3n)])).toMatchObject({ value: 24n });
    expect(evalValue([num(1n), op('|'), num(2n), op('&'), num(0n)])).toMatchObject({ value: 1n });
    expect(evalValue([num(0x80n), op('>>'), num(7n)], 8, 'logical')).toMatchObject({ value: 1n });
    expect(evalValue([num(0x80n), op('>>'), num(7n)], 8, 'arithmetic')).toMatchObject({ value: 0xFFn });
    const rotated = evalValue([num(0x80n), op('<<'), num(1n)], 8, 'rotateCarry');
    expect(rotated).toMatchObject({ value: 0n, carry: 1n });
    const withCarry = evalValue([num(0n), op('<<'), num(1n)], 8, 'rotateCarry', 1n);
    expect(withCarry).toMatchObject({ value: 1n, carry: 0n });
  });

  it('reports malformed expressions and formats operation labels', () => {
    expect(evaluateTokens([], 64)).toEqual({ ok: false, message: '请输入表达式' });
    expect(evaluateTokens([num(1n), op('+')], 64)).toEqual({ ok: false, message: '表达式不完整' });
    expect(evaluateTokens([{ type: 'lparen' }, num(1n), op('+'), num(2n)], 64)).toEqual({ ok: false, message: '括号不匹配' });
    expect(expressionDisplay([num(255n), { type: 'op', op: 'nand' }, num(10n)], 16, 8)).toBe('FF NAND A');
  });
});
