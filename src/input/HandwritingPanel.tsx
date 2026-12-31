import { useEffect, useRef, useState } from 'react';
import { Eraser, LoaderCircle, PenLine, Undo2, Wand2 } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MathFormula } from '../components/MathFormula';
import { useToastStore } from '../store/toastStore';
import { recognizeStrokes, releaseHandwritingEngine } from './handwritingEngine';
import { clientToHandwritingPoint, HANDWRITING_LOGICAL_WIDTH } from '../core/input/handwritingGeometry';
import { isNative } from '../lib/platform';

interface HandwritingStroke {
  points: Array<{ x: number; y: number }>;
  lineWidth: number;
}

interface HandwritingPanelProps {
  open: boolean;
  onClose: () => void;
  onInsert: (latex: string) => void;
}

const LOGICAL_WIDTH = HANDWRITING_LOGICAL_WIDTH;

export function HandwritingPanel({ open, onClose, onInsert }: HandwritingPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef<HandwritingStroke[]>([]);
  const [strokes, setStrokes] = useState<HandwritingStroke[]>([]);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'recognizing'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [latex, setLatex] = useState('');
  const drawingRef = useRef<{ pointerId: number; stroke: HandwritingStroke } | null>(null);
  const toast = useToastStore(state => state.showToast);
  const fullscreen = isNative();

  useEffect(() => {
    if (open) return;
    setStrokes([]);
    setLatex('');
    setError(null);
    setPhase('idle');
    doneRef.current = [];
  }, [open]);

  useEffect(() => () => { releaseHandwritingEngine(); }, []);

  const draw = (all: HandwritingStroke[], live?: HandwritingStroke) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    // Render at the real display size so the drawing is sharp, and use the
    // same scale on both axes so pen strokes stay isotropic.
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    const backingWidth = Math.max(1, Math.round(rect.width * dpr));
    const backingHeight = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== backingWidth) canvas.width = backingWidth;
    if (canvas.height !== backingHeight) canvas.height = backingHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fbf7ef';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const scale = canvas.width / LOGICAL_WIDTH;
    ctx.strokeStyle = '#243040';
    ctx.lineWidth = 3 * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of [...all, ...(live ? [live] : [])]) {
      if (stroke.points.length === 0) continue;
      ctx.beginPath();
      const first = stroke.points[0];
      ctx.moveTo(first.x * scale, first.y * scale);
      for (let i = 1; i < stroke.points.length; i++) {
        const p = stroke.points[i];
        ctx.lineTo(p.x * scale, p.y * scale);
      }
      ctx.stroke();
    }
  };

  useEffect(() => {
    draw(strokes);
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    // Keyboard, preview, rotation and window resizes all change the canvas
    // size; redraw at the new size instead of stretching the old bitmap.
    const observer = new ResizeObserver(() => draw(strokes));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [strokes]);

  const toPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return clientToHandwritingPoint(rect, event.clientX, event.clientY);
  };

  const pointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'idle') return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const stroke: HandwritingStroke = { points: [toPoint(event)], lineWidth: 3 };
    drawingRef.current = { pointerId: event.pointerId, stroke };
    doneRef.current = strokes;
    draw(strokes, stroke);
  };

  const pointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drawing = drawingRef.current;
    if (!drawing || drawing.pointerId !== event.pointerId) return;
    drawing.stroke.points.push(toPoint(event));
    draw(strokes, drawing.stroke);
  };

  const pointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drawing = drawingRef.current;
    if (!drawing || drawing.pointerId !== event.pointerId) return;
    drawingRef.current = null;
    const next = [...strokes, drawing.stroke];
    setStrokes(next);
    draw(next);
    setLatex('');
    setError(null);
  };

  const undo = () => {
    const next = strokes.slice(0, -1);
    setStrokes(next);
    setLatex('');
    setError(null);
    draw(next);
  };

  const clear = () => {
    setStrokes([]);
    setLatex('');
    setError(null);
    draw([]);
  };

  const recognize = async () => {
    if (strokes.length === 0) {
      setError('先写下一条公式，再按“识别手写”。');
      return;
    }
    setPhase('loading');
    setError(null);
    try {
      setPhase('recognizing');
      const normalized = await recognizeStrokes(strokes);
      setLatex(normalized);
      setPhase('idle');
      if (!normalized) setError('没识别出公式。请把字符写大、写清楚一些后重试。');
    } catch (err) {
      setPhase('idle');
      setError('手写识别没有完成：' + (err instanceof Error ? err.message.slice(0, 160) : '未知原因') + '。本地模型位于 models/comer；Web 版若尚未下载离线模型，请到“设置 → 离线模型”下载手写识别离线包。');
    }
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
      title="手写公式"
      size="xl"
      className={'handwriting-modal ' + (fullscreen ? 'handwriting-modal--full' : 'handwriting-modal--web')}
      layerClassName={fullscreen ? 'modal-layer--fullscreen' : ''}
      bodyClassName="handwriting-body"
      footer={(
        <>
          <button type="button" className="button button--secondary" onClick={onClose}>取消</button>
          <button type="button" className="button button--primary" disabled={!latex.trim() || phase !== 'idle'} onClick={insert}><Wand2 size={16} /> 插入公式</button>
        </>
      )}
    >
      <div className="panel-lead">
        <p>把公式写在下面的横线纸上，像在草稿本上一样。手写识别由本机的 CoMER 小模型完成，不需要上传图片或文字。</p>
        <span className="local-badge"><span className="status-pill__dot" /> CoMER · ONNX · 本地</span>
      </div>
      <div className="handwriting-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={1440}
          height={600}
          className="handwriting-canvas"
          aria-label="手写公式画布"
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
        />
        {strokes.length === 0 && <div className="handwriting-hint"><PenLine size={18} /> 在这里写一条公式，例如 x² + 1</div>}
        {phase !== 'idle' && <div className="handwriting-loading"><LoaderCircle size={17} className="is-spinning" /> {phase === 'loading' ? '正在加载手写模型…' : '正在识别笔画…'}</div>}
      </div>
      <div className="handwriting-tools">
        <button type="button" className="tool-button" onClick={undo} disabled={strokes.length === 0 || phase !== 'idle'}><Undo2 size={14} /> 撤销一笔</button>
        <button type="button" className="tool-button" onClick={clear} disabled={strokes.length === 0 || phase !== 'idle'}><Eraser size={14} /> 清空</button>
        <button type="button" className="tool-button tool-button--primary handwriting-recognize" onClick={() => void recognize()} disabled={strokes.length === 0 || phase !== 'idle'}>
          {phase === 'idle' ? <Wand2 size={15} /> : <LoaderCircle size={15} className="is-spinning" />} {phase === 'idle' ? '识别手写' : '识别中…'}
        </button>
      </div>
      {error && <div className="panel-error" role="alert">{error}</div>}
      <div className={'panel-preview handwriting-preview' + (!latex ? ' handwriting-preview--empty' : '')}>
        <div className="panel-preview__label">识别结果（可编辑）</div>
        {latex ? (
          <>
            <MathFormula latex={latex} block />
            <textarea className="panel-textarea panel-textarea--code" value={latex} onChange={event => setLatex(event.target.value)} aria-label="手写识别的 LaTeX" spellCheck={false} />
          </>
        ) : (
          <p className="panel-preview__empty">写好公式后点“识别手写”，识别结果会显示在这里，并可继续修改。</p>
        )}
      </div>
      <div className="panel-tip">手写最好一笔一画分开写；分数可写成分数线，根号、上下标和括号都按数学手写习惯来写即可。识别有误时直接改上面的 LaTeX 或重新写。</div>
    </Modal>
  );
}
