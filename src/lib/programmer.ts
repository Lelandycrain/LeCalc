export type BitWidth = 8 | 16 | 32 | 64;
export type NumBase = 2 | 8 | 10 | 16;
export type BinaryOp = '+' | '-' | '*' | '/' | '%' | '&' | '|' | '^' | '<<' | '>>';

export type ProgrammerToken =
  | { type: 'num'; value: bigint }
  | { type: 'op'; op: BinaryOp }
  | { type: 'lparen' }
  | { type: 'rparen' };

export type ProgrammerOutcome =
  | { ok: true; value: bigint }
  | { ok: false; message: string };

export const BIT_WIDTHS: Array<{ value: BitWidth; label: string }> = [
  { value: 64, label: 'QWORD' },
  { value: 32, label: 'DWORD' },
  { value: 16, label: 'WORD' },
  { value: 8, label: 'BYTE' }
];

export const NUM_BASES: Array<{ value: NumBase; label: string }> = [
  { value: 16, label: 'HEX' },
  { value: 10, label: 'DEC' },
  { value: 8, label: 'OCT' },
  { value: 2, label: 'BIN' }
];

export const OP_LABELS: Record<BinaryOp, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
  '%': 'MOD',
  '&': 'AND',
  '|': 'OR',
  '^': 'XOR',
  '<<': '<<',
  '>>': '>>'
};

/** Wrap a value into the unsigned bit pattern of the given width. */
export function maskToWidth(value: bigint, width: number): bigint {
  const size = 1n << BigInt(width);
  return ((value % size) + size) % size;
}

/** Interpret an unsigned bit pattern as a two's-complement signed integer. */
export function toSigned(value: bigint, width: number): bigint {
  const masked = maskToWidth(value, width);
  const signBit = 1n << BigInt(width - 1);
  return masked >= signBit ? masked - (1n << BigInt(width)) : masked;
}

/**
 * Format a value in a base. DEC is signed by default (two's complement);
 * HEX / OCT / BIN always show the raw bit pattern.
 */
export function formatBase(value: bigint, base: NumBase, width: number, signed = base === 10): string {
  const masked = maskToWidth(value, width);
  if (base === 10) return (signed ? toSigned(masked, width) : masked).toString(10);
  return masked.toString(base).toUpperCase();
}

export function digitValue(digit: string): number {
  if (/^[0-9]$/.test(digit)) return Number(digit);
  if (/^[a-f]$/i.test(digit)) return digit.toUpperCase().charCodeAt(0) - 55;
  return -1;
}

export function isValidDigit(base: NumBase, digit: string): boolean {
  const value = digitValue(digit);
  return value >= 0 && value < base;
}

/** Parse digits typed in a base. Whitespace is ignored; returns null when invalid. */
export function parseBaseDigits(text: string, base: NumBase): bigint | null {
  const compact = text.replace(/\s+/g, '');
  if (!compact) return null;
  let result = 0n;
  for (const char of compact.toUpperCase()) {
    const value = digitValue(char);
    if (value < 0 || value >= base) return null;
    result = result * BigInt(base) + BigInt(value);
  }
  return result;
}

export function binaryPrecedence(op: BinaryOp): number {
  if (op === '*' || op === '/' || op === '%') return 7;
  if (op === '+' || op === '-') return 6;
  if (op === '<<' || op === '>>') return 5;
  if (op === '&') return 4;
  if (op === '^') return 3;
  return 2; // |
}

/**
 * Bitwise and shift operators work on unsigned patterns. Division and modulo
 * interpret both operands as signed two's-complement integers and truncate
 * toward zero. Right shifts are arithmetic (sign preserving).
 */
export function applyBinary(op: BinaryOp, left: bigint, right: bigint, width: number): ProgrammerOutcome {
  const widthBig = BigInt(width);
  const leftU = maskToWidth(left, width);
  const rightU = maskToWidth(right, width);
  switch (op) {
    case '+':
      return { ok: true, value: maskToWidth(leftU + rightU, width) };
    case '-':
      return { ok: true, value: maskToWidth(leftU - rightU, width) };
    case '*':
      return { ok: true, value: maskToWidth(leftU * rightU, width) };
    case '&':
      return { ok: true, value: maskToWidth(leftU & rightU, width) };
    case '|':
      return { ok: true, value: maskToWidth(leftU | rightU, width) };
    case '^':
      return { ok: true, value: maskToWidth(leftU ^ rightU, width) };
    case '<<': {
      const shift = rightU >= widthBig ? widthBig : rightU;
      return { ok: true, value: shift === widthBig ? 0n : maskToWidth(leftU << shift, width) };
    }
    case '>>': {
      const shift = rightU >= widthBig ? widthBig : rightU;
      return { ok: true, value: maskToWidth(toSigned(leftU, width) >> shift, width) };
    }
    case '/':
      if (rightU === 0n) return { ok: false, message: '除数不能为 0' };
      return { ok: true, value: maskToWidth(toSigned(leftU, width) / toSigned(rightU, width), width) };
    case '%':
      if (rightU === 0n) return { ok: false, message: '取模的除数不能为 0' };
      return { ok: true, value: maskToWidth(toSigned(leftU, width) % toSigned(rightU, width), width) };
  }
}

function validateSequence(tokens: ProgrammerToken[]): string | null {
  let expectOperand = true;
  for (const token of tokens) {
    if (token.type === 'num' || token.type === 'lparen') {
      if (!expectOperand) return '表达式不完整';
      if (token.type === 'num') expectOperand = false;
    } else if (token.type === 'rparen') {
      if (expectOperand) return '表达式不完整';
    } else {
      if (expectOperand) return '表达式不完整';
      expectOperand = true;
    }
  }
  return expectOperand ? '表达式不完整' : null;
}

/** Evaluate a tokenized expression with C-like operator precedence using BigInt. */
export function evaluateTokens(tokens: ProgrammerToken[], width: number): ProgrammerOutcome {
  if (tokens.length === 0) return { ok: false, message: '请输入表达式' };
  const sequenceError = validateSequence(tokens);
  if (sequenceError) return { ok: false, message: sequenceError };

  const output: ProgrammerToken[] = [];
  const operators: Array<{ type: 'op'; op: BinaryOp } | { type: 'lparen' }> = [];
  for (const token of tokens) {
    if (token.type === 'num') {
      output.push(token);
    } else if (token.type === 'op') {
      while (operators.length > 0) {
        const top = operators[operators.length - 1];
        if (top.type === 'op' && binaryPrecedence(top.op) >= binaryPrecedence(token.op)) {
          output.push(operators.pop()! as { type: 'op'; op: BinaryOp });
        } else {
          break;
        }
      }
      operators.push(token);
    } else if (token.type === 'lparen') {
      operators.push(token);
    } else {
      let matched = false;
      while (operators.length > 0) {
        const top = operators.pop()!;
        if (top.type === 'lparen') {
          matched = true;
          break;
        }
        output.push(top);
      }
      if (!matched) return { ok: false, message: '括号不匹配' };
    }
  }
  while (operators.length > 0) {
    const top = operators.pop()!;
    if (top.type === 'lparen') return { ok: false, message: '括号不匹配' };
    output.push(top);
  }

  const stack: bigint[] = [];
  for (const token of output) {
    if (token.type === 'num') {
      stack.push(token.value);
    } else if (token.type === 'op') {
      if (stack.length < 2) return { ok: false, message: '表达式不完整' };
      const right = stack.pop()!;
      const left = stack.pop()!;
      const outcome = applyBinary(token.op, left, right, width);
      if (!outcome.ok) return outcome;
      stack.push(outcome.value);
    }
  }
  if (stack.length !== 1) return { ok: false, message: '表达式不完整' };
  return { ok: true, value: stack[0] };
}

export function tokenDisplay(token: ProgrammerToken, base: NumBase, width: number): string {
  if (token.type === 'num') return formatBase(token.value, base, width);
  if (token.type === 'op') return OP_LABELS[token.op];
  return token.type === 'lparen' ? '(' : ')';
}

export function expressionDisplay(tokens: ProgrammerToken[], base: NumBase, width: number): string {
  return tokens.map(token => tokenDisplay(token, base, width)).join(' ');
}
