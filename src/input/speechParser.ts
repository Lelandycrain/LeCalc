const CN_DIGITS: Record<string, number> = {
  零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9
};
const CN_UNITS: Record<string, number> = { 十: 10, 百: 100, 千: 1000, 万: 10000, 亿: 100000000 };

/**
 * Correct common Mandarin ASR confusions in a math-dictation context and map
 * a few traditional characters to simplified ones. This runs before the
 * number/operator conversion so model-level 次方/等于 mistakes remain usable.
 */
const TRADITIONAL_MATH_CHARS: Record<string, string> = {
  減: '减', 於: '于', 點: '点', 開: '开', 積: '积', 從: '从', 時: '时', 連: '连',
  個: '个', 號: '号', 對: '对', 邊: '边', 圓: '圆', 週: '周', 長: '长', 與: '与',
  語: '语', 紙: '纸', 擴: '扩', 階: '阶', 餘: '余', 為: '为', 負: '负', 數: '数'
};

export function normalizeSpokenMathText(transcript: string): string {
  const simplified = transcript.replace(/[減於點開積從時連個號對邊圓週長與語紙擴階餘為負數]/g, ch => TRADITIONAL_MATH_CHARS[ch] ?? ch);
  return simplified
    .replace(/指方|纸方|此方|次放|刺方|次房/g, '次方')
    .replace(/平房|平芳|平放|平纺/g, '平方')
    .replace(/立房|立芳|立放/g, '立方')
    .replace(/等率|等与|等余|等语|等予/g, '等于')
    .replace(/跟号|根豪/g, '根号')
    .replace(/份之/g, '分之')
    .replace(/括好|扩号/g, '括号')
    .replace(/接乘|阶成/g, '阶乘');
}

function chineseIntToNumber(token: string): number {
  let total = 0;
  let section = 0;
  let number = 0;
  for (const ch of token) {
    if (ch in CN_DIGITS) {
      number = CN_DIGITS[ch];
    } else if (ch in CN_UNITS) {
      const unit = CN_UNITS[ch];
      if (unit >= 10000) {
        section = (section + number) * unit;
        total += section;
        section = 0;
        number = 0;
      } else {
        if (number === 0) number = 1;
        section += number * unit;
        number = 0;
      }
    }
  }
  return total + section + number;
}

function chineseNumberToNumber(token: string): number | null {
  const parts = token.split('点');
  const integer = chineseIntToNumber(parts[0] || '零');
  if (parts.length === 1) return Number.isFinite(integer) ? integer : null;
  const decimals = [...parts[1]].map(ch => CN_DIGITS[ch]);
  if (decimals.some(d => d === undefined)) return null;
  return Number(String(integer) + '.' + decimals.join(''));
}

const CN_NUMBER_SOURCE = '[零〇一二两三四五六七八九十百千万亿]+(?:点[零〇一二两三四五六七八九]+)?';

function convertChineseNumbers(text: string): string {
  let out = text;
  // 百分之五十 → 50%
  out = out.replace(new RegExp('百分之(' + CN_NUMBER_SOURCE + ')', 'g'), (_m, token: string) => {
    const n = chineseNumberToNumber(token);
    return n === null ? _m : n + '%';
  });
  out = out.replace(new RegExp(CN_NUMBER_SOURCE, 'g'), (token: string) => {
    const n = chineseNumberToNumber(token);
    return n === null ? token : String(n);
  });
  return out;
}

function convertOperatorsAndFunctions(text: string): string {
  let out = text.toLowerCase();
  const replacements: Array<[RegExp, string]> = [
    [/大于等于|大于或等于|不小于/g, '>='],
    [/小于等于|小于或等于|不大于/g, '<='],
    [/不等于/g, '!='],
    [/等于/g, '='],
    [/大于/g, '>'],
    [/小于/g, '<'],
    [/双曲正弦|反双曲正弦/g, '\\operatorname{sinh} '],
    [/双曲余弦/g, '\\cosh '],
    [/双曲正切/g, '\\tanh '],
    [/反正弦/g, '\\arcsin '],
    [/反余弦/g, '\\arccos '],
    [/反正切/g, '\\arctan '],
    [/正弦/g, '\\sin '],
    [/余弦/g, '\\cos '],
    [/正切/g, '\\tan '],
    [/自然对数/g, '\\ln '],
    [/常用对数|对数/g, '\\log '],
    [/圆周率|派/g, '\\pi '],
    [/的阶乘|阶乘/g, '!'],
    [/左括号|括号/g, '('],
    [/右括号/g, ')'],
    [/等于/g, '='],
    [/加上|加/g, '+'],
    [/减去|减/g, '-'],
    [/乘以|乘上|乘/g, '\\times '],
    [/除以/g, '/'],
    [/百分号/g, '\\%'],
    [/逗号/g, ','],
    [/,|，|、/g, ' ']
  ];
  for (const [pattern, replacement] of replacements) out = out.replace(pattern, replacement);
  out = out.replace(/(\d+(?:\.\d+)?)分之(\d+(?:\.\d+)?)/g, (_m, den: string, num: string) => '\\frac{' + num + '}{' + den + '}');
  // Powers: x 的平方, (x+1)的平方, x的十次方
  out = out.replace(/(\([^()]+\)|[a-zA-Z0-9])\s*(?:的)?\s*平方(?![根])/g, (_m, base: string) => base + '^{2}');
  out = out.replace(/(\([^()]+\)|[a-zA-Z0-9])\s*(?:的)?\s*立方/g, (_m, base: string) => base + '^{3}');
  out = out.replace(/(\([^()]+\)|[a-zA-Z0-9])\s*(?:的)?\s*(-?[0-9a-zA-Z.]+)\s*次(?:方|幂)/g, (_m, base: string, exp: string) => base + '^{' + exp + '}');
  // Roots: 根号九, 根号下x, x开平方, x开立方
  out = out.replace(/根号(?:下)?\s*([0-9]+(?:\.[0-9]+)?|[a-zA-Z])/g, (_m, value: string) => '\\sqrt{' + value + '}');
  out = out.replace(/([a-zA-Z0-9])\s*开平方/g, (_m, value: string) => '\\sqrt{' + value + '}');
  out = out.replace(/([a-zA-Z0-9])\s*开立方/g, (_m, value: string) => '\\sqrt[3]{' + value + '}');
  out = out.replace(/(?<![\\A-Za-z])(sin|cos|tan|cot|sec|csc|asin|acos|atan|sinh|cosh|tanh|ln|log|exp|pi)(?![A-Za-z])/g, (_m, name: string) => '\\' + name + ' ');
  out = out.replace(/%/g, '\\%');
  return out;
}

/**
 * Converts a Chinese spoken math phrase into editable LaTeX. It intentionally
 * targets common school mathematics phrases, not free-form natural language;
 * the UI always asks for confirmation before inserting the result.
 */
export function parseSpokenMath(transcript: string): string | null {
  if (!transcript || !transcript.trim()) return null;
  let text = normalizeSpokenMathText(transcript).trim().replace(/[“”]/g, '').replace(/\s+/g, ' ');
  text = text.replace(/负/g, '-');
  text = convertChineseNumbers(text);
  text = convertOperatorsAndFunctions(text);
  text = text.replace(/\s+/g, ' ').trim();

  const limitA = /^(?:当)?\s*([a-zA-Z])\s*(?:趋近于|趋于|接近)\s*([^时]+?)\s*时\s*(.+?)\s*的?极限$/.exec(text);
  const limitB = /^(.+?)\s*在\s*([a-zA-Z])\s*(?:趋近于|趋于|接近)\s*(.+?)\s*时\s*的?极限$/.exec(text);
  if (limitA) return '\\lim_{' + limitA[1] + '\\to ' + limitA[2].trim() + '}\\left(' + limitA[3].trim() + '\\right)';
  if (limitB) return '\\lim_{' + limitB[2] + '\\to ' + limitB[3].trim() + '}\\left(' + limitB[1].trim() + '\\right)';

  const sum = /^([a-zA-Z])\s*从\s*(.+?)\s*到\s*(.+?)\s*对\s*(.+?)\s*(求和|连乘)$/.exec(text);
  if (sum) {
    const command = sum[5] === '连乘' ? '\\prod' : '\\sum';
    return command + '_{' + sum[1] + '=' + sum[2].trim() + '}^{' + sum[3].trim() + '}\\left(' + sum[4].trim() + '\\right)';
  }

  const integralFromToA = /^从\s*(.+?)\s*到\s*(.+?)\s*(?:对|的)\s*(.+?)\s*(?:求|做)?(?:定)?积分$/.exec(text);
  if (integralFromToA) return '\\int_{' + integralFromToA[1].trim() + '}^{' + integralFromToA[2].trim() + '}\\left(' + integralFromToA[3].trim() + '\\right)\\,dx';

  const integralFromToB = /^(.+?)\s*从\s*(.+?)\s*到\s*(.+?)\s*(?:的)?(?:定)?积分$/.exec(text);
  if (integralFromToB) return '\\int_{' + integralFromToB[2].trim() + '}^{' + integralFromToB[3].trim() + '}\\left(' + integralFromToB[1].trim() + '\\right)\\,dx';

  const derivativeBy = /^(.+?)\s*对\s*([a-zA-Z])\s*求导$/.exec(text);
  if (derivativeBy) return '\\frac{d}{d' + derivativeBy[2] + '}\\left(' + derivativeBy[1].trim() + '\\right)';
  const derivativeOf = /^(.+?)\s*的导数$/.exec(text);
  if (derivativeOf) return '\\frac{d}{dx}\\left(' + derivativeOf[1].trim() + '\\right)';

  // Reject text with unexplained Chinese words instead of silently guessing.
  if (/[\u4e00-\u9fff]/.test(text)) return null;
  return text || null;
}

/** A small set of common spoken prompts shown in the voice panel. */
export const SPEECH_EXAMPLES = [
  '三加五乘以二',
  '三分之一加零点二五',
  'x的平方减五x加六等于零',
  'sin x从零到派的定积分',
  'x趋于零时sin x除以x的极限',
  'k从一到n对k的平方求和',
  '五的阶乘加根号九',
  'x大于等于负二'
];
