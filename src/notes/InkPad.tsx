import { useEffect, useRef, useState } from 'react';
import { Eraser, LoaderCircle, ScanLine, Undo2 } from 'lucide-react';
import type { InkData, Stroke } from '../store/appStore';
import { recognizeStrokes } from '../input/handwritingEngine';

interface InkPadProps {
  pageId: string;
  blockId: string;
  value: InkData;
  onChange: (ink: InkData) => void;
  onRecognized?: (latex: string) => void;
}

const LOGICAL_WIDTH = 640;
const LOGICAL_HEIGHT = 180;
const INK_VIEW_WIDTH = 1280;
const INK_VIEW_HEIGHT = 360;

export function InkPad({ pageId, blockId, value, onChange, onRecognized }: InkPadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef<{ pointerId: number; stroke: Stroke; clientRect: DOMRect } | null>(null);
  const [activeStrokes, setActiveStrokes] = useState<Stroke[]>(value.strokes ?? []);
  const [recognizing, setRecognizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setActiveStrokes(value.strokes ?? []);
  }, [value]);

  const render = (strokes: Stroke[], live?: Stroke) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fbf7ef';
    ctx.fillRect(0, 0, INK_VIEW_WIDTH, INK_VIEW_HEIGHT);
    ctx.strokeStyle = '#243040';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of [...strokes, ...(live ? [live] : [])]) {
      if (stroke.points.length === 0) continue;
      ctx.beginPath();
      const first = stroke.points[0];
      ctx.moveTo((first.x / LOGICAL_WIDTH) * INK_VIEW_WIDTH, (first.y / LOGICAL_HEIGHT) * INK_VIEW_HEIGHT);
      for (let i = 1; i < stroke.points.length; i++) {
        const point = stroke.points[i];
        ctx.lineTo((point.x / LOGICAL_WIDTH) * INK_VIEW_WIDTH, (point.y / LOGICAL_HEIGHT) * INK_VIEW_HEIGHT);
      }
      ctx.stroke();
    }
  };

  useEffect(() => { render(activeStrokes); }, [activeStrokes]);

  const localPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(LOGICAL_WIDTH, ((event.clientX - rect.left) / rect.width) * LOGICAL_WIDTH)),
      y: Math.max(0, Math.min(LOGICAL_HEIGHT, ((event.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT))
    };
  };

  const pointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const point = localPoint(event);
    const stroke: Stroke = { points: [point] };
    drawingRef.current = { pointerId: event.pointerId, stroke, clientRect: event.currentTarget.getBoundingClientRect() };
    render(activeStrokes, stroke);
  };

  const pointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drawing = drawingRef.current;
    if (!drawing || drawing.pointerId !== event.pointerId) return;
    drawing.stroke.points.push(localPoint(event));
    render(activeStrokes, drawing.stroke);
  };

  const pointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drawing = drawingRef.current;
    if (!drawing || drawing.pointerId !== event.pointerId) return;
    drawingRef.current = null;
    const next = [...activeStrokes, drawing.stroke];
    setActiveStrokes(next);
    onChange({ ...value, width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT, strokes: next });
    render(next);
  };

  const undo = () => {
    const next = activeStrokes.slice(0, -1);
    setActiveStrokes(next);
    onChange({ ...value, width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT, strokes: next });
  };

  const clear = () => {
    setActiveStrokes([]);
    onChange({ ...value, width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT, strokes: [] });
    render([]);
  };

  const recognize = async () => {
    if (!onRecognized || recognizing || activeStrokes.length === 0) return;
    setRecognizing(true);
    setError(null);
    try {
      const recognitionStrokes = activeStrokes.map(stroke => ({ points: stroke.points, lineWidth: 3 }));
      const latex = await recognizeStrokes(recognitionStrokes);
      if (!latex) {
        setError('没识别出公式。请把字符写大、写清楚一些后重试。');
      } else {
        onRecognized(latex);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message.slice(0, 160) : '手写识别没有完成。');
    } finally {
      setRecognizing(false);
    }
  };

  return (
    <div className="ink-block">
      <div className="ink-block__canvas">
        <canvas
          ref={canvasRef}
          width={INK_VIEW_WIDTH}
          height={INK_VIEW_HEIGHT}
          data-note-canvas={pageId}
          data-block-id={blockId}
          data-block-type="ink"
          aria-label="手写画布"
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
        />
        {activeStrokes.length === 0 && <span className="ink-block__hint">在这里手写推导，或用鼠标、触控笔写下公式</span>}
      </div>
      <div className="ink-block__tools">
        <button type="button" className="tool-button" onClick={undo} disabled={activeStrokes.length === 0}><Undo2 size={14} /> 撤销笔画</button>
        <button type="button" className="tool-button" onClick={clear} disabled={activeStrokes.length === 0}><Eraser size={14} /> 清空</button>
        <button type="button" className="tool-button tool-button--primary" onClick={() => void recognize()} disabled={activeStrokes.length === 0 || !onRecognized || recognizing} title={!onRecognized ? '识别为可编辑公式' : '识别为数学块'}>
          {recognizing ? <LoaderCircle size={14} className="is-spinning" /> : <ScanLine size={14} />} {recognizing ? '识别中…' : '识别为数学块'}
        </button>
      </div>
      {error && <p className="note-block__error">{error}</p>}
    </div>
  );
}
