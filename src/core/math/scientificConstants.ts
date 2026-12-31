export type ScientificConstantGroup = 'fundamental' | 'atomic' | 'astronomy';

export interface ScientificConstant {
  id: string;
  name: string;
  symbol: string;
  /** Decimal or e-notation value; the library inserts SI numbers without units. */
  value: string;
  unit: string;
  group: ScientificConstantGroup;
  aliases: string[];
}

export const SCIENTIFIC_CONSTANT_GROUPS: Array<{ id: ScientificConstantGroup; label: string }> = [
  { id: 'fundamental', label: '基本常数' },
  { id: 'atomic', label: '电磁与原子' },
  { id: 'astronomy', label: '天文与地球' }
];

/** A compact CODATA-2018-based reference set. Inserted values are in SI units. */
export const SCIENTIFIC_CONSTANTS: ScientificConstant[] = [
  { id: 'speed-of-light', name: '真空光速', symbol: 'c', value: '299792458', unit: 'm/s', group: 'fundamental', aliases: ['speed of light', 'vacuum speed of light', '光速'] },
  { id: 'planck', name: '普朗克常数', symbol: 'h', value: '6.62607015e-34', unit: 'J·s', group: 'fundamental', aliases: ['Planck constant', '普朗克'] },
  { id: 'reduced-planck', name: '约化普朗克常数', symbol: 'ħ', value: '1.054571817e-34', unit: 'J·s', group: 'fundamental', aliases: ['reduced Planck constant', 'hbar', '约化普朗克'] },
  { id: 'elementary-charge', name: '元电荷', symbol: 'e', value: '1.602176634e-19', unit: 'C', group: 'fundamental', aliases: ['elementary charge', 'electron charge', '基本电荷'] },
  { id: 'boltzmann', name: '玻尔兹曼常数', symbol: 'k_B', value: '1.380649e-23', unit: 'J/K', group: 'fundamental', aliases: ['Boltzmann constant', '玻尔兹曼'] },
  { id: 'avogadro', name: '阿伏伽德罗常数', symbol: 'N_A', value: '6.02214076e23', unit: '1/mol', group: 'fundamental', aliases: ['Avogadro constant', '阿伏伽德罗'] },
  { id: 'gas-constant', name: '摩尔气体常数', symbol: 'R', value: '8.314462618', unit: 'J/(mol·K)', group: 'fundamental', aliases: ['molar gas constant', 'universal gas constant', 'ideal gas constant', '理想气体常数'] },
  { id: 'faraday', name: '法拉第常数', symbol: 'F', value: '96485.33212', unit: 'C/mol', group: 'fundamental', aliases: ['Faraday constant', '法拉第'] },
  { id: 'gravitational', name: '万有引力常数', symbol: 'G', value: '6.67430e-11', unit: 'N·m²/kg²', group: 'fundamental', aliases: ['gravitational constant', 'gravity constant', '引力常数'] },
  { id: 'atomic-mass', name: '原子质量常数', symbol: 'u', value: '1.66053906660e-27', unit: 'kg', group: 'fundamental', aliases: ['atomic mass constant', 'dalton', '道尔顿'] },
  { id: 'vacuum-permittivity', name: '真空介电常数', symbol: 'ε₀', value: '8.8541878128e-12', unit: 'F/m', group: 'atomic', aliases: ['vacuum permittivity', 'epsilon0', '介电常数'] },
  { id: 'vacuum-permeability', name: '真空磁导率', symbol: 'μ₀', value: '1.25663706212e-6', unit: 'N/A²', group: 'atomic', aliases: ['vacuum permeability', 'mu0', '磁导率'] },
  { id: 'electron-mass', name: '电子质量', symbol: 'm_e', value: '9.1093837015e-31', unit: 'kg', group: 'atomic', aliases: ['electron mass', '电子'] },
  { id: 'proton-mass', name: '质子质量', symbol: 'm_p', value: '1.67262192369e-27', unit: 'kg', group: 'atomic', aliases: ['proton mass', '质子'] },
  { id: 'neutron-mass', name: '中子质量', symbol: 'm_n', value: '1.67492749804e-27', unit: 'kg', group: 'atomic', aliases: ['neutron mass', '中子'] },
  { id: 'bohr-radius', name: '玻尔半径', symbol: 'a₀', value: '5.29177210903e-11', unit: 'm', group: 'atomic', aliases: ['Bohr radius', '玻尔'] },
  { id: 'bohr-magneton', name: '玻尔磁子', symbol: 'μ_B', value: '9.2740100783e-24', unit: 'J/T', group: 'atomic', aliases: ['Bohr magneton', '玻尔磁子'] },
  { id: 'electronvolt', name: '电子伏特', symbol: 'eV', value: '1.602176634e-19', unit: 'J', group: 'atomic', aliases: ['electronvolt', 'electron volt', '电子伏'] },
  { id: 'rydberg', name: '里德伯常量', symbol: 'R∞', value: '10973731.568160', unit: '1/m', group: 'atomic', aliases: ['Rydberg constant', '里德伯'] },
  { id: 'stefan-boltzmann', name: '斯特藩–玻尔兹曼常数', symbol: 'σ', value: '5.670374419e-8', unit: 'W/(m²·K⁴)', group: 'atomic', aliases: ['Stefan-Boltzmann constant', 'Stefan Boltzmann', '斯特藩'] },
  { id: 'astronomical-unit', name: '天文单位', symbol: 'au', value: '149597870700', unit: 'm', group: 'astronomy', aliases: ['astronomical unit', '天文单位', 'AU'] },
  { id: 'light-year', name: '光年', symbol: 'ly', value: '9.4607304725808e15', unit: 'm', group: 'astronomy', aliases: ['light year', 'light-year', '光年'] },
  { id: 'standard-gravity', name: '标准重力加速度', symbol: 'g₀', value: '9.80665', unit: 'm/s²', group: 'astronomy', aliases: ['standard gravity', 'standard acceleration of gravity', '重力加速度'] },
  { id: 'standard-atmosphere', name: '标准大气压', symbol: 'atm', value: '101325', unit: 'Pa', group: 'astronomy', aliases: ['standard atmosphere', 'atmosphere', '大气压'] }
];

/** Convert a decimal/scientific value string to LaTeX understood by our parser. */
export function constantValueLatex(value: string): string {
  const trimmed = value.trim();
  if (!/[eE]/.test(trimmed)) return trimmed;
  const [mantissa, exponent] = trimmed.toLowerCase().split('e');
  return mantissa + '\\times10^{' + Number(exponent) + '}';
}

export function searchScientificConstants(query: string, group: ScientificConstantGroup | 'all' = 'all'): ScientificConstant[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return SCIENTIFIC_CONSTANTS.filter(constant => {
    if (group !== 'all' && constant.group !== group) return false;
    if (terms.length === 0) return true;
    const haystack = [constant.name, constant.symbol, constant.unit, ...constant.aliases].join(' ').toLowerCase();
    return terms.every(term => haystack.includes(term));
  });
}
