import { useMemo, useState } from 'react';
import { solveRatio, type RatioMode } from '../core/math/ratio';

function displayNumber(value: number): string {
  if (Object.is(value, -0)) return '0';
  const magnitude = Math.abs(value);
  if (magnitude >= 1e12 || (magnitude > 0 && magnitude < 1e-9)) {
    return value.toExponential(8).replace(/e\+?/, 'e').replace(/(\.\d*?)0+e/, '$1e').replace(/\.e/, 'e');
  }
  return String(Number(value.toPrecision(12)));
}

export function RatioTool() {
  const [mode, setMode] = useState<RatioMode>('find-third');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [third, setThird] = useState('');
  const thirdLabel = mode === 'find-third' ? 'D' : 'C';
  const outcome = useMemo(() => {
    if (![a, b, third].every(value => value.trim() !== '')) return null;
    return solveRatio(mode, Number(a), Number(b), Number(third));
  }, [mode, a, b, third]);

  return (
    <section className="card ratio-tool" aria-labelledby="ratio-tool-title">
      <div className="ratio-tool__head">
        <div>
          <p className="eyebrow">RATIO</p>
          <h3 id="ratio-tool-title">比例式</h3>
        </div>
      </div>
      <p className="ratio-tool__hint">求 A:B = X:D 或 A:B = C:X 中的 X；输入三个已知项，结果自动更新。</p>
      <div className="segmented ratio-tool__modes" role="group" aria-label="比例式类型">
        <button type="button" className={'segmented__item ' + (mode === 'find-third' ? 'is-active' : '')} aria-pressed={mode === 'find-third'} onClick={() => setMode('find-third')}>A:B = X:D</button>
        <button type="button" className={'segmented__item ' + (mode === 'find-fourth' ? 'is-active' : '')} aria-pressed={mode === 'find-fourth'} onClick={() => setMode('find-fourth')}>A:B = C:X</button>
      </div>
      <div className="ratio-tool__fields">
        <label className="ratio-tool__field"><span>A</span><input type="number" step="any" value={a} onChange={event => setA(event.target.value)} placeholder="3" /></label>
        <label className="ratio-tool__field"><span>B</span><input type="number" step="any" value={b} onChange={event => setB(event.target.value)} placeholder="8" /></label>
        <label className="ratio-tool__field"><span>{thirdLabel}</span><input type="number" step="any" value={third} onChange={event => setThird(event.target.value)} placeholder="12" /></label>
      </div>
      <div className={'ratio-tool__result ' + (outcome && !outcome.ok ? 'is-error' : '')} role="status" aria-live="polite">
        {outcome?.ok ? (
          <><span className="ratio-tool__x">X</span><span>=</span><strong>{displayNumber(outcome.value)}</strong></>
        ) : outcome ? (
          <span className="ratio-tool__error">{outcome.message}</span>
        ) : (
          <><span className="ratio-tool__x">X</span><span>= —</span></>
        )}
      </div>
    </section>
  );
}
