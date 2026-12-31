/**
 * Normalize systems written with LaTeX aligned/array/cases environments into
 * the cases form understood by the solver. Only rows containing a relation
 * are treated as equations; matrices and other alignment layouts are left
 * untouched.
 */

export interface EquationSystemEnvironment {
  type: 'aligned' | 'array' | 'cases';
  rows: string[];
}

const RELATION_RE = /(?:^|[^\\])(?:=|<|>)|\\le(?:q)?\b|\\ge(?:q)?\b|\\ne(?:q)?\b|\\lt\b|\\gt\b|\\approx\b|[≤≥≠]/;

export function hasMathRelation(value: string): boolean {
  return RELATION_RE.test(value);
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

/** Remove alignment markers, empty groups and unfilled editor placeholders. */
export function cleanEquationSystemRow(row: string): string {
  let value = row.replace(/\\displaystyle\b/g, '').replace(/&/g, ' ').trim();
  value = value.replace(/\\placeholder(?:\{\})?/g, ' ');
  value = value.replace(/^(?:\{\s*\})+\s*/, '').replace(/\s*(?:\{\s*\})+\s*$/, '');
  return value.replace(/\s*([=<>])\s*/g, '$1').replace(/\s+/g, ' ').trim();
}

export function extractEquationSystemEnvironment(value: string): EquationSystemEnvironment | null {
  const match = /^\\begin\{(aligned|array|cases)\}/.exec(value.trim());
  if (!match) return null;
  const trimmed = value.trim();
  const endToken = '\\end{' + match[1] + '}';
  if (!trimmed.endsWith(endToken)) return null;
  let body = trimmed.slice(match[0].length, trimmed.length - endToken.length).trim();
  if (match[1] === 'array') {
    const spec = /^\{[^{}]*\}/.exec(body);
    if (spec) body = body.slice(spec[0].length).trim();
  }
  const rows = splitRows(body).map(cleanEquationSystemRow).filter(Boolean);
  return rows.length ? { type: match[1] as EquationSystemEnvironment['type'], rows } : null;
}

export function toCasesSystem(rows: readonly string[]): string {
  return '\\begin{cases}' + rows.join(' \\\\ ') + '\\end{cases}';
}

/**
 * Convert a whole aligned/array/cases expression when its rows are equations.
 * `dropNonRelationRows` is for OCR: a title or garbage row may be dropped once
 * at least two equation rows are present. For user input it is false so no
 * condition is silently removed.
 */
export function normalizeEquationSystemLatex(value: string, options: { dropNonRelationRows?: boolean } = {}): string {
  const environment = extractEquationSystemEnvironment(value);
  if (!environment || environment.rows.length < 2) return value;
  const relationRows = environment.rows.filter(hasMathRelation);
  if (options.dropNonRelationRows) {
    if (relationRows.length < 2) return value;
    return toCasesSystem(relationRows);
  }
  if (relationRows.length !== environment.rows.length) return value;
  return toCasesSystem(environment.rows);
}
