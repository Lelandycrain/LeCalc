export type NumberNotation = 'auto' | 'scientific' | 'engineering';

export interface NumberFormat {
  plain: string;
  latex: string;
  negative: boolean;
  exponent: number;
}

const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '+': ''
};

export function toSuperscript(value: number | string): string {
  return String(value).split('').map(ch => SUPERSCRIPT[ch] ?? ch).join('');
}

export function trimDecimal(value: string): string {
  if (!value.includes('.')) return value;
  const trimmed = value.replace(/0+$/, '').replace(/\.$/, '');
  return trimmed === '' || trimmed === '-' ? '0' : trimmed;
}

function formatAbs(value: number, digits: number, notation: NumberNotation = 'auto'): NumberFormat {
  if (!Number.isFinite(value)) return { plain: String(value), latex: String(value), negative: value < 0, exponent: 0 };
  if (value === 0) return { plain: '0', latex: '0', negative: false, exponent: 0 };
  if (notation === 'engineering') {
    let exponent = Math.floor(Math.log10(value) / 3) * 3;
    let rounded = (value / 10 ** exponent).toPrecision(digits);
    if (Number(rounded) >= 1000) {
      exponent += 3;
      rounded = (value / 10 ** exponent).toPrecision(digits);
    }
    if (Number(rounded) < 1) {
      exponent -= 3;
      rounded = (value / 10 ** exponent).toPrecision(digits);
    }
    const mantissa = trimDecimal(rounded);
    if (exponent === 0) return { plain: mantissa, latex: mantissa, negative: false, exponent: 0 };
    return { plain: mantissa + '×10^' + exponent, latex: mantissa + ' \\times 10^{' + exponent + '}', negative: false, exponent };
  }
  if (notation === 'scientific') {
    let exponent = Math.floor(Math.log10(value));
    let rounded = (value / 10 ** exponent).toPrecision(digits);
    if (Number(rounded) >= 10) {
      exponent += 1;
      rounded = (value / 10 ** exponent).toPrecision(digits);
    }
    if (Number(rounded) < 1) {
      exponent -= 1;
      rounded = (value / 10 ** exponent).toPrecision(digits);
    }
    const mantissa = trimDecimal(rounded);
    return { plain: mantissa + '×10^' + exponent, latex: mantissa + ' \\times 10^{' + exponent + '}', negative: false, exponent };
  }
  let exponent = Math.floor(Math.log10(value));
  const scientific = exponent >= 12 || exponent <= -10;
  if (scientific) {
    let mantissa = (value / 10 ** exponent).toPrecision(digits);
    if (Number(mantissa) >= 10) {
      exponent += 1;
      mantissa = (value / 10 ** exponent).toPrecision(digits);
    }
    const m = trimDecimal(mantissa);
    return {
      plain: m + '×10^' + exponent,
      latex: m + ' \\times 10^{' + exponent + '}',
      negative: false,
      exponent
    };
  }
  let decimals = Math.max(0, digits - 1 - exponent);
  let plain = value.toFixed(decimals);
  plain = trimDecimal(plain);
  if (Number(plain) >= 1e12) {
    exponent = Math.floor(Math.log10(Number(plain)));
    const m = trimDecimal((Number(plain) / 10 ** exponent).toPrecision(digits));
    return {
      plain: m + '×10^' + exponent,
      latex: m + ' \\times 10^{' + exponent + '}',
      negative: false,
      exponent
    };
  }
  return { plain, latex: plain, negative: false, exponent };
}

/** Formats a finite real number for display and copying. */
export function formatNumber(value: number, digits = 12, notation: NumberNotation = 'auto'): NumberFormat {
  if (Number.isNaN(value)) return { plain: 'NaN', latex: '\\mathrm{NaN}', negative: false, exponent: 0 };
  if (!Number.isFinite(value)) {
    return {
      plain: value < 0 ? '-∞' : '∞',
      latex: value < 0 ? '-\\infty' : '\\infty',
      negative: value < 0,
      exponent: 0
    };
  }
  const negative = value < 0;
  const f = formatAbs(Math.abs(value), digits, notation);
  return {
    plain: (negative ? '-' : '') + f.plain,
    latex: (negative ? '-' : '') + f.latex,
    negative,
    exponent: f.exponent
  };
}

export interface ComplexParts {
  re: number;
  im: number;
}

/** Formats a+bi without redundant zero/one coefficients. */
export function formatComplex(parts: ComplexParts, digits = 12, notation: NumberNotation = 'auto'): { plain: string; latex: string } {
  const { re, im } = parts;
  const eps = 1e-14;
  const zeroRe = Math.abs(re) < eps;
  const zeroIm = Math.abs(im) < eps;
  if (zeroRe && zeroIm) return { plain: '0', latex: '0' };
  if (zeroIm) {
    const r = formatNumber(re, digits, notation);
    return { plain: r.plain, latex: r.latex };
  }
  const imagAbs = formatAbs(Math.abs(im), digits, notation);
  const coeff = trimDecimal((Math.abs(im) / 10 ** imagAbs.exponent).toPrecision(digits));
  let imagPlain: string;
  let imagLatex: string;
  if (Math.abs(imagAbs.exponent) === 0 && coeff === '1' && !imagAbs.plain.includes('×10^')) {
    imagPlain = 'i';
    imagLatex = 'i';
  } else {
    const scaledPlain = imagAbs.plain === '1' ? '' : imagAbs.plain;
    const scaledLatex = imagAbs.latex === '1' ? '' : imagAbs.latex;
    imagPlain = scaledPlain + 'i';
    imagLatex = scaledLatex + 'i';
  }
  if (zeroRe) {
    const sign = im < 0 ? '-' : '';
    return { plain: sign + imagPlain, latex: sign + imagLatex };
  }
  const real = formatNumber(re, digits, notation);
  const sign = im < 0 ? ' − ' : ' + ';
  const latexSign = im < 0 ? ' - ' : ' + ';
  return {
    plain: real.plain + sign + imagPlain,
    latex: real.latex + latexSign + imagLatex
  };
}

/** Adds thousands separators for the screen only; copy formats use the ungrouped value. */
export function groupForDisplay(value: string): string {
  return value.replace(/^(-?)(\d+)(\.\d+)?(×10\^.*)?$/, (_m, sign, int: string, frac = '', exp = '') => {
    const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + grouped + frac + exp;
  });
}

export function displayExponent(value: string): string {
  return value.replace(/×10\^([+-]?\d+)/g, (_m, e: string) => '×10' + toSuperscript(e));
}

export function approxToLatex(value: string): string {
  return value.replace(/×10\^([+-]?\d+)/g, (_m, e: string) => ' \\times 10^{' + e + '}');
}
