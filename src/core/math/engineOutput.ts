import type { MathJson } from './mathjson';

/**
 * Compute Engine uses internal names/latex for some symbols: \mathrm{x} becomes
 * x_upright, \mathbf{x} becomes x_bold, e is written \exponentialE and i is
 * written \imaginaryI. These names must never leak into results, history,
 * copy/share text or the solver's variable list.
 */
const STYLES = 'upright|italic|bold|sansserif|monospace|fraktur|calligraphic|doublestruck|script';
const STYLE_SYMBOL_RE = new RegExp('^([A-Za-z][A-Za-z0-9]*)_(' + STYLES + ')$');
const STYLE_PLAIN_RE = new RegExp('\\b([A-Za-z][A-Za-z0-9]*)_(' + STYLES + ')\\b', 'g');
const STYLE_LATEX_BRACED_RE = new RegExp('([A-Za-z][A-Za-z0-9]*)_\\{(' + STYLES + ')\\}', 'g');
const STYLE_LATEX_BARE_RE = new RegExp('([A-Za-z][A-Za-z0-9]*)_(' + STYLES + ')(?![A-Za-z])', 'g');

const SPECIAL_PLAIN: Record<string, string> = {
  ExponentialE: 'e',
  ImaginaryUnit: 'i',
  EulerGamma: 'γ',
  GoldenRatio: 'φ',
  CatalanConstant: 'G'
};

/** x_upright -> x, ab_bold -> ab. Plain variable names are left unchanged. */
export function normalizeEngineSymbol(name: string): string {
  const match = STYLE_SYMBOL_RE.exec(name);
  return match ? match[1] : name;
}

/** Rename styled symbols in a MathJSON tree so downstream solvers see x, not x_upright. */
export function normalizeStyledSymbols(node: MathJson): MathJson {
  if (typeof node === 'string') return normalizeEngineSymbol(node);
  if (Array.isArray(node)) {
    let changed = false;
    const next = node.map((child, index) => {
      if (index === 0) return child;
      const normalized = normalizeStyledSymbols(child as MathJson);
      if (normalized !== child) changed = true;
      return normalized;
    });
    return changed ? next as MathJson : node;
  }
  if (node && typeof node === 'object') {
    let changed = false;
    const next: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(node)) {
      const normalized = key === 'num' ? value : normalizeStyledSymbols(value as MathJson);
      if (normalized !== value) changed = true;
      next[key] = normalized;
    }
    return changed ? next as MathJson : node;
  }
  return node;
}

/** Standard LaTeX for special constants; used by every renderer and export. */
export function normalizeEngineMacros(latex: string): string {
  return latex
    .replace(/\\imaginaryI(?![A-Za-z])/g, 'i')
    .replace(/\\exponentialE(?![A-Za-z])/g, 'e')
    .replace(/\\(?:operatorname|mathrm)\{(EulerGamma|GoldenRatio)\}/g, (_match, name: string) => name === 'EulerGamma' ? '\\gamma' : '\\varphi')
    .replace(/\\(?:operatorname|mathrm)\{CatalanConstant\}/g, 'G')
    .replace(/(^|[^\\A-Za-z])EulerGamma(?![A-Za-z])/g, '$1\\gamma')
    .replace(/(^|[^\\A-Za-z])GoldenRatio(?![A-Za-z])/g, '$1\\varphi')
    .replace(/(^|[^\\A-Za-z])CatalanConstant(?![A-Za-z])/g, '$1G');
}

/** LaTeX cleanup for result text, including names saved by older versions. */
export function normalizeEngineLatex(latex: string): string {
  return normalizeEngineMacros(latex)
    .replace(STYLE_LATEX_BRACED_RE, '$1')
    .replace(STYLE_LATEX_BARE_RE, '$1');
}

/** Plain-text cleanup for results, copy/share and old history entries. */
export function normalizeEnginePlain(text: string): string {
  let out = text
    .replace(STYLE_PLAIN_RE, '$1')
    .replace(/"([A-Za-z][A-Za-z0-9]*)"/g, '$1');
  for (const [name, plain] of Object.entries(SPECIAL_PLAIN)) {
    out = out.replace(new RegExp('\\b' + name + '\\b', 'g'), plain);
  }
  return out;
}
