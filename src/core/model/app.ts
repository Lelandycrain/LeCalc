import type { AngleMode, MathSuccess, UserFunction } from '../math/types';
import type { NumberNotation } from '../math/format';
import type { BitWidth, NumBase, ShiftMode } from '../domain/programmer';
import type { RegressionType } from '../math/statistics';
import type { DistributionType } from '../math/distributions';
import type { MatrixOperation } from '../math/matrix';
import type { VectorOperation } from '../math/vector';
import { createSampleDataTable, type TableClipboard, type TableSelection } from '../math/dataTable';

export type ThemeSetting = 'system' | 'light' | 'dark';
export type CopyFormat = 'plain' | 'latex' | 'markdown-inline' | 'markdown-block';
export type MarkdownDelimiter = 'dollar' | 'paren';

export interface Settings {
  theme: ThemeSetting;
  angleMode: AngleMode;
  digits: number;
  numberNotation: NumberNotation;
  defaultCopyFormat: CopyFormat;
  markdownDelimiter: MarkdownDelimiter;
  haptics: boolean;
  solverComplex: boolean;
}

export interface GraphExpression {
  id: string;
  latex: string;
  color: string;
  visible: boolean;
}

export interface GraphViewport {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface StoredUserFunction extends UserFunction {
  id: string;
  createdAt: number;
  updatedAt: number;
}

export interface Stroke {
  points: Array<{ x: number; y: number; pressure?: number }>;
}

export interface InkData {
  width: number;
  height: number;
  strokes: Stroke[];
}

export interface NoteBlock {
  id: string;
  type: 'text' | 'math' | 'graph' | 'ink';
  text?: string;
  latex?: string;
  result?: MathSuccess | null;
  computeError?: string | null;
  /** LaTeX expressions plotted by a graph block. */
  graphExpressions?: string[];
  ink?: InkData;
}

export interface NotePage {
  id: string;
  title: string;
  blocks: NoteBlock[];
  createdAt: number;
  updatedAt: number;
}

export interface ShareCardData {
  expressionLatex: string;
  resultLatex: string;
  label: '=' | '≈';
  source: string;
  expressionPlain?: string;
  resultPlain?: string;
  hasResult?: boolean;
}

export interface SharePayload {
  title: string;
  plain: string;
  markdown: string;
  latex?: string;
  card?: ShareCardData;
}

export interface SolveState {
  latex: string;
  result: MathSuccess | null;
  complex: boolean;
  variable: string;
}

export interface ProgrammerMemoryEntry {
  id: string;
  value: string;
}

export interface ProgrammerState {
  inputBase: NumBase;
  width: BitWidth;
  shiftMode: ShiftMode;
  carry: 0 | 1;
  memory: ProgrammerMemoryEntry[];
}

export const DEFAULT_PROGRAMMER_STATE: ProgrammerState = {
  inputBase: 10,
  width: 64,
  shiftMode: 'arithmetic',
  carry: 0,
  memory: []
};

export type StatsTab = 'data' | 'distribution';

/** Inputs for the statistics workspace; numeric fields stay as text so invalid entries are never lost. */
export interface StatsState {
  tab: StatsTab;
  mode: 'single' | 'dual';
  frequency: boolean;
  dataText: string;
  regression: RegressionType;
  distributionType: DistributionType;
  /** Discrete x values (comma/space separated) or the single x for a normal PDF. */
  xText: string;
  n: string;
  p: string;
  lambda: string;
  mu: string;
  sigma: string;
  lower: string;
  upper: string;
  probability: string;
}

export const DEFAULT_STATS_STATE: StatsState = {
  tab: 'data',
  mode: 'single',
  frequency: false,
  dataText: '1, 2, 3, 4, 5',
  regression: 'linear',
  distributionType: 'normal-pdf',
  xText: '1.96',
  n: '10',
  p: '0.5',
  lambda: '2',
  mu: '0',
  sigma: '1',
  lower: '',
  upper: '1.96',
  probability: '0.975'
};

export type MatrixTab = 'matrix' | 'vector';

/** Inputs for the matrix/vector workspace; text stays as entered so invalid data is never lost. */
export interface MatrixState {
  tab: MatrixTab;
  matrixOperation: MatrixOperation;
  matrixA: string;
  matrixB: string;
  matrixScalar: string;
  matrixSize: string;
  vectorDimension: '2' | '3';
  vectorOperation: VectorOperation;
  vectorA: string;
  vectorB: string;
  vectorScalar: string;
}

export const DEFAULT_MATRIX_STATE: MatrixState = {
  tab: 'matrix',
  matrixOperation: 'multiply',
  matrixA: '1 2\n3 4',
  matrixB: '5 6\n7 8',
  matrixScalar: '2',
  matrixSize: '3',
  vectorDimension: '3',
  vectorOperation: 'dot',
  vectorA: '1, 2, 3',
  vectorB: '4, -5, 6',
  vectorScalar: '2'
};

/** Persisted spreadsheet state: 45 x 5 inputs, the selected cell and the internal copy buffer. */
export interface DataTableState {
  cells: string[][];
  selectedRow: number;
  selectedCol: number;
  clipboard: TableClipboard | null;
  selection: TableSelection | null;
}

export const DEFAULT_DATA_TABLE_STATE: DataTableState = {
  cells: createSampleDataTable(),
  selectedRow: 0,
  selectedCol: 0,
  clipboard: null,
  selection: null
};
