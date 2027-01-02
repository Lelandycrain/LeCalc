export type SubmitKind = 'equals' | 'solve';
export type ScienceCategoryId = 'trig' | 'log' | 'power' | 'calculus' | 'functions' | 'vars' | 'symbols' | 'relations';

export interface FunctionKey {
  id: string;
  label: string;
  latex?: string;
  template?: boolean;
  action?: 'rand' | 'second';
  aria: string;
}

export interface ScienceSection {
  id: ScienceCategoryId;
  label: string;
  columns: 3 | 4 | 5;
  base: FunctionKey[];
  second?: FunctionKey[];
}

const fnKey = (label: string, latex: string, aria: string): FunctionKey => ({ id: 'k-' + aria, label, latex, template: true, aria });

/* ---------- 三角：普通层是六个三角 + 四个双曲，2nd 层是对应的反函数 ---------- */
const trigBase: FunctionKey[] = [
  fnKey('sin', '\\sin\\left(\\placeholder{}\\right)', '正弦'),
  fnKey('cos', '\\cos\\left(\\placeholder{}\\right)', '余弦'),
  fnKey('tan', '\\tan\\left(\\placeholder{}\\right)', '正切'),
  fnKey('cot', '\\cot\\left(\\placeholder{}\\right)', '余切'),
  fnKey('sec', '\\sec\\left(\\placeholder{}\\right)', '正割'),
  fnKey('csc', '\\csc\\left(\\placeholder{}\\right)', '余割'),
  fnKey('sinh', '\\sinh\\left(\\placeholder{}\\right)', '双曲正弦'),
  fnKey('cosh', '\\cosh\\left(\\placeholder{}\\right)', '双曲余弦'),
  fnKey('tanh', '\\tanh\\left(\\placeholder{}\\right)', '双曲正切'),
  fnKey('coth', '\\coth\\left(\\placeholder{}\\right)', '双曲余切')
];

const trigSecond: FunctionKey[] = [
  fnKey('sin⁻¹', '\\arcsin\\left(\\placeholder{}\\right)', '反正弦'),
  fnKey('cos⁻¹', '\\arccos\\left(\\placeholder{}\\right)', '反余弦'),
  fnKey('tan⁻¹', '\\arctan\\left(\\placeholder{}\\right)', '反正切'),
  fnKey('cot⁻¹', '\\operatorname{arccot}\\left(\\placeholder{}\\right)', '反余切'),
  fnKey('sec⁻¹', '\\operatorname{arcsec}\\left(\\placeholder{}\\right)', '反正割'),
  fnKey('csc⁻¹', '\\operatorname{arccsc}\\left(\\placeholder{}\\right)', '反余割'),
  fnKey('sinh⁻¹', '\\operatorname{arcsinh}\\left(\\placeholder{}\\right)', '反双曲正弦'),
  fnKey('cosh⁻¹', '\\operatorname{arccosh}\\left(\\placeholder{}\\right)', '反双曲余弦'),
  fnKey('tanh⁻¹', '\\operatorname{arctanh}\\left(\\placeholder{}\\right)', '反双曲正切'),
  fnKey('coth⁻¹', '\\operatorname{arccoth}\\left(\\placeholder{}\\right)', '反双曲余切')
];

export const trigKeys = (second: boolean): FunctionKey[] => second ? trigSecond : trigBase;

/* ---------- 对数 / 指数：对数、以 e/10/2 为底的幂、科学计数法 ---------- */
export const logKeys: FunctionKey[] = [
  fnKey('ln', '\\ln\\left(\\placeholder{}\\right)', '自然对数'),
  fnKey('log', '\\log\\left(\\placeholder{}\\right)', '常用对数'),
  fnKey('log_b', '\\log_{\\placeholder{}}\\left(\\placeholder{}\\right)', '任意底数对数'),
  fnKey('eˣ', 'e^{\\placeholder{}}', '指数函数'),
  fnKey('10ˣ', '10^{\\placeholder{}}', '10 的幂'),
  fnKey('2ˣ', '2^{\\placeholder{}}', '2 的幂'),
  { id: 'ee', label: 'EE', latex: '\\times10^{\\placeholder{}}', template: true, aria: '科学计数法' }
];

/* ---------- 幂 / 根：只放幂、根、倒数与绝对值 ---------- */
export const powerKeys: FunctionKey[] = [
  { id: 'sq', label: 'x²', latex: '^{2}', aria: '平方' },
  { id: 'cube', label: 'x³', latex: '^{3}', aria: '立方' },
  { id: 'pow', label: 'xʸ', latex: '^{\\placeholder{}}', template: true, aria: '乘方' },
  fnKey('√', '\\sqrt{\\placeholder{}}', '平方根'),
  fnKey('∛', '\\sqrt[3]{\\placeholder{}}', '立方根'),
  fnKey('ʸ√x', '\\sqrt[\\placeholder{}]{\\placeholder{}}', '任意次根'),
  fnKey('1/x', '\\frac{1}{\\placeholder{}}', '倒数'),
  fnKey('|x|', '\\left|\\placeholder{}\\right|', '绝对值')
];

/* ---------- 微积分：导数的两种写法、定/不定积分、极限、求和/连乘 ---------- */
export const calculusKeys: FunctionKey[] = [
  fnKey('d/dx', '\\frac{d}{dx}\\left(\\placeholder{}\\right)', '求导'),
  fnKey('d/d□', '\\frac{d}{d\\placeholder{}}(\\placeholder{})', '求导（自定义变量）'),
  fnKey('∫ 不定', '\\int\\placeholder{}\\,dx', '不定积分'),
  fnKey('∫ 定', '\\int_{\\placeholder{}}^{\\placeholder{}}\\placeholder{}\\,dx', '定积分'),
  fnKey('lim', '\\lim_{x\\to\\placeholder{}}\\left(\\placeholder{}\\right)', '极限'),
  { id: 'sum', label: 'Σ', latex: '\\sum_{k=1}^{\\placeholder{}}\\left(\\placeholder{}\\right)', template: true, aria: '求和' },
  { id: 'product', label: 'Π', latex: '\\prod_{k=1}^{\\placeholder{}}\\left(\\placeholder{}\\right)', template: true, aria: '连乘' }
];

/* ---------- 函数 / 其他：数论、取整、阶乘、自定义函数与随机数 ---------- */
export const functionKeys: FunctionKey[] = [
  fnKey('max', '\\max\\left(\\placeholder{},\\placeholder{}\\right)', '最大值'),
  fnKey('min', '\\min\\left(\\placeholder{},\\placeholder{}\\right)', '最小值'),
  fnKey('gcd', '\\gcd\\left(\\placeholder{},\\placeholder{}\\right)', '最大公约数'),
  fnKey('lcm', '\\operatorname{lcm}\\left(\\placeholder{},\\placeholder{}\\right)', '最小公倍数'),
  fnKey('P', '\\operatorname{P}\\left(\\placeholder{},\\placeholder{}\\right)', '排列'),
  fnKey('C', '\\operatorname{C}\\left(\\placeholder{},\\placeholder{}\\right)', '组合'),
  fnKey('⌊x⌋', '\\lfloor\\placeholder{}\\rfloor', '向下取整'),
  fnKey('⌈x⌉', '\\lceil\\placeholder{}\\rceil', '向上取整'),
  { id: 'fact', label: 'x!', latex: '!', aria: '阶乘' },
  fnKey('f(x)=', 'f\\left(\\placeholder{}\\right)=\\placeholder{}', '定义函数'),
  fnKey('f(x)', 'f\\left(\\placeholder{}\\right)', '调用函数'),
  { id: 'rand', label: 'Rand', action: 'rand', aria: '随机数' }
];

/* ---------- 变量：普通层字母（e 固定为自然常数，i 固定为虚数单位），2nd 层希腊字母 ---------- */
export const variableBaseKeys: FunctionKey[] = 'abcdfghjklmnopqrstuvwxyz'.split('').map(ch => ({
  id: 'v-' + ch,
  label: ch,
  latex: ch,
  aria: '变量 ' + ch
}));

const greekLetters: Array<[string, string, string]> = [
  ['α', '\\alpha', 'alpha'], ['β', '\\beta', 'beta'], ['γ', '\\gamma', 'gamma'], ['δ', '\\delta', 'delta'],
  ['θ', '\\theta', 'theta'], ['λ', '\\lambda', 'lambda'], ['μ', '\\mu', 'mu'], ['σ', '\\sigma', 'sigma'],
  ['φ', '\\phi', 'phi'], ['ω', '\\omega', 'omega'], ['τ', '\\tau', 'tau']
];

export const variableSecondKeys: FunctionKey[] = greekLetters.map(([label, latex, name]) => ({ id: 'g-' + name, label, latex, aria: '希腊字母 ' + name }));

/** The two real constants shown beside the arithmetic keys. */
export const numericConstantKeys: FunctionKey[] = [
  { id: 'pi', label: 'π', latex: '\\pi', aria: '圆周率' },
  { id: 'const-e', label: 'e', latex: 'e', aria: '自然常数 e' }
];

/** Other mathematical symbols. These are deliberately not labelled constants. */
export const symbolKeys: FunctionKey[] = [
  { id: 'imag', label: 'i', latex: 'i', aria: '虚数单位 i' },
  { id: 'inf', label: '∞', latex: '\\infty', aria: '无穷' },
  { id: 'deg', label: '°', latex: '^{\\circ}', aria: '度' }
];

const relationCommon: FunctionKey[] = [
  { id: 'rel-lt', label: '<', latex: '<', aria: '小于' },
  { id: 'rel-gt', label: '>', latex: '>', aria: '大于' },
  { id: 'rel-le', label: '≤', latex: '\\le', aria: '小于等于' },
  { id: 'rel-ge', label: '≥', latex: '\\ge', aria: '大于等于' },
  { id: 'rel-ne', label: '≠', latex: '\\ne', aria: '不等于' },
  { id: 'rel-to', label: '→', latex: '\\to', aria: '趋于' }
];

const relationEquals: FunctionKey = { id: 'rel-eq', label: '=', latex: '=', aria: '等于' };

/** 求解页的底部是“求解”，需要关系页的等号；绘图页底部已有“=”，关系页不再重复。 */
export const relationKeys = (includeEquals: boolean): FunctionKey[] => includeEquals ? [relationEquals, ...relationCommon] : relationCommon;

export const sectionsFor = (showRelations: boolean, submitKind: SubmitKind): ScienceSection[] => {
  const sections: ScienceSection[] = [
    { id: 'trig', label: '三角', columns: 5, base: trigBase, second: trigSecond },
    { id: 'log', label: '对数', columns: 4, base: logKeys },
    { id: 'power', label: '幂根', columns: 4, base: powerKeys },
    { id: 'calculus', label: '微积分', columns: 4, base: calculusKeys },
    { id: 'functions', label: '函数', columns: 4, base: functionKeys },
    { id: 'vars', label: '变量', columns: 5, base: variableBaseKeys, second: variableSecondKeys },
    { id: 'symbols', label: '符号', columns: 3, base: symbolKeys }
  ];
  if (showRelations) {
    const includeEquals = submitKind === 'solve';
    sections.push({ id: 'relations', label: '关系', columns: includeEquals ? 4 : 3, base: relationKeys(includeEquals) });
  }
  return sections;
};

/** 所有普通层 / 2nd 层按键（测试与文档检查用）。 */
export const scienceKeyGroups: FunctionKey[][] = [
  trigBase, trigSecond, logKeys, powerKeys, calculusKeys, functionKeys, symbolKeys, variableBaseKeys, variableSecondKeys, relationKeys(true)
];
