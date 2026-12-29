import fs from 'node:fs';
import path from 'node:path';

/**
 * Capacitor copies the complete web dist into the Android assets. The speech
 * and scan models are downloaded on demand from the public PWA origin, so
 * remove those two packs from the APK build tree after every cap sync.
 * The small CoMER handwriting model stays bundled.
 */
const modelsRoot = path.resolve('android/app/src/main/assets/public/models');
let removed = 0;
for (const name of ['whisper-base', 'pix2text-mfr-1.5']) {
  const target = path.join(modelsRoot, name);
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
    console.log('Removed from Android assets:', path.relative(process.cwd(), target));
    removed++;
  }
}
if (removed === 0) console.log('No on-demand model directories found in Android assets (already stripped).');
