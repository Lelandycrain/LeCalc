import { stripSizeCommands } from '../math/percent';

export interface Assignment {
  name: string;
  rhs: string;
}

/** A single-variable assignment like a = 2 + 1; equations such as x^2 = 4 are not assignments. */
export function extractAssignment(latex: string): Assignment | null {
  const source = stripSizeCommands(latex).trim();
  const match = /^([a-zA-Z])\s*=\s*([\s\S]+)$/.exec(source);
  if (!match) return null;
  const rhs = match[2].trim();
  if (/[=<>]|\\le\b|\\ge\b|\\ne\b/.test(rhs)) return null;
  return { name: match[1], rhs };
}

const LITERAL_COMMANDS = new Set(['operatorname', 'mathrm', 'text', 'textnormal', 'textbf', 'mbox']);

/**
 * Replaces simple named variables in a LaTeX expression while leaving LaTeX
 * command names (sin, ln, operatorname{...}) intact. Values are parenthesized.
 */
export function substituteVariables(latex: string, variables: Map<string, string>): string {
  const source = stripSizeCommands(latex);
  let out = '';
  let index = 0;
  while (index < source.length) {
    const ch = source[index];
    if (ch === '\\') {
      const match = /^\\[a-zA-Z]+|^\\./.exec(source.slice(index));
      const command = match ? match[0] : ch;
      out += command;
      index += command.length;
      if (LITERAL_COMMANDS.has(command.slice(1))) {
        let cursor = index;
        while (cursor < source.length && /\s/.test(source[cursor])) { out += source[cursor]; cursor++; }
        if (source[cursor] === '{') {
          let depth = 0;
          for (let i = cursor; i < source.length; i++) {
            const current = source[i];
            if (current === '{') depth++;
            else if (current === '}') {
              depth--;
              if (depth === 0) { cursor = i + 1; break; }
            }
          }
          out += source.slice(index, cursor);
          index = cursor;
        }
      }
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      let cursor = index;
      while (cursor < source.length && /[A-Za-z]/.test(source[cursor])) cursor++;
      const token = source.slice(index, cursor);
      if (token.length === 1) {
        const value = variables.get(token);
        out += value !== undefined ? '\\left(' + value + '\\right)' : token;
      } else {
        // A bare multi-letter token is most often adjacent variables (xy).
        for (const letter of token) {
          const value = variables.get(letter);
          out += value !== undefined ? '\\left(' + value + '\\right)' : letter;
        }
      }
      index = cursor;
      continue;
    }
    out += ch;
    index++;
  }
  return out;
}
