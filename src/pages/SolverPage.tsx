import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Braces, Check, ChevronDown, ChevronUp, Lightbulb, Plus, Sigma, Sparkles } from 'lucide-react';
import { MathField } from '../input/MathField';
import { MathKeypad } from '../input/MathKeypad';
import { MathInputTools } from '../input/MathInputTools';
import { MathFormula } from '../components/MathFormula';
import { ResultDisplay } from '../components/ResultDisplay';
import { RatioTool } from '../components/RatioTool';
import { SolutionThinking } from '../components/SolutionThinking';
import { getActiveMathEditor } from '../input/mathEditorBus';
import { solve } from '../math/client';
import { translateError } from '../core/math/errors';
import { fail, type MathFailure } from '../core/math/types';
import { buildSolutionGuide, type SolutionGuide } from '../core/math/solutionGuide';
import { normalizeEngineSymbol } from '../core/math/engineOutput';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';

const EXAMPLES: Array<{ label: string; latex: string }> = [
  { label: '解一元二次方程', latex: 'x^{2}-5x+6=0' },
  { label: '一元一次方程', latex: '2x+3=11' },
  { label: '分式方程', latex: '\\frac{1}{x}+\\frac{1}{x+1}=1' },
  { label: '解方程组', latex: '\\begin{cases}x+y=3\\\\x-y=1\\end{cases}' },
  { label: '三元方程组', latex: '\\begin{cases}x+y+z=3\\\\x^{2}+y^{2}+z^{2}=5\\\\x^{3}+y^{3}+z^{3}=9\\end{cases}' },
  { label: '解不等式', latex: 'x^{2}<4' },
  { label: '定积分', latex: '\\int_0^{\\pi}\\sin x\\,dx' },
  { label: '极限', latex: '\\lim_{x\\to0}\\frac{\\sin x}{x}' },
  { label: '求导', latex: '\\frac{d}{dx}\\left(x^{3}+\\sin x\\right)' },
  { label: '符号求和', latex: '\\sum_{k=1}^{n}k^{2}' },
  { label: '复根', latex: 'x^{2}+1=0' }
];

export function SolverPage() {
  const navigate = useNavigate();
  const solveState = useAppStore(state => state.solve);
  const settings = useAppStore(state => state.settings);
  const setSolveLatex = useAppStore(state => state.setSolveLatex);
  const setSolveResult = useAppStore(state => state.setSolveResult);
  const setSolveComplex = useAppStore(state => state.setSolveComplex);
  const setSolveVariable = useAppStore(state => state.setSolveVariable);
  const addHistory = useAppStore(state => state.addHistory);
  const addGraphExpression = useAppStore(state => state.addGraphExpression);
  const updateSettings = useAppStore(state => state.updateSettings);
  const showToast = useToastStore(state => state.showToast);
  const functions = useAppStore(state => state.functions);

  const [error, setError] = useState<MathFailure | null>(null);
  const [busy, setBusy] = useState(false);
  const [second, setSecond] = useState(false);
  const [guide, setGuide] = useState<SolutionGuide | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const result = solveState.result;
  const solveVariables = useMemo(() => Array.from(new Set((result?.variables ?? []).map(normalizeEngineSymbol))), [result]);

  const changeInput = (latex: string) => {
    setSolveLatex(latex);
    setGuide(null);
    setShowGuide(false);
    if (error) setError(null);
  };

  const runSolve = async (variableOverride?: string) => {
    if (busy) return;
    const latex = getActiveMathEditor()?.getLatex() ?? solveState.latex;
    if (!latex.trim()) {
      setError(fail('empty'));
      return;
    }
    setBusy(true);
    setError(null);
    setGuide(null);
    setShowGuide(false);
    try {
      const outcome = await solve(latex, settings.angleMode, {
        complex: solveState.complex,
        variable: variableOverride ?? (solveState.variable || undefined)
      }, settings.digits, functions);
      if (outcome.ok) {
        setSolveLatex(latex);
        setSolveResult(outcome);
        try {
          setGuide(buildSolutionGuide(outcome.inputLatex ?? latex, outcome, settings.angleMode));
        } catch {
          setGuide(null);
        }
        addHistory({
          workspace: 'solve',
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
        setSolveResult(null);
        setError(outcome);
      }
    } catch (err) {
      setSolveResult(null);
      setError(translateError(err));
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setSolveLatex('');
    setSolveResult(null);
    setSolveVariable('');
    setError(null);
    setGuide(null);
    setShowGuide(false);
    getActiveMathEditor()?.clear();
  };

  const toggleAngle = () => {
    updateSettings({ angleMode: settings.angleMode === 'DEG' ? 'RAD' : 'DEG' });
    setSolveResult(null);
    setError(null);
    setGuide(null);
    setShowGuide(false);
  };

  const toggleComplex = () => {
    setSolveComplex(!solveState.complex);
    setSolveResult(null);
    setError(null);
    setGuide(null);
    setShowGuide(false);
  };

  const chooseExample = (latex: string) => {
    setSolveLatex(latex);
    setSolveResult(null);
    setSolveVariable('');
    setError(null);
    setGuide(null);
    setShowGuide(false);
    window.setTimeout(() => getActiveMathEditor()?.focus(), 20);
  };

  const chooseVariable = (variable: string) => {
    setSolveVariable(variable);
    void runSolve(variable);
  };

  const insertSystemTemplate = () => {
    const editor = getActiveMathEditor();
    if (!editor) {
      showToast('先点一下求解输入框，再插入方程组模板');
      return;
    }
    editor.insertTemplate('\\begin{cases}\\placeholder{}\\\\ \\placeholder{}\\end{cases}');
    showToast('已插入方程组模板；可继续添加方程，或用逗号分隔输入');
  };

  const addSystemRow = () => {
    const editor = getActiveMathEditor();
    if (!editor) {
      showToast('先点一下求解输入框，再插入方程组模板');
      return;
    }
    if (!editor.getLatex().includes('\\begin{cases}') || !editor.press('addRowAfter')) {
      showToast('先把光标放到 cases 方程组的一行内，再添加新行');
    }
  };

  const plotResult = () => {
    const inputLatex = result?.inputLatex ?? solveState.latex;
    addGraphExpression(inputLatex);
    navigate('/graph');
  };

  const graphExpression = result?.inputLatex ?? solveState.latex;

  return (
    <div className="page page--solver">
      <header className="page-header">
        <div>
          <p className="eyebrow">SOLVE · 符号与数值</p>
          <h1>求解</h1>
          <p className="page-subtitle">把方程、不等式和微积分交给本机符号内核；结果下方可按需展开本地生成的解题思路。</p>
        </div>
        <div className="page-header__status">
          <span className="status-pill"><span className="status-pill__dot" /> {settings.angleMode}</span>
          <span className="status-pill">精确形式 + 数值</span>
        </div>
      </header>

      <div className="solver-layout">
        <section className="solver-main card" aria-label="求解输入">
          <div className="solver-options">
            <button type="button" className="status-chip" onClick={toggleAngle} title="切换三角单位">
              <span className="status-chip__dot" /> {settings.angleMode}
            </button>
            <button type="button" className={'option-toggle ' + (solveState.complex ? 'is-on' : '')} aria-pressed={solveState.complex} onClick={toggleComplex}>
              {solveState.complex && <Check size={13} />} 包含复数解
            </button>
            <span className="solver-options__hint">等号是关系符号，按“求解”计算</span>
          </div>
          <div className="solver-stage">
            <div className="stage-head">
              <p className="calc-stage__label">方程 / 表达式</p>
              <MathInputTools compact />
            </div>
            <MathField
              value={solveState.latex}
              onChange={changeInput}
              placeholder="输入方程、不等式、方程组，或一个微积分表达式"
              ariaLabel="求解输入"
              onSubmit={() => { void runSolve(); }}
            />
            <div className="solver-template-row">
              <button type="button" className="tool-button tool-button--mini" onClick={insertSystemTemplate}>
                <Braces size={14} /><span>插入方程组模板</span>
              </button>
              <button type="button" className="tool-button tool-button--mini" onClick={addSystemRow}>
                <Plus size={14} /><span>添加方程行</span>
              </button>
              <span className="solver-template-row__hint">每行一个方程；光标放进一行后点“添加方程行”或按 Ctrl/⌘+Enter，也可用逗号分隔。</span>
            </div>
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <div><strong>{error.message}</strong>{error.detail && <small>{error.detail}</small>}</div>
            </div>
          )}

          {result && (
            <>
              <ResultDisplay
                result={result}
                inputLatex={result.inputLatex ?? solveState.latex}
                inputPlain={result.inputPlain ?? solveState.latex}
                source="求解"
                onGraph={plotResult}
                className="solver-result"
              />
              {solveVariables.length > 1 && (
                <div className="variable-picker">
                  <span>按变量求解</span>
                  {solveVariables.map(variable => (
                    <button key={variable} type="button" className={'chip ' + (solveState.variable === variable ? 'chip--active' : '')} onClick={() => chooseVariable(variable)}>
                      {variable}
                    </button>
                  ))}
                </div>
              )}
              {guide && (
                <div className="solver-guide">
                  <button type="button" className="guide-toggle" aria-expanded={showGuide} onClick={() => setShowGuide(value => !value)}>
                    {showGuide ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    <Lightbulb size={15} />
                    {showGuide ? '收起解题思路' : '查看解题思路（本地规则）'}
                  </button>
                  {showGuide && <SolutionThinking guide={guide} />}
                </div>
              )}
            </>
          )}

          {!result && !error && (
            <div className="calc-hint">
              <Sigma size={16} />
              <span>{solveState.latex ? '按“求解”查看精确结果、数值近似和图形。' : '可以输入方程、不等式、方程组、积分、极限、求和或含参表达式。'}</span>
            </div>
          )}

          <MathKeypad
            submitKind="solve"
            showScience
            showRelations
            second={second}
            onToggleSecond={() => setSecond(!second)}
            onSubmit={() => { void runSolve(); }}
            onClear={clear}
          />
        </section>

        <aside className="solver-side">
          <RatioTool />
          <section className="card solver-examples">
            <div className="section-heading">
              <div>
                <p className="eyebrow">TRY IT</p>
                <h2>从一个例子开始</h2>
              </div>
              <Sparkles size={18} />
            </div>
            <div className="example-list">
              {EXAMPLES.map(example => (
                <button key={example.label} type="button" className="example-item" onClick={() => chooseExample(example.latex)}>
                  <span>{example.label}</span>
                  <small><MathFormula latex={example.latex} ariaLabel={example.label} /></small>
                </button>
              ))}
            </div>
          </section>
          <section className="card solver-notes">
            <h3>求解约定</h3>
            <ul>
              <li>实数解优先；开启“包含复数解”后也显示 <em>a+bi</em> 根。</li>
              <li>方程组用花括号、cases 环境或逗号分隔输入；可点“三元方程组”查看模板。</li>
              <li>不定积分不自动补积分常数，定积分与极限会给出精确值。</li>
              <li>无法符号求解时明确提示，不会把数值猜测伪装成解析解。</li>
              <li>先在“函数”面板（或计算页输入 f(x)=… 后按等号）定义函数，求解时会自动代入。</li>
              <li>结果下方的“解题思路”按题型本机生成方法提纲（规则生成，不调用云端大模型），按需展开；扫描输入仍在输入框上方工具栏。</li>
            </ul>
            <p className="solver-notes__foot">{graphExpression ? '结果可一键送入绘图。' : '求解完成后可回填、绘图与分享。'}</p>
          </section>
        </aside>
      </div>
      <p className="calc-footnote">符号运算在本机 Worker 中运行 · 结果始终可回填和检查</p>
    </div>
  );
}
