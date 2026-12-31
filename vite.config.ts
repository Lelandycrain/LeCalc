import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

interface ManifestFile { path: string; bytes: number }
interface ManifestPack { id: string; title: string; description: string; directories: string[]; files: ManifestFile[]; bytes: number }

const MODEL_PACK_INFO = [
  { id: 'scan', title: '公式扫描', description: 'Pix2Text MFR 1.5：把印刷体公式图片识别为 LaTeX。', directories: ['models/pix2text-mfr-1.5'] },
  { id: 'handwriting', title: '手写识别', description: 'CoMER / ink-on：把手写笔画识别为公式；ONNX Runtime 已随应用预缓存。', directories: ['models/comer'] }
];

const publicDirectory = fileURLToPath(new URL('./public', import.meta.url));

function listPublicFiles(directory: string): ManifestFile[] {
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  const files: ManifestFile[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...listPublicFiles(full));
    else if (entry.isFile()) {
      const bytes = statSync(full).size;
      files.push({ path: relative(publicDirectory, full).split(sep).join('/'), bytes });
    }
  }
  return files;
}

function buildModelManifest(): { version: number; packs: ManifestPack[] } {
  const packs = MODEL_PACK_INFO.map(info => {
    const files = info.directories.flatMap(directory => listPublicFiles(join(publicDirectory, directory)));
    return { ...info, files, bytes: files.reduce((sum, file) => sum + file.bytes, 0) };
  });
  return { version: 1, packs };
}

function modelManifestPlugin(): Plugin {
  const manifest = JSON.stringify(buildModelManifest(), null, 2);
  return {
    name: 'lecalc-model-manifest',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = (request.url ?? '').split('?')[0];
        if (pathname !== '/model-manifest.json' && !pathname.endsWith('/model-manifest.json')) { next(); return; }
        response.statusCode = 200;
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        response.end(manifest);
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'model-manifest.json', source: manifest });
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    modelManifestPlugin(),
    // Both OCR engines use the ORT runtime in public/ort. Drop the duplicate
    // wasm files that Vite would otherwise emit from the package imports; the
    // engines point ort.env.wasm.wasmPaths at public/ort at runtime.
    {
      name: 'lecalc-strip-bundled-ort-wasm',
      enforce: 'post',
      generateBundle(_options, bundle) {
        for (const fileName of Object.keys(bundle)) {
          if (/^assets\/ort-wasm-.*\.wasm$/.test(fileName)) delete bundle[fileName];
        }
      }
    },
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'],
      manifest: {
        name: 'LeCalc 全功能数学工作台',
        short_name: 'LeCalc',
      description: '自然书写计算、程序员、求解、绘图、统计、矩阵与向量、数据表格、工具、笔记与离线识别',
        theme_color: '#d9541f',
        background_color: '#f5f1e8',
        display: 'standalone',
        orientation: 'any',
        start_url: './#/calc',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,ico,woff,woff2,ttf,wasm,json,onnx}'],
        // Model weights (about 199 MB) are cached on demand into the same
        // named cache as the in-app model manager. The ONNX runtime and all
        // shell assets stay precached so the app itself works offline at once.
        globIgnores: ['models/**'],
        maximumFileSizeToCacheInBytes: 160 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /\/models\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'lecalc-models-v1',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 64, maxAgeSeconds: 60 * 60 * 24 * 365 * 2 }
            }
          }
        ]
      }
    })
  ],
  optimizeDeps: {
    include: ['pix2text-mfr-web', 'ink-on/core']
  },
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
  worker: { format: 'es' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
});
