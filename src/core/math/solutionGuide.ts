import type { AngleMode, MathSuccess } from './types';

export type GuideKind =
  | 'quadratic'
  | 'linear'
  | 'polynomial-high'
  | 'transcendental'
  | 'radical'
  | 'absolute'
  | 'rational'
  | 'equation'
  | 'system'
  | 'inequality'
  | 'inequality-system'
  | 'derivative'
  | 'integral'
  | 'limit'
  | 'sum'
  | 'product'
  | 'numeric'
  | 'symbolic';

export interface GuideStep {
  title: string;
  detail: string;
  latex?: string;
}

export interface SolutionGuide {
  kind: GuideKind;
  label: string;
  /** The overall strategy, shown before the numbered steps. */
  approach: string;
  steps: GuideStep[];
  /** Method-level cautions that affect correctness. */
  caveats: string[];
}

function compact(latex: string): string {
  return latex
    .replace(/\\mathrm\s*\{([^{}]*)\}/g, '$1')
    .replace(/\\text\s*\{[^{}]*\}/g, ' ')
    .replace(/\s+/g, '');
}

function readGroup(text: string, openIndex: number): { content: string; end: number } | null {
  if (text[openIndex] !== '{') return null;
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === '\\') { i++; continue; }
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) return { content: text.slice(openIndex + 1, i), end: i + 1 };
    }
  }
  return null;
}

function hasVariable(text: string, variable: string): boolean {
  const masked = text.replace(/\\[a-zA-Z]+/g, ' ');
  return new RegExp('(^|[^a-zA-Z])' + variable + '([^a-zA-Z]|$)').test(masked);
}

function hasVariableInDenominator(text: string, variable: string): boolean {
  const re = /\\[dt]?frac\s*/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    let i = match.index + match[0].length;
    if (text[i] === '{') {
      const numerator = readGroup(text, i);
      if (!numerator) continue;
      i = numerator.end;
    } else {
      i++;
    }
    while (text[i] === ' ') i++;
    if (text[i] === '{') {
      const denominator = readGroup(text, i);
      if (denominator && hasVariable(denominator.content, variable)) return true;
    }
  }
  return false;
}

function hasVariableUnderRoot(text: string, variable: string): boolean {
  const re = /\\sqrt\s*(?:\[[^\]]*\])?\s*/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    let i = match.index + match[0].length;
    if (text[i] === '{') {
      const group = readGroup(text, i);
      if (group && hasVariable(group.content, variable)) return true;
    }
  }
  return false;
}

function hasVariableInExponent(text: string, variable: string): boolean {
  const re = /\^\s*/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const i = match.index + match[0].length;
    if (text[i] === '{') {
      const group = readGroup(text, i);
      if (group && hasVariable(group.content, variable)) return true;
    } else if (text[i] === variable) {
      return true;
    }
  }
  return false;
}

function polynomialDegree(text: string, variable: string): number {
  let degree = 0;
  const escaped = variable.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&');
  const power = new RegExp(escaped + '\\^\\s*(?:\\{\\s*(\\d+)\\s*\\}|(\\d+))', 'g');
  let match: RegExpExecArray | null;
  while ((match = power.exec(text))) {
    degree = Math.max(degree, Number(match[1] ?? match[2]));
  }
  const grouped = new RegExp('\\(([^()]*' + escaped + '[^()]*)\\)\\^\\s*(?:\\{\\s*(\\d+)\\s*\\}|(\\d+))', 'g');
  while ((match = grouped.exec(text))) {
    degree = Math.max(degree, Number(match[2] ?? match[3]));
  }
  if (degree === 0 && hasVariable(text, variable)) degree = 1;
  return degree;
}

const INEQUALITY_RE = /<|>|\\(?:leq|geq|le|ge|lt|gt|neq|ne)(?![a-zA-Z])/;
const TRIG_RE = /\\(?:sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan)/;
const LOG_RE = /\\ln|\\log/;
const ABS_RE = /\\left\||\\right\||\\lvert|\\rvert|\|/;

function isIndefiniteIntegral(text: string): boolean {
  if (!/\\int/.test(text)) return false;
  return !/\\int(?:_|\^)/.test(text);
}

function variablesOf(text: string, outcome: MathSuccess): string[] {
  const found = (outcome.variables ?? []).filter(name => /^[a-zA-Z]+$/.test(name));
  return Array.from(new Set(found));
}

function textOfVariables(variables: string[]): string {
  if (variables.length === 0) return '未知数';
  if (variables.length === 1) return variables[0];
  return variables.slice(0, -1).join('、') + ' 和 ' + variables[variables.length - 1];
}

function equationKind(text: string, outcome: MathSuccess, variable: string): GuideKind {
  const hasTrig = TRIG_RE.test(text);
  const hasLog = LOG_RE.test(text);
  const hasExp = /\\exp\b/.test(text) || /(^|[^a-zA-Z])e\^/.test(text) || hasVariableInExponent(text, variable);
  if (hasTrig || hasLog || hasExp) return 'transcendental';
  if (hasVariableUnderRoot(text, variable)) return 'radical';
  if (ABS_RE.test(text) && hasVariable(text, variable)) return 'absolute';
  if (hasVariableInDenominator(text, variable)) return 'rational';
  const degree = polynomialDegree(text, variable);
  if (degree === 2) return 'quadratic';
  if (degree >= 3) return 'polynomial-high';
  const variableCount = variablesOf(text, outcome).length;
  if (degree === 1 && variableCount <= 1) return 'linear';
  if (degree === 1) return 'linear';
  return 'equation';
}

function detectKind(latex: string, outcome: MathSuccess, variable: string): GuideKind {
  const text = compact(latex);
  if (/\\frac\{d\}\{d[a-zA-Z]+\}/.test(text) || /\\frac\{\\partial\}\{\\partial/.test(text)) return 'derivative';
  // MathLive may put the integrand directly after \int (or omit the thin space); a letter after it is not a longer command name.
  if (/\\iiint|\\iint|\\oint|\\int/.test(text)) return 'integral';
  if (/\\lim(?![a-zA-Z])/.test(text)) return 'limit';
  if (/\\sum(?![a-zA-Z])/.test(text)) return 'sum';
  if (/\\prod(?![a-zA-Z])/.test(text)) return 'product';
  if (/\\begin\{cases\}/.test(text)) return INEQUALITY_RE.test(text) ? 'inequality-system' : 'system';
  if (INEQUALITY_RE.test(text)) return 'inequality';
  if (text.includes('=')) return equationKind(text, outcome, variable);
  return variablesOf(text, outcome).length > 0 ? 'symbolic' : 'numeric';
}

function make(kind: GuideKind, label: string, approach: string, steps: GuideStep[], caveats: string[] = []): SolutionGuide {
  return { kind, label, approach, steps, caveats };
}

function buildEquationGuide(kind: GuideKind, text: string, outcome: MathSuccess, variable: string): SolutionGuide {
  const variables = variablesOf(text, outcome);
  if (kind === 'quadratic') {
    return make('quadratic', '一元二次方程',
      '这是一道一元二次方程。核心是先化成标准形式，再根据是否容易因式分解，选择因式分解或求根公式。',
      [
        { title: '化成标准形式', detail: '把所有项移到等号同一边，整理成 ax² + bx + c = 0，并确认二次项系数 a 不为 0。', latex: 'ax^{2}+bx+c=0' },
        { title: '先尝试因式分解', detail: '看能否找到两个数，使它们的和等于一次项系数、积等于二次项系数与常数项的积；能分解就更省力。' },
        { title: '必要时计算判别式', detail: '计算判别式并判断根的情况：大于 0 有两个不等实根，等于 0 有重根，小于 0 在实数范围内无解。', latex: '\\Delta=b^{2}-4ac' },
        { title: '代入求根公式', detail: '判别式非负时使用公式；若允许复数解，判别式为负时用虚数单位 i 写出复根。', latex: 'x=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}' },
        { title: '回代检验', detail: '把每个根代回原方程，并检查题目对实数解、复数解和定义域的要求。' }
      ]);
  }
  if (kind === 'linear') {
    if (variables.length > 1) {
      return make('linear', '含参方程',
        '题目含多个字母。先选定要求解的主变量，把其余字母当作参数，再用等式的同解变形隔离主变量。',
        [
          { title: '选定主变量', detail: '当前按 ' + variable + ' 求解，其余字母 ' + textOfVariables(variables.filter(name => name !== variable)) + ' 视为参数。' },
          { title: '去分母、去括号', detail: '如果含分母，先限制分母不为 0，再两边同乘公分母；然后展开括号。' },
          { title: '移项、合并同类项', detail: '把含 ' + variable + ' 的项移到一边，参数项移到另一边，并合并同类项。' },
          { title: '系数化为 1', detail: '两边同除以 ' + variable + ' 的系数，并说明该系数不为 0；若系数可能为 0，需要单独讨论。' },
          { title: '回代检验', detail: '将结果代回原方程，并检查参数取值对解的影响。' }
        ]);
    }
    return make('linear', '一元一次方程',
      '这是一次方程。核心是用等式的同解变形把未知数逐步隔离出来，最后代回原式核对。',
      [
        { title: '去分母、去括号', detail: '若有分母，先确定分母不为 0，再两边同乘公分母；然后按分配律展开括号。' },
        { title: '移项、合并同类项', detail: '把含未知数的项移到等号一边，常数项移到另一边，并分别合并同类项。' },
        { title: '系数化为 1', detail: '两边同除以未知数的系数，把方程化成 x = 数值 的形式。' },
        { title: '回代检验', detail: '把求得的数代回原方程，确认左右两边相等。' }
      ]);
  }
  if (kind === 'polynomial-high') {
    return make('polynomial-high', '高次方程',
      '先观察能否提公因式或因式分解，再考虑换元、有理根检验或数值求解；高次方程要把根写全。',
      [
        { title: '观察结构', detail: '看各项是否有公因式，能否用平方差、完全平方、立方和差等公式，或者通过换元降次。' },
        { title: '因式分解 / 换元', detail: '把多项式分解为几个一次或二次因式的乘积，再令每个因式分别为 0。' },
        { title: '逐个求解', detail: '解各因式对应的低次方程；若不能精确分解，可再用数值方法求近似根。' },
        { title: '写出全部根并检验', detail: '按重数、实根/复根的要求整理答案，最后代回原方程检验。' }
      ]);
  }
  if (kind === 'transcendental') {
    return make('transcendental', '超越方程',
      '未知数出现在三角函数、指数或对数中。先确定定义域和周期，再尝试换元或恒等变形；有些题需要写通解。',
      [
        { title: '确定定义域与周期', detail: '对数的真数必须大于 0，分母不能为 0；换元时也要保留新变量的取值范围。' },
        { title: '观察能否换元或化简', detail: '把结构相同的一部分设为新变量，或使用三角恒等式、指数/对数运算法则，把方程化简为熟悉的类型。' },
        { title: '求主区间内的解', detail: '解出主区间内的所有解；若函数有周期性，再按周期写出通解或题目要求范围内的全部解。' },
        { title: '检验', detail: '代回原方程，排除因换元、平方或去对数产生的增根。' }
      ]);
  }
  if (kind === 'radical') {
    return make('radical', '根式方程',
      '先隔离根式，再两边平方，把它化成整式方程；平方可能产生增根，所以最后必须回代原方程检验。',
      [
        { title: '先确定定义域', detail: '根号内的式子必须非负；若根式在分母中，还要保证分母不为 0。' },
        { title: '隔离根式', detail: '把含根式的项单独留在一边，其余项移到另一边，减少平方时的项数。' },
        { title: '两边平方并求解', detail: '两边同时平方去掉根号，解得新的整式方程；若有两个根式，可能需要再平方一次。' },
        { title: '回代排除增根', detail: '把每个候选解代回原方程，只保留使原方程有意义且成立的解。' }
      ]);
  }
  if (kind === 'absolute') {
    return make('absolute', '绝对值方程',
      '利用“到原点的距离”这一含义，或按零点分段去掉绝对值；最后代回原方程检验。',
      [
        { title: '找零点并分段', detail: '令每个绝对值内的式子为 0，求出分界点，把数轴分成若干段。' },
        { title: '去掉绝对值', detail: '在每一段内判断绝对值内式子的正负，把原方程化为普通方程。' },
        { title: '在各段内求解', detail: '分别求解，并只保留落在该分段范围内的解。' },
        { title: '合并并检验', detail: '合并各段得到的解，代回原方程核对是否有增根或遗漏。' }
      ]);
  }
  if (kind === 'rational') {
    return make('rational', '分式方程',
      '先去分母，把分式方程化成整式方程；因为可能乘入了使分母为 0 的式子，解完必须检查分母。',
      [
        { title: '写出限制条件', detail: '令每个分母都不为 0，先记录未知数不能取的值。' },
        { title: '去分母', detail: '两边同乘所有分母的最简公分母，把方程化为整式方程。' },
        { title: '解整式方程', detail: '按一元一次、二次或高次方程的方法求解。' },
        { title: '检验并排除增根', detail: '把候选解代入原分母，排除使分母为 0 的值；再确认其余解满足原等式。' }
      ]);
  }
  return make('equation', '方程',
    '观察方程的结构，通过等价变形把未知数化简，再选择因式分解、换元或数值方法求解。',
    [
      { title: '观察结构', detail: '判断未知数的个数、次数，以及是否含根式、分式、绝对值或超越函数。' },
      { title: '确定限制与变形', detail: '先记录定义域限制，再通过移项、通分、因式分解或换元进行等价变形。' },
      { title: '求解', detail: '把方程化为熟悉的一次、二次或可分解的形式并求解；无法符号求解时再考虑数值方法。' },
      { title: '回代检验', detail: '把候选解代回原方程，排除增根并按题目要求取舍。' }
    ]);
}

function buildSystemGuide(text: string, outcome: MathSuccess): SolutionGuide {
  const variables = variablesOf(text, outcome);
  return make('system', '方程组',
    '把每个方程看作一个约束，用消元或代入减少未知数，再逐个回代求出所有变量。',
    [
      { title: '标号并观察', detail: variables.length > 0 ? '本题涉及 ' + textOfVariables(variables) + '。给每个方程编号，观察哪些方程容易代入或相加消元。' : '给每个方程编号，观察哪些方程容易代入或相加消元。' },
      { title: '消元或代入', detail: '利用一个方程把某个未知数表示成其他未知数的式子，或者把方程相乘后相加减去消去一个未知数。' },
      { title: '解出剩余未知数', detail: '把方程组化为一元方程并求解；若有多个解，分别保留。' },
      { title: '回代求其余变量', detail: '把求得的未知数代回较简单的方程，依次求出剩余的未知数。' },
      { title: '检验', detail: '把每组解代入每一个原方程，确认同时成立。' }
    ],
    ['回代时要代入原方程组；只检验变形后的方程可能漏掉不满足原方程的解。']);
}

function buildInequalityGuide(kind: GuideKind, text: string, variable: string): SolutionGuide {
  if (kind === 'inequality-system') {
    return make('inequality-system', '不等式组',
      '分别求出每个不等式的解集，再在数轴上取它们的公共部分。',
      [
        { title: '逐个求解', detail: '把每个不等式单独化简和求解，保留不等号方向。' },
        { title: '画数轴取交集', detail: '把各不等式的解集画在同一条数轴上，取同时满足所有条件的公共区间。' },
        { title: '检查端点', detail: '“小于/大于”不包含端点，“小于等于/大于等于”包含端点；分母等定义域限制也要排除。' },
        { title: '写出解集', detail: '用区间或集合表示最终解集，并抽查一个点检验。' }
      ],
      ['两边同乘或同除负数时，不等号方向要反转。']);
  }
  const degree = polynomialDegree(text, variable);
  if (degree === 2) {
    return make('inequality', '一元二次不等式',
      '先化成一边为 0 的标准形式，再结合对应二次方程的根和抛物线开口方向确定解区间。',
      [
        { title: '化成标准形式', detail: '把所有项移到同一边，使另一边为 0，并确认二次项系数的符号。' },
        { title: '求对应方程的根', detail: '解 ax² + bx + c = 0；因式分解或使用求根公式，同时计算判别式。', latex: '\\Delta=b^{2}-4ac' },
        { title: '画符号表或草图', detail: '根据开口方向和根的位置判断二次式在各区间的正负；无实根时，整个式子恒正或恒负。' },
        { title: '根据不等号取区间', detail: '大于 0 取正区间，小于 0 取负区间；再根据是否取等号决定端点用闭区间还是开区间。' }
      ],
      ['两边同乘或同除负数时，不等号方向要反转；分母不能为 0。']);
  }
  return make('inequality', '一元一次不等式',
    '用与解方程相同的同解变形隔离未知数，唯一多出的规则是：乘除负数时不等号要反向。',
    [
      { title: '去分母、去括号', detail: '先确定分母不为 0；同乘公分母时，如果公分母为负，不等号要反向。' },
      { title: '移项、合并', detail: '含未知数的项移到一边，常数移到另一边，合并同类项。' },
      { title: '系数化为 1', detail: '两边同除以未知数的系数；除以负数时把不等号方向反转。' },
      { title: '写出解集并抽查', detail: '用区间或不等式写出解集，代入一个数确认满足原不等式。' }
    ],
    ['未知数在分母中时，要先排除使分母为 0 的值。']);
}

function buildDerivativeGuide(text: string): SolutionGuide {
  const match = text.match(/\\frac\{\\partial\}\{\\partial([a-zA-Z]+)\}/) || text.match(/\\frac\{d\}\{d([a-zA-Z]+)\}/);
  const variable = match ? match[1] : 'x';
  const steps: GuideStep[] = [
    { title: '明确求导对象', detail: '把求导运算后面的式子看作关于 ' + variable + ' 的函数；常数项求导为 0，常数因子可以提到求导号外。' },
    { title: '选择求导法则', detail: '和差逐项求导；乘积使用乘积法则；商使用商法则；复合函数使用链式法则。' },
    { title: '应用基本导数公式', detail: '幂函数、三角、指数和对数函数按基本公式求导；有多层复合时从外向内逐层求导。', latex: '\\frac{d}{d' + variable + '}f(g(' + variable + '))=f\'(g(' + variable + '))g\'(' + variable + ')' },
    { title: '化简并检查', detail: '合并同类项、约分并整理；检查符号、定义域，以及三角函数的当前角度单位。' }
  ];
  return make('derivative', '求导',
    '本题要求对函数求导。先识别函数结构，再选择合适的求导法则，最后化简结果。', steps);
}

function buildIntegralGuide(text: string): SolutionGuide {
  const indefinite = isIndefiniteIntegral(text);
  const bound = text.match(/d\s*([a-zA-Z])\b/);
  const variable = bound ? bound[1] : 'x';
  if (indefinite) {
    return make('integral', '不定积分',
      '目标是把被积函数还原为原函数。根据结构选择基本积分公式、换元、分部积分或部分分式，最后说明积分常数。',
      [
        { title: '观察被积函数', detail: '先看它由哪些基本函数组合而成，是否需要先展开、约分或有理化。' },
        { title: '选择积分方法', detail: '优先尝试基本积分表和换元；出现两个函数相乘时考虑分部积分；有理分式可考虑部分分式。' },
        { title: '写出原函数', detail: '对 ' + variable + ' 积分得到全部原函数；不定积分在数学上需要加积分常数 C。' },
        { title: '求导检验', detail: '对求得的原函数求导，检查是否等于原来的被积函数。' }
      ],
      ['LeCalc 求解器按约定不自动补积分常数；若题目要求不定积分，请在最终作答中补上 +C。']);
  }
  return make('integral', '定积分',
    '先用不定积分方法找到原函数，再按微积分基本定理代入上下限。定积分的结果是一个数或表达式。',
    [
      { title: '观察积分区间与被积函数', detail: '确认积分变量、上下限，以及被积函数在区间内是否连续；若有瑕点需要分段处理。' },
      { title: '求原函数', detail: '根据被积函数的结构使用基本公式、换元（注意同时更换上下限）、分部积分或部分分式。' },
      { title: '代入上下限', detail: '设原函数为 F，则定积分的值为上限处的 F 值减去下限处的 F 值。', latex: '\\int_{a}^{b}f(' + variable + ')\\,d' + variable + '=F(b)-F(a)' },
      { title: '检查', detail: '检查上下限的顺序和符号；若交换上下限，结果要变号。' }
    ]);
}

function buildLimitGuide(text: string): SolutionGuide {
  const match = text.match(/\\lim_\{(.*?)\\to([^}]*)\}/) || text.match(/\\lim_\{?(.?)\\to(.*?)\}?(?=\\|\$|$|[^a-zA-Z])/);
  const variable = match ? match[1] : 'x';
  return make('limit', '极限',
    '先直接代入，看是否出现 0/0、∞/∞ 等未定式；若有未定式，再通过恒等变形把它化为可求的形式。',
    [
      { title: '先尝试直接代入', detail: '把 ' + variable + ' 趋近的值代入表达式，若结果有意义就直接得到极限；若出现未定式再继续。' },
      { title: '判断未定式类型', detail: '常见有 0/0、∞/∞、0·∞、∞−∞ 等。不同类型的化简策略不同。' },
      { title: '选择方法变形', detail: '可尝试因式分解、有理化、通分、换元或等价无穷小；满足条件时也可以用洛必达法则。' },
      { title: '检查左右极限', detail: '若两侧趋近结果不同、或在某侧无定义，则双侧极限可能不存在；注意定义域和当前角度单位。' }
    ]);
}

function buildSeriesGuide(text: string, outcome: MathSuccess): SolutionGuide {
  const isProduct = /\\prod(?![a-zA-Z])/.test(text);
  const variables = variablesOf(text, outcome);
  return make(isProduct ? 'product' : 'sum', isProduct ? '连乘' : '求和',
    '先看清通项、指标和上下限，再判断能否直接使用公式、裂项、配对或数学归纳。',
    [
      { title: '明确通项与范围', detail: '确认求和/连乘的指标、上下限和通项式子。' + (variables.length > 0 ? '本式中出现 ' + textOfVariables(variables) + '。' : '') },
      { title: '选择变形方法', detail: isProduct ? '尝试约分、配对或取对数后转化为求和；注意零因子。' : '尝试等差/等比公式、平方和公式、裂项相消或下标变换。' },
      { title: '化简并代入边界', detail: isProduct ? '按指标范围计算连乘，检查是否有遗漏的端点因子。' : '把上下限代入化简后的公式；若含参数，注意讨论参数取值。' },
      { title: '检验', detail: '用较小的指标值或小规模范围验证结果是否一致。' }
    ]);
}

function buildNumericGuide(): SolutionGuide {
  return make('numeric', '数值计算',
    '按运算顺序计算：先处理括号与函数，再算乘方、乘除，最后算加减。',
    [
      { title: '识别运算结构', detail: '找出括号、函数、乘方、乘除与加减的相对优先级。' },
      { title: '逐层化简', detail: '先算括号和最内层函数，再算乘方与乘除，最后算加减。' },
      { title: '核对结果', detail: '可使用精确/近似切换检查结果；检查舍入、角度单位和运算顺序是否与题意一致。' }
    ]);
}

function buildSymbolicGuide(): SolutionGuide {
  return make('symbolic', '代数化简',
    '通过展开、因式分解、合并同类项或有理化，把代数式化成更简洁的等价形式。',
    [
      { title: '观察式子结构', detail: '看它由和差、乘积、分式、根式还是函数组合而成，确定优先化简的方向。' },
      { title: '选择化简方法', detail: '能合并同类项就先合并；可因式分解就提取公因式；含根式时分母有理化；含分式时约分。' },
      { title: '整理结果', detail: '按题目要求保留精确形式或小数近似，并检查定义域限制。' }
    ]);
}

function buildCaveats(kind: GuideKind, text: string, outcome: MathSuccess, angleMode: AngleMode): string[] {
  const caveats: string[] = [];
  const fractionWithVariable = variablesOf(text, outcome).some(variableName => hasVariableInDenominator(text, variableName));
  if (fractionWithVariable && kind !== 'rational' && kind !== 'derivative' && kind !== 'integral' && kind !== 'limit') {
    caveats.push('含分式时，先确认分母不为 0；两边同乘含未知数的式子后要排除增根。');
  }
  if (/\\sqrt/.test(text) && kind !== 'radical' && kind !== 'derivative' && kind !== 'integral' && kind !== 'limit') {
    caveats.push('根号内的式子必须非负；若两边平方求解，最后要回代排除增根。');
  }
  if (LOG_RE.test(text)) {
    caveats.push('对数的真数必须大于 0，底数必须大于 0 且不等于 1；定义域变化时留意增根。');
  }
  if (TRIG_RE.test(text)) {
    caveats.push('当前角度模式是 ' + angleMode + '；三角函数方程可能有周期解族，最终答案以求解器结果为准。');
  }
  return caveats;
}

/**
 * Build a local, rule-based "how to solve" outline for a solved problem.
 * The outline chooses the method from the problem's structure; the numeric
 * answer always comes from the actual solver result, never from this text.
 */
export function buildSolutionGuide(inputLatex: string, outcome: MathSuccess, angleMode: AngleMode = 'RAD'): SolutionGuide {
  const text = compact(inputLatex);
  const variables = variablesOf(text, outcome);
  const kind = detectKind(text, outcome, variables[0] ?? 'x');
  let guide: SolutionGuide;
  switch (kind) {
    case 'quadratic':
    case 'linear':
    case 'polynomial-high':
    case 'transcendental':
    case 'radical':
    case 'absolute':
    case 'rational':
    case 'equation':
      guide = buildEquationGuide(kind, text, outcome, variables[0] ?? 'x');
      break;
    case 'system':
      guide = buildSystemGuide(text, outcome);
      break;
    case 'inequality':
    case 'inequality-system':
      guide = buildInequalityGuide(kind, text, variables[0] ?? 'x');
      break;
    case 'derivative':
      guide = buildDerivativeGuide(text);
      break;
    case 'integral':
      guide = buildIntegralGuide(text);
      break;
    case 'limit':
      guide = buildLimitGuide(text);
      break;
    case 'sum':
    case 'product':
      guide = buildSeriesGuide(text, outcome);
      break;
    case 'numeric':
      guide = buildNumericGuide();
      break;
    default:
      guide = buildSymbolicGuide();
  }
  const caveats = buildCaveats(kind, text, outcome, angleMode);
  return caveats.length > 0 ? { ...guide, caveats } : guide;
}
