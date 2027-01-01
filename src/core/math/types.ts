export type AngleMode = 'DEG' | 'RAD';

export type MathErrorCode =
  | 'incomplete'
  | 'syntax'
  | 'division-by-zero'
  | 'domain'
  | 'unsupported'
  | 'overflow'
  | 'limit'
  | 'timeout'
  | 'no-solution'
  | 'engine-error'
  | 'empty';

export interface MathFailure {
  ok: false;
  code: MathErrorCode;
  message: string;
  detail?: string;
}

export type ResultKind =
  | 'number'
  | 'symbolic'
  | 'solution'
  | 'inequality'
  | 'system'
  | 'inequality-system'
  | 'expression';

export interface MathSuccess {
  ok: true;
  kind: ResultKind;
  /** Exact (or symbolic) result. */
  exactLatex: string;
  exactPlain: string;
  /** Numeric approximation when one exists. */
  approxLatex?: string;
  approxPlain?: string;
  /** True when the decimal approximation should be the primary display. */
  preferApprox?: boolean;
  /** Equality sign to use for the primary display. */
  label?: '=' | '≈';
  /** Finite numeric parts for display-only re-formatting. */
  numeric?: { re: number; im: number };
  /** True when the exact form is already a numeric literal rather than a fraction/radical/symbolic expression. */
  numericLiteral?: boolean;
  variables?: string[];
  domain?: 'real' | 'complex' | 'mixed';
  note?: string;
  /** Canonical LaTeX for the input, with our internal markers removed. */
  inputLatex?: string;
  inputPlain?: string;
}

export type MathOutcome = MathSuccess | MathFailure;

export interface SolveOptions {
  /** Preferred variable for single equations / expressions. */
  variable?: string;
  /** Solve in the complex domain. */
  complex?: boolean;
  /** Real interval used by the numerical inequality fallback. */
  range?: [number, number];
}

/** A user-defined function such as `f(x) = x^2`. `body` is LaTeX. */
export interface UserFunction {
  name: string;
  params: string[];
  body: string;
}

export interface SampledCurve {
  id: string;
  explicit?: boolean;
  points?: Array<{ x: number; y: number | null }>;
  segments?: Array<[number, number, number, number]>;
  error?: string;
}

export interface SamplePoint {
  x: number;
  y: number | null;
}

export interface SampleResult {
  ok: true;
  points: SamplePoint[];
  discontinuities?: number[];
}

export interface ProgrammerHistoryData {
  expression: string;
  /** Unsigned decimal bit pattern; format with base + width when showing. */
  value: string;
  base: 2 | 8 | 10 | 16;
  width: 8 | 16 | 32 | 64;
}

export interface AiHistoryData {
  provider: string;
  model: string;
  question: string;
  image: boolean;
  title?: string;
  approach?: string;
  answer: string;
  answerLatex?: string;
}

/** Workspaces that record a submitted result; their order mirrors the sidebar. */
export const HISTORY_WORKSPACES = ['calc', 'programmer', 'solve', 'ai'] as const;

export type HistoryWorkspace = (typeof HISTORY_WORKSPACES)[number];

export interface HistoryEntry {
  id: string;
  workspace: HistoryWorkspace;
  inputLatex: string;
  inputPlain: string;
  label: '=' | '≈';
  exactLatex: string;
  exactPlain: string;
  approxLatex?: string;
  approxPlain?: string;
  preferApprox?: boolean;
  createdAt: number;
  angleMode: AngleMode;
  kind?: ResultKind;
  /** Present when workspace === 'programmer'. */
  programmer?: ProgrammerHistoryData;
  /** Present when workspace === 'ai'. */
  ai?: AiHistoryData;
}

export const ERROR_MESSAGES: Record<MathErrorCode, string> = {
  incomplete: '表达式还没写完，补全后再计算。',
  syntax: '无法识别这个数学表达式。',
  'division-by-zero': '除数不能为 0。',
  domain: '这个运算在当前数域内没有定义。',
  unsupported: '暂不支持这种写法，请检查函数名或符号。',
  overflow: '结果超出可计算范围。',
  limit: '计算量太大，请缩小表达式规模。',
  timeout: '计算时间太长，已停止等待。',
  'no-solution': '没有找到符合当前条件的解。',
  'engine-error': '计算引擎遇到了问题，请修改表达式后重试。',
  empty: '先输入一个数学表达式。'
};

export function fail(code: MathErrorCode, message?: string, detail?: string): MathFailure {
  return { ok: false, code, message: message ?? ERROR_MESSAGES[code], detail };
}
