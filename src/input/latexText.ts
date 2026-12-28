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

/**
 * OCR models sometimes wrap an entire formula in \mathrm{...} or pad
 * superscripts with spaces. Remove only whole-expression wrappers; interior
 * commands such as \sin remain intact.
 */
export function normalizeRecognizedLatex(input: string): string {
  let value = input.trim();
  let changed = true;
  while (changed) {
    changed = false;
    const match = /^\\(mathrm|operatorname|text)\s*\{/.exec(value);
    if (!match) break;
    let depth = 0;
    let end = -1;
    const start = value.indexOf('{', match[0].length - 1);
    for (let i = start; i < value.length; i++) {
      const ch = value[i];
      if (ch === '\\') { i++; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) { end = i; break; }
      }
    }
    if (end === value.length - 1 && end > start) {
      value = value.slice(start + 1, end).trim();
      changed = true;
    }
  }
  value = value.replace(/\s+/g, ' ').replace(/\^\s*\{\s*/g, '^{').replace(/\s+\}/g, '}').replace(/\s*\^\s*/g, '^').trim();
  return value;
}
