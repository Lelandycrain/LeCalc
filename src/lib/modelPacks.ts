import { assetUrl } from './platform';

export const MODEL_CACHE_NAME = 'lecalc-models-v1';

export interface ModelPackFile {
  path: string;
  bytes: number;
}

export interface ModelPack {
  id: string;
  title: string;
  description: string;
  files: ModelPackFile[];
  bytes: number;
}

export interface ModelManifest {
  version: number;
  packs: ModelPack[];
}

export interface ModelPackStatus {
  cachedFiles: number;
  totalFiles: number;
  cachedBytes: number;
  totalBytes: number;
  complete: boolean;
}

export interface ModelDownloadProgress {
  doneFiles: number;
  totalFiles: number;
  bytes: number;
  totalBytes: number;
}

let manifestPromise: Promise<ModelManifest> | null = null;

export function loadModelManifest(): Promise<ModelManifest> {
  if (!manifestPromise) {
    manifestPromise = fetch(new URL('model-manifest.json', document.baseURI).toString(), { cache: 'no-store' })
      .then(response => {
        if (!response.ok) throw new Error('模型清单加载失败（' + response.status + '）');
        return response.json() as Promise<ModelManifest>;
      })
      .then(data => {
        if (!data || !Array.isArray(data.packs)) throw new Error('模型清单格式不正确');
        return data;
      })
      .catch(error => {
        manifestPromise = null;
        throw error;
      });
  }
  return manifestPromise;
}

function cacheAvailable(): boolean {
  return typeof caches !== 'undefined';
}

export async function getPackStatus(pack: ModelPack): Promise<ModelPackStatus> {
  const totalFiles = pack.files.length;
  if (!cacheAvailable() || totalFiles === 0) {
    return { cachedFiles: 0, totalFiles, cachedBytes: 0, totalBytes: pack.bytes, complete: totalFiles === 0 };
  }
  const cache = await caches.open(MODEL_CACHE_NAME);
  let cachedFiles = 0;
  let cachedBytes = 0;
  for (const file of pack.files) {
  const hit = await cache.match(assetUrl(file.path));
    if (hit) {
      cachedFiles++;
      cachedBytes += file.bytes;
    }
  }
  return { cachedFiles, totalFiles, cachedBytes, totalBytes: pack.bytes, complete: cachedFiles === totalFiles };
}

/**
 * Fetch every missing file of a pack into the shared model cache. Existing
 * files are skipped so an interrupted download can be resumed by clicking
 * again. Progress is reported continuously while a large file streams in.
 */
export async function downloadPack(pack: ModelPack, onProgress?: (progress: ModelDownloadProgress) => void): Promise<void> {
  if (!cacheAvailable()) throw new Error('当前浏览器不支持 Cache Storage，无法保存离线模型。');
  const cache = await caches.open(MODEL_CACHE_NAME);
  let doneFiles = 0;
  let completedBytes = 0;
  onProgress?.({ doneFiles, totalFiles: pack.files.length, bytes: completedBytes, totalBytes: pack.bytes });
  for (const file of pack.files) {
  const url = assetUrl(file.path);
    const existing = await cache.match(url);
    if (!existing) {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error('下载失败（' + response.status + '）：' + file.path);
      const contentType = response.headers.get('content-type') || 'application/octet-stream';
      const reader = response.body?.getReader();
      if (reader) {
        const chunks: Uint8Array[] = [];
        let received = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            onProgress?.({
              doneFiles,
              totalFiles: pack.files.length,
              bytes: completedBytes + received,
              totalBytes: pack.bytes
            });
          }
        }
        const blob = new Blob(chunks as unknown as BlobPart[], { type: contentType });
        await cache.put(url, new Response(blob, { status: 200, statusText: 'OK', headers: { 'Content-Type': contentType } }));
      } else {
        const blob = await response.blob();
        await cache.put(url, new Response(blob, { status: 200, statusText: 'OK', headers: { 'Content-Type': contentType } }));
      }
    }
    doneFiles++;
    completedBytes += file.bytes;
    onProgress?.({ doneFiles, totalFiles: pack.files.length, bytes: completedBytes, totalBytes: pack.bytes });
  }
}

export async function clearPack(pack: ModelPack): Promise<void> {
  if (!cacheAvailable()) return;
  const cache = await caches.open(MODEL_CACHE_NAME);
  for (const file of pack.files) await cache.delete(assetUrl(file.path));
}

/**
 * CoMER was removed from the product after its redistribution license could
 * not be confirmed. Delete any copy left in the shared cache by an older
 * browser build, while keeping the scanning pack intact.
 */
export async function purgeRetiredModelCache(): Promise<void> {
  if (!cacheAvailable()) return;
  try {
    const cache = await caches.open(MODEL_CACHE_NAME);
    const requests = await cache.keys();
    await Promise.all(requests
      .filter(request => new URL(request.url).pathname.includes('/models/comer/'))
      .map(request => cache.delete(request)));
  } catch {
    // The retired feature stays unavailable even if Cache Storage is blocked.
  }
}

export function formatModelSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 100) return mb.toFixed(0) + ' MB';
  return mb.toFixed(1) + ' MB';
}
