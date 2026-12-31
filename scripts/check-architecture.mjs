#!/usr/bin/env node
/** Keep src/core reusable outside the browser/Capacitor app. */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const core = path.join(root, 'src', 'core');
const allowedBare = new Set(['@cortex-js/compute-engine', 'nerdamer', 'vitest']);
const errors = [];

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

for (const file of walk(core)) {
  const rel = path.relative(root, file).replaceAll('\\', '/');
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/(?:from\s*|import\s*\(\s*)(['"])([^'"]+)\1/g)) {
    const spec = match[2];
    if (spec.startsWith('.')) {
      const target = path.resolve(path.dirname(file), spec.split('?')[0]);
      const relative = path.relative(core, target);
      if (relative.startsWith('..') || path.isAbsolute(relative)) errors.push(rel + ': core must not import outside src/core: ' + spec);
    } else if (!allowedBare.has(spec)) {
      errors.push(rel + ': core must not import platform/UI dependency: ' + spec);
    }
  }
  const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const forbidden = [
    [/\b(?:document|window|navigator)\s*\./, 'DOM global access'],
    [/\b(?:localStorage|sessionStorage|indexedDB)\b/, 'browser storage'],
    [/\bfetch\s*\(/, 'fetch'],
    [/\bnew\s+(?:Worker|AbortController|TextDecoder|TextEncoder|ReadableStream|Response|Image)\b/, 'browser/transport constructor'],
    [/\bXMLHttpRequest\b/, 'XMLHttpRequest']
  ];
  for (const [pattern, label] of forbidden) {
    if (pattern.test(withoutComments)) errors.push(rel + ': forbidden ' + label);
  }
}

if (errors.length) {
  console.error('ARCHITECTURE_FAILED');
  for (const error of errors) console.error(' - ' + error);
  process.exit(1);
}
console.log('ARCHITECTURE_OK core files=' + walk(core).length + ' bare imports=' + [...allowedBare].join(','));
