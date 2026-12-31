import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, ClipboardCopy, RefreshCw, Share2, WifiOff } from 'lucide-react';
import { CopyMenu, type CopyOption } from '../components/CopyMenu';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { formatNumber, displayExponent, groupForDisplay } from '../core/math/format';
import { wrapMath } from '../core/domain/formats';
import { ConvertToolPanel } from '../components/ConvertToolPanel';
import type { CustomToolId } from '../core/domain/convertTools';

type UnitKind = 'linear' | 'temperature' | 'currency';

interface UnitDef {
  id: string;
  name: string;
  symbol: string;
  factor: number;
}

interface CategoryDef {
  id: string;
  name: string;
  kind: UnitKind;
  units: UnitDef[];
}

const LINEAR_CATEGORIES: CategoryDef[] = [
  { id: 'length', name: '长度', kind: 'linear', units: [
    { id: 'm', name: '米', symbol: 'm', factor: 1 }, { id: 'km', name: '千米', symbol: 'km', factor: 1000 },
    { id: 'cm', name: '厘米', symbol: 'cm', factor: 0.01 }, { id: 'mm', name: '毫米', symbol: 'mm', factor: 0.001 },
    { id: 'in', name: '英寸', symbol: 'in', factor: 0.0254 }, { id: 'ft', name: '英尺', symbol: 'ft', factor: 0.3048 },
    { id: 'yd', name: '码', symbol: 'yd', factor: 0.9144 }, { id: 'mi', name: '英里', symbol: 'mi', factor: 1609.344 },
    { id: 'li', name: '市里', symbol: '里', factor: 500 }, { id: 'nmi', name: '海里', symbol: 'nmi', factor: 1852 }
  ]},
  { id: 'mass', name: '质量', kind: 'linear', units: [
    { id: 'kg', name: '千克', symbol: 'kg', factor: 1 }, { id: 'g', name: '克', symbol: 'g', factor: 0.001 },
    { id: 'mg', name: '毫克', symbol: 'mg', factor: 0.000001 }, { id: 't', name: '吨', symbol: 't', factor: 1000 },
    { id: 'lb', name: '磅', symbol: 'lb', factor: 0.45359237 }, { id: 'oz', name: '盎司', symbol: 'oz', factor: 0.028349523125 },
    { id: 'jin', name: '市斤', symbol: '斤', factor: 0.5 }, { id: 'liang', name: '市两', symbol: '两', factor: 0.05 }
  ]},
  { id: 'temperature', name: '温度', kind: 'temperature', units: [
    { id: 'C', name: '摄氏度', symbol: '°C', factor: 1 }, { id: 'F', name: '华氏度', symbol: '°F', factor: 1 }, { id: 'K', name: '开尔文', symbol: 'K', factor: 1 }
  ]},
  { id: 'area', name: '面积', kind: 'linear', units: [
    { id: 'm2', name: '平方米', symbol: 'm²', factor: 1 }, { id: 'km2', name: '平方千米', symbol: 'km²', factor: 1e6 },
    { id: 'cm2', name: '平方厘米', symbol: 'cm²', factor: 0.0001 }, { id: 'ha', name: '公顷', symbol: 'ha', factor: 10000 },
    { id: 'mu', name: '亩', symbol: '亩', factor: 666.6666666667 }, { id: 'ft2', name: '平方英尺', symbol: 'ft²', factor: 0.09290304 },
    { id: 'acre', name: '英亩', symbol: 'acre', factor: 4046.8564224 }
  ]},
  { id: 'volume', name: '体积', kind: 'linear', units: [
    { id: 'L', name: '升', symbol: 'L', factor: 1 }, { id: 'mL', name: '毫升', symbol: 'mL', factor: 0.001 },
    { id: 'm3', name: '立方米', symbol: 'm³', factor: 1000 }, { id: 'gal', name: '美制加仑', symbol: 'gal', factor: 3.785411784 },
    { id: 'pt', name: '美制品脱', symbol: 'pt', factor: 0.473176473 }, { id: 'ft3', name: '立方英尺', symbol: 'ft³', factor: 28.316846592 }
  ]},
  { id: 'time', name: '时间', kind: 'linear', units: [
    { id: 's', name: '秒', symbol: 's', factor: 1 }, { id: 'ms', name: '毫秒', symbol: 'ms', factor: 0.001 },
    { id: 'min', name: '分钟', symbol: 'min', factor: 60 }, { id: 'h', name: '小时', symbol: 'h', factor: 3600 },
    { id: 'd', name: '天', symbol: 'd', factor: 86400 }, { id: 'wk', name: '周', symbol: 'wk', factor: 604800 },
    { id: 'yr', name: '年（365 天）', symbol: 'yr', factor: 31536000 }
  ]},
  { id: 'speed', name: '速度', kind: 'linear', units: [
    { id: 'mps', name: '米每秒', symbol: 'm/s', factor: 1 }, { id: 'kmh', name: '千米每小时', symbol: 'km/h', factor: 1 / 3.6 },
    { id: 'mph', name: '英里每小时', symbol: 'mph', factor: 0.44704 }, { id: 'knot', name: '节', symbol: 'kn', factor: 0.5144444444 },
    { id: 'mach', name: '马赫（标准大气）', symbol: 'Ma', factor: 340.29 }
  ]},
  { id: 'angle', name: '角度', kind: 'linear', units: [
    { id: 'deg', name: '度', symbol: '°', factor: 1 }, { id: 'rad', name: '弧度', symbol: 'rad', factor: 57.29577951308232 },
    { id: 'turn', name: '周角', symbol: 'turn', factor: 360 }, { id: 'grad', name: '百分度', symbol: 'grad', factor: 0.9 },
    { id: 'arcmin', name: '角分', symbol: '′', factor: 1 / 60 }, { id: 'arcsec', name: '角秒', symbol: '″', factor: 1 / 3600 }
  ]},
  { id: 'data', name: '数据量', kind: 'linear', units: [
    { id: 'B', name: '字节', symbol: 'B', factor: 1 }, { id: 'KB', name: '千字节（1000）', symbol: 'KB', factor: 1000 },
    { id: 'MB', name: '兆字节（1000²）', symbol: 'MB', factor: 1e6 }, { id: 'GB', name: '吉字节（1000³）', symbol: 'GB', factor: 1e9 },
    { id: 'TB', name: '太字节（1000⁴）', symbol: 'TB', factor: 1e12 }, { id: 'KiB', name: 'KiB', symbol: 'KiB', factor: 1024 },
    { id: 'MiB', name: 'MiB', symbol: 'MiB', factor: 1048576 }, { id: 'GiB', name: 'GiB', symbol: 'GiB', factor: 1073741824 }
  ]},
  { id: 'pressure', name: '压强', kind: 'linear', units: [
    { id: 'Pa', name: '帕斯卡', symbol: 'Pa', factor: 1 }, { id: 'kPa', name: '千帕', symbol: 'kPa', factor: 1000 },
    { id: 'MPa', name: '兆帕', symbol: 'MPa', factor: 1e6 }, { id: 'bar', name: '巴', symbol: 'bar', factor: 1e5 },
    { id: 'atm', name: '标准大气压', symbol: 'atm', factor: 101325 }, { id: 'mmHg', name: '毫米汞柱', symbol: 'mmHg', factor: 133.322387415 },
    { id: 'psi', name: '磅每平方英寸', symbol: 'psi', factor: 6894.757293 }
  ]},
  { id: 'energy', name: '能量', kind: 'linear', units: [
    { id: 'J', name: '焦耳', symbol: 'J', factor: 1 }, { id: 'kJ', name: '千焦', symbol: 'kJ', factor: 1000 },
    { id: 'cal', name: '卡', symbol: 'cal', factor: 4.184 }, { id: 'kcal', name: '千卡', symbol: 'kcal', factor: 4184 },
    { id: 'Wh', name: '瓦时', symbol: 'Wh', factor: 3600 }, { id: 'kWh', name: '千瓦时', symbol: 'kWh', factor: 3600000 }
  ]},
  { id: 'power', name: '功率', kind: 'linear', units: [
    { id: 'W', name: '瓦', symbol: 'W', factor: 1 }, { id: 'kW', name: '千瓦', symbol: 'kW', factor: 1000 },
    { id: 'MW', name: '兆瓦', symbol: 'MW', factor: 1e6 }, { id: 'hp', name: '英制马力', symbol: 'hp', factor: 745.6998715822702 }
  ]}
];

const CURRENCY_UNITS: UnitDef[] = [
  { id: 'EUR', name: '欧元', symbol: 'EUR', factor: 1 },
  { id: 'USD', name: '美元', symbol: 'USD', factor: 1 },
  { id: 'CNY', name: '人民币', symbol: 'CNY', factor: 1 },
  { id: 'JPY', name: '日元', symbol: 'JPY', factor: 1 },
  { id: 'GBP', name: '英镑', symbol: 'GBP', factor: 1 },
  { id: 'HKD', name: '港元', symbol: 'HKD', factor: 1 },
  { id: 'KRW', name: '韩元', symbol: 'KRW', factor: 1 },
  { id: 'CAD', name: '加拿大元', symbol: 'CAD', factor: 1 },
  { id: 'AUD', name: '澳大利亚元', symbol: 'AUD', factor: 1 },
  { id: 'CHF', name: '瑞士法郎', symbol: 'CHF', factor: 1 },
  { id: 'SGD', name: '新加坡元', symbol: 'SGD', factor: 1 }
];

const FALLBACK_RATES: Record<string, number> = { EUR: 1, USD: 1.08, CNY: 7.75, JPY: 170, GBP: 0.85, HKD: 8.45, KRW: 1510, CAD: 1.49, AUD: 1.65, CHF: 0.95, SGD: 1.46 };

const ALL_CATEGORIES: CategoryDef[] = [...LINEAR_CATEGORIES, { id: 'currency', name: '货币', kind: 'currency', units: CURRENCY_UNITS }];

function convertTemperature(value: number, from: string, to: string): number {
  let celsius = value;
  if (from === 'F') celsius = (value - 32) * 5 / 9;
  else if (from === 'K') celsius = value - 273.15;
  if (to === 'F') return celsius * 9 / 5 + 32;
  if (to === 'K') return celsius + 273.15;
  return celsius;
}

function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').replace(/−/g, '-').trim();
  if (!cleaned) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

interface ConvertToolDef {
  id: string;
  label: string;
  glyph: string;
  custom?: CustomToolId;
}

const CONVERT_TOOLS: ConvertToolDef[] = [
  { id: 'currency', label: '汇率转换', glyph: '¥' },
  { id: 'length', label: '长度转换', glyph: '↔' },
  { id: 'mass', label: '重量转换', glyph: '⚖' },
  { id: 'area', label: '面积转换', glyph: '▭' },
  { id: 'tax', label: '个税计算', glyph: '税', custom: 'tax' },
  { id: 'mortgage', label: '房贷计算', glyph: '房', custom: 'mortgage' },
  { id: 'kinship', label: '称呼计算', glyph: '亲', custom: 'kinship' },
  { id: 'uppercase', label: '大写数字', glyph: '伍', custom: 'uppercase' },
  { id: 'time', label: '时间转换', glyph: '◷' },
  { id: 'volume', label: '体积转换', glyph: '▣' },
  { id: 'temperature', label: '温度转换', glyph: '°' },
  { id: 'speed', label: '速度转换', glyph: '➜' },
  { id: 'bmi', label: 'BMI计算', glyph: 'BMI', custom: 'bmi' },
  { id: 'angle', label: '角度转换', glyph: '∠' },
  { id: 'data', label: '数据量转换', glyph: '▤' },
  { id: 'pressure', label: '压强转换', glyph: '◉' },
  { id: 'energy', label: '能量转换', glyph: '⚡' },
  { id: 'power', label: '功率转换', glyph: '⏦' }
];

export function ConvertPage({ embedded = false }: { embedded?: boolean }) {
  const settings = useAppStore(state => state.settings);
  const openShare = useAppStore(state => state.openShare);
  const showToast = useToastStore(state => state.showToast);
  const [categoryId, setCategoryId] = useState('length');
  const [customTool, setCustomTool] = useState<CustomToolId | null>(null);
  const [fromId, setFromId] = useState('m');
  const [toId, setToId] = useState('cm');
  const [rawValue, setRawValue] = useState('1');
  const [rates, setRates] = useState<Record<string, number>>(() => {
    try {
      const cached = localStorage.getItem('lecalc-currency-rates');
      if (cached) return { ...FALLBACK_RATES, ...(JSON.parse(cached).rates as Record<string, number>) };
    } catch { /* ignore */ }
    return FALLBACK_RATES;
  });
  const [rateMeta, setRateMeta] = useState<{ date: string; source: string; stale: boolean }>(() => {
    try {
      const cached = localStorage.getItem('lecalc-currency-rates');
      if (cached) {
        const parsed = JSON.parse(cached) as { date?: string };
        return { date: parsed.date || '上次更新', source: '缓存汇率', stale: true };
      }
    } catch { /* ignore */ }
    return { date: '离线基准', source: '内置基准', stale: true };
  });
  const [ratesLoading, setRatesLoading] = useState(false);
  const [manualRate, setManualRate] = useState('');
  const [showManual, setShowManual] = useState(false);
  const category = ALL_CATEGORIES.find(item => item.id === categoryId) ?? ALL_CATEGORIES[0];
  const activeTool = CONVERT_TOOLS.find(tool => tool.id === (customTool ?? categoryId)) ?? CONVERT_TOOLS[1];
  const isCustomTool = customTool !== null;

  const loadRates = async () => {
    setRatesLoading(true);
    try {
      const response = await fetch('https://api.frankfurter.app/latest?from=EUR');
      if (!response.ok) throw new Error('rates');
      const data = await response.json() as { date?: string; rates?: Record<string, number> };
      if (!data.rates) throw new Error('rates');
      const next = { ...FALLBACK_RATES, EUR: 1, ...data.rates };
      setRates(next);
      const meta = { date: data.date || new Date().toISOString().slice(0, 10), source: 'Frankfurter / ECB 参考汇率', stale: false };
      setRateMeta(meta);
      try { localStorage.setItem('lecalc-currency-rates', JSON.stringify({ date: meta.date, rates: data.rates })); } catch { /* ignore */ }
    } catch {
      setRateMeta(prev => ({ ...prev, stale: true }));
    } finally {
      setRatesLoading(false);
    }
  };

  useEffect(() => {
    if (category.kind === 'currency' && rateMeta.stale && !ratesLoading) void loadRates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId]);

  const selectCategory = (id: string) => {
    const next = ALL_CATEGORIES.find(item => item.id === id);
    if (!next) return;
    setCategoryId(id);
    const currency = next.kind === 'currency';
    setFromId(currency ? 'CNY' : next.units[0].id);
    setToId(currency ? 'CNY' : next.units[1]?.id ?? next.units[0].id);
    setShowManual(false);
    setManualRate('');
  };

  const selectTool = (tool: ConvertToolDef) => {
    if (tool.custom) { setCustomTool(tool.custom); return; }
    setCustomTool(null);
    selectCategory(tool.id);
  };

  const fromUnit = category.units.find(unit => unit.id === fromId) ?? category.units[0];
  const toUnit = category.units.find(unit => unit.id === toId) ?? category.units[0];
  const value = parseNumber(rawValue);

  const converted = useMemo(() => {
    if (value === null) return null;
    if (category.kind === 'temperature') return convertTemperature(value, fromUnit.id, toUnit.id);
    if (category.kind === 'currency') {
      const from = rates[fromUnit.id] ?? FALLBACK_RATES[fromUnit.id] ?? 1;
      const to = rates[toUnit.id] ?? FALLBACK_RATES[toUnit.id] ?? 1;
      return (value / from) * to;
    }
    return (value * fromUnit.factor) / toUnit.factor;
  }, [category.kind, fromUnit, toUnit, value, rates]);

  const formatted = converted !== null ? formatNumber(converted, 12) : null;
  const displayValue = formatted ? displayExponent(groupForDisplay(formatted.plain)) : '';

  const swap = () => {
    setFromId(toUnit.id);
    setToId(fromUnit.id);
  };

  const applyManualRate = () => {
    const nextRate = parseNumber(manualRate);
    if (nextRate === null || nextRate <= 0) {
      showToast('请输入大于 0 的手动汇率');
      return;
    }
    setRates(prev => ({ ...prev, [toUnit.id]: nextRate }));
    setRateMeta({ date: '手动设置', source: '1 EUR = ' + nextRate + ' ' + toUnit.id, stale: true });
    setShowManual(false);
    setManualRate('');
    showToast('已使用手动汇率');
  };

  const valueNumber = value !== null ? formatNumber(value, 12) : null;
  const plainLine = value !== null && formatted ? rawValue.trim() + ' ' + fromUnit.name + ' = ' + formatted.plain + ' ' + toUnit.name : '';
  const latexLine = valueNumber && formatted
    ? valueNumber.latex + '\\,\\text{' + fromUnit.symbol + '} = ' + formatted.latex + '\\,\\text{' + toUnit.symbol + '}'
    : '';

  const copyOptions: CopyOption[] = converted !== null && formatted ? [
    { id: 'plain', label: '纯文本', hint: '发消息时最直接', text: plainLine },
    { id: 'inline', label: 'Markdown 行内', hint: '用 $...$ 包住公式', text: wrapMath(latexLine, false, settings.markdownDelimiter) },
    { id: 'block', label: 'Markdown 块级', hint: '独立成行的公式', text: wrapMath(latexLine, true, settings.markdownDelimiter) },
    { id: 'latex', label: 'LaTeX 源码', hint: '带单位的 LaTeX', text: latexLine }
  ] : [];

  const share = () => {
    if (!formatted || !valueNumber) return;
    openShare({
      title: 'LeCalc 换算结果',
      plain: plainLine,
      markdown: wrapMath(latexLine, true, settings.markdownDelimiter),
      latex: latexLine,
      card: {
        expressionLatex: valueNumber.latex + '\\,\\text{' + fromUnit.symbol + '}',
        resultLatex: formatted.latex + '\\,\\text{' + toUnit.symbol + '}',
        label: '=',
        source: '换算 · ' + category.name,
        expressionPlain: rawValue.trim() + ' ' + fromUnit.name,
        resultPlain: formatted.plain + ' ' + toUnit.name
      }
    });
  };

  return (
    <div className={embedded ? 'convert-workspace' : 'page page--convert'}>
      {!embedded && (
      <header className="page-header">
        <div>
          <p className="eyebrow">CONVERT · 单位之间</p>
          <h1>换算</h1>
          <p className="page-subtitle">单位、温度与货币，在同一张安静的换算纸上完成。</p>
        </div>
        <div className="page-header__status">
          <span className="status-pill"><span className="status-pill__dot" /> {activeTool.label}</span>
          <span className="status-pill">离线可用</span>
        </div>
      </header>
      )}

      <div className={'convert-layout' + (isCustomTool ? ' convert-layout--single' : '')}>
        <section className="convert-card card">
          <div className="convert-tools" role="tablist" aria-label="换算与计算工具">
            {CONVERT_TOOLS.map(item => {
              const active = activeTool.id === item.id;
              return (
                <button key={item.id} type="button" role="tab" aria-selected={active} className={'convert-tool' + (active ? ' is-active' : '')} onClick={() => selectTool(item)}>
                  <span className="convert-tool__glyph" aria-hidden="true">{item.glyph}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {customTool ? (
            <ConvertToolPanel tool={customTool} />
          ) : (
            <>
            <div className="convert-form">
              <div className="convert-field">
                <label htmlFor="convert-value">数值</label>
                <div className={'convert-input-wrap ' + (value === null && rawValue.trim() ? 'is-invalid' : '')}>
                  <input id="convert-value" className="convert-input" value={rawValue} onChange={event => setRawValue(event.target.value)} inputMode="decimal" autoComplete="off" spellCheck={false} placeholder="输入数值" aria-describedby="convert-value-hint" />
                  <span className="convert-unit-tag">{fromUnit.symbol}</span>
                </div>
                {value === null && rawValue.trim() !== '' && <p id="convert-value-hint" className="field-error">请输入有效的有限数字</p>}
              </div>
              <div className="convert-field">
                <label htmlFor="convert-from">从</label>
                <select id="convert-from" className="select convert-select" value={fromUnit.id} onChange={event => setFromId(event.target.value)}>
                  {category.units.map(unit => <option key={unit.id} value={unit.id}>{unit.name}（{unit.symbol}）</option>)}
                </select>
              </div>
              <button type="button" className="swap-button" aria-label="交换单位" title="交换单位" onClick={swap}><ArrowLeftRight size={19} /></button>
              <div className="convert-field">
                <label htmlFor="convert-to">到</label>
                <select id="convert-to" className="select convert-select" value={toUnit.id} onChange={event => setToId(event.target.value)}>
                  {category.units.map(unit => <option key={unit.id} value={unit.id}>{unit.name}（{unit.symbol}）</option>)}
                </select>
              </div>
            </div>

            <div className="convert-result" aria-live="polite">
              <div className="convert-result__eyebrow">结果</div>
              {converted !== null && formatted ? (
                <>
                  <div className="convert-result__value">
                    <span className="convert-result__equals">=</span>
                    <span className="convert-result__number">{displayValue}</span>
                    <span className="convert-result__unit">{toUnit.symbol}</span>
                  </div>
                  <p className="convert-result__sub">{toUnit.name} · 由 {fromUnit.name} 换算</p>
                  <div className="convert-result__actions">
                    <CopyMenu options={copyOptions} compact />
                    <button type="button" className="tool-button tool-button--primary" onClick={share}><Share2 size={15} /> 分享</button>
                  </div>
                </>
              ) : (
                <p className="convert-result__placeholder">{rawValue.trim() ? '换一个有效的数值吧。' : '输入数值，结果会即时出现。'}</p>
              )}
            </div>

            {category.kind === 'currency' && (
              <div className="currency-panel">
                <div className="currency-panel__head">
                  <div>
                    <strong>货币汇率</strong>
                    <p>{rateMeta.source} · {rateMeta.date}{rateMeta.stale ? '（离线或缓存）' : ''}</p>
                  </div>
                  <button type="button" className="tool-button" onClick={() => void loadRates()} disabled={ratesLoading}>
                    <RefreshCw size={14} className={ratesLoading ? 'is-spinning' : ''} /> {ratesLoading ? '更新中' : '更新汇率'}
                  </button>
                </div>
                <button type="button" className="text-button" onClick={() => setShowManual(value => !value)}>{showManual ? '收起手动汇率' : '离线时可手动输入汇率'}</button>
                {showManual && (
                  <div className="manual-rate">
                    <label htmlFor="manual-rate-input">1 EUR =</label>
                    <input id="manual-rate-input" className="text-input" inputMode="decimal" value={manualRate} onChange={event => setManualRate(event.target.value)} placeholder={'例如 7.8（' + toUnit.id + '）'} />
                    <span>{toUnit.id}</span>
                    <button type="button" className="button button--secondary" onClick={applyManualRate}>应用</button>
                  </div>
                )}
                <p className="currency-panel__hint"><WifiOff size={13} /> 没有网络时仍可使用随包基准或最近缓存；更新汇率需要联网。</p>
              </div>
            )}
            </>
          )}
        </section>

        {!customTool && (
          <aside className="convert-side">
            <section className="card convert-fact">
              <p className="eyebrow">QUICK FACT</p>
              <h2>同一件事，换一种尺度</h2>
              <p className="convert-fact__formula">
                {valueNumber && formatted ? (
                  <span>{valueNumber.plain} {fromUnit.symbol} <span className="convert-fact__arrow">→</span> {formatted.plain} {toUnit.symbol}</span>
                ) : '输入一个数值开始换算'}
              </p>
              <ul>
                <li>长度、面积、体积等使用精确比例因子。</li>
                <li>温度换算保留偏移量，0 °C 正好是 32 °F。</li>
                <li>数据量同时提供十进制（KB/MB）和二进制（KiB/MiB）。</li>
                <li>结果可以复制为 Markdown / LaTeX，也可以做成分享卡片。</li>
              </ul>
              <div className="convert-fact__tip"><Check size={14} /><span>换算不会被记录进历史，避免把临时比较堆进计算记录。</span></div>
            </section>
            <section className="card convert-spark">
              <p className="eyebrow">PAPER TOOLS</p>
              <p>单位是尺度，不是答案。换算之后，还可以把结果复制到计算、笔记或分享给同学。</p>
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}
