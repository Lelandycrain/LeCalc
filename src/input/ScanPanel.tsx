import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, LoaderCircle, ScanLine, SplitSquareHorizontal, Trash2, Wand2 } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MathFormula } from '../components/MathFormula';
import { assetUrl } from '../lib/platform';
import { useToastStore } from '../store/toastStore';
import { newId } from '../store/appStore';
import { normalizeRecognizedLatex } from './latexText';
import { MODEL_CACHE_NAME } from '../lib/modelPacks';
import { clampRect, detectFormulaRegions, FULL_IMAGE, type ScanRect } from './scanCrop';

let recognizerPromise: Promise<any> | null = null;
let recognizerInstance: any = null;

async function getOcrRecognizer(): Promise<any> {
  if (!recognizerPromise) {
    recognizerPromise = (async () => {
      const mod = await import('pix2text-mfr-web');
      const loaded = await mod.MfrRecognizer.load({ modelBaseUrl: assetUrl('models/pix2text-mfr-1.5'), cacheName: MODEL_CACHE_NAME, executionProviders: ['wasm'] });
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
}

interface ScanPanelProps {
  open: boolean;
  onClose: () => void;
  onInsert: (latex: string) => void;
}

const MAX_CROP_SIDE = 1600;
const DETECT_SIDE = 520;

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
  return new File([blob], 'lecal-scan-crop.png', { type: 'image/png' });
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

export function ScanPanel({ open, onClose, onInsert }: ScanPanelProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const imageRef = useRef<LoadedImage | null>(null);
  const loadSeqRef = useRef(0);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number } | null>(null);
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [regions, setRegions] = useState<ScanRegion[]>([]);
  const [selection, setSelection] = useState<ScanRect | null>(null);
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'recognizing'>('idle');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToastStore(state => state.showToast);
  imageRef.current = image;

  const busy = phase !== 'idle';

  useEffect(() => {
    if (open) return;
    loadSeqRef.current++;
    imgRef.current = null;
    dragRef.current = null;
    setImage(prev => { if (prev) URL.revokeObjectURL(prev.url); return null; });
    setRegions([]);
    setSelection(null);
    setActiveRegionId(null);
    setError(null);
    setPhase('idle');
    setProgress(null);
  }, [open]);

  useEffect(() => () => {
    loadSeqRef.current++;
    const current = imageRef.current;
    if (current) URL.revokeObjectURL(current.url);
    releaseOcrRecognizer();
  }, []);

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
    setRegions([]);
    setSelection(null);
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

  const recognizeBatch = async (targets: ScanRegion[]) => {
    const currentImage = imgRef.current;
    if (!currentImage || !image || targets.length === 0) return;
    setError(null);
    setPhase('loading');
    setProgress({ done: 0, total: targets.length });
    const ids = new Set(targets.map(target => target.id));
    setRegions(prev => prev.map(region => ids.has(region.id) ? { ...region, status: 'recognizing', error: undefined } : region));
    try {
      const recognizer = await getOcrRecognizer();
      setPhase('recognizing');
      let done = 0;
      for (const target of targets) {
        try {
          const cropped = await cropToFile(currentImage, target.rect);
          const result = await recognizer.recognize(cropped, { maxNewTokens: 320 });
          const text = normalizeRecognizedLatex(result.text || '');
          if (!text) {
            setRegions(prev => prev.map(region => region.id === target.id ? { ...region, status: 'error', error: '没有从选区里读出公式。请把选区框得更贴近公式，或换一张更清晰的图片。' } : region));
          } else {
            setRegions(prev => prev.map(region => region.id === target.id ? { ...region, latex: text, status: 'done', error: undefined } : region));
            setActiveRegionId(target.id);
          }
        } catch (err) {
          const message = err instanceof Error ? err.message.slice(0, 140) : '未知原因';
          setRegions(prev => prev.map(region => region.id === target.id ? { ...region, status: 'error', error: '这个选区识别没有完成：' + message } : region));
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
        setError('没有自动检测到分开的公式行。可以直接拖拽框选一条公式，再点“识别选区”。');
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
    setRegions(prev => prev.map(region => region.id === id ? { ...region, latex } : region));
  };

  const clearImage = () => {
    if (busy) return;
    loadSeqRef.current++;
    imgRef.current = null;
    setImage(prev => { if (prev) URL.revokeObjectURL(prev.url); return null; });
    setRegions([]);
    setSelection(null);
    setActiveRegionId(null);
    setError(null);
    setProgress(null);
  };

  const pointerPosition = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / Math.max(1, rect.height)))
    };
  };

  const startSelection = (event: React.PointerEvent<HTMLDivElement>) => {
    if (busy || !image) return;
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

  const insertTarget = activeRegionId
    ? regions.find(region => region.id === activeRegionId && region.latex.trim())
    : regions.length === 1 && regions[0].latex.trim()
      ? regions[0]
      : undefined;

  const insert = (region?: ScanRegion) => {
    const target = region ?? insertTarget;
    if (!target || !target.latex.trim()) {
      toast('还没有识别出可插入的公式');
      return;
    }
    onInsert(target.latex.trim());
    onClose();
  };

  const close = () => {
    onClose();
  };

  const loadingLabel = phase === 'loading'
    ? '正在加载本地识别模型…'
    : progress && progress.total > 1
      ? '正在识别公式 ' + Math.min(progress.done + 1, progress.total) + '/' + progress.total + '…'
      : '正在识别公式…';

  return (
    <Modal
      open={open}
      onClose={close}
      title="扫描公式"
      size="lg"
      footer={(
        <>
          <button type="button" className="button button--secondary" onClick={close}>取消</button>
          <button type="button" className="button button--primary" disabled={!insertTarget || busy} onClick={() => insert()}><Wand2 size={16} /> 插入公式</button>
        </>
      )}
    >
      <div className="voice-lead">
        <p>拍下或导入一张包含公式的图片，由本机的 Pix2Text 模型转成 LaTeX。可以识别整张图、拖动框选裁剪区域，或自动拆出多行公式再逐条识别。图片和结果都不会上传。</p>
        <span className="local-badge"><span className="status-pill__dot" /> Pix2Text MFR · ONNX · 本地</span>
      </div>

      <div className="scan-actions">
        <button type="button" className="button button--secondary" onClick={() => cameraRef.current?.click()} disabled={busy}><Camera size={17} /> 拍照</button>
        <button type="button" className="button button--secondary" onClick={() => galleryRef.current?.click()} disabled={busy}><ImagePlus size={17} /> 从相册 / 文件选择</button>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={pickFile} />
        <input ref={galleryRef} type="file" accept="image/*" hidden onChange={pickFile} />
        <span className="scan-actions__tip">图片里有多条公式时，用“自动拆分并识别”或手动框选。选区框得越贴近一条公式，识别越稳。</span>
      </div>

      <div className="scan-body">
        <div className={'scan-image' + (image ? ' scan-image--crop' : '')}>
          {image ? (
            <div className="scan-crop" style={{ aspectRatio: image.width + ' / ' + image.height }}>
              <img src={image.url} alt="待识别的公式图片预览" draggable={false} />
              <div
                className="scan-overlay"
                aria-label="在图片上拖动选择一条公式"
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
                {selection && <div className="scan-selection" style={regionStyle(selection)} />}
              </div>
              <button type="button" className="icon-button icon-button--small scan-image__clear" aria-label="移除图片" title="移除图片" onClick={clearImage} disabled={busy}><Trash2 size={16} /></button>
            </div>
          ) : (
            <div className="scan-image__empty">
              <ScanLine size={26} />
              <strong>把公式放进取景框</strong>
              <span>可以拍照、选择相册图片，或把一张裁剪好的题式拖进来。</span>
            </div>
          )}
          {busy && (
            <div className="scan-loading">
              <LoaderCircle size={20} className="is-spinning" />
              <div><strong>{loadingLabel}</strong><small>首次使用约需加载 120 MB 模型，请稍候</small></div>
            </div>
          )}
        </div>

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
                      {region.status === 'error' && (
                        <button type="button" className="tool-button tool-button--mini" onClick={event => { event.stopPropagation(); void recognizeBatch([region]); }} disabled={busy}>重试</button>
                      )}
                      <button type="button" className="icon-button icon-button--small icon-button--danger" aria-label={'移除选区 ' + (index + 1)} title="移除选区" onClick={event => { event.stopPropagation(); removeRegion(region.id); }} disabled={busy}><Trash2 size={14} /></button>
                    </div>
                  </div>
                  {region.status === 'error' ? (
                    <p className="voice-error scan-result__error">{region.error}</p>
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
      </div>

      {error && <div className="voice-error" role="alert">{error}</div>}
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
        <span className="scan-tools__hint">识别完成后，可在右侧逐条修改 LaTeX，再点对应“插入”。扫描针对印刷体公式；手写请用“手写”输入。</span>
      </div>
      <div className="panel-tip">自动拆分依据墨迹投影找出横向公式行，适合多行题式；如果公式并排、背景复杂或拍歪了，请手动拖拽框选。选区会自动放大并裁剪后再识别。</div>
    </Modal>
  );
}
