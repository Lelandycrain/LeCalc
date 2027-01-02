import { useEffect, useRef, useState } from 'react';
import { Camera, ClipboardPaste, ImagePlus, LoaderCircle, MonitorUp, ScanLine, SplitSquareHorizontal, Trash2, Wand2 } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MathFormula } from '../components/MathFormula';
import { Camera as DeviceCamera } from '@capacitor/camera';
import { assetUrl, isNative } from '../lib/platform';
import { useToastStore } from '../store/toastStore';
import { canCaptureScreen, canReadClipboardImage, captureScreenImage, readClipboardImage } from '../lib/screenCapture';
import { newId } from '../store/appStore';
import { chooseBetterRecognizedLatex, isUncertainRecognizedLatex, normalizeRecognizedLatex } from '../core/input/latexText';
import { MODEL_CACHE_NAME } from '../lib/modelPacks';
import { clampRect, defaultQuad, detectDocumentQuad, detectFormulaRegions, FULL_IMAGE, isConvexQuad, quadBounds, warpQuadPixels, type ScanQuad, type ScanRect } from '../core/input/scanCrop';

let recognizerPromise: Promise<any> | null = null;
let recognizerInstance: any = null;

async function getOcrRecognizer(): Promise<any> {
  if (!recognizerPromise) {
    recognizerPromise = (async () => {
      const mod = await import('pix2text-mfr-web');
      const loaded = await mod.MfrRecognizer.load({ modelBaseUrl: assetUrl('models/pix2text-mfr-1.5'), cacheName: MODEL_CACHE_NAME, executionProviders: ['wasm'], wasmPaths: assetUrl('ort/') });
      recognizerInstance = loaded;
      return loaded;
    })().catch(error => {
      recognizerPromise = null;
      throw error;
    });
  }
  return recognizerPromise;
}

/** Drop the recognizer sessions when leaving the scan panel so WebView memory is released. */
function releaseOcrRecognizer(): void {
  recognizerPromise = null;
  const instance = recognizerInstance;
  recognizerInstance = null;
  for (const session of [instance?.encoder, instance?.decoder]) {
    try {
      const result = session?.release?.();
      if (result && typeof result.catch === 'function') result.catch(() => undefined);
    } catch { /* best effort */ }
  }
}

interface LoadedImage {
  file: File;
  url: string;
  width: number;
  height: number;
}

interface ScanRegion {
  id: string;
  rect: ScanRect;
  latex: string;
  status: 'pending' | 'recognizing' | 'done' | 'error';
  error?: string;
  /** Set when the OCR result looks structurally suspicious; the user should check it. */
  warning?: string;
  /** Pre-warped perspective crop; rect regions crop from the original image instead. */
  file?: File;
}

const QUAD_CORNERS: Array<keyof ScanQuad> = ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'];

interface ScanPanelProps {
  open: boolean;
  onClose: () => void;
  onInsert?: (latex: string) => void;
  /** 'question' prepares a cropped/perspective image for Cloud AI instead of recognizing formulas. */
  mode?: 'formula' | 'question';
  onUseImage?: (file: File) => void;
}

const MAX_CROP_SIDE = 1600;
const DETECT_SIDE = 520;
const OCR_WARNING = '识别结果可能有误，请对照原图核对，可直接修改 LaTeX 或点“重试”。';

function percent(value: number): string {
  return (Math.min(1, Math.max(0, value)) * 100).toFixed(3) + '%';
}

function regionStyle(rect: ScanRect) {
  return { left: percent(rect.x), top: percent(rect.y), width: percent(rect.width), height: percent(rect.height) };
}

async function cropToFile(image: HTMLImageElement, rect: ScanRect): Promise<File> {
  const safe = clampRect(rect);
  const sourceX = Math.round(safe.x * image.naturalWidth);
  const sourceY = Math.round(safe.y * image.naturalHeight);
  const sourceW = Math.max(1, Math.round(safe.width * image.naturalWidth));
  const sourceH = Math.max(1, Math.round(safe.height * image.naturalHeight));
  const scale = Math.min(1, MAX_CROP_SIDE / Math.max(sourceW, sourceH));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sourceW * scale));
  canvas.height = Math.max(1, Math.round(sourceH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器无法创建裁剪画布');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, sourceX, sourceY, sourceW, sourceH, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('裁剪结果无法生成');
  return new File([blob], 'lecalc-scan-crop.png', { type: 'image/png' });
}

async function warpQuadToFile(image: HTMLImageElement, quad: ScanQuad): Promise<File> {
  if (!isConvexQuad(quad)) throw new Error('四个角需要围成凸四边形，请调整四角后再试。');
  const naturalWidth = image.naturalWidth;
  const naturalHeight = image.naturalHeight;
  const scale = Math.min(1, MAX_CROP_SIDE / Math.max(naturalWidth, naturalHeight));
  const sourceWidth = Math.max(1, Math.round(naturalWidth * scale));
  const sourceHeight = Math.max(1, Math.round(naturalHeight * scale));
  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = sourceWidth;
  sourceCanvas.height = sourceHeight;
  const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sourceCtx) throw new Error('浏览器无法创建透视裁剪画布');
  sourceCtx.fillStyle = '#ffffff';
  sourceCtx.fillRect(0, 0, sourceWidth, sourceHeight);
  sourceCtx.drawImage(image, 0, 0, sourceWidth, sourceHeight);
  const sourcePixels = sourceCtx.getImageData(0, 0, sourceWidth, sourceHeight);
  const warped = warpQuadPixels(sourcePixels.data, sourceWidth, sourceHeight, quad, MAX_CROP_SIDE);
  if (!warped) throw new Error('透视裁剪没有成功，请调整四角后重试。');
  const outCanvas = document.createElement('canvas');
  outCanvas.width = warped.width;
  outCanvas.height = warped.height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('浏览器无法创建透视输出画布');
  const outPixels = outCtx.createImageData(warped.width, warped.height);
  outPixels.data.set(warped.data);
  outCtx.putImageData(outPixels, 0, 0);
  const blob = await new Promise<Blob | null>(resolve => outCanvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('透视裁剪结果无法生成');
  return new File([blob], 'lecalc-scan-perspective.png', { type: 'image/png' });
}

/**
 * Second-pass input for uncertain OCR results: normalize exposure and
 * contrast on a grayscale copy. This keeps the same geometry while making
 * faint glyphs and limits easier for the small MFR model to read.
 */
async function enhanceScanFile(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('scan image load failed'));
      image.src = url;
    });
    const scale = Math.min(1, MAX_CROP_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('scan contrast canvas unavailable');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
    const pixels = ctx.getImageData(0, 0, width, height);
    const data = pixels.data;
    const luminance = new Uint8Array(width * height);
    const histogram = new Array<number>(256).fill(0);
    for (let i = 0, p = 0; i < luminance.length; i++, p += 4) {
      const value = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
      luminance[i] = value;
      histogram[value]++;
    }
    const percentile = (fraction: number) => {
      let cumulative = 0;
      for (let value = 0; value < 256; value++) {
        cumulative += histogram[value];
        if (cumulative >= luminance.length * fraction) return value;
      }
      return 255;
    };
    const low = percentile(0.005);
    const high = percentile(0.995);
    const range = Math.max(1, high - low);
    for (let i = 0, p = 0; i < luminance.length; i++, p += 4) {
      const value = Math.max(0, Math.min(255, Math.round(((luminance[i] - low) * 255) / range)));
      data[p] = value;
      data[p + 1] = value;
      data[p + 2] = value;
      data[p + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('scan contrast image unavailable');
    return new File([blob], 'lecalc-scan-contrast.png', { type: 'image/png' });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Run the local MFR model, retrying the same geometry with normalized contrast
 * only when the first result looks truncated or structurally suspicious.
 */
async function recognizeScanFile(recognizer: any, file: File): Promise<{ text: string; uncertain: boolean }> {
  const first = normalizeRecognizedLatex((await recognizer.recognize(file, { maxNewTokens: 320 })).text || '');
  if (!first || !isUncertainRecognizedLatex(first)) return { text: first, uncertain: false };
  let second = '';
  try {
    const enhanced = await enhanceScanFile(file);
    second = normalizeRecognizedLatex((await recognizer.recognize(enhanced, { maxNewTokens: 320 })).text || '');
  } catch {
    // Keep the first candidate; the user can still retry or edit the LaTeX.
  }
  const text = chooseBetterRecognizedLatex(first, second);
  return { text, uncertain: isUncertainRecognizedLatex(text) };
}

async function readDetectionPixels(image: HTMLImageElement): Promise<ScanRect[] | null> {
  const scale = Math.min(1, DETECT_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  return detectFormulaRegions(pixels.data, width, height);
}

function detectQuadFromImage(image: HTMLImageElement): ScanQuad | null {
  try {
    const scale = Math.min(1, 320 / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(image, 0, 0, width, height);
    return detectDocumentQuad(context.getImageData(0, 0, width, height).data, width, height);
  } catch {
    return null;
  }
}

export function ScanPanel({ open, onClose, onInsert, mode = 'formula', onUseImage }: ScanPanelProps) {
  const questionMode = mode === 'question';
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const imageRef = useRef<LoadedImage | null>(null);
  const loadSeqRef = useRef(0);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number } | null>(null);
  const quadDragRef = useRef<{ pointerId: number; corner: keyof ScanQuad } | null>(null);
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [regions, setRegions] = useState<ScanRegion[]>([]);
  const [selection, setSelection] = useState<ScanRect | null>(null);
  const [quadMode, setQuadMode] = useState(false);
  const [quad, setQuad] = useState<ScanQuad>(defaultQuad());
  const [quadNotice, setQuadNotice] = useState('');
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'recognizing' | 'preparing'>('idle');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [captureBusy, setCaptureBusy] = useState(false);
  const [pendingImage, setPendingImage] = useState<{ file: File; url: string } | null>(null);
  const toast = useToastStore(state => state.showToast);
  const pendingRef = useRef<{ file: File; url: string } | null>(null);
  imageRef.current = image;

  const rerunQuadDetection = () => {
    const current = imgRef.current;
    if (!current) return;
    const detected = detectQuadFromImage(current);
    setQuad(detected ?? defaultQuad());
    setQuadNotice(detected ? '已自动识别纸张边缘，可继续拖动四角微调。' : '未检测到明显边缘，已使用默认四角，可手动调整。');
  };
  const busy = phase !== 'idle';
  const controlsBusy = busy || captureBusy;
  const captureSupported = canCaptureScreen();

  useEffect(() => {
    if (open) return;
    loadSeqRef.current++;
    imgRef.current = null;
    dragRef.current = null;
    setImage(prev => { if (prev) URL.revokeObjectURL(prev.url); return null; });
    setRegions([]);
    setSelection(null);
    setQuadMode(false);
    setQuad(defaultQuad());
    setQuadNotice('');
    setActiveRegionId(null);
    const pending = pendingRef.current;
    if (pending) URL.revokeObjectURL(pending.url);
    pendingRef.current = null;
    setPendingImage(null);
    setError(null);
    setPhase('idle');
    setProgress(null);
  }, [open]);

  useEffect(() => () => {
    loadSeqRef.current++;
    const current = imageRef.current;
    if (current) URL.revokeObjectURL(current.url);
    const pending = pendingRef.current;
    if (pending) URL.revokeObjectURL(pending.url);
    releaseOcrRecognizer();
  }, []);

  const replacePending = (file: File | null) => {
    const previous = pendingRef.current;
    const next = file ? { file, url: URL.createObjectURL(file) } : null;
    pendingRef.current = next;
    setPendingImage(next);
    if (previous) URL.revokeObjectURL(previous.url);
  };

  const loadChosenFile = async (chosen: File) => {
    if (!chosen.type.startsWith('image/')) {
      setError('请选择一张图片（JPG、PNG 或手机照片）。');
      return;
    }
    if (chosen.size > 25 * 1024 * 1024) {
      setError('图片超过 25 MB，请裁剪或降低分辨率后再试。');
      return;
    }
    const seq = ++loadSeqRef.current;
    const url = URL.createObjectURL(chosen);
    const loader = new Image();
    try {
      await new Promise<void>((resolve, reject) => {
        loader.onload = () => resolve();
        loader.onerror = () => reject(new Error('image load failed'));
        loader.src = url;
      });
    } catch {
      URL.revokeObjectURL(url);
      if (seq === loadSeqRef.current) setError('这张图片无法读取，请换一张 JPG 或 PNG。');
      return;
    }
    if (seq !== loadSeqRef.current) {
      URL.revokeObjectURL(url);
      return;
    }
    setImage(prev => { if (prev) URL.revokeObjectURL(prev.url); return { file: chosen, url, width: loader.naturalWidth, height: loader.naturalHeight }; });
    imgRef.current = loader;
    if (questionMode) replacePending(chosen);
    const detected = detectQuadFromImage(loader);
    setRegions([]);
    setSelection(null);
    setQuadMode(false);
    setQuad(detected ?? defaultQuad());
    setQuadNotice(detected ? '已自动识别纸张边缘，可继续拖动四角微调。' : '未检测到明显边缘，已使用默认四角，可手动调整。');
    setActiveRegionId(null);
    setError(null);
    setPhase('idle');
    setProgress(null);
  };

  const pickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    void loadChosenFile(chosen);
  };

  const explainCameraUnavailable = async () => {
    let message = '没有选择图片。可以重试“拍照”，或改用“从相册 / 文件选择”。';
    if (isNative()) {
      try {
        const permission = await DeviceCamera.checkPermissions();
        if (permission.camera !== 'granted') {
          message = '没有获得相机权限。请在系统设置中允许 LeCalc 使用相机后重试，或改用“从相册 / 文件选择”。';
        }
      } catch {
        // Keep the generic message when the native permission state cannot be read.
      }
    }
    toast(message);
  };

  useEffect(() => {
    if (!open) return;
    const input = cameraRef.current;
    if (!input) return;
    const onCancel = () => void explainCameraUnavailable();
    input.addEventListener('cancel', onCancel);
    return () => input.removeEventListener('cancel', onCancel);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPaste = (event: ClipboardEvent) => {
      if (busy || captureBusy) return;
      const files = Array.from(event.clipboardData?.files ?? []).filter(file => file.type.startsWith('image/'));
      if (!files.length) return;
      event.preventDefault();
      void loadChosenFile(files[0]);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [open, busy, captureBusy]);

  const captureScreen = async () => {
    if (busy || captureBusy || !captureSupported) return;
    setCaptureBusy(true);
    setError(null);
    try {
      const file = await captureScreenImage();
      if (file) await loadChosenFile(file);
    } catch {
      setError('屏幕截图没有成功，请确认浏览器允许捕获，或直接按 Ctrl+V 粘贴截图。');
    } finally {
      setCaptureBusy(false);
    }
  };

  const pasteImage = async () => {
    if (busy || captureBusy) return;
    setError(null);
    if (!canReadClipboardImage()) {
      toast('当前浏览器不能直接读取剪贴板图片，请直接按 Ctrl+V 粘贴。');
      return;
    }
    try {
      const file = await readClipboardImage();
      if (file) await loadChosenFile(file);
      else toast('剪贴板里没有图片；请先截图，或按 Ctrl+V 粘贴。');
    } catch {
      toast('无法读取剪贴板图片，请直接按 Ctrl+V 粘贴。');
    }
  };

  const recognizeBatch = async (targets: ScanRegion[]) => {
    const currentImage = imgRef.current;
    if (!currentImage || !image || targets.length === 0) return;
    setError(null);
    setPhase('loading');
    setProgress({ done: 0, total: targets.length });
    const ids = new Set(targets.map(target => target.id));
    setRegions(prev => prev.map(region => ids.has(region.id) ? { ...region, status: 'recognizing', error: undefined, warning: undefined } : region));
    try {
      const recognizer = await getOcrRecognizer();
      setPhase('recognizing');
      let done = 0;
      for (const target of targets) {
        try {
          const cropped = target.file ?? await cropToFile(currentImage, target.rect);
          const { text, uncertain } = await recognizeScanFile(recognizer, cropped);
          if (!text) {
            setRegions(prev => prev.map(region => region.id === target.id ? { ...region, status: 'error', error: '没有从选区里读出公式。请把选区框得更贴近公式，或换一张更清晰的图片。', warning: undefined } : region));
          } else {
            setRegions(prev => prev.map(region => region.id === target.id ? { ...region, latex: text, status: 'done', error: undefined, warning: uncertain ? OCR_WARNING : undefined } : region));
            setActiveRegionId(target.id);
          }
        } catch (err) {
          const message = err instanceof Error ? err.message.slice(0, 140) : '未知原因';
          setRegions(prev => prev.map(region => region.id === target.id ? { ...region, status: 'error', error: '这个选区识别没有完成：' + message, warning: undefined } : region));
        }
        done++;
        setProgress({ done, total: targets.length });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message.slice(0, 140) : '未知原因';
        setError('扫描识别引擎没有完成：' + message + '。请确认 models/pix2text-mfr-1.5 文件完整；Web 版可在“设置 → 离线模型”下载公式扫描离线包。');
      setRegions(prev => prev.map(region => ids.has(region.id) && region.status === 'recognizing' ? { ...region, status: 'error', error: '识别模型没有加载成功。' } : region));
    } finally {
      setPhase('idle');
    }
  };

  const addAndRecognize = (rect: ScanRect, previous: ScanRegion[] = regions) => {
    const target: ScanRegion = { id: newId('region'), rect, latex: '', status: 'pending' };
    setRegions([...previous, target]);
    setActiveRegionId(target.id);
    setSelection(null);
    void recognizeBatch([target]);
  };

  const recognizeFullImage = () => {
    if (!image || busy) {
      if (!image) setError('先拍照或选择一张包含公式的图片。');
      return;
    }
    addAndRecognize(FULL_IMAGE);
  };

  const recognizeSelection = () => {
    if (!image || busy) return;
    if (!selection || selection.width < 0.02 || selection.height < 0.02) {
      setError('先在图片上拖动框出一条公式，再点“识别选区”。');
      return;
    }
    addAndRecognize(clampRect(selection));
  };

  const autoSplit = async () => {
    if (!image || busy) return;
    if (!imgRef.current) {
      setError('图片还没准备好，请稍后再试。');
      return;
    }
    setError(null);
    try {
      const rects = await readDetectionPixels(imgRef.current);
      if (!rects || rects.length === 0) {
        setError('没有自动检测到分开的公式或分栏。可以直接拖拽框选一条公式，或开启“四角透视”调整后识别。');
        return;
      }
      const targets: ScanRegion[] = rects.map(rect => ({ id: newId('region'), rect, latex: '', status: 'pending' }));
      setRegions(prev => [...prev, ...targets]);
      setActiveRegionId(targets[0].id);
      setSelection(null);
      void recognizeBatch(targets);
    } catch {
      setError('自动拆分没有完成，请改用拖拽框选。');
    }
  };

  const removeRegion = (id: string) => {
    if (busy) return;
    setRegions(prev => prev.filter(region => region.id !== id));
    if (activeRegionId === id) setActiveRegionId(null);
  };

  const setRegionLatex = (id: string, latex: string) => {
    setRegions(prev => prev.map(region => region.id === id ? { ...region, latex, warning: undefined } : region));
  };

  const clearImage = () => {
    if (busy) return;
    loadSeqRef.current++;
    imgRef.current = null;
    setImage(prev => { if (prev) URL.revokeObjectURL(prev.url); return null; });
    setRegions([]);
    setSelection(null);
    setQuadMode(false);
    setQuad(defaultQuad());
    setActiveRegionId(null);
    replacePending(null);
    setError(null);
    setProgress(null);
  };

  const pointerPosition = (event: React.PointerEvent<Element>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / Math.max(1, rect.height)))
    };
  };

  const startSelection = (event: React.PointerEvent<HTMLDivElement>) => {
    if (busy || !image || quadMode) return;
    event.preventDefault();
    const point = pointerPosition(event);
    dragRef.current = { pointerId: event.pointerId, startX: point.x, startY: point.y };
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* optional */ }
    setSelection({ x: point.x, y: point.y, width: 0, height: 0 });
  };

  const moveSelection = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = pointerPosition(event);
    setSelection(clampRect({
      x: Math.min(drag.startX, point.x),
      y: Math.min(drag.startY, point.y),
      width: Math.abs(point.x - drag.startX),
      height: Math.abs(point.y - drag.startY)
    }));
  };

  const endSelection = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const point = pointerPosition(event);
    const rect = clampRect({
      x: Math.min(drag.startX, point.x),
      y: Math.min(drag.startY, point.y),
      width: Math.abs(point.x - drag.startX),
      height: Math.abs(point.y - drag.startY)
    });
    setSelection(rect.width >= 0.02 && rect.height >= 0.02 ? rect : null);
  };

  const startQuadDrag = (event: React.PointerEvent<SVGSVGElement>) => {
    if (busy || !image || !quadMode) return;
    const corner = (event.target as Element).getAttribute('data-corner') as keyof ScanQuad | null;
    if (!corner) return;
    event.preventDefault();
    event.stopPropagation();
    quadDragRef.current = { pointerId: event.pointerId, corner };
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* optional */ }
  };

  const moveQuad = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = quadDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = pointerPosition(event);
    setQuad(current => ({ ...current, [drag.corner]: point }));
  };

  const endQuad = (event: React.PointerEvent<SVGSVGElement>) => {
    if (quadDragRef.current?.pointerId === event.pointerId) quadDragRef.current = null;
  };

  const recognizePerspective = async () => {
    const currentImage = imgRef.current;
    if (!image || busy || !currentImage) return;
    if (!isConvexQuad(quad)) {
      setError('四个角需要围成凸四边形，请拖动四角调整。');
      return;
    }
    setError(null);
    try {
      const file = await warpQuadToFile(currentImage, quad);
      const target: ScanRegion = { id: newId('region'), rect: quadBounds(quad), latex: '', status: 'pending', file };
      setRegions(prev => [...prev, target]);
      setActiveRegionId(target.id);
      setSelection(null);
      void recognizeBatch([target]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '透视裁剪没有完成。');
    }
  };

  const applyWholeImage = () => {
    if (!image || busy) return;
    setError(null);
    replacePending(image.file);
  };

  const cropQuestionSelection = async () => {
    const currentImage = imgRef.current;
    if (!image || busy || !currentImage) return;
    if (!selection || selection.width < 0.02 || selection.height < 0.02) {
      setError('先在图片上拖动框出题目区域，再点“裁剪选区”。');
      return;
    }
    setError(null);
    setPhase('preparing');
    try {
      replacePending(await cropToFile(currentImage, clampRect(selection)));
    } catch (err) {
      setError(err instanceof Error ? err.message : '题目区域没有裁剪成功。');
    } finally {
      setPhase('idle');
    }
  };

  const cropQuestionPerspective = async () => {
    const currentImage = imgRef.current;
    if (!image || busy || !currentImage) return;
    if (!isConvexQuad(quad)) {
      setError('四个角需要围成凸四边形，请拖动四角调整。');
      return;
    }
    setError(null);
    setPhase('preparing');
    try {
      replacePending(await warpQuadToFile(currentImage, quad));
    } catch (err) {
      setError(err instanceof Error ? err.message : '透视裁剪没有完成。');
    } finally {
      setPhase('idle');
    }
  };

  const applyPendingImage = () => {
    if (!pendingImage || busy || !onUseImage) return;
    onUseImage(pendingImage.file);
    onClose();
  };

  const insertTarget = activeRegionId
    ? regions.find(region => region.id === activeRegionId && region.latex.trim())
    : regions.length === 1 && regions[0].latex.trim()
      ? regions[0]
      : undefined;

  const insert = (region?: ScanRegion) => {
    const target = region ?? insertTarget;
    if (!onInsert || !target || !target.latex.trim()) {
      toast('还没有识别出可插入的公式');
      return;
    }
    onInsert(target.latex.trim());
    onClose();
  };

  const close = () => {
    onClose();
  };

  const loadingLabel = phase === 'preparing'
    ? '正在裁剪或透视校正…'
    : phase === 'loading'
      ? '正在加载本地识别模型…'
      : progress && progress.total > 1
        ? '正在识别公式 ' + Math.min(progress.done + 1, progress.total) + '/' + progress.total + '…'
        : '正在识别公式…';

  return (
    <Modal
      open={open}
      onClose={close}
      title={questionMode ? '裁剪题目图片' : '扫描公式'}
      size="lg"
      footer={questionMode ? (
        <>
          <button type="button" className="button button--secondary" onClick={close}>取消</button>
          <button type="button" className="button button--primary" disabled={!pendingImage || busy || !onUseImage} onClick={applyPendingImage}><ImagePlus size={16} /> 使用这张图片</button>
        </>
      ) : (
        <>
          <button type="button" className="button button--secondary" onClick={close}>取消</button>
          <button type="button" className="button button--primary" disabled={!insertTarget || busy} onClick={() => insert()}><Wand2 size={16} /> 插入公式</button>
        </>
      )}
    >
      <div className="panel-lead">
        {questionMode ? (
          <p>拍照、导入或粘贴题目图片，拖动选择需要让 AI 查看的区域；拍歪时开启“四角透视”把纸面拉正。图片只在本机裁剪，确认发送后才会发给所选的 AI 服务；这里不会做本地公式识别。</p>
        ) : (
          <>
            <p>拍下或导入一张包含公式的图片，由本机的 Pix2Text 模型转成 LaTeX。可以识别整张图、拖动框选、自动拆出多行或并排公式，或用四角透视把拍歪的纸面拉正后识别。图片和结果都不会上传。</p>
            <span className="local-badge"><span className="status-pill__dot" /> Pix2Text MFR · ONNX · 本地</span>
          </>
        )}
      </div>

      <div className="scan-actions">
        <button type="button" className="button button--secondary" onClick={() => cameraRef.current?.click()} disabled={controlsBusy}><Camera size={17} /> 拍照</button>
        <button type="button" className="button button--secondary" onClick={() => galleryRef.current?.click()} disabled={controlsBusy}><ImagePlus size={17} /> 从相册 / 文件选择</button>
        {captureSupported && <button type="button" className="button button--secondary" onClick={() => void captureScreen()} disabled={controlsBusy}><MonitorUp size={17} /> 截屏取题</button>}
        <button type="button" className="button button--secondary" onClick={() => void pasteImage()} disabled={controlsBusy}><ClipboardPaste size={17} /> 粘贴图片</button>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={pickFile} />
        <input ref={galleryRef} type="file" accept="image/*" hidden onChange={pickFile} />
        <span className="scan-actions__tip">{questionMode ? '拍歪时开启“四角透视”拖四角裁正；桌面可截屏或按 Ctrl+V 粘贴，Android 可用系统截图后从相册选择。图片在本机裁剪，确认发送前不会上传。' : '图片里有多条或并排公式时，用“自动拆分并识别”或手动框选；拍歪时开启“四角透视”，拖四角裁正后再识别。桌面可截屏或按 Ctrl+V 粘贴；Android 请用系统截图后从相册选择。'}</span>
      </div>

      <div className="scan-body">
        <div className={'scan-image' + (image ? ' scan-image--crop' : '')}>
          {image ? (
            <div className="scan-crop" style={{ aspectRatio: image.width + ' / ' + image.height }}>
              <img src={image.url} alt={questionMode ? '待裁剪的题目图片预览' : '待识别的公式图片预览'} draggable={false} />
              <div
                className="scan-overlay"
                aria-label={questionMode ? '在图片上拖动选择题目区域' : '在图片上拖动选择一条公式'}
                onPointerDown={startSelection}
                onPointerMove={moveSelection}
                onPointerUp={endSelection}
                onPointerCancel={endSelection}
              >
                {regions.map((region, index) => (
                  <div key={region.id} className={'scan-region' + (activeRegionId === region.id ? ' is-active' : '')} style={regionStyle(region.rect)}>
                    <span className="scan-region__label">{index + 1}</span>
                  </div>
                ))}
                {!quadMode && selection && <div className="scan-selection" style={regionStyle(selection)} />}
                {quadMode && (
                  <svg
                    className="scan-quad"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-label="拖动四角调整透视裁剪范围"
                    onPointerDown={startQuadDrag}
                    onPointerMove={moveQuad}
                    onPointerUp={endQuad}
                    onPointerCancel={endQuad}
                  >
                    <polygon className="scan-quad__shape" points={QUAD_CORNERS.map(corner => (quad[corner].x * 100) + ',' + (quad[corner].y * 100)).join(' ')} />
                    {QUAD_CORNERS.map(corner => (
                      <circle
                        key={corner}
                        data-corner={corner}
                        className="scan-quad__handle"
                        cx={quad[corner].x * 100}
                        cy={quad[corner].y * 100}
                        r={2.4}
                      />
                    ))}
                  </svg>
                )}
              </div>
              <button type="button" className="icon-button icon-button--small scan-image__clear" aria-label="移除图片" title="移除图片" onClick={clearImage} disabled={busy}><Trash2 size={16} /></button>
            </div>
          ) : (
            <div className="scan-image__empty">
              <ScanLine size={26} />
              <strong>{questionMode ? '把题目放进取景框' : '把公式放进取景框'}</strong>
              <span>{questionMode ? '可以拍照、从相册选择、截屏或粘贴题目图片，再拖动裁剪或做四角透视。' : '可以拍照、选择相册图片，或把一张裁剪好的题式拖进来。'}</span>
            </div>
          )}
          {busy && (
            <div className="scan-loading">
              <LoaderCircle size={20} className="is-spinning" />
              <div><strong>{loadingLabel}</strong><small>{questionMode ? '图片只在本机处理' : '首次使用约需加载 120 MB 模型，请稍候'}</small></div>
            </div>
          )}
        </div>

        {questionMode ? (
          <div className="scan-preview">
            <div className="scan-preview__head">
              <span className="panel-preview__label">裁剪预览</span>
            </div>
            {pendingImage ? (
              <>
                <div className="question-image-preview"><img src={pendingImage.url} alt="即将用于云端 AI 的题目图片预览" /></div>
                <p className="question-image-preview__hint">点“使用这张图片”返回云端 AI；发送前还会在本机压缩到最长边 1600 像素。</p>
              </>
            ) : (
              <p className="panel-preview__empty">选择图片后，整张图片会先作为预览；可拖动框选，或用四角透视裁剪。</p>
            )}
          </div>
        ) : (
        <div className="scan-preview">
          <div className="scan-preview__head">
            <span className="panel-preview__label">识别结果{regions.length > 0 ? '（' + regions.length + '）' : ''}</span>
            {regions.length > 0 && <span className="scan-preview__hint">点一条结果后编辑或插入</span>}
          </div>
          {regions.length === 0 ? (
            <p className="panel-preview__empty">{image ? (selection ? '已框选一个区域，点下方“识别选区”。' : '点“识别整张图”，或先在左侧图片上拖动框选一条公式。') : '选择图片后，可以整张识别、自动拆分，或拖拽框选每一条公式。'}</p>
          ) : (
            <div className="scan-results">
              {regions.map((region, index) => (
                <div
                  key={region.id}
                  className={'scan-result' + (activeRegionId === region.id ? ' is-active' : '') + (region.status === 'error' ? ' is-error' : '')}
                  onPointerDown={() => setActiveRegionId(region.id)}
                >
                  <div className="scan-result__head">
                    <span className="scan-result__index">公式 {index + 1}</span>
                    <span className={'scan-result__status scan-result__status--' + region.status}>
                      {region.status === 'pending' ? '等待识别' : region.status === 'recognizing' ? '识别中…' : region.status === 'done' ? '已识别' : '识别失败'}
                    </span>
                    <div className="scan-result__actions">
                      {region.status === 'done' && region.latex.trim() && (
                        <button type="button" className="tool-button tool-button--primary tool-button--mini" onClick={event => { event.stopPropagation(); insert(region); }}><Wand2 size={13} /> 插入</button>
                      )}
                      {(region.status === 'error' || (region.status === 'done' && region.latex.trim())) && (
                        <button type="button" className="tool-button tool-button--mini" onClick={event => { event.stopPropagation(); void recognizeBatch([region]); }} disabled={busy}>重试</button>
                      )}
                      <button type="button" className="icon-button icon-button--small icon-button--danger" aria-label={'移除选区 ' + (index + 1)} title="移除选区" onClick={event => { event.stopPropagation(); removeRegion(region.id); }} disabled={busy}><Trash2 size={14} /></button>
                    </div>
                  </div>
                  {region.status !== 'error' && region.warning && (
                    <p className="scan-result__warning" role="status">{region.warning}</p>
                  )}
                  {region.status === 'error' ? (
                    <p className="panel-error scan-result__error">{region.error}</p>
                  ) : (
                    <>
                      {region.latex ? (
                        <>
                          <MathFormula latex={region.latex} block />
                          <textarea
                            className="panel-textarea panel-textarea--code"
                            value={region.latex}
                            onChange={event => setRegionLatex(region.id, event.target.value)}
                            onFocus={() => setActiveRegionId(region.id)}
                            aria-label={'扫描识别的 LaTeX ' + (index + 1)}
                            spellCheck={false}
                          />
                        </>
                      ) : (
                        <p className="panel-preview__empty">{region.status === 'recognizing' ? '正在识别这条公式…' : '等待识别…'}</p>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        )}
      </div>

      {error && <div className="panel-error" role="alert">{error}</div>}
      {questionMode ? (
        <div className="scan-tools">
          <button type="button" className="tool-button" onClick={applyWholeImage} disabled={!image || busy}>
            <ImagePlus size={15} /> 使用整张图
          </button>
          <button type="button" className="tool-button" onClick={() => void cropQuestionSelection()} disabled={!image || !selection || busy}>
            <ScanLine size={15} /> 裁剪选区
          </button>
          <button type="button" className={'tool-button' + (quadMode ? ' is-active' : '')} aria-pressed={quadMode} onClick={() => setQuadMode(value => !value)} disabled={!image || busy}>
            <SplitSquareHorizontal size={15} /> {quadMode ? '退出四角透视' : '四角透视'}
          </button>
          {quadMode && (
            <button type="button" className="tool-button tool-button--primary" onClick={() => void cropQuestionPerspective()} disabled={!image || busy}>
              <Wand2 size={15} /> 透视裁剪
            </button>
          )}
          {quadMode && (
            <button type="button" className="tool-button" onClick={rerunQuadDetection} disabled={!image || busy}>
              <SplitSquareHorizontal size={15} /> 重新检测边缘
            </button>
          )}
          <span className="scan-tools__hint">拖动框选题干，或开启四角透视拖动四个角；裁剪结果会显示在右侧，再点“使用这张图片”。</span>
        </div>
      ) : (
      <div className="scan-tools">
        <button type="button" className="tool-button tool-button--primary" onClick={recognizeFullImage} disabled={!image || busy}>
          {phase === 'idle' ? <ScanLine size={15} /> : <LoaderCircle size={15} className="is-spinning" />} 识别整张图
        </button>
        <button type="button" className="tool-button" onClick={() => void autoSplit()} disabled={!image || busy}>
          <SplitSquareHorizontal size={15} /> 自动拆分并识别
        </button>
        <button type="button" className="tool-button" onClick={recognizeSelection} disabled={!image || !selection || busy}>
          <Wand2 size={15} /> 识别选区
        </button>
        <button type="button" className={'tool-button' + (quadMode ? ' is-active' : '')} aria-pressed={quadMode} onClick={() => setQuadMode(value => !value)} disabled={!image || busy}>
          <SplitSquareHorizontal size={15} /> {quadMode ? '退出四角透视' : '四角透视'}
        </button>
        {quadMode && (
          <button type="button" className="tool-button tool-button--primary" onClick={() => void recognizePerspective()} disabled={!image || busy}>
            <Wand2 size={15} /> 透视裁剪并识别
          </button>
        )}
        {quadMode && (
          <button type="button" className="tool-button" onClick={rerunQuadDetection} disabled={!image || busy}>
            <SplitSquareHorizontal size={15} /> 重新检测边缘
          </button>
        )}
          <span className="scan-tools__hint">识别完成后，可在右侧逐条修改 LaTeX，再点对应“插入”。扫描针对印刷体公式。</span>
      </div>
      )}
      {quadNotice && <p className="panel-hint scan-quad-status">{quadNotice}</p>}
      {questionMode ? (
        <div className="panel-tip">框选与四角透视只在本机处理图片，不进行本地公式 OCR；返回云端 AI 后，只有在你明确确认发送时，裁剪后的图片才会发给你配置的第三方服务。</div>
      ) : (
<div className="panel-tip">自动拆分依据墨迹投影找出横向公式行，并在宽的水平间隔处拆出并排分栏；背景复杂时可手动拖拽框选，拍歪时用“四角透视”拖四角并做透视校正。选区会自动放大并裁剪后再识别；透视裁剪后的图片也会先校正为矩形再识别。</div>
      )}
    </Modal>
  );
}
