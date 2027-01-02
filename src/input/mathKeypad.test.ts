import { describe, expect, it } from 'vitest';
import {
  calculusKeys,
  functionKeys,
  logKeys,
  numericConstantKeys,
  powerKeys,
  relationKeys,
  scienceKeyGroups,
  sectionsFor,
  symbolKeys,
  trigKeys,
  variableBaseKeys,
  variableSecondKeys
} from './MathKeypad';

describe('math keypad template health', () => {
  it('contains no control characters or leaked right-command fragments', () => {
    for (const key of [...scienceKeyGroups.flat(), ...numericConstantKeys]) {
      const latex = key.latex ?? '';
      expect(latex, key.aria).not.toMatch(/[\r\f\v\0\b]/);
    }
  });

  it('keeps every key unique across categories and layers', () => {
    const all = [...scienceKeyGroups.flat(), ...numericConstantKeys];
    const ids = all.map(key => key.id);
    const arias = all.map(key => key.aria);
    const latexes = all.filter(key => key.latex).map(key => key.latex);
    expect(new Set(ids).size, 'ids').toBe(ids.length);
    expect(new Set(arias).size, 'aria labels').toBe(arias.length);
    expect(new Set(latexes).size, 'latex payloads').toBe(latexes.length);
  });

  it('groups function families and second layers as designed', () => {
    const trigBase = trigKeys(false).map(key => key.aria);
    const trigSecond = trigKeys(true).map(key => key.aria);
    expect(trigBase).toEqual(['正弦', '余弦', '正切', '余切', '正割', '余割', '双曲正弦', '双曲余弦', '双曲正切', '双曲余切']);
    expect(trigSecond).toEqual(['反正弦', '反余弦', '反正切', '反余切', '反正割', '反余割', '反双曲正弦', '反双曲余弦', '反双曲正切', '反双曲余切']);
    expect(trigSecond.filter(label => trigBase.includes(label))).toEqual([]);
    expect(logKeys.map(key => key.aria)).toEqual(['自然对数', '常用对数', '任意底数对数', '指数函数', '10 的幂', '2 的幂', '科学计数法']);
    expect(powerKeys.map(key => key.aria)).toEqual(['平方', '立方', '乘方', '平方根', '立方根', '任意次根', '倒数', '绝对值']);
    expect(calculusKeys.map(key => key.aria)).toEqual(['求导', '求导（自定义变量）', '不定积分', '定积分', '极限', '求和', '连乘']);
    expect(functionKeys.map(key => key.aria)).toEqual(['最大值', '最小值', '最大公约数', '最小公倍数', '排列', '组合', '向下取整', '向上取整', '阶乘', '定义函数', '调用函数', '随机数']);
    expect(variableBaseKeys).toHaveLength(24);
    expect(variableBaseKeys.some(key => key.aria === '变量 e' || key.aria === '变量 i')).toBe(false);
    expect(variableBaseKeys.map(key => key.aria)).toEqual(expect.arrayContaining(['变量 a', '变量 x', '变量 z']));
    expect(variableSecondKeys).toHaveLength(11);
    expect(variableSecondKeys.map(key => key.aria)).toEqual(expect.arrayContaining(['希腊字母 alpha', '希腊字母 tau']));
    expect(numericConstantKeys.map(key => key.aria)).toEqual(['圆周率', '自然常数 e']);
    expect(numericConstantKeys.map(key => key.latex)).toEqual(['\\pi', 'e']);
    expect(symbolKeys.map(key => key.aria)).toEqual(['虚数单位 i', '无穷', '度']);
    expect(symbolKeys.map(key => key.latex)).toEqual(['i', '\\infty', '^{\\circ}']);
    const symbols = sectionsFor(false, 'equals').find(section => section.id === 'symbols');
    expect(symbols).toMatchObject({ label: '符号', columns: 3, base: symbolKeys });
    expect(sectionsFor(false, 'equals').map(section => section.id)).toEqual(['trig', 'log', 'power', 'calculus', 'functions', 'vars', 'symbols']);
    expect(relationKeys(true).map(key => key.aria)).toEqual(['等于', '小于', '大于', '小于等于', '大于等于', '不等于', '趋于']);
    expect(relationKeys(false).map(key => key.aria)).toEqual(['小于', '大于', '小于等于', '大于等于', '不等于', '趋于']);
  });

  it('separates the definite-integral integrand from its differential', () => {
    const definite = calculusKeys.find(key => key.aria === '定积分');
    expect(definite?.latex).toBe('\\int_{\\placeholder{}}^{\\placeholder{}}\\placeholder{}\\,dx');
  });

  it('uses only supported inverse and hyperbolic commands', () => {
    const latex = trigKeys(true).map(key => key.latex ?? '').join(' ');
    expect(latex).toContain('\\operatorname{arccot}');
    expect(latex).toContain('\\operatorname{arccoth}');
    expect(latex).not.toContain('\\arccot');
    expect(latex).not.toContain('\\sinh^{-1}');
  });
});
