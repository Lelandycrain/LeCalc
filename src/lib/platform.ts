import { Capacitor, registerPlugin } from '@capacitor/core';
import { Clipboard } from '@capacitor/clipboard';
import { Share } from '@capacitor/share';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Filesystem, Directory } from '@capacitor/filesystem';

interface ShareTargetsPlugin {
  hasShareTarget(options: { mimeType: string }): Promise<{ value: boolean }>;
}

const ShareTargets = registerPlugin<ShareTargetsPlugin>('ShareTargets');

export const isNative = () => Capacitor.isNativePlatform();

async function hasNativeShareTarget(mimeType: string): Promise<boolean> {
  try {
    const result = await ShareTargets.hasShareTarget({ mimeType });
    return result.value !== false;
  } catch {
    // If the helper is unavailable, let the platform share UI make the final decision.
    return true;
  }
}

function hasNavigatorShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

function isShareCancel(error: unknown): boolean {
  const name = error && typeof error === 'object' && 'name' in error ? String((error as { name?: unknown }).name || '') : '';
  const message = String(error);
  return /abort|cancel/i.test(name + ' ' + message);
}

/** Whether a share action can open the platform share UI instead of only copying. */
export function canShareText(): boolean {
  return isNative() || hasNavigatorShare();
}

/** Whether the current browser can share a generated PNG file. */
export function canShareImageFile(): boolean {
  if (isNative()) return true;
  if (!hasNavigatorShare() || typeof navigator.canShare !== 'function' || typeof File === 'undefined') return false;
  try {
    const probe = new File([new Uint8Array([0])], 'lecalc-share.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/** WeChat's in-app browser can forward a long-pressed image but cannot open Web Share. */
export function isWeChatMobileBrowser(userAgent?: string): boolean {
  const ua = userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  return /MicroMessenger/i.test(ua) && /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
}

/** Resolve a bundled asset (runtime wasm, icons, fonts) against the app's base URL. */
export function assetUrl(path: string): string {
  return new URL(path.replace(/^\/+/, ''), document.baseURI).href;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (isNative()) {
      await Clipboard.write({ string: text });
      return true;
    }
  } catch {
    // fall through to the browser path
  }
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export async function shareText(payload: { title?: string; text: string }): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (isNative()) {
    if (!(await hasNativeShareTarget('text/plain'))) {
      return (await copyText(payload.text)) ? 'copied' : 'failed';
    }
    try {
      await Share.share({ title: payload.title, text: payload.text, dialogTitle: payload.title });
      return 'shared';
    } catch (error) {
      if (isShareCancel(error)) return 'cancelled';
    }
  }
  try {
    if (hasNavigatorShare()) {
      await navigator.share({ title: payload.title, text: payload.text });
      return 'shared';
    }
  } catch (error) {
    if (isShareCancel(error)) return 'cancelled';
  }
  return (await copyText(payload.text)) ? 'copied' : 'failed';
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Save an exported file (CSV, PNG, ZIP). On Android write to public Documents
 * first; if that is not permitted, share a cache copy so the user can still
 * pick a destination. On the web keep the browser download. Report success
 * only after the write/share call resolved: <a download> is a no-op in an
 * Android WebView and must not be used as the native fallback.
 */
export async function exportFile(filename: string, blob: Blob): Promise<'saved' | 'shared' | 'downloaded' | 'failed'> {
  if (isNative()) {
    let data: string;
    try {
      data = await blobToBase64(blob);
    } catch {
      return 'failed';
    }
    try {
      await Filesystem.writeFile({ path: filename, data, directory: Directory.Documents, recursive: true });
      return 'saved';
    } catch {
      // Android 10 and older may not allow public Documents; fall back to sharing a cache file.
    }
    try {
      const written = await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache });
      await Share.share({ title: filename, files: [written.uri], dialogTitle: filename });
      return 'shared';
    } catch {
      return 'failed';
    }
  }
  try {
    downloadBlob(filename, blob);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}

function dataUrlToBase64(dataUrl: string): string {
  return dataUrl.slice(dataUrl.indexOf(',') + 1);
}

export async function shareImage(dataUrl: string, filename: string, title: string): Promise<'shared' | 'downloaded' | 'cancelled' | 'failed'> {
  if (isNative()) {
    try {
      const written = await Filesystem.writeFile({
        path: filename,
        data: dataUrlToBase64(dataUrl),
        directory: Directory.Cache
      });
      await Share.share({ title, files: [written.uri], dialogTitle: title });
      return 'shared';
    } catch (error) {
      // Do not fall through to an <a download> inside Android WebView: it silently does nothing.
      return isShareCancel(error) ? 'cancelled' : 'failed';
    }
  }
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], filename, { type: 'image/png' });
    if (hasNavigatorShare() && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      await navigator.share({ title, files: [file] });
      return 'shared';
    }
  } catch (error) {
    if (isShareCancel(error)) return 'cancelled';
    // otherwise fall through to download
  }
  // WeChat blocks <a download> for generated data URLs and only offers image
  // forwarding through a long-press; do not claim a download that did not happen.
  if (isWeChatMobileBrowser()) return 'failed';
  try {
    const blob = await (await fetch(dataUrl)).blob();
    downloadBlob(filename, blob);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}

/**
 * Save a generated image. On Android write to the public Documents folder first
 * (with the system share sheet as a fallback); on the web use a browser download.
 */
export async function saveImageFile(dataUrl: string, filename: string): Promise<'saved' | 'shared' | 'downloaded' | 'failed'> {
  if (isNative()) {
    const base64 = dataUrlToBase64(dataUrl);
    try {
      await Filesystem.writeFile({ path: filename, data: base64, directory: Directory.Documents, recursive: true });
      return 'saved';
    } catch {
      // Android 10 and older may not allow public Documents; fall back to sharing a cache file.
    }
    try {
      const written = await Filesystem.writeFile({ path: filename, data: base64, directory: Directory.Cache });
      await Share.share({ title: '保存图片', files: [written.uri], dialogTitle: '保存或分享图片' });
      return 'shared';
    } catch {
      return 'failed';
    }
  }
  try {
    const blob = await (await fetch(dataUrl)).blob();
    downloadBlob(filename, blob);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}

export async function shareFile(filename: string, blob: Blob, title: string): Promise<'shared' | 'downloaded' | 'failed'> {
  try {
    if (isNative()) {
      const written = await Filesystem.writeFile({ path: filename, data: await blobToBase64(blob), directory: Directory.Cache });
      await Share.share({ title, files: [written.uri], dialogTitle: title });
      return 'shared';
    }
  } catch {
    // fall through
  }
  try {
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      await navigator.share({ title, files: [file] });
      return 'shared';
    }
  } catch {
    // fall through
  }
  try {
    downloadBlob(filename, blob);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}

export async function tapHaptic(enabled: boolean) {
  if (!enabled) return;
  try {
    if (isNative()) await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // haptics are best-effort
  }
}
