#!/usr/bin/env node
/** Read-only ZIP audit of the release APK, focused on model/ORT/font weight. */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const args = process.argv.slice(2);
const allowMultipleOrt = args.includes('--allow-multiple-ort');
const supplied = args.find(arg => !arg.startsWith('--'));
const releaseDir = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'release');
const apk = supplied ? path.resolve(supplied) : (() => {
  if (!fs.existsSync(releaseDir)) return null;
  const files = fs.readdirSync(releaseDir).filter(name => /^LeCalc-.*\.apk$/.test(name) && !/-debug\.apk$/.test(name));
  return files.length ? path.join(releaseDir, files.sort((a, b) => fs.statSync(path.join(releaseDir, b)).mtimeMs - fs.statSync(path.join(releaseDir, a)).mtimeMs)[0]) : null;
})();
if (!apk || !fs.existsSync(apk)) { console.error('APK not found; pass its path or build the release APK first.'); process.exit(2); }
const buf = fs.readFileSync(apk);
let eocd = -1;
for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
  if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
}
if (eocd < 0) { console.error('ZIP end-of-central-directory not found'); process.exit(2); }
const count = buf.readUInt16LE(eocd + 10);
let pos = buf.readUInt32LE(eocd + 16);
const entries = [];
for (let i = 0; i < count; i++) {
  if (buf.readUInt32LE(pos) !== 0x02014b50) { console.error('Bad central directory entry at ' + pos); process.exit(2); }
  const method = buf.readUInt16LE(pos + 10);
  const compressed = buf.readUInt32LE(pos + 20);
  const uncompressed = buf.readUInt32LE(pos + 24);
  const nameLength = buf.readUInt16LE(pos + 28);
  const extraLength = buf.readUInt16LE(pos + 30);
  const commentLength = buf.readUInt16LE(pos + 32);
  const name = buf.subarray(pos + 46, pos + 46 + nameLength).toString('utf8');
  entries.push({ name, compressed, uncompressed, method });
  pos += 46 + nameLength + extraLength + commentLength;
}
const bucket = name => {
  if (name.startsWith('assets/public/models/')) return 'models';
  if (name.startsWith('assets/public/ort/')) return 'public-ort';
  if (name.startsWith('assets/public/assets/')) return 'web-assets';
  if (name.startsWith('assets/public/')) return 'web-other';
  if (name.startsWith('lib/')) return 'native-libs';
  if (/^classes\d*\.dex$/.test(name)) return 'dex';
  if (name.startsWith('res/')) return 'res';
  return 'other';
};
const totals = new Map();
for (const entry of entries) {
  const key = bucket(entry.name);
  const item = totals.get(key) || { compressed: 0, uncompressed: 0, files: 0 };
  item.compressed += entry.compressed; item.uncompressed += entry.uncompressed; item.files++;
  totals.set(key, item);
}
const ort = entries.filter(e => /^assets\/public\/.*ort-wasm.*\.wasm$/.test(e.name));
const font = entries.filter(e => /\.woff2$/.test(e.name));
const models = entries.filter(e => e.name.startsWith('assets/public/models/'));
const comer = models.filter(e => e.name.includes('/models/comer/'));
const mb = n => (n / 1048576).toFixed(2);
console.log('APK ' + apk);
console.log('BYTES ' + buf.length + ' (' + mb(buf.length) + ' MiB) ENTRIES ' + entries.length);
for (const [key, value] of [...totals.entries()].sort((a, b) => b[1].compressed - a[1].compressed)) {
  console.log(key.padEnd(13) + ' compressed=' + mb(value.compressed).padStart(7) + ' MB uncompressed=' + mb(value.uncompressed).padStart(7) + ' MB files=' + value.files);
}
console.log('FONTS compressed=' + mb(font.reduce((s, e) => s + e.compressed, 0)) + ' MB files=' + font.length);
console.log('ORT_WASM_COUNT ' + ort.length);
console.log('MODEL_FILES ' + models.length);
if (comer.length) {
  console.error('COMER_MODEL_PRESENT retired CoMER weights must not be packaged: ' + comer.map(e => e.name).join(', '));
  process.exitCode = 1;
}
for (const entry of ort) console.log('  ' + mb(entry.compressed).padStart(7) + ' MB compressed  ' + entry.name);
if (ort.length > 1) {
  console.error('DUPLICATE_ORT_WASM expected exactly one shared ORT wasm; pass --allow-multiple-ort only for a temporary fallback.');
  if (!allowMultipleOrt) process.exitCode = 1;
}
