import { describe, expect, it } from 'vitest';
import { SCIENTIFIC_CONSTANTS, constantValueLatex, searchScientificConstants } from './scientificConstants';

describe('scientific constants library', () => {
  it('contains unique ids/symbols and finite SI values', () => {
    const ids = SCIENTIFIC_CONSTANTS.map(constant => constant.id);
    const symbols = SCIENTIFIC_CONSTANTS.map(constant => constant.symbol);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(symbols).size).toBe(symbols.length);
    for (const constant of SCIENTIFIC_CONSTANTS) expect(Number.isFinite(Number(constant.value)), constant.id).toBe(true);
    expect(SCIENTIFIC_CONSTANTS).toHaveLength(36);
    expect(SCIENTIFIC_CONSTANTS.filter(constant => constant.group === 'fundamental')).toHaveLength(11);
    expect(SCIENTIFIC_CONSTANTS.filter(constant => constant.group === 'atomic')).toHaveLength(21);
    expect(SCIENTIFIC_CONSTANTS.filter(constant => constant.group === 'astronomy')).toHaveLength(4);
  });

  it('uses the CODATA 2022 adjusted values', () => {
    const byId = new Map(SCIENTIFIC_CONSTANTS.map(constant => [constant.id, constant]));
    expect(byId.get('atomic-mass')?.value).toBe('1.66053906892e-27');
    expect(byId.get('vacuum-permittivity')?.value).toBe('8.8541878188e-12');
    expect(byId.get('vacuum-permeability')?.value).toBe('1.25663706127e-6');
    expect(byId.get('electron-mass')?.value).toBe('9.1093837139e-31');
    expect(byId.get('proton-mass')?.value).toBe('1.67262192595e-27');
    expect(byId.get('neutron-mass')?.value).toBe('1.67492750056e-27');
    expect(byId.get('bohr-radius')?.value).toBe('5.29177210544e-11');
    expect(byId.get('bohr-magneton')?.value).toBe('9.2740100657e-24');
    expect(byId.get('rydberg')?.value).toBe('10973731.568157');
    expect(byId.get('molar-volume')?.value).toBe('22.41396954e-3');
    expect(byId.get('fine-structure')?.value).toBe('7.2973525643e-3');
    expect(byId.get('hartree-energy')?.value).toBe('4.3597447222060e-18');
    expect(byId.get('compton-wavelength')?.value).toBe('2.42631023538e-12');
    expect(byId.get('classical-electron-radius')?.value).toBe('2.8179403205e-15');
    expect(byId.get('nuclear-magneton')?.value).toBe('5.0507837393e-27');
    expect(byId.get('conductance-quantum')?.value).toBe('7.748091729e-5');
    expect(byId.get('von-klitzing')?.value).toBe('25812.80745');
    expect(byId.get('magnetic-flux-quantum')?.value).toBe('2.067833848e-15');
    expect(byId.get('josephson')?.value).toBe('4.835978484e14');
    expect(byId.get('electron-charge-to-mass')?.value).toBe('-1.75882000838e11');
    expect(byId.get('thomson-cross-section')?.value).toBe('6.6524587051e-29');
  });

  it('records CODATA precision flags, uncertainties and sources', () => {
    const byId = new Map(SCIENTIFIC_CONSTANTS.map(constant => [constant.id, constant]));
    expect(byId.get('speed-of-light')?.exact).toBe(true);
    expect(byId.get('gravitational')?.exact).toBe(false);
    expect(byId.get('gravitational')?.uncertainty).toBe('1.5e-15');
    expect(byId.get('fine-structure')?.uncertainty).toBe('1.1e-12');
    expect(byId.get('astronomical-unit')?.source).toBe('IAU 2012');
    expect(byId.get('planck')?.source).toBe('CODATA 2022');
    for (const constant of SCIENTIFIC_CONSTANTS) {
      expect(constant.source).toBeTruthy();
      if (constant.exact) expect(constant.uncertainty).toBeUndefined();
      else expect(Number.isFinite(Number(constant.uncertainty))).toBe(true);
    }
  });

  it('searches names, symbols, aliases and units in both languages', () => {
    expect(searchScientificConstants('光速').map(constant => constant.id)).toEqual(['speed-of-light']);
    expect(searchScientificConstants('speed of light').map(constant => constant.id)).toEqual(['speed-of-light']);
    expect(searchScientificConstants('J/T').map(constant => constant.id)).toEqual(['bohr-magneton', 'nuclear-magneton']);
    expect(searchScientificConstants('k_B').map(constant => constant.id)).toEqual(['boltzmann']);
    expect(searchScientificConstants('普朗克', 'fundamental').map(constant => constant.id)).toEqual(['planck', 'reduced-planck']);
    expect(searchScientificConstants('planck', 'astronomy')).toEqual([]);
    expect(searchScientificConstants('精细结构').map(constant => constant.id)).toEqual(['fine-structure']);
    expect(searchScientificConstants('hartree').map(constant => constant.id)).toEqual(['hartree-energy']);
    expect(searchScientificConstants('康普顿').map(constant => constant.id)).toEqual(['compton-wavelength']);
    expect(searchScientificConstants('dimensionless').map(constant => constant.id)).toEqual(['fine-structure']);
    expect(searchScientificConstants('摩尔体积', 'fundamental').map(constant => constant.id)).toEqual(['molar-volume']);
    expect(searchScientificConstants('摩尔体积', 'atomic')).toEqual([]);
    expect(searchScientificConstants('conductance quantum').map(constant => constant.id)).toEqual(['conductance-quantum']);
    expect(searchScientificConstants('电荷', 'atomic')).toEqual([]);
  });

  it('turns scientific values into parser-friendly LaTeX', () => {
    expect(constantValueLatex('299792458')).toBe('299792458');
    expect(constantValueLatex('6.62607015e-34')).toBe('6.62607015\\times10^{-34}');
    expect(constantValueLatex('6.02214076e23')).toBe('6.02214076\\times10^{23}');
    expect(constantValueLatex('4.835978484e14')).toBe('4.835978484\\times10^{14}');
    expect(constantValueLatex('-1.75882000838e11')).toBe('-1.75882000838\\times10^{11}');
    expect(constantValueLatex('22.41396954e-3')).toBe('22.41396954\\times10^{-3}');
  });
});
