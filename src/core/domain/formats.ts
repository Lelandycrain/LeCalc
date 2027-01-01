import type { HistoryEntry, HistoryWorkspace, MathSuccess } from '../math/types';
import type { CopyFormat, MarkdownDelimiter, NoteBlock, NotePage, SharePayload } from '../model/app';
import { normalizeEngineLatex, normalizeEnginePlain, normalizeEngineSymbol } from '../math/engineOutput';
import { inputTextFromLatex } from '../math/evaluate';

/** Labels are listed in sidebar order so history filters and exports stay in sync. */
export const HISTORY_SOURCE_LABEL: Record<HistoryWorkspace, string> = { calc: '计算', programmer: '程序员', solve: '求解', ai: '云端 AI' };

export interface PickedResult {
  plain: string;
  latex: string;
  label: '=' | '≈';
  isApprox: boolean;
}

export function pickResultForm(result: MathSuccess, useApprox?: boolean): PickedResult {
  const approx = useApprox ?? Boolean(result.preferApprox);
  if (approx && result.approxPlain && result.approxLatex) {
    return {
      plain: normalizeEnginePlain(result.approxPlain),
      latex: normalizeEngineLatex(result.approxLatex),
      label: result.label === '≈' ? '≈' : '=',
      isApprox: true
    };
  }
  return { plain: normalizeEnginePlain(result.exactPlain), latex: normalizeEngineLatex(result.exactLatex), label: '=', isApprox: false };
}

/** Clean results produced (or persisted) before the engine-name normalization existed. */
export function normalizeMathSuccess(result: MathSuccess): MathSuccess {
  return {
    ...result,
    exactLatex: normalizeEngineLatex(result.exactLatex),
    exactPlain: normalizeEnginePlain(result.exactPlain),
    approxLatex: result.approxLatex === undefined ? undefined : normalizeEngineLatex(result.approxLatex),
    approxPlain: result.approxPlain === undefined ? undefined : normalizeEnginePlain(result.approxPlain),
    variables: result.variables?.map(normalizeEngineSymbol)
  };
}

export function toPlainText(latexSource: string): string {
  return latexSource;
}

export function wrapMath(latex: string, block: boolean, delimiter: MarkdownDelimiter): string {
  if (delimiter === 'paren') {
    return block ? '\\[\n' + latex + '\n\\]' : '\\(' + latex + '\\)';
  }
  return block ? '$$\n' + latex + '\n$$' : '$' + latex + '$';
}

export function markdownForFormula(latex: string, format: CopyFormat, delimiter: MarkdownDelimiter): string {
  switch (format) {
    case 'latex': return latex;
    case 'markdown-inline': return wrapMath(latex, false, delimiter);
    case 'markdown-block': return wrapMath(latex, true, delimiter);
    default: return toPlainText(latex);
  }
}

export function copyValueForResult(result: MathSuccess, format: CopyFormat, delimiter: MarkdownDelimiter, forceApprox?: boolean): string {
  const picked = pickResultForm(result, forceApprox);
  if (format === 'plain') return picked.plain;
  return markdownForFormula(picked.latex, format, delimiter);
}

function escapeLatexText(text: string): string {
  return text
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([%#&_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

function escapeMarkdownTableCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

export function historyMarkdown(entries: HistoryEntry[], delimiter: MarkdownDelimiter): string {
  const lines = ['# LeCalc 计算记录', '', '| 时间 | 来源 | 表达式 | 结果 |', '| --- | --- | --- | --- |'];
  for (const raw of entries) {
    const entry = normalizeHistoryEntryForOutput(raw);
    const when = new Date(entry.createdAt).toLocaleString('zh-CN', { hour12: false });
    if (entry.workspace === 'programmer' || entry.workspace === 'ai') {
      lines.push('| ' + [when, HISTORY_SOURCE_LABEL[entry.workspace] ?? entry.workspace, escapeMarkdownTableCell(entry.inputPlain), escapeMarkdownTableCell(entry.label + ' ' + entry.exactPlain)].join(' | ') + ' |');
      continue;
    }
    const useApprox = !!entry.preferApprox && !!entry.approxLatex;
    const resultLatex = useApprox ? entry.approxLatex! : entry.exactLatex;
    const label = useApprox && entry.label === '≈' ? '\\approx' : '=';
    const expr = wrapMath(entry.inputLatex, false, delimiter);
    const result = wrapMath(resultLatex, false, delimiter);
    lines.push('| ' + [when, HISTORY_SOURCE_LABEL[entry.workspace] ?? entry.workspace, escapeMarkdownTableCell(expr), escapeMarkdownTableCell(label + ' ' + result)].join(' | ') + ' |');
  }
  return lines.join('\n') + '\n';
}

export function historyLatex(entries: HistoryEntry[]): string {
  const rows = entries.map(raw => {
    const entry = normalizeHistoryEntryForOutput(raw);
    if (entry.workspace === 'programmer' || entry.workspace === 'ai') {
      return '\\text{' + escapeLatexText(entry.inputPlain) + '} &=' + ' \\text{' + escapeLatexText(entry.exactPlain) + '}';
    }
    const useApprox = !!entry.preferApprox && !!entry.approxLatex;
    const resultLatex = useApprox ? entry.approxLatex! : entry.exactLatex;
    const label = useApprox && entry.label === '≈' ? '\\approx' : '=';
    return entry.inputLatex + ' &' + label + ' ' + resultLatex;
  });
  return '\\begin{align*}\n' + rows.join(' \\\\\n') + '\n\\end{align*}\n';
}

export function historyPlain(entries: HistoryEntry[]): string {
  return entries.map(raw => {
    const entry = normalizeHistoryEntryForOutput(raw);
    const useApprox = !!entry.preferApprox && !!entry.approxPlain;
    return '[' + (HISTORY_SOURCE_LABEL[entry.workspace] ?? entry.workspace) + '] ' + entry.inputPlain + ' ' + entry.label + ' ' + (useApprox ? entry.approxPlain : entry.exactPlain);
  }).join('\n');
}

function mathBlockMarkdown(block: NoteBlock, delimiter: MarkdownDelimiter): string {
  const input = block.latex ?? '';
  const result = block.result;
  if (!result) return wrapMath(input, true, delimiter);
  const picked = pickResultForm(result);
  const l = picked.label === '≈' ? '\\approx' : '=';
  return wrapMath(input + ' ' + l + ' ' + picked.latex, true, delimiter);
}

function assetName(block: NoteBlock): string {
  return 'assets/' + block.type + '-' + block.id + '.png';
}

export function notesMarkdown(page: NotePage, delimiter: MarkdownDelimiter): string {
  const parts: string[] = ['# ' + page.title, ''];
  for (const block of page.blocks) {
    if (block.type === 'text') {
      const text = (block.text ?? '').trim();
      if (text) parts.push(text, '');
    } else if (block.type === 'math') {
      if (block.latex) parts.push(mathBlockMarkdown(block, delimiter), '');
    } else if (block.type === 'graph') {
      const alt = '图形：' + (block.graphExpressions?.join('，') || '未设置表达式');
      parts.push('![' + alt.replace(/\]/g, '\\]') + '](' + assetName(block) + ')', '');
    } else if (block.type === 'ink') {
      parts.push('![手写：' + block.id + '](' + assetName(block) + ')', '');
    }
  }
  return parts.join('\n').trimEnd() + '\n';
}

export function notesLatex(page: NotePage): string {
  const lines: string[] = [
    '\\documentclass{article}',
    '\\usepackage{amsmath,amssymb}',
    '\\usepackage{graphicx}',
    '\\usepackage[margin=2cm]{geometry}',
    '\\begin{document}',
    '\\section*{' + escapeLatexText(page.title) + '}',
    ''
  ];
  for (const block of page.blocks) {
    if (block.type === 'text') {
      const text = (block.text ?? '').trim();
      if (text) lines.push(escapeLatexText(text).replace(/\n/g, '\n\n'), '');
    } else if (block.type === 'math') {
      if (!block.latex) continue;
      if (block.result) {
        const picked = pickResultForm(block.result);
        lines.push('\\[ ' + block.latex + ' ' + (picked.label === '≈' ? '\\approx' : '=') + ' ' + picked.latex + ' \\]', '');
      } else {
        lines.push('\\[ ' + block.latex + ' \\]', '');
      }
    } else if (block.type === 'graph' || block.type === 'ink') {
      lines.push('\\begin{center}', '\\includegraphics[width=0.8\\linewidth]{' + assetName(block) + '}', '\\end{center}', '');
    }
  }
  lines.push('\\end{document}', '');
  return lines.join('\n');
}

export function formatTimestamp(value: number): string {
  return new Date(value).toLocaleString('zh-CN', { hour12: false });
}

/**
 * Plain expression for history display/share. Calculate and Solve entries keep
 * the original LaTeX; older versions stored the canonicalized (evaluated) text
 * as inputPlain (2 + 2 became 4). Re-derive it from the LaTeX so old entries
 * also show "2 + 2" again. Programmer and Cloud AI text is not engine input.
 */
export function plainInputForHistoryEntry(entry: HistoryEntry): string {
  if (entry.workspace === 'programmer' || entry.workspace === 'ai') return entry.inputPlain;
  const derived = inputTextFromLatex(entry.inputLatex, entry.angleMode || 'RAD');
  return derived || normalizeEnginePlain(entry.inputPlain);
}

function normalizeHistoryEntryForOutput(entry: HistoryEntry): HistoryEntry {
  // Programmer values and Cloud AI answers are not engine output; keep their
  // text (including quotes) untouched.
  if (entry.workspace === 'programmer' || entry.workspace === 'ai') return entry;
  return {
    ...entry,
    inputPlain: plainInputForHistoryEntry(entry),
    exactLatex: normalizeEngineLatex(entry.exactLatex),
    exactPlain: normalizeEnginePlain(entry.exactPlain),
    approxLatex: entry.approxLatex === undefined ? undefined : normalizeEngineLatex(entry.approxLatex),
    approxPlain: entry.approxPlain === undefined ? undefined : normalizeEnginePlain(entry.approxPlain)
  };
}

export function historyEntryToResult(entry: HistoryEntry): MathSuccess {
  const result: MathSuccess = {
    ok: true,
    kind: entry.kind ?? 'number',
    exactLatex: entry.exactLatex,
    exactPlain: entry.exactPlain,
    approxLatex: entry.approxLatex,
    approxPlain: entry.approxPlain,
    preferApprox: entry.preferApprox,
    label: entry.label,
    variables: []
  };
  if (entry.workspace === 'programmer' || entry.workspace === 'ai') return result;
  return normalizeMathSuccess(result);
}

interface ShareResultOptions {
  inputLatex?: string;
  inputPlain?: string;
  source?: string;
  useApprox?: boolean;
}

export function buildSharePayloadFromResult(result: MathSuccess, options: ShareResultOptions = {}): SharePayload {
  const picked = pickResultForm(result, options.useApprox);
  const source = options.source ?? 'LeCalc 计算';
  const expr = options.inputLatex || '';
  const exprPlain = options.inputPlain || expr;
  const op = picked.label;
  const plain = (exprPlain ? exprPlain + ' ' + op + ' ' : '') + picked.plain;
  const markdown = OP_HEAD(expr ? expr + ' ' + (op === '≈' ? '\\approx' : '=') + ' ' + picked.latex : picked.latex);
  const latex = expr ? expr + ' ' + (op === '≈' ? '\\approx' : '=') + ' ' + picked.latex : picked.latex;
  return {
    title: 'LeCalc 计算结果',
    plain,
    markdown,
    latex,
    card: {
      expressionLatex: expr,
      resultLatex: picked.latex,
      label: picked.label,
      source,
      expressionPlain: exprPlain,
      resultPlain: picked.plain,
      hasResult: true
    }
  };
}

function OP_HEAD(latex: string): string {
  return wrapMath(latex, true, 'dollar');
}

export function buildSharePayloadFromHistoryEntry(entry: HistoryEntry): SharePayload {
  return buildSharePayloadFromResult(historyEntryToResult(entry), {
    inputLatex: entry.inputLatex,
    inputPlain: plainInputForHistoryEntry(entry),
    source: 'LeCalc ' + (HISTORY_SOURCE_LABEL[entry.workspace] ?? entry.workspace),
    useApprox: !!entry.preferApprox
  });
}

export function hasUsefulApprox(result: MathSuccess): boolean {
  if (!result.approxPlain || !result.approxLatex) return false;
  const normalize = (value: string) => value.replace(/\s+/g, '').replace(/\\cdot/g, '').toLowerCase();
  return normalize(result.approxPlain) !== normalize(result.exactPlain) || normalize(result.approxLatex) !== normalize(result.exactLatex);
}
