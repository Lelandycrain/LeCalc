export type CustomToolId = 'tax' | 'mortgage' | 'kinship' | 'uppercase' | 'bmi' | 'base';

/* ---------------- RMB uppercase ---------------- */
const CN_DIGITS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
const CN_SECTION_UNITS = ['', '拾', '佰', '仟'];
const CN_GROUP_UNITS = ['', '万', '亿', '万亿'];

function sectionToUpper(section: string): string {
  let out = '';
  let pendingZero = false;
  for (let i = 0; i < section.length; i++) {
    const digit = Number(section[i]);
    const unit = CN_SECTION_UNITS[section.length - 1 - i];
    if (digit === 0) { if (out) pendingZero = true; continue; }
    if (pendingZero) { out += '零'; pendingZero = false; }
    out += CN_DIGITS[digit] + unit;
  }
  return out;
}

function integerToUpper(raw: string): string {
  const intStr = raw.replace(/^0+/, '') || '0';
  if (intStr === '0') return '零';
  const groups: string[] = [];
  for (let end = intStr.length; end > 0; end -= 4) groups.unshift(intStr.slice(Math.max(0, end - 4), end));
  let out = '';
  let pendingZero = false;
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const unit = CN_GROUP_UNITS[groups.length - 1 - i];
    if (Number(group) === 0) { if (out) pendingZero = true; continue; }
    const padded = group.padStart(4, '0');
    if (out && (pendingZero || padded[0] === '0')) out += '零';
    out += sectionToUpper(padded) + unit;
    pendingZero = false;
  }
  return out || '零';
}

/** Convert an amount to Chinese financial uppercase. Allows up to 12 integer digits and 2 decimals. */
export function toRmbUpper(input: string): string | null {
  const cleaned = input.replace(/[,，\s¥￥]/g, '').replace(/^人民币/, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [intRaw, fracRaw = ''] = cleaned.split('.');
  const intTrim = intRaw.replace(/^0+/, '') || '0';
  if (intTrim.length > 12) return null;
  const frac = (fracRaw + '00').slice(0, 2);
  const jiao = Number(frac[0]);
  const fen = Number(frac[1]);
  let out = integerToUpper(intTrim) + '元';
  if (jiao === 0 && fen === 0) return out + '整';
  if (jiao > 0) out += CN_DIGITS[jiao] + '角';
  if (fen > 0) {
    if (jiao === 0) out += '零';
    out += CN_DIGITS[fen] + '分';
  }
  return out;
}

/* ---------------- BMI ---------------- */
export interface BmiResult { bmi: number; category: '偏瘦' | '正常' | '超重' | '肥胖'; healthyMin: number; healthyMax: number; }

export function calcBmi(heightCm: number, weightKg: number): BmiResult | null {
  if (!Number.isFinite(heightCm) || !Number.isFinite(weightKg)) return null;
  if (heightCm < 50 || heightCm > 260 || weightKg < 10 || weightKg > 500) return null;
  const meters = heightCm / 100;
  const raw = weightKg / (meters * meters);
  const bmi = Math.round(raw * 10) / 10;
  const category: BmiResult['category'] = raw < 18.5 ? '偏瘦' : raw < 24 ? '正常' : raw < 28 ? '超重' : '肥胖';
  return { bmi, category, healthyMin: Math.round(18.5 * meters * meters * 10) / 10, healthyMax: Math.round(23.9 * meters * meters * 10) / 10 };
}

/* ---------------- Base conversion ---------------- */
export type BaseValue = 2 | 8 | 10 | 16;
export interface BaseConversion { bin: string; oct: string; dec: string; hex: string; }

export function convertBaseValue(raw: string, fromBase: BaseValue): BaseConversion | { error: string } {
  let cleaned = raw.trim().replace(/[\s_,]/g, '');
  if (!cleaned) return { error: '请输入一个整数' };
  let negative = false;
  if (cleaned[0] === '+' || cleaned[0] === '-') { negative = cleaned[0] === '-'; cleaned = cleaned.slice(1); }
  const prefix = fromBase === 2 ? '0b' : fromBase === 8 ? '0o' : fromBase === 16 ? '0x' : '';
  if (prefix && cleaned.toLowerCase().startsWith(prefix)) cleaned = cleaned.slice(2);
  if (!cleaned) return { error: '请输入一个整数' };
  if (cleaned.length > 128) return { error: '数字太长（最多 128 位）' };
  let value = 0n;
  const digits = '0123456789ABCDEF';
  for (const ch of cleaned.toUpperCase()) {
    const digit = digits.indexOf(ch);
    if (digit < 0 || digit >= fromBase) return { error: '“' + ch + '” 不是 ' + fromBase + ' 进制的有效数字' };
    value = value * BigInt(fromBase) + BigInt(digit);
  }
  if (value === 0n) negative = false;
  const sign = negative ? '-' : '';
  return { bin: sign + value.toString(2), oct: sign + value.toString(8), dec: sign + value.toString(10), hex: sign + value.toString(16).toUpperCase() };
}

/* ---------------- China individual income tax (annual comprehensive income, averaged monthly) ---------------- */
const TAX_BRACKETS: Array<{ limit: number; rate: number; quick: number }> = [
  { limit: 36000, rate: 0.03, quick: 0 },
  { limit: 144000, rate: 0.1, quick: 2520 },
  { limit: 300000, rate: 0.2, quick: 16920 },
  { limit: 420000, rate: 0.25, quick: 31920 },
  { limit: 660000, rate: 0.3, quick: 52920 },
  { limit: 960000, rate: 0.35, quick: 85920 },
  { limit: Infinity, rate: 0.45, quick: 181920 }
];

export interface TaxResult {
  monthlyTaxable: number; annualTaxable: number; annualTax: number; monthlyTax: number;
  afterTaxMonthly: number; effectiveRate: number; marginRate: number;
}

export function calcIncomeTax(gross: number, insurance = 0, special = 0): TaxResult | null {
  if (!Number.isFinite(gross) || !Number.isFinite(insurance) || !Number.isFinite(special)) return null;
  if (gross < 0 || insurance < 0 || special < 0) return null;
  const monthlyTaxable = Math.max(0, gross - insurance - special - 5000);
  const annualTaxable = monthlyTaxable * 12;
  const bracket = TAX_BRACKETS.find(item => annualTaxable <= item.limit) ?? TAX_BRACKETS[TAX_BRACKETS.length - 1];
  const annualTax = Math.max(0, annualTaxable * bracket.rate - bracket.quick);
  const monthlyTax = annualTax / 12;
  return {
    monthlyTaxable, annualTaxable, annualTax, monthlyTax,
    afterTaxMonthly: gross - insurance - monthlyTax,
    effectiveRate: gross > 0 ? annualTax / (gross * 12) : 0,
    marginRate: bracket.rate
  };
}

/* ---------------- Mortgage ---------------- */
export type MortgageMethod = 'equalPayment' | 'equalPrincipal';
export interface MortgageResult {
  principal: number; months: number; method: MortgageMethod;
  monthlyPayment?: number; firstMonthPayment?: number; lastMonthPayment?: number; monthlyDecrease?: number;
  totalInterest: number; totalPayment: number;
}

export function calcMortgage(amountWan: number, annualRatePct: number, years: number, method: MortgageMethod): MortgageResult | null {
  if (!Number.isFinite(amountWan) || !Number.isFinite(annualRatePct) || !Number.isFinite(years)) return null;
  if (amountWan <= 0 || amountWan > 100000 || annualRatePct < 0 || annualRatePct > 100 || years <= 0 || years > 50) return null;
  const months = Math.round(years * 12);
  if (months <= 0 || months > 1200) return null;
  const principal = amountWan * 10000;
  const r = annualRatePct / 100 / 12;
  if (method === 'equalPayment') {
    const monthlyPayment = r === 0 ? principal / months : principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1);
    const totalPayment = monthlyPayment * months;
    return { principal, months, method, monthlyPayment, totalInterest: totalPayment - principal, totalPayment };
  }
  const principalMonthly = principal / months;
  const firstMonthPayment = principalMonthly + principal * r;
  const lastMonthPayment = principalMonthly + principalMonthly * r;
  const totalInterest = r === 0 ? 0 : principal * r * (months + 1) / 2;
  return { principal, months, method, firstMonthPayment, lastMonthPayment, monthlyDecrease: principalMonthly * r, totalInterest, totalPayment: principal + totalInterest };
}

/* ---------------- Chinese kinship calculator ---------------- */
const STEP_LABELS: Record<string, string> = { F: '爸爸', M: '妈妈', B: '哥哥', b: '弟弟', Z: '姐姐', s: '妹妹', S: '儿子', D: '女儿', H: '丈夫', W: '妻子' };

const KIN_ALIASES: Record<string, string[]> = {
  '爸爸': ['F'], '父亲': ['F'], '爸': ['F'], '妈妈': ['M'], '母亲': ['M'], '妈': ['M'],
  '哥哥': ['B'], '哥': ['B'], '大哥': ['B'], '姐姐': ['Z'], '姐': ['Z'], '大姐': ['Z'],
  '弟弟': ['b'], '弟': ['b'], '妹妹': ['s'], '妹': ['s'],
  '儿子': ['S'], '女儿': ['D'], '丈夫': ['H'], '老公': ['H'], '先生': ['H'], '妻子': ['W'], '老婆': ['W'], '太太': ['W'],
  '爷爷': ['F', 'F'], '祖父': ['F', 'F'], '奶奶': ['F', 'M'], '祖母': ['F', 'M'],
  '外公': ['M', 'F'], '外祖父': ['M', 'F'], '姥爷': ['M', 'F'], '外婆': ['M', 'M'], '外祖母': ['M', 'M'], '姥姥': ['M', 'M'],
  '伯父': ['F', 'B'], '大伯': ['F', 'B'], '伯伯': ['F', 'B'], '叔叔': ['F', 'b'], '叔父': ['F', 'b'], '姑姑': ['F', 'Z'], '姑妈': ['F', 'Z'], '姑母': ['F', 'Z'],
  '舅舅': ['M', 'B'], '姨妈': ['M', 'Z'], '姨母': ['M', 'Z'], '舅妈': ['M', 'B', 'W'], '舅母': ['M', 'B', 'W'],
  '姑父': ['F', 'Z', 'H'], '姑丈': ['F', 'Z', 'H'], '婶婶': ['F', 'b', 'W'], '婶母': ['F', 'b', 'W'], '姨父': ['M', 'Z', 'H'], '姨丈': ['M', 'Z', 'H'],
  '公公': ['H', 'F'], '婆婆': ['H', 'M'], '岳父': ['W', 'F'], '岳母': ['W', 'M'],
  '嫂子': ['B', 'W'], '嫂嫂': ['B', 'W'], '弟媳': ['b', 'W'], '弟妹': ['b', 'W'], '姐夫': ['Z', 'H'], '妹夫': ['s', 'H'], '儿媳': ['S', 'W'], '女婿': ['D', 'H'],
  '孙子': ['S', 'S'], '孙女': ['S', 'D'], '外孙': ['D', 'S'], '外孙女': ['D', 'D'],
  '侄子': ['B', 'S'], '侄女': ['B', 'D'], '外甥': ['Z', 'S'], '外甥女': ['Z', 'D'],
  '伯母': ['F', 'B', 'W'], '大妈': ['F', 'B', 'W'],
  '大伯子': ['H', 'B'], '小叔子': ['H', 'b'], '大姑子': ['H', 'Z'], '小姑子': ['H', 's'],
  '大舅子': ['W', 'B'], '小舅子': ['W', 'b'], '大姨子': ['W', 'Z'], '小姨子': ['W', 's']
};
const KIN_ALIAS_KEYS = Object.keys(KIN_ALIASES).sort((left, right) => right.length - left.length);
const STEP_KEYS = Object.keys(STEP_LABELS).sort((left, right) => right.length - left.length);

export function parseKinship(input: string): string[] | null {
  let text = input.trim().replace(/^我(的)?/, '').trim();
  if (!text) return [];
  const parts = text.split(/[的,，>→\s]+/).filter(Boolean);
  const steps: string[] = [];
  for (const part of parts) {
    let rest = part;
    while (rest.length > 0) {
      const alias = KIN_ALIAS_KEYS.find(key => rest.startsWith(key));
      if (alias) { steps.push(...KIN_ALIASES[alias]); rest = rest.slice(alias.length); continue; }
      const step = STEP_KEYS.find(key => rest.startsWith(key));
      if (!step) return null;
      steps.push(step);
      rest = rest.slice(step.length);
    }
  }
  return steps;
}

const KIN_TITLES: Record<string, string> = {
  F: '爸爸（父亲）', M: '妈妈（母亲）', B: '哥哥', b: '弟弟', Z: '姐姐', s: '妹妹', S: '儿子', D: '女儿', H: '丈夫（老公）', W: '妻子（老婆）',
  FF: '爷爷（祖父）', FM: '奶奶（祖母）', MF: '外公（外祖父）', MM: '外婆（外祖母）',
  FB: '伯父（大伯）', Fb: '叔叔（叔父）', FZ: '姑妈（姑姑）', Fs: '姑姑（姑妈）', MB: '舅舅', Mb: '舅舅', MZ: '姨妈（姨母）', Ms: '姨妈（姨母）',
  BW: '嫂子', bW: '弟媳（弟妹）', ZH: '姐夫', sH: '妹夫', SW: '儿媳', DH: '女婿',
  BS: '侄子', bS: '侄子', BD: '侄女', bD: '侄女', ZS: '外甥', sS: '外甥', ZD: '外甥女', sD: '外甥女',
  SS: '孙子', SD: '孙女', DS: '外孙', DD: '外孙女',
  HF: '公公', HM: '婆婆', WF: '岳父', WM: '岳母',
  HB: '大伯子（丈夫的哥哥）', Hb: '小叔子（丈夫的弟弟）', HZ: '大姑子（丈夫的姐姐）', Hs: '小姑子（丈夫的妹妹）',
  WB: '大舅子（妻子的哥哥）', Wb: '小舅子（妻子的弟弟）', WZ: '大姨子（妻子的姐姐）', Ws: '小姨子（妻子的妹妹）',
  FZH: '姑父（姑丈）', FsH: '姑父（姑丈）', FBW: '伯母（大妈）', FbW: '婶婶（叔母）', MBW: '舅妈（舅母）', MbW: '舅妈（舅母）', MZH: '姨父（姨丈）', MsH: '姨父（姨丈）',
  FW: '妈妈（母亲）', MH: '爸爸（父亲）', BF: '爸爸（父亲）', bF: '爸爸（父亲）', ZF: '爸爸（父亲）', sF: '爸爸（父亲）',
  BM: '妈妈（母亲）', bM: '妈妈（母亲）', ZM: '妈妈（母亲）', sM: '妈妈（母亲）'
};

const COUSIN_GROUPS: Array<[string[], string, string]> = [
  [['FB', 'Fb'], '堂兄弟（堂哥/堂弟，按年龄）', '堂姐妹（堂姐/堂妹，按年龄）'],
  [['FZ', 'Fs'], '表兄弟（姑表）', '表姐妹（姑表）'],
  [['MB', 'Mb'], '表兄弟（舅表）', '表姐妹（舅表）'],
  [['MZ', 'Ms'], '表兄弟（姨表）', '表姐妹（姨表）']
];
for (const [prefixes, male, female] of COUSIN_GROUPS) {
  for (const prefix of prefixes) { KIN_TITLES[prefix + 'S'] = male; KIN_TITLES[prefix + 'D'] = female; }
}

export interface KinshipResult { title: string | null; chain: string[]; note: string; }
export type KinshipOutcome = ({ ok: true } & KinshipResult) | { ok: false; error: string };

export function calcKinship(input: string): KinshipOutcome {
  if (!input.trim()) return { ok: false, error: '请输入关系，例如：爸爸的哥哥' };
  const steps = parseKinship(input);
  if (!steps) return { ok: false, error: '无法识别这个关系，请使用常见称呼（爸爸、妈妈、哥哥、姐姐、弟弟、妹妹、儿子、女儿、丈夫、妻子等）' };
  if (steps.length === 0) return { ok: false, error: '请输入关系，例如：爸爸的哥哥' };
  const key = steps.join('');
  const title = KIN_TITLES[key] ?? null;
  const chain = steps.map(step => STEP_LABELS[step] ?? step);
  return { ok: true, title, chain, note: title ? '各地叫法可能不同（如伯父/大伯、外婆/姥姥）；这里给出常见称谓。' : '暂未收录这个关系链，可尝试拆成更常见的关系（如 爸爸的哥哥、妈妈的姐姐）。' };
}
