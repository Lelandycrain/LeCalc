export type ScientificConstantGroup = 'fundamental' | 'atomic' | 'astronomy';

export interface ScientificConstant {
  id: string;
  name: string;
  symbol: string;
  /** Decimal or e-notation value; the library inserts SI numbers without units. */
  value: string;
  unit: string;
  group: ScientificConstantGroup;
  /** True when CODATA or the defining body marks the value as exact. */
  exact: boolean;
  /** Absolute standard uncertainty in the same SI unit, in scientific notation. */
  uncertainty?: string;
  source: string;
  aliases: string[];
}

export const SCIENTIFIC_CONSTANT_GROUPS: Array<{ id: ScientificConstantGroup; label: string }> = [
  { id: 'fundamental', label: '基本常数' },
  { id: 'atomic', label: '电磁与原子' },
  { id: 'astronomy', label: '天文与地球' }
];

/** A compact CODATA-2022-based reference set. Inserted values are in SI units; the astronomical unit and light-year are exact IAU definitions. */
export const SCIENTIFIC_CONSTANTS: ScientificConstant[] = [
  { id: 'speed-of-light', name: '真空光速', symbol: 'c', value: '299792458', unit: 'm/s', group: 'fundamental', exact: true, source: 'CODATA 2022', aliases: ['speed of light', 'vacuum speed of light', '光速'] },
  { id: 'planck', name: '普朗克常数', symbol: 'h', value: '6.62607015e-34', unit: 'J·s', group: 'fundamental', exact: true, source: 'CODATA 2022', aliases: ['Planck constant', '普朗克'] },
  { id: 'reduced-planck', name: '约化普朗克常数', symbol: 'ħ', value: '1.054571817e-34', unit: 'J·s', group: 'fundamental', exact: true, source: 'CODATA 2022', aliases: ['reduced Planck constant', 'hbar', '约化普朗克'] },
  { id: 'elementary-charge', name: '元电荷', symbol: 'e', value: '1.602176634e-19', unit: 'C', group: 'fundamental', exact: true, source: 'CODATA 2022', aliases: ['elementary charge', 'electron charge', '基本电荷'] },
  { id: 'boltzmann', name: '玻尔兹曼常数', symbol: 'k_B', value: '1.380649e-23', unit: 'J/K', group: 'fundamental', exact: true, source: 'CODATA 2022', aliases: ['Boltzmann constant', '玻尔兹曼'] },
  { id: 'avogadro', name: '阿伏伽德罗常数', symbol: 'N_A', value: '6.02214076e23', unit: '1/mol', group: 'fundamental', exact: true, source: 'CODATA 2022', aliases: ['Avogadro constant', '阿伏伽德罗'] },
  { id: 'gas-constant', name: '摩尔气体常数', symbol: 'R', value: '8.314462618', unit: 'J/(mol·K)', group: 'fundamental', exact: true, source: 'CODATA 2022', aliases: ['molar gas constant', 'universal gas constant', 'ideal gas constant', '理想气体常数'] },
  { id: 'molar-volume', name: '理想气体摩尔体积', symbol: 'V_m', value: '22.41396954e-3', unit: 'm³/mol', group: 'fundamental', exact: true, source: 'CODATA 2022', aliases: ['molar volume of ideal gas', 'molar volume of ideal gas (273.15 K, 101.325 kPa)', 'molar volume', 'STP molar volume', '摩尔体积'] },
  { id: 'faraday', name: '法拉第常数', symbol: 'F', value: '96485.33212', unit: 'C/mol', group: 'fundamental', exact: true, source: 'CODATA 2022', aliases: ['Faraday constant', '法拉第'] },
  { id: 'gravitational', name: '万有引力常数', symbol: 'G', value: '6.67430e-11', unit: 'N·m²/kg²', group: 'fundamental', exact: false, uncertainty: '1.5e-15', source: 'CODATA 2022', aliases: ['gravitational constant', 'gravity constant', '引力常数'] },
  { id: 'atomic-mass', name: '原子质量常数', symbol: 'u', value: '1.66053906892e-27', unit: 'kg', group: 'fundamental', exact: false, uncertainty: '5.2e-37', source: 'CODATA 2022', aliases: ['atomic mass constant', 'dalton', '道尔顿'] },
  { id: 'vacuum-permittivity', name: '真空介电常数', symbol: 'ε₀', value: '8.8541878188e-12', unit: 'F/m', group: 'atomic', exact: false, uncertainty: '1.4e-21', source: 'CODATA 2022', aliases: ['vacuum permittivity', 'epsilon0', '介电常数'] },
  { id: 'vacuum-permeability', name: '真空磁导率', symbol: 'μ₀', value: '1.25663706127e-6', unit: 'N/A²', group: 'atomic', exact: false, uncertainty: '2.0e-16', source: 'CODATA 2022', aliases: ['vacuum permeability', 'mu0', '磁导率'] },
  { id: 'electron-mass', name: '电子质量', symbol: 'm_e', value: '9.1093837139e-31', unit: 'kg', group: 'atomic', exact: false, uncertainty: '2.8e-40', source: 'CODATA 2022', aliases: ['electron mass', '电子'] },
  { id: 'proton-mass', name: '质子质量', symbol: 'm_p', value: '1.67262192595e-27', unit: 'kg', group: 'atomic', exact: false, uncertainty: '5.2e-37', source: 'CODATA 2022', aliases: ['proton mass', '质子'] },
  { id: 'neutron-mass', name: '中子质量', symbol: 'm_n', value: '1.67492750056e-27', unit: 'kg', group: 'atomic', exact: false, uncertainty: '8.5e-37', source: 'CODATA 2022', aliases: ['neutron mass', '中子'] },
  { id: 'bohr-radius', name: '玻尔半径', symbol: 'a₀', value: '5.29177210544e-11', unit: 'm', group: 'atomic', exact: false, uncertainty: '8.2e-22', source: 'CODATA 2022', aliases: ['Bohr radius', '玻尔'] },
  { id: 'bohr-magneton', name: '玻尔磁子', symbol: 'μ_B', value: '9.2740100657e-24', unit: 'J/T', group: 'atomic', exact: false, uncertainty: '2.9e-33', source: 'CODATA 2022', aliases: ['Bohr magneton', '玻尔磁子'] },
  { id: 'electronvolt', name: '电子伏特', symbol: 'eV', value: '1.602176634e-19', unit: 'J', group: 'atomic', exact: true, source: 'CODATA 2022', aliases: ['electronvolt', 'electron volt', '电子伏'] },
  { id: 'rydberg', name: '里德伯常量', symbol: 'R∞', value: '10973731.568157', unit: '1/m', group: 'atomic', exact: false, uncertainty: '1.2e-5', source: 'CODATA 2022', aliases: ['Rydberg constant', '里德伯'] },
  { id: 'stefan-boltzmann', name: '斯特藩–玻尔兹曼常数', symbol: 'σ', value: '5.670374419e-8', unit: 'W/(m²·K⁴)', group: 'atomic', exact: true, source: 'CODATA 2022', aliases: ['Stefan-Boltzmann constant', 'Stefan Boltzmann', '斯特藩'] },
  { id: 'fine-structure', name: '精细结构常数', symbol: 'α', value: '7.2973525643e-3', unit: '无量纲', group: 'atomic', exact: false, uncertainty: '1.1e-12', source: 'CODATA 2022', aliases: ['fine-structure constant', 'fine structure constant', 'dimensionless', '精细结构'] },
  { id: 'hartree-energy', name: '哈特里能量', symbol: 'E_h', value: '4.3597447222060e-18', unit: 'J', group: 'atomic', exact: false, uncertainty: '4.8e-30', source: 'CODATA 2022', aliases: ['Hartree energy', 'hartree', '哈特里'] },
  { id: 'compton-wavelength', name: '康普顿波长', symbol: 'λ_C', value: '2.42631023538e-12', unit: 'm', group: 'atomic', exact: false, uncertainty: '7.6e-22', source: 'CODATA 2022', aliases: ['Compton wavelength', '康普顿'] },
  { id: 'classical-electron-radius', name: '经典电子半径', symbol: 'r_e', value: '2.8179403205e-15', unit: 'm', group: 'atomic', exact: false, uncertainty: '1.3e-24', source: 'CODATA 2022', aliases: ['classical electron radius', 'electron radius', '经典电子'] },
  { id: 'nuclear-magneton', name: '核磁子', symbol: 'μ_N', value: '5.0507837393e-27', unit: 'J/T', group: 'atomic', exact: false, uncertainty: '1.6e-36', source: 'CODATA 2022', aliases: ['nuclear magneton', '核磁子'] },
  { id: 'conductance-quantum', name: '电导量子', symbol: 'G₀', value: '7.748091729e-5', unit: 'S', group: 'atomic', exact: true, source: 'CODATA 2022', aliases: ['conductance quantum', 'quantum of conductance', '电导'] },
  { id: 'von-klitzing', name: '冯·克利青常数', symbol: 'R_K', value: '25812.80745', unit: 'Ω', group: 'atomic', exact: true, source: 'CODATA 2022', aliases: ['von Klitzing constant', 'von Klitzing', '冯·克利青'] },
  { id: 'magnetic-flux-quantum', name: '磁通量子', symbol: 'Φ₀', value: '2.067833848e-15', unit: 'Wb', group: 'atomic', exact: true, source: 'CODATA 2022', aliases: ['magnetic flux quantum', 'flux quantum', '磁通量子'] },
  { id: 'josephson', name: '约瑟夫森常数', symbol: 'K_J', value: '4.835978484e14', unit: 'Hz/V', group: 'atomic', exact: true, source: 'CODATA 2022', aliases: ['Josephson constant', '约瑟夫森'] },
  { id: 'electron-charge-to-mass', name: '电子荷质比', symbol: 'e/m_e', value: '-1.75882000838e11', unit: 'C/kg', group: 'atomic', exact: false, uncertainty: '5.5', source: 'CODATA 2022', aliases: ['electron charge to mass quotient', 'charge-to-mass ratio', 'electron charge-to-mass ratio', '荷质比'] },
  { id: 'thomson-cross-section', name: '汤姆孙截面', symbol: 'σ_e', value: '6.6524587051e-29', unit: 'm²', group: 'atomic', exact: false, uncertainty: '6.2e-38', source: 'CODATA 2022', aliases: ['Thomson cross section', 'Thomson scattering cross section', '汤姆逊截面', '汤姆孙'] },
  { id: 'astronomical-unit', name: '天文单位', symbol: 'au', value: '149597870700', unit: 'm', group: 'astronomy', exact: true, source: 'IAU 2012', aliases: ['astronomical unit', '天文单位', 'AU'] },
  { id: 'light-year', name: '光年', symbol: 'ly', value: '9.4607304725808e15', unit: 'm', group: 'astronomy', exact: true, source: 'IAU 2012', aliases: ['light year', 'light-year', '光年'] },
  { id: 'standard-gravity', name: '标准重力加速度', symbol: 'g₀', value: '9.80665', unit: 'm/s²', group: 'astronomy', exact: true, source: 'CODATA 2022', aliases: ['standard gravity', 'standard acceleration of gravity', '重力加速度'] },
  { id: 'standard-atmosphere', name: '标准大气压', symbol: 'atm', value: '101325', unit: 'Pa', group: 'astronomy', exact: true, source: 'CODATA 2022', aliases: ['standard atmosphere', 'atmosphere', '大气压'] }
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
