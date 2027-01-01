#!/usr/bin/env node
/** Remove generated Android web assets so removed models cannot linger in local builds. */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
for (const relative of ['android/app/src/main/assets/public', 'android/app/build/intermediates/assets']) {
  const target = path.join(root, relative);
  fs.rmSync(target, { recursive: true, force: true });
  console.log('REMOVED ' + relative);
}
