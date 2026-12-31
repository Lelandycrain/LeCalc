import { useMemo } from 'react';
import { Eraser, FlaskConical, Play, RefreshCw, Sigma } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import {
  DEFAULT_REGISTERS,
  SCIENCE_TOOL_IDS,
  evaluateScienceTool,
  executeStatements,
  randomInteger,
  type ScienceToolId,
  type ScienceToolsState
} from '../core/math/scienceTools';
import type { AngleMode } from '../core/math/types';
import type { ComplexOperator } from '../core/math/complexNumbers';

const TOOL_LABELS: Record<ScienceToolId, string> = {
  dms: '度分秒',
  polar: '极坐标',
  recurring: '循环小数',
  prime: '质因数分解',
  engineering: '工程记数',
  rndfix: 'RndFix',
  remainder: '余数',
  random: '随机整数',
  verify: '运算验证',
  statements: '多语句/寄存器',
  complex: '复数'
};

const TOOL_HINTS: Record<ScienceToolId, string> = {
  dms: '十进制度与度分秒互转；支持 12°34′56″、12 34 56 或 12.5 等写法。',
  polar: '二维极坐标与直角坐标互转；极角按当前角度模式解释。',
  recurring: '用括号标出循环节：0.1(6) = 1/6；分数转小数也会用括号标出循环节。',
  prime: '把正整数分解为质因数，支持 1 到 1000000000000。',
  engineering: '工程记数的指数取 3 的倍数（如 ×10^3、×10^-3）。',
  rndfix: 'RndFix：按指定小数位或有效数字四舍五入。',
  remainder: '整数相除的商（向零截断）与余数。',
  random: '在包含端点的整数区间 [最小值, 最大值] 内生成随机整数。',
  verify: '验证带关系符的式子是否成立：支持 =、≠、<、≤、>、≥；例如 1/3+1/6=0.5。支持 + − × ÷ ^、括号、PI、A–F 寄存器与 ABS/SQRT/ROUND/MOD/SUM 等函数。',
  statements: '每行或用分号分隔一条语句；用 A=表达式 或 表达式→A 赋值给 A–F，其余语句求值，最后一条的值作为结果；寄存器会保存。',
  complex: '复数四则运算与直角/极坐标形式；虚数单位记作 i，例如 3+4i、-i；辐角按当前角度模式显示。'
};

function sampleForTool(state: ScienceToolsState, angleMode: AngleMode): Partial<ScienceToolsState> {
  switch (state.tool) {
    case 'dms':
      return { dmsInput: state.dmsMode === 'decimal-to-dms' ? '12.5' : '12°34′56″' };
    case 'polar':
      return state.polarMode === 'polar-to-rectangular'
        ? { polarFirst: '2', polarSecond: angleMode === 'DEG' ? '60' : '0.7853981634' }
        : { polarFirst: '1', polarSecond: '1' };
    case 'recurring':
      return { recurringInput: state.recurringMode === 'recurring-to-fraction' ? '0.1(6)' : '1/6' };
    case 'prime':
      return { primeInput: '360' };
    case 'engineering':
      return { engineeringInput: '12345' };
    case 'rndfix':
      return { rndfixInput: '3.14159', rndfixDigits: state.rndfixMode === 'decimals' ? '2' : '3' };
    case 'remainder':
      return { remainderA: '17', remainderB: '5' };
    case 'verify':
      return { verifyInput: '1/3+1/6=0.5' };
    case 'statements':
      return { statementInput: 'A=2\nB=A^2+1\nA+B', registers: { ...DEFAULT_REGISTERS }, statementResult: '', statementError: '', statementErrorIndex: 0, statementExecuted: false };
    case 'complex':
      if (state.complexMode === 'rectangular') return { complexRe: '3', complexIm: '4' };
      if (state.complexMode === 'polar') return { complexR: '5', complexAngle: angleMode === 'DEG' ? '53.13010235' : '0.927295218' };
      return { complexA: '3+4i', complexB: '1-2i', complexOperator: '*' };
    default:
      return { randomMin: '1', randomMax: '6', randomResult: '' };
  }
}

export function ScienceToolsPage() {
  const state = useAppStore(store => store.scienceTools);
  const update = useAppStore(store => store.updateScienceTools);
  const angleMode = useAppStore(store => store.settings.angleMode);
  const outcome = useMemo(() => evaluateScienceTool(state, angleMode), [state, angleMode]);
  const tool = state.tool;
  const generate = () => {
    const result = randomInteger(Number(state.randomMin), Number(state.randomMax));
    if (result.ok) update({ randomResult: String(result.value) });
  };
  const runStatements = () => {
    const result = executeStatements(state.statementInput, state.registers);
    if (result.ok) update({ registers: result.registers, statementResult: String(result.result), statementError: '', statementErrorIndex: 0, statementExecuted: true });
    else update({ statementResult: '', statementError: result.message, statementErrorIndex: result.statement ?? 0, statementExecuted: false });
  };
  return (
    <div className="page page--tools">
      <header className="page-header">
        <div>
          <p className="eyebrow">TOOLS · 科学计算便利工具</p>
          <h1>科学工具</h1>
          <p className="page-subtitle">度分秒、极坐标、循环小数、质因数分解、工程记数、RndFix、余数与随机整数，全部在本机即时计算。</p>
        </div>
        <div className="page-header__status">
          <span className="status-pill"><span className="status-pill__dot" /> 本机计算</span>
          <span className="status-pill">自动保存</span>
        </div>
      </header>
      <div className="science-tool-list" role="group" aria-label="工具选择">
        {SCIENCE_TOOL_IDS.map(id => (
          <button key={id} type="button" className={'chip ' + (tool === id ? 'chip--active' : '')} aria-pressed={tool === id} onClick={() => update({ tool: id })}>{TOOL_LABELS[id]}</button>
        ))}
      </div>
      <div className="linear-layout">
        <section className="card linear-card" aria-labelledby="science-input-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">INPUT</p>
              <h2 id="science-input-title">输入</h2>
            </div>
            <FlaskConical size={19} />
          </div>
          <p className="linear-hint">{TOOL_HINTS[tool]}</p>

          {tool === 'dms' && (
            <>
              <div className="segmented science-mode" role="group" aria-label="度分秒模式">
                <button type="button" className={'segmented__item ' + (state.dmsMode === 'decimal-to-dms' ? 'is-active' : '')} aria-pressed={state.dmsMode === 'decimal-to-dms'} onClick={() => update({ dmsMode: 'decimal-to-dms' })}>十进制度 → 度分秒</button>
                <button type="button" className={'segmented__item ' + (state.dmsMode === 'dms-to-decimal' ? 'is-active' : '')} aria-pressed={state.dmsMode === 'dms-to-decimal'} onClick={() => update({ dmsMode: 'dms-to-decimal' })}>度分秒 → 十进制度</button>
              </div>
              <div className="linear-fields">
                <label className="linear-field">
                  <span>{state.dmsMode === 'decimal-to-dms' ? '十进制度数' : '度分秒'}</span>
                  <input aria-label={state.dmsMode === 'decimal-to-dms' ? '十进制度数' : '度分秒'} value={state.dmsInput} placeholder={state.dmsMode === 'decimal-to-dms' ? '例如 12.5' : '例如 12°34′56″'} onChange={event => update({ dmsInput: event.target.value })} />
                </label>
              </div>
            </>
          )}

          {tool === 'polar' && (
            <>
              <div className="segmented science-mode" role="group" aria-label="坐标转换模式">
                <button type="button" className={'segmented__item ' + (state.polarMode === 'polar-to-rectangular' ? 'is-active' : '')} aria-pressed={state.polarMode === 'polar-to-rectangular'} onClick={() => update({ polarMode: 'polar-to-rectangular' })}>极坐标 → 直角坐标</button>
                <button type="button" className={'segmented__item ' + (state.polarMode === 'rectangular-to-polar' ? 'is-active' : '')} aria-pressed={state.polarMode === 'rectangular-to-polar'} onClick={() => update({ polarMode: 'rectangular-to-polar' })}>直角坐标 → 极坐标</button>
              </div>
              <div className="linear-fields">
                <label className="linear-field">
                  <span>{state.polarMode === 'polar-to-rectangular' ? '极径 r' : 'x 坐标'}</span>
                  <input aria-label={state.polarMode === 'polar-to-rectangular' ? '极径 r' : 'x 坐标'} inputMode="decimal" value={state.polarFirst} onChange={event => update({ polarFirst: event.target.value })} placeholder={state.polarMode === 'polar-to-rectangular' ? '例如 2' : '例如 1'} />
                </label>
                <label className="linear-field">
                  <span>{state.polarMode === 'polar-to-rectangular' ? '极角 θ' : 'y 坐标'}</span>
                  <input aria-label={state.polarMode === 'polar-to-rectangular' ? '极角 θ' : 'y 坐标'} inputMode="decimal" value={state.polarSecond} onChange={event => update({ polarSecond: event.target.value })} placeholder={state.polarMode === 'polar-to-rectangular' ? '例如 60' : '例如 1'} />
                </label>
              </div>
              <p className="linear-hint">当前角度模式：{angleMode}；可在“设置 → 角度”修改。</p>
            </>
          )}

          {tool === 'recurring' && (
            <>
              <div className="segmented science-mode" role="group" aria-label="循环小数模式">
                <button type="button" className={'segmented__item ' + (state.recurringMode === 'recurring-to-fraction' ? 'is-active' : '')} aria-pressed={state.recurringMode === 'recurring-to-fraction'} onClick={() => update({ recurringMode: 'recurring-to-fraction' })}>循环小数 → 分数</button>
                <button type="button" className={'segmented__item ' + (state.recurringMode === 'fraction-to-decimal' ? 'is-active' : '')} aria-pressed={state.recurringMode === 'fraction-to-decimal'} onClick={() => update({ recurringMode: 'fraction-to-decimal' })}>分数 → 小数</button>
              </div>
              <div className="linear-fields">
                <label className="linear-field">
                  <span>{state.recurringMode === 'recurring-to-fraction' ? '循环小数' : '分数'}</span>
                  <input aria-label={state.recurringMode === 'recurring-to-fraction' ? '循环小数' : '分数'} value={state.recurringInput} placeholder={state.recurringMode === 'recurring-to-fraction' ? '例如 0.1(6)' : '例如 1/6'} onChange={event => update({ recurringInput: event.target.value })} />
                </label>
              </div>
            </>
          )}

          {tool === 'prime' && (
            <div className="linear-fields">
              <label className="linear-field">
                <span>待分解的整数</span>
                <input aria-label="待分解的整数" inputMode="numeric" value={state.primeInput} placeholder="例如 360" onChange={event => update({ primeInput: event.target.value })} />
              </label>
            </div>
          )}

          {tool === 'engineering' && (
            <div className="linear-fields">
              <label className="linear-field">
                <span>待转换的数字</span>
                <input aria-label="待转换的数字" inputMode="decimal" value={state.engineeringInput} placeholder="例如 12345" onChange={event => update({ engineeringInput: event.target.value })} />
              </label>
            </div>
          )}

          {tool === 'rndfix' && (
            <>
              <div className="segmented science-mode" role="group" aria-label="舍入模式">
                <button type="button" className={'segmented__item ' + (state.rndfixMode === 'decimals' ? 'is-active' : '')} aria-pressed={state.rndfixMode === 'decimals'} onClick={() => update({ rndfixMode: 'decimals' })}>小数位</button>
                <button type="button" className={'segmented__item ' + (state.rndfixMode === 'significant' ? 'is-active' : '')} aria-pressed={state.rndfixMode === 'significant'} onClick={() => update({ rndfixMode: 'significant' })}>有效数字</button>
              </div>
              <div className="linear-fields">
                <label className="linear-field">
                  <span>待舍入的数字</span>
                  <input aria-label="待舍入的数字" inputMode="decimal" value={state.rndfixInput} placeholder="例如 3.14159" onChange={event => update({ rndfixInput: event.target.value })} />
                </label>
                <label className="linear-field">
                  <span>位数</span>
                  <input aria-label="位数" inputMode="numeric" value={state.rndfixDigits} placeholder="例如 2" onChange={event => update({ rndfixDigits: event.target.value })} />
                </label>
              </div>
            </>
          )}

          {tool === 'remainder' && (
            <div className="linear-fields">
              <label className="linear-field">
                <span>被除数 a</span>
                <input aria-label="被除数 a" inputMode="numeric" value={state.remainderA} placeholder="例如 17" onChange={event => update({ remainderA: event.target.value })} />
              </label>
              <label className="linear-field">
                <span>除数 b</span>
                <input aria-label="除数 b" inputMode="numeric" value={state.remainderB} placeholder="例如 5" onChange={event => update({ remainderB: event.target.value })} />
              </label>
            </div>
          )}

          {tool === 'verify' && (
            <div className="linear-fields">
              <label className="linear-field">
                <span>待验证的式子</span>
                <input aria-label="待验证的式子" value={state.verifyInput} placeholder="例如 1+1=2" onChange={event => update({ verifyInput: event.target.value })} />
              </label>
            </div>
          )}

          {tool === 'statements' && (
            <>
              <div className="linear-fields">
                <label className="linear-field">
                  <span>多语句输入</span>
                  <textarea aria-label="多语句输入" rows={4} spellCheck={false} value={state.statementInput} placeholder="例如：A=2；B=A^2+1；A+B" onChange={event => update({ statementInput: event.target.value, statementResult: '', statementError: '', statementErrorIndex: 0, statementExecuted: false })} />
                </label>
              </div>
              <div className="linear-actions">
                <button type="button" className="button button--primary" onClick={runStatements}><Play size={15} /> 执行语句</button>
                <button type="button" className="button button--secondary" onClick={() => update({ registers: { ...DEFAULT_REGISTERS }, statementResult: '', statementError: '', statementErrorIndex: 0, statementExecuted: false })}><Eraser size={15} /> 清零寄存器</button>
              </div>
              <p className="linear-hint">当前寄存器：{['A', 'B', 'C', 'D', 'E', 'F'].map(name => name + '=' + state.registers[name as keyof typeof state.registers]).join('，')}</p>
            </>
          )}

          {tool === 'complex' && (
            <>
              <div className="segmented science-mode" role="group" aria-label="复数模式">
                <button type="button" className={'segmented__item ' + (state.complexMode === 'rectangular' ? 'is-active' : '')} aria-pressed={state.complexMode === 'rectangular'} onClick={() => update({ complexMode: 'rectangular' })}>直角形式</button>
                <button type="button" className={'segmented__item ' + (state.complexMode === 'polar' ? 'is-active' : '')} aria-pressed={state.complexMode === 'polar'} onClick={() => update({ complexMode: 'polar' })}>极坐标形式</button>
                <button type="button" className={'segmented__item ' + (state.complexMode === 'arithmetic' ? 'is-active' : '')} aria-pressed={state.complexMode === 'arithmetic'} onClick={() => update({ complexMode: 'arithmetic' })}>四则运算</button>
              </div>
              <div className="linear-fields">
                {state.complexMode === 'rectangular' && (
                  <>
                    <label className="linear-field">
                      <span>实部 a</span>
                      <input aria-label="实部 a" inputMode="decimal" value={state.complexRe} placeholder="例如 3" onChange={event => update({ complexRe: event.target.value })} />
                    </label>
                    <label className="linear-field">
                      <span>虚部 b</span>
                      <input aria-label="虚部 b" inputMode="decimal" value={state.complexIm} placeholder="例如 4" onChange={event => update({ complexIm: event.target.value })} />
                    </label>
                  </>
                )}
                {state.complexMode === 'polar' && (
                  <>
                    <label className="linear-field">
                      <span>模 r</span>
                      <input aria-label="模 r" inputMode="decimal" value={state.complexR} placeholder="例如 5" onChange={event => update({ complexR: event.target.value })} />
                    </label>
                    <label className="linear-field">
                      <span>辐角 θ</span>
                      <input aria-label="辐角 θ" inputMode="decimal" value={state.complexAngle} placeholder="例如 0.927295218" onChange={event => update({ complexAngle: event.target.value })} />
                    </label>
                  </>
                )}
                {state.complexMode === 'arithmetic' && (
                  <>
                    <label className="linear-field">
                      <span>复数 A</span>
                      <input aria-label="复数 A" value={state.complexA} placeholder="例如 3+4i" onChange={event => update({ complexA: event.target.value })} />
                    </label>
                    <label className="linear-field">
                      <span>复数 B</span>
                      <input aria-label="复数 B" value={state.complexB} placeholder="例如 1-2i" onChange={event => update({ complexB: event.target.value })} />
                    </label>
                    <label className="linear-field">
                      <span>运算</span>
                      <select aria-label="复数运算" value={state.complexOperator} onChange={event => update({ complexOperator: event.target.value as ComplexOperator })}>
                        <option value="+">+</option>
                        <option value="-">−</option>
                        <option value="*">×</option>
                        <option value="/">÷</option>
                      </select>
                    </label>
                  </>
                )}
              </div>
              {state.complexMode === 'polar' && <p className="linear-hint">当前角度模式：{angleMode}；可在“设置 → 角度”修改。</p>}
            </>
          )}

          {tool === 'random' && (
            <>
              <div className="linear-fields">
                <label className="linear-field">
                  <span>最小值</span>
                  <input aria-label="最小值" inputMode="numeric" value={state.randomMin} placeholder="例如 1" onChange={event => update({ randomMin: event.target.value, randomResult: '' })} />
                </label>
                <label className="linear-field">
                  <span>最大值</span>
                  <input aria-label="最大值" inputMode="numeric" value={state.randomMax} placeholder="例如 6" onChange={event => update({ randomMax: event.target.value, randomResult: '' })} />
                </label>
              </div>
              <div className="linear-actions">
                <button type="button" className="button button--primary" onClick={generate} disabled={!outcome.ok}><RefreshCw size={15} /> 生成随机整数</button>
              </div>
              <p className="linear-hint">结果保存在本机，修改范围后会清除旧结果。</p>
            </>
          )}

          <div className="linear-actions">
            <button type="button" className="button button--secondary" onClick={() => update(sampleForTool(state, angleMode))}><RefreshCw size={15} /> 填入示例</button>
          </div>
        </section>

        <section className="card linear-card" aria-labelledby="science-result-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">RESULT</p>
              <h2 id="science-result-title">计算结果</h2>
            </div>
            <Sigma size={19} />
          </div>
          {outcome.ok ? (
            outcome.rows.length > 0 ? (
              <div className="science-rows">
                {outcome.rows.map((row, index) => (
                  <div className="science-row" key={row.label + index}>
                    <span>{row.label}</span>
                    <strong>{row.value}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="linear-hint">{tool === 'statements' ? '点击“执行语句”运行当前输入。' : '点击“生成随机整数”得到结果。'}</p>
            )
          ) : (
            <div className="panel-error" role="alert">{outcome.message}{typeof outcome.statement === 'number' && <span> 语句号：{outcome.statement}</span>}</div>
          )}
          <p className="linear-hint">所有计算在本机完成；结果按 10–12 位有效数字显示。</p>
        </section>
      </div>
    </div>
  );
}
