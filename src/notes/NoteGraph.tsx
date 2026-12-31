import { useEffect, useMemo, useRef, useState } from 'react';
import { sampleGraph } from '../math/client';
import { substituteVariables } from '../core/notes/variables';
import type { AngleMode, SampledCurve } from '../core/math/types';
import { useResolvedTheme } from '../app/theme';
import { useAppStore } from '../store/appStore';
import { userFunctionsSignature } from '../core/math/userFunctions';

interface NoteGraphProps {
  latex: string;
  variables: Map<string, string>;
  variablesKey: string;
  angleMode: AngleMode;
  pageId: string;
  blockId: string;
}

function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const normalized = raw / power;
  return (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * power;
}

export function NoteGraph({ latex, variables, variablesKey, angleMode, pageId, blockId }: NoteGraphProps) {
  const theme = useResolvedTheme();
  const functions = useAppStore(state => state.functions);
  const functionsKey = userFunctionsSignature(functions);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 600, height: 260 });
  const [curves, setCurves] = useState<SampledCurve[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const seqRef = useRef(0);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => {
      const width = Math.max(240, wrap.clientWidth);
      const height = Math.max(170, Math.min(280, Math.round(width * 0.48)));
      setSize({ width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const seq = ++seqRef.current;
    if (!latex.trim()) {
      setCurves([]);
      setError(null);
      setLoading(false);
      return;
    }
    const substituted = substituteVariables(latex, variables);
    const graphLatex = /[=]/.test(substituted) ? substituted : 'y=' + substituted;
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(async () => {
      try {
        const result = await sampleGraph([{ id: 'note-' + blockId, latex: graphLatex }], { xMin: -6, xMax: 6, yMin: -4, yMax: 4 }, angleMode, 320, functions);
        if (seq !== seqRef.current) return;
        if (result[0]?.error) { setError(result[0].error); setCurves([]); }
        else { setCurves(result); setError(null); }
      } catch {
        if (seq === seqRef.current) { setError('图形暂时无法采样'); setCurves([]); }
      } finally {
        if (seq === seqRef.current) setLoading(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latex, variablesKey, angleMode, blockId, functionsKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = size.width;
    const height = size.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim() || '#18212b';
    const surface = css.getPropertyValue('--surface').trim() || '#fffdf8';
    const accent = css.getPropertyValue('--accent').trim() || '#d9541f';
    const xMin = -6, xMax = 6, yMin = -4, yMax = 4;
    const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * width;
    const toY = (y: number) => ((yMax - y) / (yMax - yMin)) * height;
    ctx.fillStyle = surface;
    ctx.fillRect(0, 0, width, height);
    const stepX = niceStep((xMax - xMin) / 8);
    const stepY = niceStep((yMax - yMin) / 6);
    ctx.lineWidth = 1;
    for (let x = Math.ceil(xMin / stepX) * stepX; x <= xMax; x += stepX) {
      ctx.strokeStyle = ink + '14';
      ctx.beginPath(); ctx.moveTo(Math.round(toX(x)) + 0.5, 0); ctx.lineTo(Math.round(toX(x)) + 0.5, height); ctx.stroke();
    }
    for (let y = Math.ceil(yMin / stepY) * stepY; y <= yMax; y += stepY) {
      ctx.strokeStyle = ink + '14';
      ctx.beginPath(); ctx.moveTo(0, Math.round(toY(y)) + 0.5); ctx.lineTo(width, Math.round(toY(y)) + 0.5); ctx.stroke();
    }
    ctx.strokeStyle = ink + '66';
    ctx.beginPath(); ctx.moveTo(toX(0), 0); ctx.lineTo(toX(0), height); ctx.moveTo(0, toY(0)); ctx.lineTo(width, toY(0)); ctx.stroke();
    for (const curve of curves) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (curve.explicit && curve.points) {
        ctx.beginPath();
        let started = false;
        for (const point of curve.points) {
          if (point.y === null || !Number.isFinite(point.y)) { started = false; continue; }
          const px = toX(point.x), py = toY(point.y);
          if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (curve.segments) {
        ctx.beginPath();
        for (const s of curve.segments) { ctx.moveTo(toX(s[0]), toY(s[1])); ctx.lineTo(toX(s[2]), toY(s[3])); }
        ctx.stroke();
      }
    }
  }, [curves, size, theme]);

  const caption = useMemo(() => (latex.trim() ? substituteVariables(latex, variables) : ''), [latex, variables]);

  return (
    <div className="note-graph">
      <div className="note-graph__canvas" ref={wrapRef}>
        <canvas ref={canvasRef} data-note-canvas={pageId} data-block-id={blockId} data-block-type="graph" aria-label={caption ? '图形：' + caption : '空图形'} />
        {!latex.trim() && <div className="note-graph__empty">在下方输入一个函数，例如 y = x² + 1</div>}
        {loading && <div className="note-graph__loading"><span className="spinner" /> 绘制中</div>}
      </div>
      {error && <p className="note-graph__error">{error}</p>}
    </div>
  );
}
