import type { MathFailure, MathErrorCode } from './types';
import { fail } from './types';

const DETAIL_MAP: Array<[RegExp, MathErrorCode, string]> = [
  [/division by zero|divide by zero|Division by zero/i, 'division-by-zero', '除数不能为 0。'],
  [/infinite|infinity|overflow|too large|out of range/i, 'overflow', '结果超出可计算范围。'],
  [/timeout|timed out|interrupted/i, 'timeout', '计算时间太长，已停止等待。'],
  [/unsupported|unexpected-command|unknown function|not supported|cannot solve/i, 'unsupported', '暂不支持这种写法，请检查函数名或符号。'],
  [/domain|undefined|not real|invalid argument|pole|logarithm|square root/i, 'domain', '这个运算在当前数域内没有定义。'],
  [/syntax|parse|unexpected|delimiter|incomplete|missing|expected/i, 'syntax', '无法识别这个数学表达式，请检查括号和运算符。']
];

export function translateError(error: unknown): MathFailure {
  const text = error instanceof Error ? error.message : String(error ?? '');
  for (const [pattern, code, message] of DETAIL_MAP) {
    if (pattern.test(text)) return fail(code, message, text);
  }
  return fail('engine-error', undefined, text || undefined);
}
