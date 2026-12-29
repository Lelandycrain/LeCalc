import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Cloud, Lightbulb, LoaderCircle, ScanLine, Sparkles } from 'lucide-react';
import { MathField } from '../input/MathField';
import { MathKeypad } from '../input/MathKeypad';
import { MathInputTools } from '../input/MathInputTools';
import { ScanPanel } from '../input/ScanPanel';
import { MathFormula } from '../components/MathFormula';
import { ResultDisplay } from '../components/ResultDisplay';
import { SolutionThinking } from '../components/SolutionThinking';
import { getActiveMathEditor } from '../input/mathEditorBus';
import { solve } from '../math/client';
import { translateError } from '../math/errors';
import { fail, type MathFailure, type MathSuccess } from '../math/types';
import { buildSolutionGuide, type SolutionGuide } from '../math/solutionGuide';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';

const EXAMPLES: Array<{ label: string; latex: string }> = [
  { label: '一元一次方程', latex: '2x+3=11' },
  { label: '一元二次方程', latex: 'x^{2}-5x+6=0' },
  { label: '分式方程', latex: '\\frac{1}{x}+\\frac{1}{x+1}=1' },
  { label: '方程组', latex: '\\begin{cases}x+y=3\\\\x-y=1\\end{cases}' },
  { label: '一元二次不等式', latex: 'x^{2}<4' },
  { label: '定积分', latex: '\\int_0^{\\pi}\\sin x\\,dx' }
];

export function SmartSolvePage() {
  const navigate = useNavigate();
  const settings = useAppStore(state => state.settings);
  const functions = useAppStore(state => state.functions);
  const addHistory = useAppStore(state => state.addHistory);
  const addGraphExpression = useAppStore(state => state.addGraphExpression);
  const updateSettings = useAppStore(state => state.updateSettings);
  const showToast = useToastStore(state => state.showToast);

  const [latex, setLatex] = useState('');
  const [variable, setVariable] = useState('');
  const [complex, setComplex] = useState(settings.solverComplex);
  const [result, setResult] = useState<MathSuccess | null>(null);
  const [guide, setGuide] = useState<SolutionGuide | null>(null);
  const [error, setError] = useState<MathFailure | null>(null);
  const [busy, setBusy] = useState(false);
  const [second, setSecond] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);

  const changeInput = (value: string) => {
    setLatex(value);
    setResult(null);
    setGuide(null);
    setError(null);
  };

  const runSolve = async (variableOverride?: string) => {
    if (busy) return;
    const source = latex.trim();
    if (!source) {
      setError(fail('empty'));
      return;
    }
    const solveFor = variableOverride ?? variable;
    setBusy(true);
    setError(null);
    setResult(null);
    setGuide(null);
    try {
      const outcome = await solve(source, settings.angleMode, {
        complex,
        variable: solveFor || undefined
      }, settings.digits, functions);
      if (outcome.ok) {
        setResult(outcome);
        try {
          setGuide(buildSolutionGuide(outcome.inputLatex ?? source, outcome, settings.angleMode));
        } catch {
          // The answer remains useful even if a future input defeats the local outline generator.
          setGuide(null);
        }
        addHistory({
          workspace: 'solve',
          inputLatex: outcome.inputLatex ?? source,
          inputPlain: outcome.inputPlain ?? source,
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
        setError(outcome);
      }
    } catch (err) {
      setError(translateError(err));
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setLatex('');
    setResult(null);
    setGuide(null);
    setError(null);
    setVariable('');
    getActiveMathEditor()?.clear();
  };

  const toggleAngle = () => {
    updateSettings({ angleMode: settings.angleMode === 'DEG' ? 'RAD' : 'DEG' });
    setResult(null);
    setGuide(null);
    setError(null);
  };

  const toggleComplex = () => {
    setComplex(value => !value);
    setResult(null);
    setGuide(null);
    setError(null);
  };

  const chooseExample = (nextLatex: string) => {
    setLatex(nextLatex);
    setResult(null);
    setGuide(null);
    setError(null);
    setVariable('');
    window.setTimeout(() => getActiveMathEditor()?.focus(), 20);
  };

  const chooseVariable = (nextVariable: string) => {
    setVariable(nextVariable);
    void runSolve(nextVariable);
  };

  const insertScanned = (nextLatex: string) => {
    const editor = getActiveMathEditor();
    editor?.setLatex(nextLatex);
    setLatex(nextLatex);
    setVariable('');
    setResult(null);
    setGuide(null);
    setError(null);
    showToast('已识别为公式，确认后可点击“开始解答”');
    window.setTimeout(() => editor?.focus(), 40);
  };

  const plotResult = () => {
    addGraphExpression(result?.inputLatex ?? latex);
    navigate('/graph');
  };

  return (
    <div className="page page--smart">
      <header className="page-header">
        <div>
          <p className="eyebrow">GUIDED SOLVE · 先思路再作答</p>
          <h1>智解</h1>
          <p className="page-subtitle">扫描或输入一道数学题，先梳理题型、方法和检验步骤，再由求解器给出精确答案。</p>
        </div>
        <div className="page-header__status">
          <button type="button" className="status-chip" onClick={() => navigate('/ai/cloud')} title="使用自己的 API Key 上传题目给云端 AI"><Cloud size={13} /> 云端 AI 讲题</button>
          <span className="status-pill"><span className="status-pill__dot" /> {settings.angleMode}</span>
          <span className="status-pill">本地分步思路</span>
          <span className="status-pill">不调用云端模型</span>
        </div>
      </header>

      <div className="solver-layout">
        <section className="solver-main card smart-main" aria-label="智解输入">
          <div className="solver-options">
            <button type="button" className="status-chip" onClick={toggleAngle} title="切换三角单位">
              <span className="status-chip__dot" /> {settings.angleMode}
            </button>
            <button type="button" className={'option-toggle ' + (complex ? 'is-on' : '')} aria-pressed={complex} onClick={toggleComplex}>
              {complex && <Check size={13} />} 包含复数解
            </button>
            <span className="solver-options__hint">先看思路，再看作答</span>
          </div>
          <div className="solver-stage">
            <div className="stage-head">
              <p className="calc-stage__label">题目（方程 / 不等式 / 微积分）</p>
              <MathInputTools compact />
            </div>
            <MathField
              value={latex}
              onChange={changeInput}
              placeholder="扫描印刷体公式，或直接输入一道题"
              ariaLabel="智解题目输入"
              onSubmit={() => { void runSolve(); }}
            />
          </div>

          <div className="smart-action-row">
            <button type="button" className="scan-cta" onClick={() => setScanOpen(true)}>
              <span className="scan-cta__icon"><ScanLine size={19} /></span>
              <span className="scan-cta__text"><strong>扫描题目</strong><small>拍照 / 选图，识别印刷体公式</small></span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="button button--primary smart-solve-button"
              disabled={busy}
              onClick={() => { void runSolve(); }}
            >
              {busy ? <LoaderCircle size={17} className="is-spinning" /> : <Sparkles size={17} />}
              {busy ? '正在解题…' : '开始解答'}
            </button>
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <div><strong>{error.message}</strong>{error.detail && <small>{error.detail}</small>}</div>
            </div>
          )}

          {busy && (
            <div className="smart-thinking" aria-live="polite">
              <LoaderCircle size={19} className="is-spinning" />
              <div><strong>正在分析题目并整理思路…</strong><small>本机求解器正在计算；首次打开需加载约 8 MB 数学引擎，网络较慢时可能需要几十秒。</small></div>
            </div>
          )}

          {!busy && guide && <SolutionThinking guide={guide} />}

          {!busy && result && (
            <section className="smart-answer" aria-labelledby="smart-answer-title">
              <header className="smart-answer__head">
                <div>
                  <p className="eyebrow">ANSWER</p>
                  <h2 id="smart-answer-title">作答</h2>
                </div>
                <span className="local-badge"><span className="status-pill__dot" /> 本机符号引擎</span>
              </header>
              <ResultDisplay
                result={result}
                inputLatex={result.inputLatex ?? latex}
                inputPlain={result.inputPlain ?? latex}
                source="智解"
                onGraph={plotResult}
                className="solver-result smart-result"
              />
              {!!result.variables?.length && result.variables.length > 1 && (
                <div className="variable-picker">
                  <span>按变量求解</span>
                  {result.variables.map(name => (
                    <button key={name} type="button" className={'chip ' + (variable === name ? 'chip--active' : '')} onClick={() => chooseVariable(name)}>
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {!busy && !result && !error && (
            <div className="calc-hint">
              <Lightbulb size={16} />
              <span>{latex.trim() ? '确认题目后点击“开始解答”：先看思路，再看答案。' : '可以扫描公式，或直接输入方程、不等式、方程组、积分与求导题。'}</span>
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
          <section className="card solver-notes smart-notes">
            <h3>先思路，再作答</h3>
            <ul>
              <li>“解题思路”按当前题型生成方法提纲：先整理、再选方法、最后检验；它不是预先写死的示例答案。</li>
              <li>思路由本机规则生成，不调用云端大模型，也不会上传题目；最终答案来自本机符号求解器。</li>
              <li>扫描目前针对<b>印刷体公式</b>。带中文叙述的应用题，请先提炼成数学表达式，再输入或手写。</li>
              <li>分式方程、根式方程、不定积分等约定会在思路卡的“注意事项”里单独提醒。</li>
            </ul>
            <p className="solver-notes__foot">结果可分享、送入绘图，也会记入历史记录。</p>
          </section>
        </aside>
      </div>
      <p className="calc-footnote">本地思路提纲 + 本机符号求解 · 不把题目发送到服务器</p>

      <ScanPanel open={scanOpen} onClose={() => setScanOpen(false)} onInsert={insertScanned} />
    </div>
  );
}
