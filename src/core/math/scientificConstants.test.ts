import { describe, expect, it } from 'vitest';
import { SCIENTIFIC_CONSTANTS, constantValueLatex, searchScientificConstants } from './scientificConstants';

describe('scientific constants library', () => {
  it('contains unique ids/symbols and finite SI values', () => {
    const ids = SCIENTIFIC_CONSTANTS.map(constant => constant.id);
    const symbols = SCIENTIFIC_CONSTANTS.map(constant => constant.symbol);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(symbols).size).toBe(symbols.length);
    for (const constant of SCIENTIFIC_CONSTANTS) expect(Number.isFinite(Number(constant.value)), constant.id).toBe(true);
  });

  it('searches names, symbols, aliases and units in both languages', () => {
    expect(searchScientificConstants('光速').map(constant => constant.id)).toEqual(['speed-of-light']);
    expect(searchScientificConstants('speed of light').map(constant => constant.id)).toEqual(['speed-of-light']);
    expect(searchScientificConstants('J/T').map(constant => constant.id)).toEqual(['bohr-magneton']);
    expect(searchScientificConstants('k_B').map(constant => constant.id)).toEqual(['boltzmann']);
    expect(searchScientificConstants('普朗克', 'fundamental').map(constant => constant.id)).toEqual(['planck', 'reduced-planck']);
    expect(searchScientificConstants('planck', 'astronomy')).toEqual([]);
  });

  it('turns scientific values into parser-friendly LaTeX', () => {
    expect(constantValueLatex('299792458')).toBe('299792458');
    expect(constantValueLatex('6.62607015e-34')).toBe('6.62607015\\times10^{-34}');
    expect(constantValueLatex('6.02214076e23')).toBe('6.02214076\\times10^{23}');
  });
});
