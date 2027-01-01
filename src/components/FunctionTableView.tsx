import { useEffect, useMemo, useRef, useState } from 'react';
import { LineChart, SquareFunction, Table2 } from 'lucide-react';
import { functionTable } from '../math/client';
import { displayExponent, formatComplex, formatNumber } from '../core/math/format';
import type { FunctionTableOutcome } from '../core/math/functionTable';
import { FunctionPanel } from '../input/FunctionPanel';
import { useAppStore } from '../store/appStore';

interface FunctionTableViewProps {
  onShowGraph: () => void;
}

export function FunctionTableView({ onShowGraph }: FunctionTableViewProps) {
  const functions = useAppStore(state => state.functions);
  const angleMode = useAppStore(state => state.settings.angleMode);
  const digits = useAppStore(state => state.settings.digits);
  const numberNotation = useAppStore(state => state.settings.numberNotation);
  const eligible = useMemo(() => functions.filter(fn => fn.params.length === 1), [functions]);
  const [fnA, setFnA] = useState(() => eligible[0]?.name ?? '');
  const [fnB, setFnB] = useState(() => eligible[1]?.name ?? '');
  const [startInput, setStartInput] = useState('-2');
  const [endInput, setEndInput] = useState('2');
  const [stepInput, setStepInput] = useState('0.5');
  const [outcome, setOutcome] = useState<FunctionTableOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [functionsOpen, setFunctionsOpen] = useState(false);
  const requestSeq = useRef(0);

  useEffect(() => {
    const names = new Set(eligible.map(fn => fn.name));
    setFnA(previous => names.has(previous) ? previous : (eligible[0]?.name ?? ''));
    setFnB(previous => names.has(previous) ? previous : (eligible[1]?.name ?? ''));
  }, [eligible]);

  useEffect(() => {
    const seq = ++requestSeq.current;
    const names = [fnA, fnB].filter(Boolean);
    if (names.length === 0) {
      setOutcome(null);
      setBusy(false);
      setError(eligible.length === 0 ? null : '请至少选择一个函数。');
      return;
    }
    if ([startInput, endInput, stepInput].some(value => value.trim() === '')) {
      setOutcome(null); setBusy(false); setError('请输入完整的起始值、结束值和步长。');
      return;
    }
    const start = Number(startInput);
    const end = Number(endInput);
    const step = Number(stepInput);
    if (![start, end, step].every(Number.isFinite)) {
      setOutcome(null); setBusy(false); setError('请输入完整的起始值、结束值和步长。');
      return;
    }
    setBusy(true);
    setError(null);
    let disposed = false;
    const timer = window.setTimeout(async () => {
      try {
        const result = await functionTable(names, start, end, step, angleMode, digits, functions);
        if (disposed || seq !== requestSeq.current) return;
        setBusy(false);
        if (result.ok) { setOutcome(result); setError(null); }
        else { setOutcome(null); setError(result.message); }
      } catch (reason) {
        if (disposed || seq !== requestSeq.current) return;
        setBusy(false);
        setOutcome(null);
        setError(reason instanceof Error ? reason.message : '函数表格没有生成');
      }
    }, 160);
    return () => { disposed = true; window.clearTimeout(timer); };
  }, [fnA, fnB, startInput, endInput, stepInput, angleMode, digits, functions]);

  return (
    <section className="card function-table" aria-labelledby="function-table-title">
      <div className="function-table__header">
        <div>
          <p className="eyebrow">TABLE · 数值表</p>
          <h2 id="function-table-title">函数表格</h2>
          <p className="function-table__lead">用已定义的单参数函数生成数值表；选择最多两个函数，x 按起始值、结束值和步长递增。</p>
        </div>
        <div className="function-table__actions">
          <button type="button" className="button button--secondary" onClick={onShowGraph}><LineChart size={16} /> 返回坐标图</button>
          <button type="button" className="button button--secondary" onClick={() => setFunctionsOpen(true)}>
            <SquareFunction size={16} /> 定义函数
          </button>
        </div>
      </div>

      {eligible.length === 0 ? (
        <div className="function-table__empty">
          <Table2 size={26} />
          <strong>还没有可用的单参数函数</strong>
          <p>先定义 f(x)=x^2 或 g(x)=2x，再回来生成数值表。</p>
          <button type="button" className="button button--primary" onClick={() => setFunctionsOpen(true)}><SquareFunction size={16} /> 定义函数</button>
        </div>
      ) : (
        <>
          <div className="function-table__controls">
            <label className="function-table__field">
              <span>函数 1</span>
              <select value={fnA} onChange={event => setFnA(event.target.value)} aria-label="函数 1">
                <option value="">不显示</option>
                {eligible.map(fn => <option key={fn.name} value={fn.name}>{fn.name}(x)</option>)}
              </select>
            </label>
            <label className="function-table__field">
              <span>函数 2</span>
              <select value={fnB} onChange={event => setFnB(event.target.value)} aria-label="函数 2">
                <option value="">不显示</option>
                {eligible.map(fn => <option key={fn.name} value={fn.name}>{fn.name}(x)</option>)}
              </select>
            </label>
            <label className="function-table__field">
              <span>起始 x</span>
              <input type="number" step="any" value={startInput} onChange={event => setStartInput(event.target.value)} aria-label="起始 x" />
            </label>
            <label className="function-table__field">
              <span>结束 x</span>
              <input type="number" step="any" value={endInput} onChange={event => setEndInput(event.target.value)} aria-label="结束 x" />
            </label>
            <label className="function-table__field">
              <span>步长</span>
              <input type="number" step="any" value={stepInput} onChange={event => setStepInput(event.target.value)} aria-label="步长" />
            </label>
          </div>
          <p className="function-table__hint">单函数最多 45 行；同时显示两个函数时最多 30 行。</p>
          {busy && <div className="function-table__status" role="status">正在计算…</div>}
          {error && <div className="panel-error" role="alert">{error}</div>}
          {outcome?.ok && (
            <div className="function-table__scroll">
              <table className="function-table__table" aria-label="函数值表">
                <thead>
                  <tr>
                    <th scope="col">x</th>
                    {outcome.columns.map((column, index) => <th key={column.name + '-' + index} scope="col">{column.name}(x)</th>)}
                  </tr>
                </thead>
                <tbody>
                  {outcome.xLabels.map((xLabel, rowIndex) => (
                    <tr key={xLabel + '-' + rowIndex}>
                      <th scope="row">{numberNotation === 'auto' ? xLabel : displayExponent(formatNumber(outcome.xs[rowIndex], digits, numberNotation).plain)}</th>
                      {outcome.columns.map((column, columnIndex) => {
                        const cell = column.cells[rowIndex];
                        const text = numberNotation !== 'auto' && cell.numeric && !cell.error ? displayExponent(formatComplex(cell.numeric, digits, numberNotation).plain) : cell.text;
                        return <td key={column.name + '-' + columnIndex} className={cell.error ? 'is-error' : undefined} title={cell.error}>{text}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {functionsOpen && <FunctionPanel open onClose={() => setFunctionsOpen(false)} />}
    </section>
  );
}
