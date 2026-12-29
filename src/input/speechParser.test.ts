import { describe, expect, it } from 'vitest';
import { parseSpokenMath } from './speechParser';

describe('spoken math parser', () => {
  it('parses arithmetic and numbers', () => {
    expect(parseSpokenMath('三加五乘以二')).toBe('3+5\\times 2');
    expect(parseSpokenMath('三分之一加零点二五')).toContain('\\frac{1}{3}+0.25');
    expect(parseSpokenMath('五的阶乘加根号九')).toBe('5!+\\sqrt{9}');
    expect(parseSpokenMath('x大于等于负二')).toBe('x>=-2');
    expect(parseSpokenMath('百分之五十')).toBe('50\\%');
    expect(parseSpokenMath('3分之1加0.25')).toContain('\\frac{1}{3}+0.25');
    expect(parseSpokenMath('x的平方減5x加6等率0')).toBe('x^{2}-5x+6=0');
  });
  it('parses powers, roots and equations', () => {
    expect(parseSpokenMath('x的平方减五x加六等于零')).toBe('x^{2}-5x+6=0');
    expect(parseSpokenMath('根号下九')).toBe('\\sqrt{9}');
    expect(parseSpokenMath('二开平方')).toBe('\\sqrt{2}');
    expect(parseSpokenMath('x的三次方')).toBe('x^{3}');
    expect(parseSpokenMath('2的6指方')).toBe('2^{6}');
  });
  it('parses calculus phrases', () => {
    expect(parseSpokenMath('sin x从零到派的定积分')).toBe('\\int_{0}^{\\pi}\\left(\\sin x\\right)\\,dx');
    expect(parseSpokenMath('x趋于零时sin x除以x的极限')).toContain('\\lim_{x\\to 0}');
    expect(parseSpokenMath('k从一到n对k的平方求和')).toBe('\\sum_{k=1}^{n}\\left(k^{2}\\right)');
    expect(parseSpokenMath('x平方对x求导')).toBe('\\frac{d}{dx}\\left(x^{2}\\right)');
  });
  it('returns null for unsupported prose and empty input', () => {
    expect(parseSpokenMath('今天天气怎么样')).toBeNull();
    expect(parseSpokenMath('')).toBeNull();
  });
});
