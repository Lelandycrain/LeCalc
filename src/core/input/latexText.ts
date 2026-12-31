import { normalizeEquationSystemLatex } from '../math/equationSystems';

/** Pick one formula from pasted LaTeX or Markdown. */
export function extractFormulaText(input: string): string | null {
  const text = input.trim();
  if (!text) return null;
  const patterns = [
    /\$\$([\s\S]+?)\$\$/,
    /\\\[([\s\S]+?)\\\]/,
    /\\\(([\s\S]+?)\\\)/,
    /\$([^$\n]+?)\$/
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match && match[1].trim()) return match[1].trim();
  }
  return text;
}

function closingBrace(value: string, open: number): number {
  let depth = 0;
  for (let i = open; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\\') { i++; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Strip braces that wrap the whole expression, such as "{x+1}". */
function stripOuterBraces(value: string): string {
  let next = value.trim();
  while (next.startsWith('{')) {
    const end = closingBrace(next, 0);
    if (end !== next.length - 1) break;
    next = next.slice(1, -1).trim();
  }
  return next;
}

function splitRows(value: string): string[] {
  const rows: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\\') {
      if (value[i + 1] === '\\' && depth === 0) {
        rows.push(value.slice(start, i));
        i++;
        start = i + 1;
        continue;
      }
      i++;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') depth = Math.max(0, depth - 1);
  }
  rows.push(value.slice(start));
  return rows;
}

/**
 * A single formula sometimes comes back wrapped in an aligned/array
 * environment with empty/\hline rows, or in \boxed{...}. Unwrap only when the
 * environment has exactly one non-empty row so real matrices/systems stay
 * intact.
 */
function unwrapWholeEnvironment(value: string): string | null {
  const match = /^\\begin\{(aligned|array)\}/.exec(value);
  if (!match) return null;
  const endToken = '\\end{' + match[1] + '}';
  if (!value.endsWith(endToken)) return null;
  let body = value.slice(match[0].length, value.length - endToken.length).trim();
  if (match[1] === 'array') {
    const spec = /^\{[^{}]*\}/.exec(body);
    if (spec) body = body.slice(spec[0].length).trim();
  }
  const rows = splitRows(body)
    .map(row => row.replace(/\\hline\b/g, '').replace(/\\hspace\s*\{[^{}]*\}/g, '').trim())
    .map(stripOuterBraces)
    .filter(row => row.replace(/[\s{}]/g, '').length > 0);
  return rows.length === 1 ? rows[0] : null;
}

/**
 * OCR models sometimes wrap an entire formula in \mathrm{...}, aligned/array,
 * or \boxed{...}, and pad superscripts with spaces. Remove whole-expression
 * wrappers only; interior commands such as \sin and real matrices stay intact.
 */
export function normalizeRecognizedLatex(input: string): string {
  let value = input.trim();
  let changed = true;
  while (changed) {
    changed = false;
    const environment = unwrapWholeEnvironment(value);
    if (environment !== null) {
      value = environment;
      changed = true;
      continue;
    }
    const match = /^\\(mathrm|operatorname|text|boxed)\s*\{/.exec(value);
    if (!match) break;
    const start = value.indexOf('{', match[0].length - 1);
    const end = closingBrace(value, start);
    if (end === value.length - 1 && end > start) {
      value = value.slice(start + 1, end).trim();
      changed = true;
    }
  }
  // Multi-row aligned/array output from the OCR model: a title or garbage row
  // may sit above equations. Keep the equation rows and turn them into a
  // cases system before the solver sees them. Matrices are left alone.
  value = normalizeEquationSystemLatex(value, { dropNonRelationRows: true });
  value = value.replace(/\s+/g, ' ').replace(/\^\s*\{\s*/g, '^{').replace(/\s+\}/g, '}').replace(/\s*\^\s*/g, '^').trim();
  return value;
}

/**
 * A cheap quality proxy for the greedy MFR decoder. It cannot judge whether
 * the math is true, but it catches the common failure mode where the decoder
 * stops mid-relation or leaves an empty environment/group behind.
 */
export function recognizedLatexQuality(input: string): number {
  const value = input.trim();
  if (!value) return -1000;
  let score = 100;
  let depth = 0;
  let invalid = false;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\\') { i++; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth < 0) { invalid = true; break; }
    }
  }
  if (invalid || depth !== 0) score -= 150;
  if (/\\(?:begin|end)\{(?:aligned|array)\}/.test(value)) score -= 30;
  if (/\\boxed\b|\\hline\b|\\hspace\b/.test(value)) score -= 20;
  if (/\{\s*\}/.test(value)) score -= 30;
  if (/(?:[=+\-*/]|\\(?:le|ge|ne|approx|equiv|sim|to|rightarrow|leftarrow|pm|mp|times|div|cdot))\s*$/.test(value)) score -= 60;
  const equals = (value.match(/=/g) || []).length;
  if (equals > 2) score -= (equals - 2) * 5;
  return score;
}

export function isUncertainRecognizedLatex(input: string): boolean {
  return recognizedLatexQuality(input) < 100;
}

export function chooseBetterRecognizedLatex(first: string, second: string): string {
  const a = first.trim();
  const b = second.trim();
  if (!a) return b;
  if (!b) return a;
  const aUncertain = isUncertainRecognizedLatex(a);
  const bUncertain = isUncertainRecognizedLatex(b);
  if (aUncertain !== bUncertain) return aUncertain ? b : a;
  return recognizedLatexQuality(b) > recognizedLatexQuality(a) ? b : a;
}
