import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, History as HistoryIcon, Redo2, SquareFunction, Undo2 } from 'lucide-react';
import { MathField } from '../input/MathField';
import { MathKeypad } from '../input/MathKeypad';
import { MathInputTools } from '../input/MathInputTools';
import { ResultDisplay } from '../components/ResultDisplay';
import { getActiveMathEditor } from '../input/mathEditorBus';
import { calculate } from '../math/client';
import { fail, type MathFailure, type MathSuccess } from '../math/types';
import { translateError } from '../math/errors';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { displayExponent, displayExponent as showExp } from '../math/format';
import { parseFunctionDefinition } from '../math/userFunctions';

const MODE_OPTIONS: Array<{ id: 'basic' | 'scientific'; label: string }> = [
  { id: 'basic', label: '基础' },
  { id: 'scientific', label: '科学' }
];

function parseFiniteNumber(plain: string | null | undefined): number | null {
  if (!plain) return null;
  const normalized = plain.replace(/,/g, '').replace(/×10\^/g, 'e').replace(/−/g, '-').replace(/\s+/g, '');
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function CalculatePage() {
  const navigate = useNavigate();
  const calcLatex = useAppStore(state => state.calcLatex);
  const calcMode = useAppStore(state => state.calcMode);
  const calcSecond = useAppStore(state => state.calcSecond);
  const settings = useAppStore(state => state.settings);
  const memoryLatex = useAppStore(state => state.memoryLatex);
  const memoryPlain = useAppStore(state => state.memoryPlain);
  const setCalcLatex = useAppStore(state => state.setCalcLatex);
  const setCalcMode = useAppStore(state => state.setCalcMode);
  const setCalcSecond = useAppStore(state => state.setCalcSecond);
  const setMemory = useAppStore(state => state.setMemory);
  const clearMemory = useAppStore(state => state.clearMemory);
  const addHistory = useAppStore(state => state.addHistory);
  const addGraphExpression = useAppStore(state => state.addGraphExpression);
  const updateSettings = useAppStore(state => state.updateSettings);
  const showToast = useToastStore(state => state.showToast);
  const functions = useAppStore(state => state.functions);
  const upsertFunction = useAppStore(state => state.upsertFunction);

  const [result, setResult] = useState<MathSuccess | null>(null);
  const [error, setError] = useState<MathFailure | null>(null);
  const [busy, setBusy] = useState(false);
  const [definitionNotice, setDefinitionNotice] = useState<{ name: string; params: string[] } | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const memoryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!memoryOpen) return;
    const close = (event: PointerEvent) => {
      if (!memoryRef.current?.contains(event.target as Node)) setMemoryOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [memoryOpen]);

  const changeInput = (value: string) => {
    setCalcLatex(value);
    if (result) setResult(null);
    if (error) setError(null);
    if (definitionNotice) setDefinitionNotice(null);
  };

  const evaluate = async () => {
    if (busy) return;
    const latex = getActiveMathEditor()?.getLatex() ?? calcLatex;
    if (!latex.trim()) {
      setError(fail('empty'));
      setResult(null);
      return;
    }
    setDefinitionNotice(null);
    const functionDef = parseFunctionDefinition(latex);
    if (functionDef) {
      if (!functionDef.ok) {
        setResult(null);
        setError(fail('syntax', functionDef.error));
        return;
      }
      const saved = upsertFunction(functionDef.definition);
      setResult(null);
      setError(null);
      setCalcLatex(latex);
      setDefinitionNotice({ name: saved.name, params: saved.params });
      showToast('已保存函数 ' + saved.name + '(' + saved.params.join(', ') + ')；现在可以输入 ' + saved.name + '(数值) 求值。');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const outcome = await calculate(latex, settings.angleMode, settings.digits, functions);
      if (outcome.ok) {
        setResult(outcome);
        setCalcLatex(latex);
        addHistory({
          workspace: 'calc',
          inputLatex: outcome.inputLatex ?? latex,
          inputPlain: outcome.inputPlain ?? latex,
          label: outcome.label ?? '=',
          exactLatex: outcome.exactLatex,
          exactPlain: outcome.exactPlain,
          approxLatex: outcome.approxLatex,
          approxPlain: outcome.approxPlain,
          preferApprox: outcome.preferApprox,
          angleMode: settings.angleMode,
          kind: outcome.kind
        });
      } else {
        setResult(null);
        setError(outcome);
      }
    } catch (err) {
      setResult(null);
      const failure = translateError(err);
      setError(failure);
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setCalcLatex('');
    setResult(null);
    setError(null);
    getActiveMathEditor()?.clear();
  };

  const toggleAngle = () => {
    updateSettings({ angleMode: settings.angleMode === 'DEG' ? 'RAD' : 'DEG' });
    setResult(null);
    setError(null);
  };

  const currentMemoryNumber = () => parseFiniteNumber(memoryPlain);
  const currentResultValue = () => result ? parseFiniteNumber(result.approxPlain ?? result.exactPlain) : null;

  const storeCurrentResult = () => {
    if (!result) {
      showToast('先求值，再存入内存');
      return false;
    }
    const value = currentResultValue();
    if (value === null) {
      showToast('内存只保存有限实数；复数或符号结果不能存入');
      return false;
    }
    setMemory(result.approxPlain ?? result.exactPlain, result.approxLatex ?? result.exactLatex);
    setMemoryOpen(false);
    return true;
  };

  const memoryStore = () => {
    if (storeCurrentResult()) showToast('已存入内存');
  };

  const memoryAdd = (sign: 1 | -1) => {
    if (!result) {
      showToast('先求值，再使用 M+ / M−');
      return;
    }
    const value = currentResultValue();
    if (value === null) {
      showToast('内存只保存有限实数；复数或符号结果不能做 M+ / M−');
      return;
    }
    if (memoryLatex) {
      const existing = currentMemoryNumber();
      if (existing === null) {
        showToast('当前内存值不是可相加的实数，请先清空内存');
        return;
      }
      const next = existing + sign * value;
      setMemory(String(next), String(next));
    } else if (sign === 1) {
      setMemory(result.approxPlain ?? result.exactPlain, result.approxLatex ?? result.exactLatex);
    } else {
      const negative = String(-value);
      setMemory(negative, negative);
    }
    setMemoryOpen(false);
    showToast(sign === 1 ? '已加入内存' : '已从内存减去');
  };

  const memoryRecall = () => {
    if (!memoryLatex) {
      showToast('内存还是空的');
      return;
    }
    const editor = getActiveMathEditor();
    if (!editor) {
      showToast('先点一下数学输入框');
      return;
    }
    editor.insert(memoryLatex, 'after');
    setMemoryOpen(false);
  };

  const plotCurrent = () => {
    if (!result) return;
    const inputLatex = result.inputLatex ?? calcLatex;
    const graphLatex = /[=<>]/.test(inputLatex) ? inputLatex : 'y=' + inputLatex;
    addGraphExpression(graphLatex);
    navigate('/graph');
  };

  const usedMemory = !!memoryLatex;
  const modeOptions = useMemo(() => MODE_OPTIONS, []);

  return (
    <div className="page page--calc">
      <header className="page-header page-header--calc">
        <div>
          <p className="eyebrow">CALCULATE · 自然书写</p>
          <h1>计算</h1>
          <p className="page-subtitle">顺着思路写下去，结果和过程都留得住。</p>
        </div>
        <div className="segmented segmented--mode" role="group" aria-label="计算模式">
          {modeOptions.map(option => (
            <button key={option.id} type="button" className={'segmented__item ' + (calcMode === option.id ? 'is-active' : '')} aria-pressed={calcMode === option.id} onClick={() => { setCalcMode(option.id); setMemoryOpen(false); }}>
              {option.label}
            </button>
          ))}
        </div>
      </header>

      <section className="calculator-card card" aria-label="计算器">
        <div className="calc-topline">
          <div className="calc-status" ref={memoryRef}>
            <button type="button" className="status-chip" onClick={toggleAngle} title="切换三角单位">
              <span className="status-chip__dot" /> {settings.angleMode}
            </button>
            <div className="memory-wrap">
              <button type="button" className={'status-chip status-chip--memory ' + (usedMemory ? 'is-on' : '')} aria-haspopup="dialog" aria-expanded={memoryOpen} onClick={() => setMemoryOpen(value => !value)} title={usedMemory ? '当前内存：' + memoryPlain : '打开内存面板'}>
                M {usedMemory && <span>{displayExponent(memoryPlain ?? '')}</span>}
              </button>
              {memoryOpen && (
                <div className="memory-popover" role="dialog" aria-label="内存">
                  <div className="memory-popover__value">
                    <small>内存值</small>
                    <strong>{usedMemory ? displayExponent(memoryPlain ?? '') : '0'}</strong>
                  </div>
                  <div className="memory-popover__grid">
                    <button type="button" className="mini-button" disabled={!usedMemory} onClick={() => { clearMemory(); setMemoryOpen(false); showToast('内存已清空'); }}>MC</button>
                    <button type="button" className="mini-button" disabled={!usedMemory} onClick={memoryRecall}>MR</button>
                    <button type="button" className="mini-button" onClick={() => memoryAdd(1)}>M+</button>
                    <button type="button" className="mini-button" onClick={() => memoryAdd(-1)}>M−</button>
                    <button type="button" className="mini-button" onClick={memoryStore}>MS</button>
                  </div>
                </div>
              )}
            </div>
            {busy && <span className="status-calculating"><span className="spinner" /> 正在计算</span>}
          </div>
          <div className="calc-topline__actions">
            <button type="button" className="icon-button icon-button--small" aria-label="撤销" title="撤销" onClick={() => getActiveMathEditor()?.press('undo')}><Undo2 size={18} /></button>
            <button type="button" className="icon-button icon-button--small" aria-label="重做" title="重做" onClick={() => getActiveMathEditor()?.press('redo')}><Redo2 size={18} /></button>
          </div>
        </div>

        <div className="calc-stage">
          <div className="stage-head">
            <p className="calc-stage__label">表达式</p>
            <MathInputTools compact />
          </div>
          <MathField
            value={calcLatex}
            onChange={changeInput}
            placeholder="输入算式，或使用下方键盘"
            ariaLabel="数学表达式"
            onSubmit={evaluate}
          />
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <AlertCircle size={18} />
            <div><strong>{error.message}</strong>{error.detail && <small>{error.detail}</small>}</div>
          </div>
        )}

        {result && (
          <ResultDisplay
            result={result}
            inputLatex={result.inputLatex ?? calcLatex}
            inputPlain={result.inputPlain ?? calcLatex}
            source="计算"
            onGraph={plotCurrent}
            className="calc-result"
          />
        )}

        {definitionNotice && (
          <div className="calc-hint" role="status">
            <SquareFunction size={15} />
            <span>已保存函数 {definitionNotice.name}({definitionNotice.params.join(', ')})。输入 {definitionNotice.name}(…) 求值，或从“函数”面板查看、编辑和删除。</span>
          </div>
        )}

        {!result && !error && !definitionNotice && (
          <div className="calc-hint">
            <HistoryIcon size={15} />
            <span>{calcLatex ? '按等号或回车求值；结果会自动记入历史。' : '自然书写支持分数、根式、积分与极限；也可以切换科学键盘。'}</span>
          </div>
        )}

        <MathKeypad
          submitKind="equals"
          showScience={calcMode === 'scientific'}
          showRelations={false}
          second={calcSecond}
          onToggleSecond={() => setCalcSecond(!calcSecond)}
          onSubmit={evaluate}
          onClear={clear}
        />
      </section>
      <p className="calc-footnote">DEG / RAD 同时影响数值与符号三角 · 所有计算在本机完成</p>
    </div>
  );
}
