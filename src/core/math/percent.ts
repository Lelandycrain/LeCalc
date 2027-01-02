export type PercentMode = 'calculator' | 'absolute';

const ABS_PERCENT = '\\times\\frac{1}{100}';

/**
 * OCR and math keyboards spell the differential in several ways: d, \mathrm d,
 * \operatorname{d}, \operatorname*{d}, \textnormal{d}, {\rm d}, or styled d.
 * Normalize only a styled single d followed by a variable, so an ordinary
 * styled variable is left alone. This keeps integrals parseable and also lets
 * the early-differential reordering see the same d token.
 */
function normalizeStyledDifferential(latex: string): string {
  const followedByVariable = String.raw`(?=\s*(?:\\[,;!]\s*)*[A-Za-z])`;
  return latex
    .replace(new RegExp(String.raw`\\(?:mathrm|mathbf|mathit|mathsf|mathtt|mathcal|operatorname|text|textnormal|mbox)\s*\*?\s*\{\s*d\s*\}` + followedByVariable, 'g'), 'd')
    .replace(new RegExp(String.raw`\\operatorname\s*\*?\s+d` + followedByVariable, 'g'), 'd')
    .replace(/\\mathrm\s+d(?=\s*(?:\\[,;!]\s*)*[A-Za-z])/g, 'd')
    .replace(/\{\s*\\rm\s+d\s*\}(?=\s*(?:\\[,;!]\s*)*[A-Za-z])/g, 'd');
}

export function stripSizeCommands(latex: string): string {
  return normalizeStyledDifferential(latex)
    .replace(/\\(?:left|right)\s*\./g, '')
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
const FUNCTION_SCRIPT = /\\(?:sin|cos|tan|cot|sec|csc|sinh|cosh|tanh|coth|sech|csch|asin|acos|atan|acot|asec|acsc|arcsin|arccos|arctan|arccot|arcsec|arccsc|ln|log|exp|min|max|gcd|lcm|det|dim|arg|deg|ker|int|sum|prod|lim|mod|operatorname\{[^{}]*\})\s*$/;

/**
 * True when a digit ending an unbraced script (\log_2(8), \sin^2(x)) belongs
 * to a function/operator. The following parenthesis or symbol is that
 * function's argument, not a factor, so multiplying it would turn
 * \log_2(8) into \log_2\times (8) and make the parser reject \times.
 */
function digitBelongsToFunctionScript(before: string): boolean {
  // before is the text immediately preceding the digit; the digit itself ends an unbraced script.
  let head = before.replace(/[\^_]\s*$/, '');
  if (head === before) return false;
  // Peel any earlier scripts too: \log_2^2(8) still belongs to \log.
  for (let guard = 0; guard < 8; guard++) {
    const stripped = head.replace(/[\^_]\s*(?:\d|[A-Za-z]|\{[^{}]*\})\s*$/, '');
    if (stripped === head) break;
    head = stripped;
  }
  return FUNCTION_SCRIPT.test(head.replace(/\s+$/, ''));
}

export function insertExplicitMultiplication(latex: string, functionNames?: ReadonlySet<string>): string {
  let out = latex;
  const multiplication = '\\times ';
  const keepFunctionArgument = (whole: string, offset: number) => digitBelongsToFunctionScript(whole.slice(0, offset));
  // 2(3+4), 2\left(3+4\right), 2x, 2\pi, 2\sqrt{x}
  out = out.replace(/(\d)(\s*)(?=(?:\\left\s*)?\()/g, (match, digit: string, space: string, offset: number, whole: string) => keepFunctionArgument(whole, offset) ? match : digit + multiplication + space);
  out = out.replace(/(\d)(\s*)(?=\\(?:pi|sqrt|sin|cos|tan|cot|sec|csc|ln|log|exp|frac|operatorname|left|sum|prod|int|lim)\b)/g, (match, digit: string, space: string, offset: number, whole: string) => keepFunctionArgument(whole, offset) ? match : digit + multiplication + space);
  out = out.replace(/(\d)(?=[A-Za-z](?![eE][+-]?\d))/g, (match, digit: string, offset: number, whole: string) => keepFunctionArgument(whole, offset) ? match : digit + multiplication);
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
