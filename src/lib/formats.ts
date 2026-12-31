import type { HistoryEntry, MathSuccess } from '../math/types';
import type { CopyFormat, MarkdownDelimiter, NoteBlock, NotePage, SharePayload } from '../store/appStore';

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
      plain: result.approxPlain,
      latex: result.approxLatex,
      label: result.label === '≈' ? '≈' : '=',
      isApprox: true
    };
  }
  return { plain: result.exactPlain, latex: result.exactLatex, label: '=', isApprox: false };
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
  const sourceName: Record<string, string> = { calc: '计算', solve: '求解', graph: '绘图', programmer: '程序员', ai: '云端 AI' };
  const lines = ['# LeCalc 计算记录', '', '| 时间 | 来源 | 表达式 | 结果 |', '| --- | --- | --- | --- |'];
  for (const entry of entries) {
    const when = new Date(entry.createdAt).toLocaleString('zh-CN', { hour12: false });
    if (entry.workspace === 'programmer' || entry.workspace === 'ai') {
      lines.push('| ' + [when, sourceName[entry.workspace] ?? entry.workspace, escapeMarkdownTableCell(entry.inputPlain), escapeMarkdownTableCell(entry.label + ' ' + entry.exactPlain)].join(' | ') + ' |');
      continue;
    }
    const useApprox = !!entry.preferApprox && !!entry.approxLatex;
    const resultLatex = useApprox ? entry.approxLatex! : entry.exactLatex;
    const label = useApprox && entry.label === '≈' ? '\\approx' : '=';
    const expr = wrapMath(entry.inputLatex, false, delimiter);
    const result = wrapMath(resultLatex, false, delimiter);
    lines.push('| ' + [when, sourceName[entry.workspace] ?? entry.workspace, escapeMarkdownTableCell(expr), escapeMarkdownTableCell(label + ' ' + result)].join(' | ') + ' |');
  }
  return lines.join('\n') + '\n';
}

export function historyLatex(entries: HistoryEntry[]): string {
  const rows = entries.map(entry => {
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
  const sourceName: Record<string, string> = { calc: '计算', solve: '求解', graph: '绘图', programmer: '程序员', ai: '云端 AI' };
  return entries.map(entry => {
    const useApprox = !!entry.preferApprox && !!entry.approxPlain;
    return '[' + (sourceName[entry.workspace] ?? entry.workspace) + '] ' + entry.inputPlain + ' ' + entry.label + ' ' + (useApprox ? entry.approxPlain : entry.exactPlain);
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

export function historyEntryToResult(entry: HistoryEntry): MathSuccess {
  return {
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
  const sourceName: Record<string, string> = { calc: '计算', solve: '求解', graph: '绘图' };
  return buildSharePayloadFromResult(historyEntryToResult(entry), {
    inputLatex: entry.inputLatex,
    inputPlain: entry.inputPlain,
    source: 'LeCalc ' + (sourceName[entry.workspace] ?? entry.workspace),
    useApprox: !!entry.preferApprox
  });
}

export function hasUsefulApprox(result: MathSuccess): boolean {
  if (!result.approxPlain || !result.approxLatex) return false;
  const normalize = (value: string) => value.replace(/\s+/g, '').replace(/\\cdot/g, '').toLowerCase();
  return normalize(result.approxPlain) !== normalize(result.exactPlain) || normalize(result.approxLatex) !== normalize(result.exactLatex);
}
