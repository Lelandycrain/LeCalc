import { describe, expect, it } from 'vitest';
import { powerCalculusKeys, powerCalculusSecondKeys, trigKeys } from './MathKeypad';

const allKeys = [...trigKeys(false), ...trigKeys(true), ...powerCalculusKeys, ...powerCalculusSecondKeys];

describe('math keypad template health', () => {
  it('contains no control characters or leaked right-command fragments', () => {
    for (const key of allKeys) {
      const latex = key.latex ?? '';
      expect(latex, key.aria).not.toMatch(/[\r\f\v\0\b]/);
    }
  });

  it('offers max and min directly, plus meaningful second-layer keys', () => {
    const direct = powerCalculusKeys.map(key => key.aria);
    expect(direct).toContain('最大值');
    expect(direct).toContain('最小值');
    expect(powerCalculusKeys.some(key => key.aria === '求导')).toBe(true);
    expect(powerCalculusSecondKeys.map(key => key.aria)).toEqual(expect.arrayContaining(['平方', '平方根', '求导（自定义变量）', '不定积分']));
    expect(trigKeys(true).map(key => key.aria)).not.toEqual(trigKeys(false).map(key => key.aria));
  });
});
