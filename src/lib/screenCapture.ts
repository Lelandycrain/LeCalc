/** Desktop browser screen capture and clipboard images, local-only. */
import { isNative } from './platform';

const MAX_CAPTURE_SIDE = 2560;

export function canCaptureScreen(): boolean {
  return typeof navigator !== 'undefined'
    && !isNative()
    && !!navigator.mediaDevices
    && typeof navigator.mediaDevices.getDisplayMedia === 'function';
}

export function canReadClipboardImage(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.clipboard && typeof navigator.clipboard.read === 'function';
}

function imageExtension(type: string): string {
  return type === 'image/jpeg' ? 'jpg' : (type.split('/')[1] || 'png').replace(/[^a-z0-9]/gi, '');
}

export async function captureScreenImage(): Promise<File | null> {
  if (!canCaptureScreen()) throw new Error('unsupported');
  let stream: MediaStream | null = null;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    video.srcObject = stream;
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error('capture stream failed'));
    });
    await video.play();
    const sourceWidth = video.videoWidth;
    const sourceHeight = video.videoHeight;
    if (!sourceWidth || !sourceHeight) throw new Error('capture stream has no frame');
    const scale = Math.min(1, MAX_CAPTURE_SIDE / Math.max(sourceWidth, sourceHeight));
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('capture canvas unavailable');
    ctx.drawImage(video, 0, 0, width, height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('capture image unavailable');
    return new File([blob], 'lecalc-screenshot.png', { type: 'image/png' });
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    if (name === 'NotAllowedError' || name === 'AbortError') return null;
    throw error;
  } finally {
    if (stream) for (const track of stream.getTracks()) track.stop();
    video.pause();
    video.srcObject = null;
  }
}

export async function readClipboardImage(): Promise<File | null> {
  if (!canReadClipboardImage()) throw new Error('unsupported');
  const items = await navigator.clipboard.read();
  for (const item of items) {
    const type = item.types.find(candidate => candidate.startsWith('image/'));
    if (!type) continue;
    const blob = await item.getType(type);
    if (blob) return new File([blob], 'lecalc-clipboard.' + imageExtension(type), { type });
  }
  return null;
}
