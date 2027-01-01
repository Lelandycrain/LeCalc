export const TABLE_ROWS = 45;
export const TABLE_COLUMNS = 5;
export const MAX_TABLE_ROWS = 200;
export const MAX_TABLE_COLUMNS = 26;
export const TABLE_COLUMN_LABELS = ['A', 'B', 'C', 'D', 'E'] as const;

export interface TableClipboard {
  content: string;
  row: number;
  col: number;
}

export interface CellResult {
  input: string;
  display: string;
  value: number | null;
  error: string | null;
  formula: boolean;
}

export interface DataTableResult {
  cells: CellResult[][];
  errorCount: number;
  valueCount: number;
}

export function columnLabel(col: number): string {
  return col >= 0 && col < MAX_TABLE_COLUMNS ? String.fromCharCode(65 + col) : '?';
}

export function cellAddress(row: number, col: number): string {
  return columnLabel(col) + String(row + 1);
}

export function createEmptyDataTable(rows = TABLE_ROWS, cols = TABLE_COLUMNS): string[][] {
  const rowCount = Math.max(1, Math.min(MAX_TABLE_ROWS, Math.trunc(rows) || TABLE_ROWS));
  const colCount = Math.max(1, Math.min(MAX_TABLE_COLUMNS, Math.trunc(cols) || TABLE_COLUMNS));
  return Array.from({ length: rowCount }, () => Array.from({ length: colCount }, () => ''));
}

export function createSampleDataTable(): string[][] {
  const grid = createEmptyDataTable();
  grid[0][0] = '10';
  grid[1][0] = '20';
  grid[2][0] = '=A1+A2';
  grid[0][1] = '3';
  grid[1][1] = '=A1*B1';
  grid[2][1] = '=A1+$B$1';
  grid[0][2] = '=SUM(A1:B2)';
  return grid;
}

/** Fill missing rows/columns with empty strings; preserve larger tables up to the maximum. */
export function normalizeDataTable(input: unknown): string[][] {
  const sourceRows = Array.isArray(input) ? input.length : 0;
  let sourceCols = 0;
  if (Array.isArray(input)) for (const row of input) if (Array.isArray(row)) sourceCols = Math.max(sourceCols, row.length);
  const grid = createEmptyDataTable(
    Math.max(TABLE_ROWS, Math.min(MAX_TABLE_ROWS, sourceRows)),
    Math.max(TABLE_COLUMNS, Math.min(MAX_TABLE_COLUMNS, sourceCols))
  );
  if (!Array.isArray(input)) return grid;
  for (let row = 0; row < grid.length; row++) {
    const source = Array.isArray(input[row]) ? input[row] as unknown[] : [];
    for (let col = 0; col < grid[row].length; col++) {
      const value = source[col];
      if (typeof value === 'string') grid[row][col] = value;
      else if (typeof value === 'number' && Number.isFinite(value)) grid[row][col] = String(value);
    }
  }
  return grid;
}

/** Grow/shrink a table within the configured limits while preserving existing cells. */
export function resizeTable(cells: string[][], rows: number, cols: number): string[][] {
  const source = normalizeDataTable(cells);
  const rowCount = Math.max(TABLE_ROWS, Math.min(MAX_TABLE_ROWS, Math.trunc(rows) || TABLE_ROWS));
  const colCount = Math.max(TABLE_COLUMNS, Math.min(MAX_TABLE_COLUMNS, Math.trunc(cols) || TABLE_COLUMNS));
  const grid = createEmptyDataTable(rowCount, colCount);
  for (let row = 0; row < Math.min(source.length, rowCount); row++) {
    for (let col = 0; col < Math.min(source[row]?.length ?? 0, colCount); col++) grid[row][col] = source[row][col] ?? '';
  }
  return grid;
}

function formatCellValue(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Number(value.toPrecision(12));
  return Object.is(rounded, -0) ? '0' : rounded.toString();
}

interface Token {
  type: 'number' | 'ref' | 'ident' | 'op' | 'lparen' | 'rparen' | 'comma' | 'colon' | 'badref';
  text?: string;
  numeric?: number;
  col?: number;
  row?: number;
}

class FormulaError extends Error {}

function syntaxError(): FormulaError {
  return new FormulaError('公式语法错误。');
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (/\s/.test(char)) { index += 1; continue; }
    if (char === '#') {
      if (source.startsWith('#REF!', index)) { tokens.push({ type: 'badref' }); index += 5; continue; }
      throw syntaxError();
    }
    const rest = source.slice(index);
    if (char === '$' || /[A-Za-z]/.test(char)) {
      const refMatch = /^\$?[A-Za-z]\$?\d+/.exec(rest);
      if (refMatch) {
        const raw = refMatch[0];
        const letter = /[A-Za-z]/.exec(raw)?.[0]?.toUpperCase() ?? '';
        const col = letter.charCodeAt(0) - 65;
        const digits = raw.replace(/^\$?[A-Za-z]\$?/, '');
        const row = Number(digits);
        if (col >= 0 && col < MAX_TABLE_COLUMNS && row >= 1 && row <= MAX_TABLE_ROWS) tokens.push({ type: 'ref', col, row: row - 1, text: raw });
        else tokens.push({ type: 'badref', text: raw });
        index += raw.length;
        continue;
      }
    }
    if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(source[index + 1] ?? ''))) {
      const numberMatch = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest);
      if (!numberMatch) throw syntaxError();
      tokens.push({ type: 'number', numeric: Number(numberMatch[0]) });
      index += numberMatch[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(char)) {
      const identMatch = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest);
      if (!identMatch) throw syntaxError();
      tokens.push({ type: 'ident', text: identMatch[0].toUpperCase() });
      index += identMatch[0].length;
      continue;
    }
    if (char === '+' || char === '-' || char === '*' || char === '/' || char === '^') { tokens.push({ type: 'op', text: char }); index += 1; continue; }
    if (char === '(') { tokens.push({ type: 'lparen' }); index += 1; continue; }
    if (char === ')') { tokens.push({ type: 'rparen' }); index += 1; continue; }
    if (char === ',') { tokens.push({ type: 'comma' }); index += 1; continue; }
    if (char === ':') { tokens.push({ type: 'colon' }); index += 1; continue; }
    throw syntaxError();
  }
  return tokens;
}

type Node =
  | { kind: 'number'; value: number }
  | { kind: 'ref'; row: number; col: number }
  | { kind: 'unary'; op: '+' | '-'; value: Node }
  | { kind: 'binary'; op: string; left: Node; right: Node }
  | { kind: 'call'; name: string; args: CallArg[] };

type CallArg =
  | { kind: 'scalar'; value: Node }
  | { kind: 'range'; startRow: number; startCol: number; endRow: number; endCol: number };

class Parser {
  private position = 0;
  private readonly tokens: Token[];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parse(): Node {
    const node = this.parseExpression();
    if (this.position < this.tokens.length) throw syntaxError();
    return node;
  }

  private peek(offset = 0): Token | undefined {
    return this.tokens[this.position + offset];
  }

  private next(): Token {
    const token = this.tokens[this.position];
    if (!token) throw syntaxError();
    this.position += 1;
    return token;
  }

  private parseExpression(): Node {
    let left = this.parseTerm();
    while (true) {
      const token = this.peek();
      if (token?.type === 'op' && (token.text === '+' || token.text === '-')) {
        this.next();
        left = { kind: 'binary', op: token.text, left, right: this.parseTerm() };
      } else {
        break;
      }
    }
    return left;
  }

  private parseTerm(): Node {
    let left = this.parseUnary();
    while (true) {
      const token = this.peek();
      if (token?.type === 'op' && (token.text === '*' || token.text === '/')) {
        this.next();
        left = { kind: 'binary', op: token.text, left, right: this.parseUnary() };
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): Node {
    const token = this.peek();
    if (token?.type === 'op' && (token.text === '+' || token.text === '-')) {
      this.next();
      return { kind: 'unary', op: token.text, value: this.parseUnary() };
    }
    return this.parsePower();
  }

  private parsePower(): Node {
    const base = this.parsePrimary();
    const token = this.peek();
    if (token?.type === 'op' && token.text === '^') {
      this.next();
      return { kind: 'binary', op: '^', left: base, right: this.parseUnary() };
    }
    return base;
  }

  private parsePrimary(): Node {
    const token = this.next();
    if (token.type === 'number') return { kind: 'number', value: token.numeric ?? 0 };
    if (token.type === 'ref') return { kind: 'ref', row: token.row ?? 0, col: token.col ?? 0 };
    if (token.type === 'badref') throw new FormulaError('引用了无效的单元格。');
    if (token.type === 'ident') {
      const name = token.text ?? '';
      if (name === 'PI') return { kind: 'number', value: Math.PI };
      if (name === 'E') return { kind: 'number', value: Math.E };
      if (this.peek()?.type !== 'lparen') throw new FormulaError('未知的名称。');
      this.next();
      const args: CallArg[] = [];
      if (this.peek()?.type === 'rparen') {
        this.next();
        return { kind: 'call', name, args };
      }
      while (true) {
        if (this.peek()?.type === 'ref' && this.peek(1)?.type === 'colon') {
          const start = this.next();
          this.next();
          const end = this.next();
          if (end.type !== 'ref') throw syntaxError();
          args.push({ kind: 'range', startRow: start.row ?? 0, startCol: start.col ?? 0, endRow: end.row ?? 0, endCol: end.col ?? 0 });
        } else {
          args.push({ kind: 'scalar', value: this.parseExpression() });
        }
        const separator = this.next();
        if (separator.type === 'comma') continue;
        if (separator.type === 'rparen') break;
        throw syntaxError();
      }
      return { kind: 'call', name, args };
    }
    if (token.type === 'lparen') {
      const node = this.parseExpression();
      const closing = this.next();
      if (closing.type !== 'rparen') throw syntaxError();
      return node;
    }
    throw syntaxError();
  }
}

function parseFormula(source: string): Node {
  const body = source.slice(1).trim();
  if (!body) throw new FormulaError('公式不能为空。');
  const tokens = tokenize(body);
  if (tokens.length === 0) throw new FormulaError('公式不能为空。');
  return new Parser(tokens).parse();
}

interface Evaluation {
  value: number | null;
  error: string | null;
}

interface EvalEnv {
  cell(row: number, col: number): Evaluation;
  range(startRow: number, startCol: number, endRow: number, endCol: number): { values: number[]; error: string | null };
}

function finite(value: number): Evaluation {
  return Number.isFinite(value) ? { value, error: null } : { value: null, error: '结果不是有限数字。' };
}

const AGGREGATE_FUNCTIONS = ['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'PRODUCT', 'MEDIAN'];

function evaluateNode(node: Node, env: EvalEnv): Evaluation {
  if (node.kind === 'number') return { value: node.value, error: null };
  if (node.kind === 'ref') return env.cell(node.row, node.col);
  if (node.kind === 'unary') {
    const operand = evaluateNode(node.value, env);
    if (operand.error) return operand;
    return finite(node.op === '-' ? -(operand.value ?? 0) : operand.value ?? 0);
  }
  if (node.kind === 'binary') {
    const left = evaluateNode(node.left, env);
    if (left.error) return left;
    const right = evaluateNode(node.right, env);
    if (right.error) return right;
    const a = left.value ?? 0;
    const b = right.value ?? 0;
    if (node.op === '+') return finite(a + b);
    if (node.op === '-') return finite(a - b);
    if (node.op === '*') return finite(a * b);
    if (node.op === '/') return b === 0 ? { value: null, error: '不能除以零。' } : finite(a / b);
    return finite(Math.pow(a, b));
  }
  const name = node.name;
  if (AGGREGATE_FUNCTIONS.includes(name)) {
    const values: number[] = [];
    for (const arg of node.args) {
      if (arg.kind === 'range') {
        const part = env.range(arg.startRow, arg.startCol, arg.endRow, arg.endCol);
        if (part.error) return { value: null, error: part.error };
        values.push(...part.values);
      } else {
        const evaluated = evaluateNode(arg.value, env);
        if (evaluated.error) return evaluated;
        values.push(evaluated.value ?? 0);
      }
    }
    // SUM, COUNT and PRODUCT have identity values on empty ranges; the other aggregates need a number.
    if (name === 'COUNT') return finite(values.length);
    if (name === 'SUM') return finite(values.reduce((sum, value) => sum + value, 0));
    if (name === 'PRODUCT') return finite(values.reduce((product, value) => product * value, 1));
    if (values.length === 0) return { value: null, error: '范围中没有可计算的数值。' };
    if (name === 'MEDIAN') {
      const sorted = [...values].sort((left, right) => left - right);
      const middle = Math.floor(sorted.length / 2);
      return finite(sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2);
    }
    if (name === 'AVERAGE') return finite(values.reduce((sum, value) => sum + value, 0) / values.length);
    if (name === 'MIN') return finite(Math.min(...values));
    return finite(Math.max(...values));
  }
  if (name === 'ABS' || name === 'SQRT' || name === 'ROUND' || name === 'MOD' || name === 'POWER' || name === 'SIGN' || name === 'FLOOR' || name === 'CEIL' || name === 'LN' || name === 'LOG' || name === 'EXP') {
    if (node.args.some(arg => arg.kind === 'range')) return { value: null, error: '函数的参数必须是数值。' };
    const numbers: number[] = [];
    for (const arg of node.args) {
      if (arg.kind !== 'scalar') continue;
      const evaluated = evaluateNode(arg.value, env);
      if (evaluated.error) return evaluated;
      numbers.push(evaluated.value ?? 0);
    }
    const validCount = name === 'ROUND' ? numbers.length === 1 || numbers.length === 2 : name === 'MOD' || name === 'POWER' ? numbers.length === 2 : numbers.length === 1;
    if (!validCount) return { value: null, error: '参数个数不正确。' };
    if (name === 'ABS') return finite(Math.abs(numbers[0]));
    if (name === 'SQRT') return numbers[0] < 0 ? { value: null, error: '负数不能开平方。' } : finite(Math.sqrt(numbers[0]));
    if (name === 'MOD') return numbers[1] === 0 ? { value: null, error: '不能除以零。' } : finite(numbers[0] % numbers[1]);
    if (name === 'POWER') return finite(Math.pow(numbers[0], numbers[1]));
    if (name === 'SIGN') return finite(Math.sign(numbers[0]));
    if (name === 'FLOOR') return finite(Math.floor(numbers[0]));
    if (name === 'CEIL') return finite(Math.ceil(numbers[0]));
    if (name === 'LN') return numbers[0] > 0 ? finite(Math.log(numbers[0])) : { value: null, error: '对数的真数必须大于零。' };
    if (name === 'LOG') return numbers[0] > 0 ? finite(Math.log10(numbers[0])) : { value: null, error: '对数的真数必须大于零。' };
    if (name === 'EXP') return finite(Math.exp(numbers[0]));
    const digits = numbers[1] ?? 0;
    if (!Number.isInteger(digits)) return { value: null, error: '参数必须是整数。' };
    const factor = Math.pow(10, Math.max(-12, Math.min(12, digits)));
    return finite(Math.round(numbers[0] * factor) / factor);
  }
  throw new FormulaError('未知函数。');
}

export function evaluateDataTable(cells: string[][]): DataTableResult {
  const grid = normalizeDataTable(cells);
  const rowCount = grid.length;
  const colCount = grid[0]?.length ?? 0;
  const memo = new Map<string, Evaluation>();
  const keyOf = (row: number, col: number) => row + ':' + col;
  const evaluateCell = (row: number, col: number, visiting: Set<string>): Evaluation => {
    const key = keyOf(row, col);
    const cached = memo.get(key);
    if (cached) return cached;
    if (visiting.has(key)) return { value: null, error: '循环引用。' };
    const nextVisiting = new Set(visiting);
    nextVisiting.add(key);
    const trimmed = grid[row][col].trim();
    let result: Evaluation;
    if (trimmed === '') {
      result = { value: 0, error: null };
    } else if (!trimmed.startsWith('=')) {
      const numeric = Number(trimmed);
      result = Number.isFinite(numeric) ? { value: numeric, error: null } : { value: null, error: '单元格内容必须是数字或以 = 开头的公式。' };
    } else {
      try {
        const node = parseFormula(trimmed);
        const env: EvalEnv = {
          cell: (r, c) => r < 0 || c < 0 || r >= rowCount || c >= colCount ? { value: 0, error: null } : evaluateCell(r, c, nextVisiting),
          range: (startRow, startCol, endRow, endCol) => {
            const firstRow = Math.min(startRow, endRow);
            const lastRow = Math.max(startRow, endRow);
            const firstCol = Math.min(startCol, endCol);
            const lastCol = Math.max(startCol, endCol);
            const values: number[] = [];
            for (let r = firstRow; r <= lastRow; r++) {
              for (let c = firstCol; c <= lastCol; c++) {
                if (r < 0 || c < 0 || r >= rowCount || c >= colCount) continue;
                if (grid[r][c].trim() === '') continue;
                const evaluated = evaluateCell(r, c, nextVisiting);
                if (evaluated.error) return { values: [], error: evaluated.error };
                values.push(evaluated.value ?? 0);
              }
            }
            return { values, error: null };
          }
        };
        result = evaluateNode(node, env);
      } catch (error) {
        result = { value: null, error: error instanceof FormulaError ? error.message : '公式语法错误。' };
      }
    }
    memo.set(key, result);
    return result;
  };
  const results: CellResult[][] = [];
  let errorCount = 0;
  let valueCount = 0;
  for (let row = 0; row < rowCount; row++) {
    const resultRow: CellResult[] = [];
    for (let col = 0; col < colCount; col++) {
      const input = grid[row][col];
      const trimmed = input.trim();
      const evaluation = evaluateCell(row, col, new Set<string>());
      const formula = trimmed.startsWith('=');
      if (evaluation.error) errorCount += 1;
      else if (trimmed !== '') valueCount += 1;
      resultRow.push({
        input,
        display: evaluation.error || trimmed === '' ? '' : formatCellValue(evaluation.value ?? 0),
        value: evaluation.error ? null : evaluation.value ?? 0,
        error: evaluation.error,
        formula
      });
    }
    results.push(resultRow);
  }
  return { cells: results, errorCount, valueCount };
}

/** Shift relative references by the copy offset; $ markers lock a column or row and out-of-range refs become #REF!. */
export function adjustFormulaReferences(input: string, rowOffset: number, colOffset: number): string {
  if (!input.trimStart().startsWith('=')) return input;
  const pattern = /(^|[^A-Za-z0-9_$])(\$?)([A-Za-z])(\$?)(\d{1,3})(?![0-9])/g;
  return input.replace(pattern, (whole, prefix: string, absCol: string, letter: string, absRow: string, digits: string) => {
    const col = letter.toUpperCase().charCodeAt(0) - 65;
    const row = Number(digits) - 1;
    if (col < 0 || col >= MAX_TABLE_COLUMNS || row < 0 || row >= MAX_TABLE_ROWS) return whole;
    const nextCol = absCol ? col : col + colOffset;
    const nextRow = absRow ? row : row + rowOffset;
    if (nextCol < 0 || nextCol >= MAX_TABLE_COLUMNS || nextRow < 0 || nextRow >= MAX_TABLE_ROWS) return prefix + '#REF!';
    return prefix + absCol + columnLabel(nextCol) + absRow + String(nextRow + 1);
  });
}

export function updateTableCell(cells: string[][], row: number, col: number, value: string): string[][] {
  const grid = normalizeDataTable(cells);
  grid[row][col] = value;
  return grid;
}

export type TableDelimiter = '\t' | ',';

export interface ParsedTableText {
  rows: string[][];
  delimiter: TableDelimiter;
}

export type TableTextOutcome =
  | { ok: true; table: ParsedTableText }
  | { ok: false; message: string };

export interface TableRange {
  startRow: number;
  startCol: number;
  rows: number;
  cols: number;
}

export interface TablePastePlan {
  cells: string[][];
  delimiter: TableDelimiter;
  startRow: number;
  startCol: number;
  sourceRows: number;
  sourceColumns: number;
  pastedRows: number;
  pastedColumns: number;
  truncatedRows: number;
  truncatedColumns: number;
  truncatedCells: number;
  overwritten: number;
}

export type TablePasteOutcome =
  | { ok: true; plan: TablePastePlan }
  | { ok: false; message: string };

function detectTableDelimiter(text: string): TableDelimiter {
  let tabs = 0;
  let commas = 0;
  let inQuotes = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (inQuotes && text[index + 1] === '"') { index += 1; continue; }
      inQuotes = !inQuotes;
      continue;
    }
    if (inQuotes) continue;
    if (char === '\n' || char === '\r') break;
    if (char === '\t') tabs += 1;
    else if (char === ',') commas += 1;
  }
  return tabs > 0 && tabs >= commas ? '\t' : ',';
}

/** Parse tab-separated or comma-separated text, including quoted fields, doubled quotes and embedded newlines. */
export function parseTableText(input: string): TableTextOutcome {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!text.trim()) return { ok: false, message: '请粘贴要导入的 TSV 或 CSV 数据。' };
  const delimiter = detectTableDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let quoteClosed = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') { field += '"'; index += 1; }
        else { inQuotes = false; quoteClosed = true; }
      } else {
        field += char;
      }
      continue;
    }
    if (quoteClosed) {
      if (char === delimiter) { row.push(field); field = ''; quoteClosed = false; continue; }
      if (char === '\n') { row.push(field); rows.push(row); row = []; field = ''; quoteClosed = false; continue; }
      return { ok: false, message: '文本中的引号格式不正确。' };
    }
    if (char === '"' && field === '') { inQuotes = true; continue; }
    if (char === delimiter) { row.push(field); field = ''; continue; }
    if (char === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue; }
    field += char;
  }
  if (inQuotes) return { ok: false, message: '文本中的引号格式不正确。' };
  if (quoteClosed || row.length > 0 || field !== '') { row.push(field); rows.push(row); }
  if (rows.length === 0) return { ok: false, message: '请粘贴要导入的 TSV 或 CSV 数据。' };
  return { ok: true, table: { rows, delimiter } };
}

/** Build the next table from pasted text; formulas shift by the paste start (the pasted block is assumed to start at A1). */
export function planTablePaste(input: string, currentCells: string[][], startRow: number, startCol: number): TablePasteOutcome {
  const parsed = parseTableText(input);
  if (!parsed.ok) return parsed;
  const { rows: source, delimiter } = parsed.table;
  const sourceRows = source.length;
  const sourceColumns = source.reduce((max, row) => Math.max(max, row.length), 0);
  const grid = normalizeDataTable(currentCells);
  const rowCount = grid.length;
  const colCount = grid[0]?.length ?? 0;
  const row = Math.max(0, Math.min(rowCount - 1, Math.trunc(startRow) || 0));
  const col = Math.max(0, Math.min(colCount - 1, Math.trunc(startCol) || 0));
  const pastedRows = Math.min(sourceRows, rowCount - row);
  const pastedColumns = Math.min(sourceColumns, colCount - col);
  let overwritten = 0;
  for (let rowIndex = 0; rowIndex < pastedRows; rowIndex++) {
    const sourceRow = source[rowIndex] ?? [];
    for (let colIndex = 0; colIndex < pastedColumns; colIndex++) {
      const raw = sourceRow[colIndex] ?? '';
      const value = raw.trimStart().startsWith('=') ? adjustFormulaReferences(raw, row, col) : raw;
      const targetRow = row + rowIndex;
      const targetCol = col + colIndex;
      if (grid[targetRow][targetCol].trim() !== '') overwritten += 1;
      grid[targetRow][targetCol] = value;
    }
  }
  return {
    ok: true,
    plan: {
      cells: grid,
      delimiter,
      startRow: row,
      startCol: col,
      sourceRows,
      sourceColumns,
      pastedRows,
      pastedColumns,
      truncatedRows: sourceRows - pastedRows,
      truncatedColumns: sourceColumns - pastedColumns,
      truncatedCells: sourceRows * sourceColumns - pastedRows * pastedColumns,
      overwritten
    }
  };
}

/** Smallest rectangle containing every non-empty cell; rows/cols are zero when the table is empty. */
export function usedTableBounds(cells: string[][]): TableRange {
  const grid = normalizeDataTable(cells);
  let firstRow = grid.length;
  let lastRow = -1;
  let firstCol = grid[0]?.length ?? 0;
  let lastCol = -1;
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      if (grid[row][col].trim() === '') continue;
      firstRow = Math.min(firstRow, row);
      lastRow = Math.max(lastRow, row);
      firstCol = Math.min(firstCol, col);
      lastCol = Math.max(lastCol, col);
    }
  }
  if (lastRow < 0) return { startRow: 0, startCol: 0, rows: 0, cols: 0 };
  return { startRow: firstRow, startCol: firstCol, rows: lastRow - firstRow + 1, cols: lastCol - firstCol + 1 };
}

/** Serialize a rectangular range as TSV; quote fields containing tabs, newlines or quotes. */
export function serializeTableRange(cells: string[][], startRow: number, startCol: number, rows: number, cols: number, delimiter: TableDelimiter = '\t'): string {
  const grid = normalizeDataTable(cells);
  const firstRow = Math.max(0, Math.trunc(startRow) || 0);
  const firstCol = Math.max(0, Math.trunc(startCol) || 0);
  const lastRow = Math.min(grid.length, firstRow + Math.max(0, Math.trunc(rows) || 0));
  const lastCol = Math.min(grid[0]?.length ?? 0, firstCol + Math.max(0, Math.trunc(cols) || 0));
  const lines: string[] = [];
  for (let row = firstRow; row < lastRow; row++) {
    const fields: string[] = [];
    for (let col = firstCol; col < lastCol; col++) {
      const value = grid[row][col];
      fields.push((delimiter === ',' ? /[",\n\r]/ : /[\t\n\r"]/).test(value) ? '"' + value.replace(/"/g, '""') + '"' : value);
    }
    lines.push(fields.join(delimiter));
  }
  return lines.join('\n');
}

export interface TableSelection {
  anchorRow: number;
  anchorCol: number;
  focusRow: number;
  focusCol: number;
}

export interface TableSelectionBounds {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export function normalizeTableSelection(value: unknown): TableSelection | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Partial<TableSelection>;
  const values = [source.anchorRow, source.anchorCol, source.focusRow, source.focusCol];
  if (!values.every(item => typeof item === 'number' && Number.isInteger(item))) return null;
  return {
    anchorRow: Math.max(0, Math.min(MAX_TABLE_ROWS - 1, source.anchorRow as number)),
    anchorCol: Math.max(0, Math.min(MAX_TABLE_COLUMNS - 1, source.anchorCol as number)),
    focusRow: Math.max(0, Math.min(MAX_TABLE_ROWS - 1, source.focusRow as number)),
    focusCol: Math.max(0, Math.min(MAX_TABLE_COLUMNS - 1, source.focusCol as number))
  };
}

export function tableSelectionBounds(selection: TableSelection): TableSelectionBounds {
  return {
    startRow: Math.min(selection.anchorRow, selection.focusRow),
    startCol: Math.min(selection.anchorCol, selection.focusCol),
    endRow: Math.max(selection.anchorRow, selection.focusRow),
    endCol: Math.max(selection.anchorCol, selection.focusCol)
  };
}

export function clearTableRange(cells: string[][], startRow: number, startCol: number, endRow: number, endCol: number): string[][] {
  const grid = normalizeDataTable(cells);
  const firstRow = Math.max(0, Math.min(grid.length - 1, Math.min(startRow, endRow)));
  const lastRow = Math.max(0, Math.min(grid.length - 1, Math.max(startRow, endRow)));
  const firstCol = Math.max(0, Math.min((grid[0]?.length ?? 1) - 1, Math.min(startCol, endCol)));
  const lastCol = Math.max(0, Math.min((grid[0]?.length ?? 1) - 1, Math.max(startCol, endCol)));
  for (let row = firstRow; row <= lastRow; row++) for (let col = firstCol; col <= lastCol; col++) grid[row][col] = '';
  return grid;
}

