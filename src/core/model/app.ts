import type { AngleMode, MathSuccess, UserFunction } from '../math/types';
import type { BitWidth, NumBase, ShiftMode } from '../domain/programmer';

export type ThemeSetting = 'system' | 'light' | 'dark';
export type CopyFormat = 'plain' | 'latex' | 'markdown-inline' | 'markdown-block';
export type MarkdownDelimiter = 'dollar' | 'paren';

export interface Settings {
  theme: ThemeSetting;
  angleMode: AngleMode;
  digits: number;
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
