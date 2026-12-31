import { useMemo } from 'react';
import { ChartColumn, RefreshCw, Sigma, Table2, Trash2 } from 'lucide-react';
import { MathFormula } from '../components/MathFormula';
import { useAppStore, type StatsState } from '../store/appStore';
import {
  describeDataset,
  parseStatsDataset,
  regressionFit,
  REGRESSION_TYPES,
  type RegressionType,
  type StatsColumn
} from '../core/math/statistics';
import {
  evaluateDistribution,
  type DistributionInput,
  type DistributionType
} from '../core/math/distributions';

const REGRESSION_LABELS: Record<RegressionType, string> = {
  linear: '线性 y = ax + b',
  quadratic: '二次 y = ax² + bx + c',
  logarithmic: '对数 y = a + b·ln x',
  exponential: '指数 y = a·e^(bx)',
  'exponential-ab': '指数 y = a·b^x',
  power: '乘方 y = a·x^b',
  inverse: '逆 y = a + b/x'
};

const DISTRIBUTION_LABELS: Record<DistributionType, string> = {
  'binomial-pmf': '二项分布 · 恰为 x',
  'binomial-cdf': '二项分布 · 累计 P(X ≤ x)',
  'normal-pdf': '正态分布 · 密度 f(x)',
  'normal-cdf': '正态分布 · 区间概率',
  'normal-inv': '正态分布 · 分位数',
  'poisson-pmf': '泊松分布 · 恰为 x',
  'poisson-cdf': '泊松分布 · 累计 P(X ≤ x)'
};

const DISTRIBUTION_HINTS: Record<DistributionType, string> = {
  'binomial-pmf': '二项分布：N 次独立试验中恰好成功 x 次的概率。',
  'binomial-cdf': '二项分布：成功次数不超过 x 的累计概率。',
  'normal-pdf': '正态分布的密度函数 f(x)；密度值本身不是区间概率。',
  'normal-cdf': '正态分布：P(下限 < X ≤ 上限)；留空表示无穷。',
  'normal-inv': '正态分布分位数：给定左侧概率 p，求对应的 x。',
  'poisson-pmf': '泊松分布：单位区间内事件恰好发生 x 次的概率。',
  'poisson-cdf': '泊松分布：事件次数不超过 x 的累计概率。'
};

const STAT_ROWS: Array<{ key: keyof StatsColumn; label: string }> = [
  { key: 'n', label: '总数（频数之和）' },
  { key: 'sum', label: '总和' },
  { key: 'sumSquares', label: '平方和' },
  { key: 'mean', label: '平均数' },
  { key: 'populationVariance', label: '总体方差' },
  { key: 'populationSd', label: '总体标准差' },
  { key: 'sampleVariance', label: '样本方差' },
  { key: 'sampleSd', label: '样本标准差' },
  { key: 'min', label: '最小值' },
  { key: 'q1', label: '下四分位数 Q1' },
  { key: 'median', label: '中位数' },
  { key: 'q3', label: '上四分位数 Q3' },
  { key: 'max', label: '最大值' }
];

function displayNumber(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const rounded = Number(value.toPrecision(10));
  return Object.is(rounded, -0) ? '0' : rounded.toString();
}

function inputNumber(text: string): number {
  return text.trim() === '' ? NaN : Number(text);
}

function parseXTokens(text: string): number[] {
  return text.split(/[,，;；\s]+/).filter(Boolean).map(Number);
}

function sampleText(mode: StatsState['mode'], frequency: boolean): string {
  if (mode === 'single') return frequency ? '1 2\n2 3\n3 1' : '1, 2, 3, 4, 5';
  return frequency ? '1 2 1\n2 4 2\n3 6 3' : '1 2\n2 4\n3 6\n4 8\n5 10';
}

export function StatsPage() {
  const stats = useAppStore(state => state.stats);
  const updateStats = useAppStore(state => state.updateStats);
  return (
    <div className="page page--stats">
      <header className="page-header">
        <div>
          <p className="eyebrow">STATISTICS · 统计与概率</p>
          <h1>统计</h1>
          <p className="page-subtitle">录入一组或成对数据，查看描述统计与 7 类回归；也可以计算二项、正态和泊松分布的概率。</p>
        </div>
        <div className="page-header__status">
          <span className="status-pill"><span className="status-pill__dot" /> 本机计算</span>
          <span className="status-pill">自动保存</span>
        </div>
      </header>
      <div className="segmented segmented--full stats-tabs" role="tablist" aria-label="统计视图">
        <button type="button" role="tab" aria-selected={stats.tab === 'data'} className={'segmented__item ' + (stats.tab === 'data' ? 'is-active' : '')} onClick={() => updateStats({ tab: 'data' })}>
          <Table2 size={16} /> 数据与回归
        </button>
        <button type="button" role="tab" aria-selected={stats.tab === 'distribution'} className={'segmented__item ' + (stats.tab === 'distribution' ? 'is-active' : '')} onClick={() => updateStats({ tab: 'distribution' })}>
          <ChartColumn size={16} /> 概率分布
        </button>
      </div>
      {stats.tab === 'data' ? <StatsDataPanel stats={stats} updateStats={updateStats} /> : <StatsDistributionPanel stats={stats} updateStats={updateStats} />}
    </div>
  );
}

interface PanelProps {
  stats: StatsState;
  updateStats: (patch: Partial<StatsState>) => void;
}

function StatsDataPanel({ stats, updateStats }: PanelProps) {
  const parsed = useMemo(() => parseStatsDataset(stats.dataText, stats.mode, stats.frequency), [stats.dataText, stats.mode, stats.frequency]);
  const model = useMemo(() => {
    if (!parsed.ok) return null;
    try {
      return {
        descriptive: describeDataset(parsed.points, stats.mode),
        regression: stats.mode === 'dual' ? regressionFit(parsed.points, stats.regression) : null
      };
    } catch {
      return null;
    }
  }, [parsed, stats.mode, stats.regression]);
  const hint = stats.mode === 'single'
    ? (stats.frequency ? '带频数：每行写 x 和频数，最多 80 行。' : '单变量：可连续写多个 x，用空格、逗号或分号分隔；最多 160 个 x。')
    : (stats.frequency ? '带频数：每行写 x、y 和频数，最多 53 行。' : '双变量：每行写 x 和 y，最多 80 行。');
  return (
    <div className="stats-layout">
      <section className="card stats-input" aria-labelledby="stats-data-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">DATA</p>
            <h2 id="stats-data-title">数据录入</h2>
          </div>
          <Table2 size={19} />
        </div>
        <div className="stats-controls">
          <div className="segmented stats-mode" role="group" aria-label="数据类型">
            <button type="button" className={'segmented__item ' + (stats.mode === 'single' ? 'is-active' : '')} aria-pressed={stats.mode === 'single'} onClick={() => updateStats({ mode: 'single' })}>单变量</button>
            <button type="button" className={'segmented__item ' + (stats.mode === 'dual' ? 'is-active' : '')} aria-pressed={stats.mode === 'dual'} onClick={() => updateStats({ mode: 'dual' })}>双变量</button>
          </div>
          <label className="stats-check">
            <input type="checkbox" checked={stats.frequency} onChange={event => updateStats({ frequency: event.target.checked })} />
            <span>带频数</span>
          </label>
        </div>
        <label className="stats-textarea">
          <span>统计数据</span>
          <textarea
            aria-label="统计数据"
            value={stats.dataText}
            rows={8}
            spellCheck={false}
            placeholder={stats.mode === 'single' && !stats.frequency ? '例如：1, 2, 3, 4, 5' : (stats.frequency ? '例如：1 2（x 与频数）' : '例如：1 2（x 与 y）')}
            onChange={event => updateStats({ dataText: event.target.value })}
          />
        </label>
        <p className="stats-hint">{hint}</p>
        <div className="stats-actions">
          <button type="button" className="button button--secondary" onClick={() => updateStats({ dataText: sampleText(stats.mode, stats.frequency) })}><RefreshCw size={15} /> 填入示例</button>
          <button type="button" className="button button--secondary" onClick={() => updateStats({ dataText: '' })}><Trash2 size={15} /> 清空</button>
        </div>
        {!parsed.ok && (
          <div className="panel-error" role="alert">
            {parsed.message}{parsed.line != null && <span> 行号：{parsed.line}</span>}
          </div>
        )}
      </section>

      {parsed.ok && model && (
        <section className="card stats-results" aria-labelledby="stats-desc-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">DESCRIPTIVE</p>
              <h2 id="stats-desc-title">描述统计</h2>
            </div>
            <Sigma size={19} />
          </div>
          <div className="stats-summary">
            <span className="chip">数据行 {parsed.points.length}</span>
            <span className="chip">权重和 {displayNumber(model.descriptive.n)}</span>
            <span className="chip">{stats.mode === 'dual' ? '双变量' : '单变量'}</span>
          </div>
          <div className="stats-table-wrap">
            <table className="stats-table">
              <thead>
                <tr>
                  <th scope="col">统计量</th>
                  <th scope="col">x</th>
                  {stats.mode === 'dual' && <th scope="col">y</th>}
                </tr>
              </thead>
              <tbody>
                {STAT_ROWS.map(row => (
                  <tr key={row.key}>
                    <th scope="row">{row.label}</th>
                    <td>{displayNumber(model.descriptive.x[row.key] as number | null)}</td>
                    {stats.mode === 'dual' && <td>{displayNumber(model.descriptive.y?.[row.key] as number | null)}</td>}
                  </tr>
                ))}
                {stats.mode === 'dual' && (
                  <>
                    <tr>
                      <th scope="row">样本协方差</th>
                      <td colSpan={2}>{displayNumber(model.descriptive.covariance)}</td>
                    </tr>
                    <tr>
                      <th scope="row">相关系数 r</th>
                      <td colSpan={2}>{displayNumber(model.descriptive.correlation)}</td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
          {stats.mode === 'dual' && (
            <div className="stats-regression">
              <div className="stats-regression__head">
                <div>
                  <p className="eyebrow">REGRESSION</p>
                  <h3>回归分析</h3>
                </div>
                <label className="stats-field stats-field--wide">
                  <span>回归模型</span>
                  <select aria-label="回归模型" value={stats.regression} onChange={event => updateStats({ regression: event.target.value as RegressionType })}>
                    {REGRESSION_TYPES.map(type => <option key={type} value={type}>{REGRESSION_LABELS[type]}</option>)}
                  </select>
                </label>
              </div>
              {model.regression?.ok ? (
                <>
                  <div className="stats-regression__equation"><MathFormula latex={model.regression.equationLatex} block /></div>
                  <div className="stats-coefficients">
                    <span>a = {displayNumber(model.regression.coefficients.a)}</span>
                    <span>b = {displayNumber(model.regression.coefficients.b)}</span>
                    {model.regression.coefficients.c != null && <span>c = {displayNumber(model.regression.coefficients.c)}</span>}
                    <span>决定系数 R² = {displayNumber(model.regression.r2)}</span>
                  </div>
                </>
              ) : model.regression ? (
                <div className="panel-error" role="alert">{model.regression.message}</div>
              ) : null}
            </div>
          )}
          {stats.mode === 'single' && (
            <p className="stats-hint">切到“双变量”即可查看协方差、相关系数与回归分析。</p>
          )}
        </section>
      )}
    </div>
  );
}

function StatsDistributionPanel({ stats, updateStats }: PanelProps) {
  const type = stats.distributionType;
  const outcome = useMemo(() => {
    let input: DistributionInput;
    if (type === 'binomial-pmf' || type === 'binomial-cdf') {
      input = { type, xs: parseXTokens(stats.xText), n: inputNumber(stats.n), p: inputNumber(stats.p) };
    } else if (type === 'normal-pdf') {
      const xs = parseXTokens(stats.xText);
      if (xs.length !== 1) return { ok: false as const, message: 'x 请输入一个数字。' };
      input = { type, xs, mu: inputNumber(stats.mu), sigma: inputNumber(stats.sigma) };
    } else if (type === 'normal-cdf') {
      input = {
        type,
        lower: stats.lower.trim() === '' ? undefined : Number(stats.lower),
        upper: stats.upper.trim() === '' ? undefined : Number(stats.upper),
        mu: inputNumber(stats.mu),
        sigma: inputNumber(stats.sigma)
      };
    } else if (type === 'normal-inv') {
      input = { type, probability: inputNumber(stats.probability), mu: inputNumber(stats.mu), sigma: inputNumber(stats.sigma) };
    } else {
      input = { type, xs: parseXTokens(stats.xText), lambda: inputNumber(stats.lambda) };
    }
    return evaluateDistribution(input);
  }, [type, stats.xText, stats.n, stats.p, stats.mu, stats.sigma, stats.lower, stats.upper, stats.probability, stats.lambda]);
  return (
    <div className="stats-layout">
      <section className="card stats-input" aria-labelledby="stats-dist-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">DISTRIBUTION</p>
            <h2 id="stats-dist-title">概率分布</h2>
          </div>
          <ChartColumn size={19} />
        </div>
        <label className="stats-field stats-field--wide">
          <span>分布类型</span>
          <select aria-label="分布类型" value={type} onChange={event => updateStats({ distributionType: event.target.value as DistributionType })}>
            {(Object.keys(DISTRIBUTION_LABELS) as DistributionType[]).map(value => <option key={value} value={value}>{DISTRIBUTION_LABELS[value]}</option>)}
          </select>
        </label>
        <p className="stats-hint">{DISTRIBUTION_HINTS[type]}</p>
        <div className="stats-fields">
          {type === 'normal-pdf' ? (
            <label className="stats-field">
              <span>x 值</span>
              <input type="text" inputMode="decimal" value={stats.xText} onChange={event => updateStats({ xText: event.target.value })} aria-label="x 值" />
            </label>
          ) : type === 'normal-cdf' || type === 'normal-inv' ? null : (
            <label className="stats-field stats-field--wide">
              <span>x 值（可多个）</span>
              <input type="text" value={stats.xText} placeholder="例如 0, 1, 2" onChange={event => updateStats({ xText: event.target.value })} aria-label="x 值" />
            </label>
          )}
          {(type === 'binomial-pmf' || type === 'binomial-cdf') && (
            <>
              <label className="stats-field">
                <span>试验次数 N</span>
                <input type="text" inputMode="numeric" value={stats.n} onChange={event => updateStats({ n: event.target.value })} aria-label="试验次数 N" />
              </label>
              <label className="stats-field">
                <span>成功概率 p</span>
                <input type="text" inputMode="decimal" value={stats.p} onChange={event => updateStats({ p: event.target.value })} aria-label="成功概率 p" />
              </label>
            </>
          )}
          {(type === 'poisson-pmf' || type === 'poisson-cdf') && (
            <label className="stats-field">
              <span>平均发生次数 λ</span>
              <input type="text" inputMode="decimal" value={stats.lambda} onChange={event => updateStats({ lambda: event.target.value })} aria-label="平均发生次数 λ" />
            </label>
          )}
        </div>
        {type === 'normal-cdf' && (
          <div className="stats-fields">
            <label className="stats-field">
              <span>下限（可留空）</span>
              <input type="text" inputMode="decimal" value={stats.lower} placeholder="−∞" onChange={event => updateStats({ lower: event.target.value })} aria-label="下限" />
            </label>
            <label className="stats-field">
              <span>上限（可留空）</span>
              <input type="text" inputMode="decimal" value={stats.upper} placeholder="∞" onChange={event => updateStats({ upper: event.target.value })} aria-label="上限" />
            </label>
          </div>
        )}
        {type === 'normal-inv' && (
          <div className="stats-fields">
            <label className="stats-field">
              <span>左侧概率 p</span>
              <input type="text" inputMode="decimal" value={stats.probability} onChange={event => updateStats({ probability: event.target.value })} aria-label="左侧概率 p" />
            </label>
          </div>
        )}
        {type.startsWith('normal') && (
          <div className="stats-fields">
            <label className="stats-field">
              <span>均值 μ</span>
              <input type="text" inputMode="decimal" value={stats.mu} onChange={event => updateStats({ mu: event.target.value })} aria-label="均值 μ" />
            </label>
            <label className="stats-field">
              <span>标准差 σ</span>
              <input type="text" inputMode="decimal" value={stats.sigma} onChange={event => updateStats({ sigma: event.target.value })} aria-label="标准差 σ" />
            </label>
          </div>
        )}
      </section>

      <section className="card stats-results" aria-labelledby="stats-dist-result-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RESULT</p>
            <h2 id="stats-dist-result-title">计算结果</h2>
          </div>
          <Sigma size={19} />
        </div>
        {type === 'binomial-pmf' || type === 'binomial-cdf' ? (
          <div className="stats-formula"><MathFormula latex={type === 'binomial-pmf' ? 'P(X=x)=\\binom{N}{x}p^{x}(1-p)^{N-x}' : 'P(X\\le x)=\\sum_{k=0}^{x}\\binom{N}{k}p^{k}(1-p)^{N-k}'} block /></div>
        ) : type === 'poisson-pmf' || type === 'poisson-cdf' ? (
          <div className="stats-formula"><MathFormula latex={type === 'poisson-pmf' ? 'P(X=x)=\\frac{\\lambda^{x}e^{-\\lambda}}{x!}' : 'P(X\\le x)=\\sum_{k=0}^{x}\\frac{\\lambda^{k}e^{-\\lambda}}{k!}'} block /></div>
        ) : type === 'normal-pdf' ? (
          <div className="stats-formula"><MathFormula latex={'f(x)=\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{(x-\\mu)^{2}}{2\\sigma^{2}}}'} block /></div>
        ) : type === 'normal-inv' ? (
          <div className="stats-formula"><MathFormula latex={'P(X\\le x)=p \\quad\\Rightarrow\\quad x=\\mu+\\sigma\\Phi^{-1}(p)'} block /></div>
        ) : (
          <div className="stats-formula"><MathFormula latex={'P(a<X\\le b)=\\Phi\\left(\\frac{b-\\mu}{\\sigma}\\right)-\\Phi\\left(\\frac{a-\\mu}{\\sigma}\\right)'} block /></div>
        )}
        {outcome.ok ? (
          <div className="stats-table-wrap">
            <table className="stats-table">
              <thead>
                <tr>
                  <th scope="col">项目</th>
                  <th scope="col">数值</th>
                </tr>
              </thead>
              <tbody>
                {outcome.rows.map((row, index) => (
                  <tr key={index}>
                    <th scope="row">{row.label}</th>
                    <td>{displayNumber(row.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="panel-error" role="alert">{outcome.message}</div>
        )}
        <p className="stats-hint">结果按 10 位有效数字显示；离散分布最多可同时计算 45 个 x 值。</p>
      </section>
    </div>
  );
}
