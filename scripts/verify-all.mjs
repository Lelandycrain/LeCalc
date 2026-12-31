#!/usr/bin/env node
/**
 * Spawns independent child processes to verify LeCalc without manual testing.
 * Usage: pnpm verify:all [--rounds=N] [--skip-offline]
 *
 * The functional browser suite is run for N rounds (default 2) against an
 * isolated preview server on a free port. Layout and offline checks use the
 * same server. Nothing is published or installed by this command.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const cli = process.argv.slice(2);
const skipOffline = cli.includes('--skip-offline');
const roundsArg = cli.find(arg => arg.startsWith('--rounds='));
const rounds = Math.max(1, Number(roundsArg?.split('=')[1] || process.env.VERIFY_ROUNDS || 2));
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');

function pnpmCommand() {
  const execPath = process.env.npm_execpath;
  if (execPath && /\.(mjs|cjs|js)$/i.test(execPath)) return [process.execPath, [execPath]];
  return [process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', []];
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

function get(url) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, response => {
      response.resume();
      resolve(response.statusCode || 0);
    });
    request.on('error', reject);
    request.setTimeout(1000, () => request.destroy(new Error('timeout')));
  });
}

async function waitForServer(url, child, timeoutMs = 120000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (child.exitCode !== null) throw new Error('preview server exited with code ' + child.exitCode);
    try {
      const status = await get(url);
      if (status >= 200 && status < 500) return;
    } catch {
      // not ready yet
    }
    await new Promise(resolve => setTimeout(resolve, 400));
  }
  throw new Error('preview server did not become ready at ' + url);
}

const port = await getFreePort();
const baseURL = 'http://127.0.0.1:' + port;
const env = { ...process.env, CI: 'true', BASE_URL: baseURL, PW_CHANNEL: process.env.PW_CHANNEL || 'chrome' };
let preview = null;
const failures = [];

function record(name, result) {
  if (result.error) {
    console.error('SPAWN_ERROR', name, result.error.message);
    failures.push(name);
    return false;
  }
  if (result.status !== 0) {
    console.error('STEP_FAILED', name, 'exit=' + result.status);
    failures.push(name);
    return false;
  }
  console.log('STEP_OK', name);
  return true;
}

function runPnpm(label, args) {
  const [command, prefix] = pnpmCommand();
  console.log('\n=== ' + label + ' ===');
  return record(label, spawnSync(command, [...prefix, ...args], { cwd: root, env, stdio: 'inherit' }));
}

function runNode(label, scriptPath, args = [], extraEnv = {}) {
  console.log('\n=== ' + label + ' ===');
  return record(label, spawnSync(process.execPath, [scriptPath, ...args], { cwd: root, env: { ...env, ...extraEnv }, stdio: 'inherit' }));
}

try {
  if (!runNode('architecture boundaries', path.join(root, 'scripts', 'check-architecture.mjs'))) throw new Error('architecture check failed');
  if (!runPnpm('typecheck', ['typecheck'])) throw new Error('typecheck failed');
  if (!runPnpm('unit tests', ['test'])) throw new Error('unit tests failed');
  if (!runPnpm('web build', ['build'])) throw new Error('build failed');
  const distAssets = path.join(root, 'dist', 'assets');
  const emittedOrt = fs.readdirSync(distAssets).filter(name => /^ort-wasm-.*\.wasm$/.test(name));
  const sharedOrt = fs.readdirSync(path.join(root, 'dist', 'ort')).filter(name => name.endsWith('.wasm'));
  if (emittedOrt.length || sharedOrt.length !== 1) {
    throw new Error('unexpected ORT wasm layout: bundled=' + emittedOrt.join(',') + ' shared=' + sharedOrt.join(','));
  }
  console.log('ORT_ASSETS single shared=' + sharedOrt[0]);

  console.log('\n=== start isolated preview on ' + baseURL + ' ===');
  preview = spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
  preview.stdout.on('data', chunk => process.stdout.write('[preview] ' + chunk.toString()));
  preview.stderr.on('data', chunk => process.stderr.write('[preview] ' + chunk.toString()));
  await waitForServer(baseURL, preview);

  for (let round = 1; round <= rounds; round++) {
    if (!runPnpm('Playwright functional round ' + round + '/' + rounds, ['exec', 'playwright', 'test'])) {
      throw new Error('Playwright functional round ' + round + ' failed');
    }
  }
  const layouts = path.join(root, 'scripts', 'check-layouts.mjs');
  if (!runNode('responsive layout matrix (Chinese)', layouts)) throw new Error('Chinese layout checks failed');
  if (!runNode('responsive layout matrix (English)', layouts, [], { CHECK_LANGUAGE: 'en' })) throw new Error('English layout checks failed');
  if (!skipOffline) {
    if (!runNode('offline PWA and local model checks', path.join(root, 'scripts', 'check-offline.mjs'))) throw new Error('offline checks failed');
  } else {
    console.log('SKIP offline checks (--skip-offline)');
  }
} catch (error) {
  console.error('\nVERIFY_ALL_FAILED:', error instanceof Error ? error.message : String(error));
  failures.push('orchestrator');
} finally {
  if (preview && preview.exitCode === null) {
    preview.kill();
    // Give Vite a moment to release the port; on Windows kill() maps to TerminateProcess.
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

if (failures.length) {
  console.error('\nVERIFY_ALL_FAILED_STEPS', JSON.stringify(failures));
  process.exitCode = 1;
} else {
  console.log('\nVERIFY_ALL_PASSED rounds=' + rounds + ' offline=' + !skipOffline + ' base=' + baseURL);
}
