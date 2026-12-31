import { describe, expect, it } from 'vitest';
import { calcBmi, calcIncomeTax, calcKinship, calcMortgage, convertBaseValue, toRmbUpper } from './convertTools';

describe('convert page life calculators', () => {
  it('writes RMB amounts in financial uppercase', () => {
    expect(toRmbUpper('1234.56')).toBe('壹仟贰佰叁拾肆元伍角陆分');
    expect(toRmbUpper('0')).toBe('零元整');
    expect(toRmbUpper('10001')).toBe('壹万零壹元整');
    expect(toRmbUpper('100000000')).toBe('壹亿元整');
    expect(toRmbUpper('1.05')).toBe('壹元零伍分');
    expect(toRmbUpper('0.05')).toBe('零元零伍分');
    expect(toRmbUpper('1,234.50')).toBe('壹仟贰佰叁拾肆元伍角');
    expect(toRmbUpper('12.345')).toBeNull();
    expect(toRmbUpper('abc')).toBeNull();
    expect(toRmbUpper('1000000000000')).toBeNull();
  });

  it('calculates BMI and category', () => {
    const normal = calcBmi(170, 65);
    expect(normal?.bmi).toBe(22.5);
    expect(normal?.category).toBe('正常');
    expect(calcBmi(160, 45)?.category).toBe('偏瘦');
    expect(calcBmi(170, 80)?.category).toBe('超重');
    expect(calcBmi(170, 90)?.category).toBe('肥胖');
    expect(calcBmi(0, 65)).toBeNull();
  });

  it('converts integers between binary, octal, decimal and hex', () => {
    expect(convertBaseValue('255', 10)).toEqual({ bin: '11111111', oct: '377', dec: '255', hex: 'FF' });
    expect(convertBaseValue('FF', 16)).toEqual({ bin: '11111111', oct: '377', dec: '255', hex: 'FF' });
    expect(convertBaseValue('0b101', 2)).toEqual({ bin: '101', oct: '5', dec: '5', hex: '5' });
    expect(convertBaseValue('-10', 10)).toEqual({ bin: '-1010', oct: '-12', dec: '-10', hex: '-A' });
    expect(convertBaseValue('2', 2)).toHaveProperty('error');
  });

  it('estimates individual income tax with annual comprehensive brackets', () => {
    const result = calcIncomeTax(20000, 0, 0);
    expect(result?.monthlyTaxable).toBe(15000);
    expect(result?.annualTaxable).toBe(180000);
    expect(result?.annualTax).toBeCloseTo(19080, 6);
    expect(result?.monthlyTax).toBeCloseTo(1590, 6);
    expect(result?.afterTaxMonthly).toBeCloseTo(18410, 6);
    expect(result?.marginRate).toBe(0.2);
    expect(calcIncomeTax(5000, 0, 0)?.annualTax).toBe(0);
    expect(calcIncomeTax(10000, 2000, 1000)?.annualTax).toBeCloseTo(720, 6);
    expect(calcIncomeTax(-1)).toBeNull();
  });

  it('calculates equal-payment and equal-principal mortgages', () => {
    const equalPayment = calcMortgage(100, 4, 30, 'equalPayment');
    expect(equalPayment?.months).toBe(360);
    expect(equalPayment?.monthlyPayment ?? 0).toBeCloseTo(4774.15, 2);
    expect(equalPayment?.totalInterest ?? 0).toBeCloseTo(718695.06, 2);
    const equalPrincipal = calcMortgage(100, 4, 30, 'equalPrincipal');
    expect(equalPrincipal?.firstMonthPayment ?? 0).toBeCloseTo(6111.11, 2);
    expect(equalPrincipal?.lastMonthPayment ?? 0).toBeCloseTo(2787.04, 2);
    expect(equalPrincipal?.totalInterest ?? 0).toBeCloseTo(601666.67, 2);
    expect(calcMortgage(100, -1, 30, 'equalPayment')).toBeNull();
  });

  it('finds common Chinese kinship titles', () => {
    const title = (input: string) => { const result = calcKinship(input); return result.ok ? result.title : null; };
    expect(title('爸爸的哥哥')).toContain('伯父');
    expect(title('爸爸的弟弟')).toContain('叔叔');
    expect(title('妈妈的姐姐')).toContain('姨妈');
    expect(title('妈妈的爸爸')).toContain('外公');
    expect(title('哥哥的儿子')).toContain('侄子');
    expect(title('姐姐的女儿')).toContain('外甥女');
    expect(title('老公的爸爸')).toContain('公公');
    expect(title('老婆的妈妈')).toContain('岳母');
    expect(title('儿子的女儿')).toContain('孙女');
    expect(title('爸爸的哥哥的儿子')).toContain('堂兄弟');
    expect(title('妈妈的姐姐的女儿')).toContain('表姐妹');
    expect(title('爸爸的姐姐的丈夫')).toContain('姑父');
    const unknown = calcKinship('爸爸的朋友');
    expect(unknown.ok).toBe(false);
  });
});
