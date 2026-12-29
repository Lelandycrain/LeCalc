export type PercentMode = 'calculator' | 'absolute';

const ABS_PERCENT = '\\times\\frac{1}{100}';

export function stripSizeCommands(latex: string): string {
  return latex
    .replace(/\\left(?![a-zA-Z])/g, '')
    .replace(/\\right(?![a-zA-Z])/g, '')
    .replace(/\\displaystyle/g, '')
    .replace(/\\,|\\;|\\!|\\quad|\\qquad/g, ' ');
}

function findMatching(s: string, openIndex: number, open: string, close: string): number {
  let depth = 0;
  for (let i = openIndex; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return s.length - 1;
}

function hasPercent(s: string): boolean {
  return /\\%|%/.test(s);
}

function absolutePercents(s: string): string {
  return s.replace(/\\%/g, ABS_PERCENT).replace(/%/g, ABS_PERCENT);
}

function coefficientOfPercentTerm(term: string): string {
  return term.replace(/\\%/g, '').replace(/%/g, '');
}

function rewriteGroup(input: string, mode: PercentMode): string {
  const latex = stripSizeCommands(input);
  if (mode === 'absolute') return absolutePercents(latex);

  type Term = { op: '' | '+' | '-'; text: string };
  const terms: Term[] = [];
  let buffer = '';
  let op: '' | '+' | '-' = '';
  let i = 0;

  while (i < latex.length) {
    const ch = latex[i];
    if (ch === '\\') {
      const m = /^\\[a-zA-Z]+|^\\./.exec(latex.slice(i));
      const command = m ? m[0] : ch;
      buffer += command;
      i += command.length;
      continue;
    }
    if (ch === '{') {
      const end = findMatching(latex, i, '{', '}');
      buffer += '{' + rewriteGroup(latex.slice(i + 1, end), mode) + '}';
      i = end + 1;
      continue;
    }
    if (ch === '(') {
      const end = findMatching(latex, i, '(', ')');
      buffer += '(' + rewriteGroup(latex.slice(i + 1, end), mode) + ')';
      i = end + 1;
      continue;
    }
    if ((ch === '+' || ch === '-') && buffer.trim() !== '') {
      terms.push({ op, text: buffer });
      op = ch;
      buffer = '';
      i++;
      continue;
    }
    buffer += ch;
    i++;
  }
  if (buffer.trim() !== '' || terms.length === 0) terms.push({ op, text: buffer });
  if (terms.length === 0) return latex;

  let acc = '';
  terms.forEach((term, index) => {
    if (index === 0) {
      acc = hasPercent(term.text) ? absolutePercents(term.text) : term.text;
      return;
    }
    if (hasPercent(term.text)) {
      const coeff = coefficientOfPercentTerm(term.text);
      acc = '(' + acc + ' ' + term.op + ' (' + coeff + ')\\times (' + acc + ')' + ABS_PERCENT + ')';
    } else {
      acc = '(' + acc + ' ' + term.op + ' ' + term.text + ')';
    }
  });
  return acc;
}

/**
 * Calculator mode: a percentage in a right-hand additive term is relative to
 * everything accumulated to its left, left-to-right. Absolute mode: % is /100.
 */
export function rewritePercents(latex: string, mode: PercentMode): string {
  if (!hasPercent(latex)) return stripSizeCommands(latex);
  const out = rewriteGroup(latex, mode);
  return hasPercent(out) ? absolutePercents(out) : out;
}

/**
 * Makes implicit multiplication explicit before parsing. Compute Engine gives
 * implicit multiplication higher precedence than division (6÷2(1+2)=1); the
 * calculator's documented convention is the usual left-to-right 9.
 */
export function insertExplicitMultiplication(latex: string, functionNames?: ReadonlySet<string>): string {
  let out = latex;
  const multiplication = '\\times ';
  // 2(3+4), 2\left(3+4\right), 2x, 2\pi, 2\sqrt{x}
  out = out.replace(/(\d)(\s*)(?=(?:\\left\s*)?\()/g, (_m, digit: string, space: string) => digit + multiplication + space);
  out = out.replace(/(\d)(\s*)(?=\\(?:pi|sqrt|sin|cos|tan|cot|sec|csc|ln|log|exp|frac|operatorname|left|sum|prod|int|lim)\b)/g, (_m, digit: string, space: string) => digit + multiplication + space);
  out = out.replace(/(\d)(?=[A-Za-z](?![eE][+-]?\d))/g, (_m, digit: string) => digit + multiplication);
  // (a+b)(c+d), (a+b)x, (a+b)\pi
  out = out.replace(/(\))(\s*)(?=(?:\\left\s*)?\()/g, (_m, close: string, space: string) => close + multiplication + space);
  out = out.replace(/(\))(\s*)(?=\\(?:pi|sqrt|sin|cos|tan|cot|sec|csc|ln|log|exp|frac|operatorname|left|sum|prod|int|lim)\b)/g, (_m, close: string, space: string) => close + multiplication + space);
  out = out.replace(/(\))(?=[A-Za-z](?![A-Za-z]))/g, (_m, close: string) => close + multiplication);
  // x(y+1) is multiplication, not a function call. \sin(x) is protected by the lookbehind.
  out = out.replace(/(?<![A-Za-z\\])([A-Za-z])(?=\s*(?:\\left\s*)?\()/g, (_m, name: string) => functionNames?.has(name) ? name : name + multiplication);
  return out;
}

export function prepareLatexForParsing(latex: string, mode: PercentMode, functionNames?: ReadonlySet<string>): string {
  return insertExplicitMultiplication(rewritePercents(latex, mode), functionNames);
}
