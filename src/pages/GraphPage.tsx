import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Download, Eye, EyeOff, LineChart, Maximize, Plus, RotateCcw, Table2, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { MathField } from '../input/MathField';
import { MathFormula } from '../components/MathFormula';
import { MathKeypad } from '../input/MathKeypad';
import { MathInputTools } from '../input/MathInputTools';
import { FunctionTableView } from '../components/FunctionTableView';
import { getActiveMathEditor } from '../input/mathEditorBus';
import { sampleGraph } from '../math/client';
import { traceCurveAtX } from '../core/math/trace';
import { exportFile } from '../lib/platform';
import { useAppStore, type GraphExpression, type GraphViewport } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { useResolvedTheme } from '../app/theme';
import type { SampledCurve } from '../core/math/types';

interface Point { x: number; y: number | null; }
interface Size { width: number; height: number; }

const LIGHT_SURFACE = '#fffdf8';
const DARK_COLORS = ['#f49a67', '#74d3c8', '#b9adff', '#e6b96a', '#f39bb9', '#8fc3f4'];

function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const normalized = raw / power;
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return nice * power;
}

function formatTick(value: number, step: number): string {
  if (Math.abs(value) < step * 1e-6) return '0';
  if (Math.abs(value) >= 10000 || Math.abs(value) < 0.001) return value.toExponential(1).replace('e+', 'e');
  const decimals = Math.min(6, Math.max(0, Math.ceil(-Math.log10(step)) + 1));
  return Number(value.toFixed(decimals)).toString();
}

function formatTraceValue(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) < 1e-10) return '0';
  if (Math.abs(value) >= 10000 || Math.abs(value) < 0.001) return value.toExponential(3).replace('e+', 'e');
  return Number(value.toPrecision(6)).toString();
}

function clampViewport(viewport: GraphViewport): GraphViewport {
  const xSpan = Math.max(0.2, viewport.xMax - viewport.xMin);
  const ySpan = Math.max(0.2, viewport.yMax - viewport.yMin);
  return {
    xMin: Math.max(-1e8, Math.min(1e8, viewport.xMin)),
    xMax: Math.min(1e8, Math.max(-1e8, viewport.xMin + xSpan)),
    yMin: Math.max(-1e8, Math.min(1e8, viewport.yMin)),
    yMax: Math.min(1e8, Math.max(-1e8, viewport.yMin + ySpan))
  };
}

export function GraphPage() {
  const theme = useResolvedTheme();
  const expressions = useAppStore(state => state.graphExpressions);
  const viewport = useAppStore(state => state.graphViewport);
  const traceX = useAppStore(state => state.traceX);
  const angleMode = useAppStore(state => state.settings.angleMode);
  const functions = useAppStore(state => state.functions);
  const addGraphExpression = useAppStore(state => state.addGraphExpression);
  const updateGraphExpression = useAppStore(state => state.updateGraphExpression);
  const removeGraphExpression = useAppStore(state => state.removeGraphExpression);
  const setGraphViewport = useAppStore(state => state.setGraphViewport);
  const setTraceX = useAppStore(state => state.setTraceX);
  const showToast = useToastStore(state => state.showToast);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLElement>(null);
  const requestSeq = useRef(0);
  const [curves, setCurves] = useState<SampledCurve[]>([]);
  const [graphSecond, setGraphSecond] = useState(false);
  const [view, setView] = useState<'graph' | 'table'>('graph');
  const [loading, setLoading] = useState(false);
  const [traceMode, setTraceMode] = useState(false);
  const [size, setSize] = useState<Size>({ width: 760, height: 480 });
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; viewport: GraphViewport } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ distance: number; viewport: GraphViewport } | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => {
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(280, Math.round(rect.width));
      const height = Math.max(260, Math.round(rect.height || width * 0.62));
      setSize(prev => prev.width === width && prev.height === height ? prev : { width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  const samplingKey = useMemo(() => JSON.stringify({ e: expressions.map(e => ({ id: e.id, latex: e.latex })), v: viewport, a: angleMode, f: functions.map(fn => [fn.name, fn.params, fn.body]) }), [expressions, viewport, angleMode, functions]);

  useEffect(() => {
    const seq = ++requestSeq.current;
    const items = expressions.filter(expr => expr.latex.trim() !== '').map(expr => ({ id: expr.id, latex: expr.latex }));
    if (items.length === 0) {
      setCurves([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const sampled = await sampleGraph(items, viewport, angleMode, 480, functions);
        if (seq === requestSeq.current) setCurves(sampled);
      } catch (error) {
        if (seq === requestSeq.current) {
          setCurves([]);
          showToast('绘图的表达式采样没有完成');
        }
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    }, 140);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [samplingKey]);

  const coordinate = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    return {
      x: viewport.xMin + ((clientX - rect.left) / width) * (viewport.xMax - viewport.xMin),
      y: viewport.yMax - ((clientY - rect.top) / height) * (viewport.yMax - viewport.yMin)
    };
  }, [viewport]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const width = size.width;
    const height = size.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    const surface = theme === 'dark' ? css.getPropertyValue('--surface').trim() || '#161b22' : LIGHT_SURFACE;
    const ink = css.getPropertyValue('--ink').trim() || '#18212b';
    const muted = css.getPropertyValue('--muted').trim() || '#6a7280';
    const line = css.getPropertyValue('--line').trim() || '#e5dccf';
    const accent = css.getPropertyValue('--accent').trim() || '#d9541f';
    const alpha = (hex: string, a: number) => {
      const value = hex.replace('#', '');
      if (value.length === 6) {
        const r = parseInt(value.slice(0, 2), 16);
        const g = parseInt(value.slice(2, 4), 16);
        const b = parseInt(value.slice(4, 6), 16);
        return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
      }
      return hex;
    };

    ctx.fillStyle = surface;
    ctx.fillRect(0, 0, width, height);

    const { xMin, xMax, yMin, yMax } = viewport;
    const xSpan = xMax - xMin;
    const ySpan = yMax - yMin;
    const toX = (x: number) => ((x - xMin) / xSpan) * width;
    const toY = (y: number) => ((yMax - y) / ySpan) * height;
    const xStep = niceStep(xSpan / Math.max(5, Math.min(10, width / 100)));
    const yStep = niceStep(ySpan / Math.max(4, Math.min(8, height / 85)));

    // Fine paper grid.
    ctx.lineWidth = 1;
    for (let x = Math.ceil(xMin / (xStep / 5)) * (xStep / 5); x <= xMax; x += xStep / 5) {
      const px = Math.round(toX(x)) + 0.5;
      ctx.strokeStyle = alpha(ink, theme === 'dark' ? 0.035 : 0.045);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
    }
    for (let y = Math.ceil(yMin / (yStep / 5)) * (yStep / 5); y <= yMax; y += yStep / 5) {
      const py = Math.round(toY(y)) + 0.5;
      ctx.strokeStyle = alpha(ink, theme === 'dark' ? 0.035 : 0.045);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();
    }
    // Major grid.
    for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
      const px = Math.round(toX(x)) + 0.5;
      ctx.strokeStyle = alpha(ink, theme === 'dark' ? 0.1 : 0.11);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
    }
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
      const py = Math.round(toY(y)) + 0.5;
      ctx.strokeStyle = alpha(ink, theme === 'dark' ? 0.1 : 0.11);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();
    }
    // Axes.
    ctx.strokeStyle = alpha(ink, 0.72);
    ctx.lineWidth = 1.3;
    if (xMin <= 0 && xMax >= 0) {
      ctx.beginPath();
      ctx.moveTo(Math.round(toX(0)) + 0.5, 0);
      ctx.lineTo(Math.round(toX(0)) + 0.5, height);
      ctx.stroke();
    }
    if (yMin <= 0 && yMax >= 0) {
      ctx.beginPath();
      ctx.moveTo(0, Math.round(toY(0)) + 0.5);
      ctx.lineTo(width, Math.round(toY(0)) + 0.5);
      ctx.stroke();
    }
    // Tick labels.
    ctx.font = '500 10.5px "Noto Sans SC Variable", sans-serif';
    ctx.fillStyle = alpha(ink, 0.58);
    const axisY = yMin <= 0 && yMax >= 0 ? toY(0) : height - 8;
    const labelY = Math.min(height - 8, Math.max(14, axisY + 16));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
      const px = toX(x);
      if (px < 18 || px > width - 12) continue;
      ctx.fillText(formatTick(x, xStep), px, labelY);
    }
    const axisX = xMin <= 0 && xMax >= 0 ? toX(0) : 30;
    const labelX = Math.min(width - 8, Math.max(24, axisX - 8));
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
      const py = toY(y);
      if (py < 12 || py > height - 20) continue;
      ctx.fillText(formatTick(y, yStep), labelX, py);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();

    expressions.forEach((expr, index) => {
      if (!expr.visible) return;
      const curve = curves.find(item => item.id === expr.id);
      if (!curve) return;
      const color = theme === 'dark' ? DARK_COLORS[index % DARK_COLORS.length] : expr.color || '#d9541f';
      if (curve.explicit && curve.points) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.15;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        let started = false;
        for (const point of curve.points) {
          if (point.y === null || !Number.isFinite(point.y)) {
            started = false;
            continue;
          }
          const px = toX(point.x);
          const py = toY(point.y);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      } else if (curve.segments) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const segment of curve.segments) {
          ctx.moveTo(toX(segment[0]), toY(segment[1]));
          ctx.lineTo(toX(segment[2]), toY(segment[3]));
        }
        ctx.stroke();
      }
    });

    // Trace crosshair and markers for every visible curve.
    if (traceMode && traceX !== null && traceX >= xMin && traceX <= xMax) {
      const px = toX(traceX);
      ctx.strokeStyle = alpha(accent, 0.5);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const curve of curves) {
        const index = expressions.findIndex(item => item.id === curve.id);
        if (index < 0 || !expressions[index].visible) continue;
        const color = theme === 'dark' ? DARK_COLORS[index % DARK_COLORS.length] : expressions[index].color;
        for (const y of traceCurveAtX(curve, traceX)) {
          const py = toY(y);
          if (py < -12 || py > height + 12) continue;
          ctx.fillStyle = surface;
          ctx.beginPath();
          ctx.arc(px, py, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }, [curves, expressions, size.height, size.width, theme, traceMode, traceX, viewport]);

  useEffect(() => { draw(); }, [draw]);

  const traceReadout = useMemo(() => {
    if (!traceMode || traceX === null) return { xLabel: '', groups: [] as Array<{ id: string; label: string; color: string; values: number[] }> };
    const xStep = niceStep((viewport.xMax - viewport.xMin) / Math.max(5, Math.min(10, size.width / 100)));
    const groups = expressions.flatMap((expr, index) => {
      if (!expr.visible) return [];
      const curve = curves.find(item => item.id === expr.id);
      if (!curve) return [];
      const values = traceCurveAtX(curve, traceX);
      if (values.length === 0) return [];
      return [{
        id: expr.id,
        label: expr.latex.trim() || ('曲线 ' + (index + 1)),
        color: theme === 'dark' ? DARK_COLORS[index % DARK_COLORS.length] : expr.color,
        values
      }];
    });
    return { xLabel: formatTick(traceX, xStep), groups };
  }, [curves, expressions, size.width, theme, traceMode, traceX, viewport]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const point = coordinate(event.clientX, event.clientY);
      if (!point) return;
      const factor = event.deltaY > 0 ? 1.12 : 0.89;
      zoomAt(point.x, point.y, factor);
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [coordinate]);

  const zoomAt = (dataX: number, dataY: number, factor: number) => {
    const next = clampViewport({
      xMin: dataX - (dataX - viewport.xMin) * factor,
      xMax: dataX + (viewport.xMax - dataX) * factor,
      yMin: dataY - (dataY - viewport.yMin) * factor,
      yMax: dataY + (viewport.yMax - dataY) * factor
    });
    setGraphViewport(next);
  };

  const zoomCenter = (factor: number) => {
    zoomAt((viewport.xMin + viewport.xMax) / 2, (viewport.yMin + viewport.yMax) / 2, factor);
  };

  const resetView = () => {
    setGraphViewport({ xMin: -10, xMax: 10, yMin: -6.2, yMax: 6.2 });
    showToast('已重置视图');
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (traceMode) {
      const point = coordinate(event.clientX, event.clientY);
      if (point) setTraceX(point.x);
      return;
    }
    if (pointersRef.current.size === 1) {
      dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, viewport };
    } else if (pointersRef.current.size === 2) {
      const list = [...pointersRef.current.values()];
      pinchRef.current = { distance: Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y) || 1, viewport };
      dragRef.current = null;
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (traceMode) {
      const point = coordinate(event.clientX, event.clientY);
      if (point) setTraceX(Math.min(viewport.xMax, Math.max(viewport.xMin, point.x)));
      return;
    }
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const list = [...pointersRef.current.values()];
      const distance = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y) || 1;
      const factor = pinchRef.current.distance / distance;
      const start = pinchRef.current.viewport;
      const cx = (start.xMin + start.xMax) / 2;
      const cy = (start.yMin + start.yMax) / 2;
      const next = clampViewport({
        xMin: cx - (cx - start.xMin) * factor,
        xMax: cx + (start.xMax - cx) * factor,
        yMin: cy - (cy - start.yMin) * factor,
        yMax: cy + (start.yMax - cy) * factor
      });
      setGraphViewport(next);
      return;
    }
    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const rect = canvas.getBoundingClientRect();
      const dx = ((event.clientX - drag.startX) / Math.max(1, rect.width)) * (drag.viewport.xMax - drag.viewport.xMin);
      const dy = ((event.clientY - drag.startY) / Math.max(1, rect.height)) * (drag.viewport.yMax - drag.viewport.yMin);
      setGraphViewport(clampViewport({
        xMin: drag.viewport.xMin - dx,
        xMax: drag.viewport.xMax - dx,
        yMin: drag.viewport.yMin + dy,
        yMax: drag.viewport.yMax + dy
      }));
    }
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
    if (pointersRef.current.size < 2) pinchRef.current = null;
  };

  const addExpression = (latex = '') => {
    const id = addGraphExpression(latex);
    if (latex) { setTraceX(null); return; }
    window.setTimeout(() => {
      const fields = sideRef.current?.querySelectorAll('math-field');
      (fields?.[fields.length - 1] as HTMLElement | undefined)?.focus();
    }, 80);
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(blob => {
      if (!blob) { showToast('图片导出失败'); return; }
      void exportFile('lecalc-graph.png', blob).then(outcome => {
        showToast(
          outcome === 'downloaded' ? '图形已保存为 PNG'
            : outcome === 'saved' ? '已保存到 Documents。'
              : outcome === 'shared' ? '已打开系统分享，请选择保存位置。'
                : '导出没有完成。'
        );
      });
    }, 'image/png');
  };

  const toggleTrace = () => {
    const next = !traceMode;
    setTraceMode(next);
    if (!next) setTraceX(null);
    else if (traceX === null) setTraceX((viewport.xMin + viewport.xMax) / 2);
  };

  const visibleCount = expressions.filter(expr => expr.visible && expr.latex.trim()).length;
  const errorsById = useMemo(() => {
    const map = new Map<string, string>();
    for (const curve of curves) if (curve.error) map.set(curve.id, curve.error);
    return map;
  }, [curves]);

  return (
    <div className="page page--graph">
      <header className="page-header">
        <div>
          <p className="eyebrow">GRAPH · 图像与数值表</p>
          <h1>绘图</h1>
          <p className="page-subtitle">{view === 'graph' ? '函数与隐式关系都能画在同一张纸上；平移、缩放，再用追踪读懂它。' : '按起始值、结束值和步长生成单参数函数的数值表。'}</p>
        </div>
        <div className="page-header__status">
          {view === 'graph' ? <span className="status-pill"><span className="status-pill__dot" /> {visibleCount} 条曲线</span> : <span className="status-pill">函数表格</span>}
          <span className="status-pill">{angleMode}</span>
        </div>
      </header>

      {view === 'graph' ? (
      <div className="graph-layout">
        <div className="graph-side-column">
        <aside className="graph-side card" ref={sideRef}>
          <div className="section-heading">
            <div>
              <p className="eyebrow">EXPRESSIONS</p>
              <h2>绘制列表</h2>
            </div>
            <LineChart size={19} />
          </div>
          <div className="graph-side__tools"><MathInputTools compact /></div>
          <div className="graph-expr-list">
            {expressions.map((expr, index) => {
              const shownColor = theme === 'dark' ? DARK_COLORS[index % DARK_COLORS.length] : expr.color;
              return (
                <div key={expr.id} className={'graph-expr ' + (!expr.visible ? 'is-hidden' : '')}>
                  <div className="graph-expr__top">
                    <span className="graph-expr__index" style={{ color: shownColor }}><span style={{ backgroundColor: shownColor }} />{index + 1}</span>
                    <div className="graph-expr__actions">
                      <button type="button" className="icon-button icon-button--small" aria-label={expr.visible ? '隐藏曲线' : '显示曲线'} title={expr.visible ? '隐藏曲线' : '显示曲线'} onClick={() => updateGraphExpression(expr.id, { visible: !expr.visible })}>
                        {expr.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                      </button>
                      <button type="button" className="icon-button icon-button--small icon-button--danger" aria-label="删除曲线" title="删除曲线" onClick={() => removeGraphExpression(expr.id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <MathField compact allowSoftKeyboard value={expr.latex} onChange={latex => updateGraphExpression(expr.id, { latex })} placeholder="y = x^2" ariaLabel={'曲线 ' + (index + 1) + ' 的表达式'} />
                  {errorsById.get(expr.id) && <p className="graph-expr__error">{errorsById.get(expr.id)}</p>}
                </div>
              );
            })}
            {expressions.length === 0 && (
              <div className="graph-side__empty">
                <p>还没有曲线。</p>
                <div className="quick-examples">
                  {['y=x^2', 'y=\\sin x', 'x^2+y^2=4'].map(latex => (
                    <button key={latex} type="button" className="chip" onClick={() => addExpression(latex)}>{latex.replace('\\', '')}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button type="button" className="button button--secondary button--full" onClick={() => addExpression()}>
            <Plus size={16} /> 添加曲线
          </button>
          <p className="graph-side__hint">支持 <code>y=f(x)</code>、直接输入表达式，以及 <code>F(x,y)=0</code> 的隐式关系。先点一条曲线表达式，再用下方键盘输入。</p>
        </aside>
        <section className="graph-keypad card" aria-label="数学键盘">
          <p className="graph-keypad__label">数学键盘 · 先点一条曲线表达式</p>
          <MathKeypad
            submitKind="equals"
            showRelations
            second={graphSecond}
            onToggleSecond={() => setGraphSecond(value => !value)}
          />
        </section>
        </div>

        <section className="graph-panel card" aria-label="坐标图">
          <div className="graph-toolbar">
            <div className="graph-toolbar__group">
              <button type="button" className="icon-button icon-button--small" aria-label="放大" title="放大" onClick={() => zoomCenter(0.8)}><ZoomIn size={18} /></button>
              <button type="button" className="icon-button icon-button--small" aria-label="缩小" title="缩小" onClick={() => zoomCenter(1.25)}><ZoomOut size={18} /></button>
              <button type="button" className="icon-button icon-button--small" aria-label="重置视图" title="重置视图" onClick={resetView}><RotateCcw size={17} /></button>
            </div>
            <div className="graph-toolbar__group">
              <button type="button" className="tool-button" onClick={() => setView('table')}><Table2 size={15} /> 函数表格</button>
              <button type="button" className={'tool-button ' + (traceMode ? 'tool-button--active' : '')} aria-pressed={traceMode} onClick={toggleTrace} title="开启后在图上移动查看坐标">
                <Crosshair size={15} /> 追踪
              </button>
              <button type="button" className="tool-button" onClick={exportPng}><Download size={15} /> PNG</button>
            </div>
          </div>
          <div className="graph-canvas-wrap" ref={wrapRef}>
            <canvas
              ref={canvasRef}
              className="graph-canvas"
              aria-label={'坐标图，' + visibleCount + ' 条曲线'}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={event => { if (traceMode && event.buttons === 0) { /* keep last trace */ } }}
            />
            {traceMode && traceX !== null && traceReadout.groups.length > 0 && (
              <div className="graph-trace" role="status" aria-live="polite" aria-label="追踪读数">
                <div className="graph-trace__x">x = {traceReadout.xLabel}</div>
                {traceReadout.groups.map(group => (
                  <div className="graph-trace__row" key={group.id}>
                    <span className="graph-trace__dot" style={{ backgroundColor: group.color }} />
                    <MathFormula latex={group.label} className="graph-trace__label math-formula graph-trace__latex" ariaLabel={group.label} />
                    <strong>y = {group.values.map(formatTraceValue).join('、')}</strong>
                  </div>
                ))}
              </div>
            )}
            {loading && <div className="graph-loading"><span className="spinner" /> 正在采样</div>}
            {expressions.length === 0 && (
              <div className="graph-empty">
                <Maximize size={26} />
                <strong>一张干净的坐标纸</strong>
                <span>从左侧添加曲线，或者试试 <button type="button" className="inline-link" onClick={() => addExpression('y=x^2')}>y = x²</button>。</span>
              </div>
            )}
            {expressions.length > 0 && visibleCount === 0 && !loading && (
              <div className="graph-empty graph-empty--small">
                <EyeOff size={22} />
                <strong>所有曲线都隐藏了</strong>
                <span>点亮左侧的眼睛即可重新显示。</span>
              </div>
            )}
          </div>
          <div className="graph-footer">
            <span>x ∈ [{formatTick(viewport.xMin, 0.1)}, {formatTick(viewport.xMax, 0.1)}]</span>
            <span>y ∈ [{formatTick(viewport.yMin, 0.1)}, {formatTick(viewport.yMax, 0.1)}]</span>
            <span className="graph-footer__hint">拖动平移 · 滚轮 / 双指缩放 · 追踪模式下移动读取坐标</span>
          </div>
        </section>
      </div>
      ) : (
        <FunctionTableView onShowGraph={() => setView('graph')} />
      )}
    </div>
  );
}

export type { GraphExpression };
