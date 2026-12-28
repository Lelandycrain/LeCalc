import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, LoaderCircle, ScanLine, Trash2, Wand2 } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MathFormula } from '../components/MathFormula';
import { assetUrl } from '../lib/platform';
import { useToastStore } from '../store/toastStore';
import { normalizeRecognizedLatex } from './latexText';

let recognizerPromise: Promise<any> | null = null;

async function getOcrRecognizer(): Promise<any> {
  if (!recognizerPromise) {
    recognizerPromise = (async () => {
      const mod = await import('pix2text-mfr-web');
      return mod.MfrRecognizer.load({ modelBaseUrl: assetUrl('models/pix2text-mfr-1.5') });
    })().catch(error => {
      recognizerPromise = null;
      throw error;
    });
  }
  return recognizerPromise;
}

interface ScanPanelProps {
  open: boolean;
  onClose: () => void;
  onInsert: (latex: string) => void;
}

export function ScanPanel({ open, onClose, onInsert }: ScanPanelProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'recognizing'>('idle');
  const [latex, setLatex] = useState('');
  const [error, setError] = useState<string | null>(null);
  const toast = useToastStore(state => state.showToast);

  useEffect(() => {
    if (open) return;
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setLatex('');
    setError(null);
    setPhase('idle');
  }, [open, preview]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    if (!chosen.type.startsWith('image/')) {
      setError('请选择一张图片（JPG、PNG 或手机照片）。');
      return;
    }
    if (chosen.size > 25 * 1024 * 1024) {
      setError('图片超过 25 MB，请裁剪或降低分辨率后再试。');
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
    setLatex('');
    setError(null);
  };

  const recognize = async () => {
    if (!file) {
      setError('先拍照或选择一张包含公式的图片。');
      return;
    }
    setPhase('loading');
    setError(null);
    try {
      const recognizer = await getOcrRecognizer();
      setPhase('recognizing');
      const result = await recognizer.recognize(file, { maxNewTokens: 320 });
      setLatex(normalizeRecognizedLatex(result.text || ''));
      if (!result.text?.trim()) setError('没有从这张图片里读出公式。可以换一张更清晰、只包含公式的图片再试。');
    } catch (err) {
      setError('扫描识别引擎没有完成：' + (err instanceof Error ? err.message.slice(0, 140) : '未知原因') + '。请确认 models/pix2text-mfr-1.5 文件完整。');
    } finally {
      setPhase('idle');
    }
  };

  const clearImage = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setLatex('');
    setError(null);
  };

  const insert = () => {
    if (!latex.trim()) {
      toast('还没有识别出可插入的公式');
      return;
    }
    onInsert(latex.trim());
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="扫描公式"
      size="lg"
      footer={(
        <>
          <button type="button" className="button button--secondary" onClick={onClose}>取消</button>
          <button type="button" className="button button--primary" disabled={!latex.trim() || phase !== 'idle'} onClick={insert}><Wand2 size={16} /> 插入公式</button>
        </>
      )}
    >
      <div className="voice-lead">
        <p>拍下或导入一张包含单条公式的图片，由本机的 Pix2Text 模型转成 LaTeX。图片不会上传到任何服务器；识别结果先预览、可修改。</p>
        <span className="local-badge"><span className="status-pill__dot" /> Pix2Text MFR · ONNX · 本地</span>
      </div>

      <div className="scan-actions">
        <button type="button" className="button button--secondary" onClick={() => cameraRef.current?.click()} disabled={phase !== 'idle'}><Camera size={17} /> 拍照</button>
        <button type="button" className="button button--secondary" onClick={() => galleryRef.current?.click()} disabled={phase !== 'idle'}><ImagePlus size={17} /> 从相册 / 文件选择</button>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={pickFile} />
        <input ref={galleryRef} type="file" accept="image/*" hidden onChange={pickFile} />
        <span className="scan-actions__tip">一张图一条公式；有阴影或多余文字时，先裁剪再识别更稳。</span>
      </div>

      <div className="scan-body">
        <div className="scan-image">
          {preview ? (
            <>
              <img src={preview} alt="待识别的公式图片预览" />
              <button type="button" className="icon-button icon-button--small scan-image__clear" aria-label="移除图片" title="移除图片" onClick={clearImage} disabled={phase !== 'idle'}><Trash2 size={16} /></button>
            </>
          ) : (
            <div className="scan-image__empty">
              <ScanLine size={26} />
              <strong>把公式放进取景框</strong>
              <span>可以拍照、选择相册图片，或把一张裁剪好的题式拖进来。</span>
            </div>
          )}
          {phase !== 'idle' && (
            <div className="scan-loading">
              <LoaderCircle size={20} className="is-spinning" />
              <div><strong>{phase === 'loading' ? '正在加载本地识别模型…' : '正在识别公式…'}</strong><small>首次使用约需加载 120 MB 模型，请稍候</small></div>
            </div>
          )}
        </div>
        <div className="scan-preview">
          <div className="panel-preview__label">公式预览</div>
          {latex ? (
            <>
              <MathFormula latex={latex} block />
              <textarea className="panel-textarea panel-textarea--code" value={latex} onChange={event => setLatex(event.target.value)} aria-label="扫描识别的 LaTeX" spellCheck={false} />
            </>
          ) : (
            <p className="panel-preview__empty">选择图片并点击下方“识别图片”，识别结果会出现在这里。</p>
          )}
        </div>
      </div>

      {error && <div className="voice-error" role="alert">{error}</div>}
      <div className="scan-tools">
        <button type="button" className="tool-button tool-button--primary" onClick={() => void recognize()} disabled={!file || phase !== 'idle'}>
          {phase === 'idle' ? <ScanLine size={15} /> : <LoaderCircle size={15} className="is-spinning" />} {phase === 'idle' ? '识别图片' : '识别中…'}
        </button>
        <span className="scan-tools__hint">识别完成后，上面 LaTeX 文本框可直接校正，再点“插入公式”。</span>
      </div>
      <div className="panel-tip">印刷体、清晰拍摄的公式效果最好。手写草稿请使用“手写”输入；扫描不是 OCR 版的通用文字识别，主要面向一条数学公式。</div>
    </Modal>
  );
}
