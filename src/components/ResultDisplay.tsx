import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, CornerDownLeft, LineChart, Share2 } from 'lucide-react';
import type { MathSuccess } from '../core/math/types';
import { buildSharePayloadFromResult, hasUsefulApprox, markdownForFormula, normalizeMathSuccess, pickResultForm } from '../core/domain/formats';
import { useAppStore } from '../store/appStore';
import { MathFormula } from './MathFormula';
import { CopyMenu, type CopyOption } from './CopyMenu';
import { displayExponent, formatComplex, groupForDisplay } from '../core/math/format';

interface ResultDisplayProps {
  result: MathSuccess;
  inputLatex?: string;
  inputPlain?: string;
  source?: string;
  useLabel?: string;
  graphLabel?: string;
  onUse?: () => void;
  onGraph?: () => void;
  showTools?: boolean;
  className?: string;
}

export function ResultDisplay({ result: rawResult, inputLatex, inputPlain, source = 'LeCalc 计算', useLabel = '回填', graphLabel = '画图', onUse, onGraph, showTools = true, className = '' }: ResultDisplayProps) {
  const result = useMemo(() => normalizeMathSuccess(rawResult), [rawResult]);
  const approxUseful = hasUsefulApprox(result);
  const [showApprox, setShowApprox] = useState<boolean>(approxUseful && !!result.preferApprox);
  const settings = useAppStore(state => state.settings);
  const openShare = useAppStore(state => state.openShare);

  useEffect(() => {
    setShowApprox(approxUseful && !!result.preferApprox);
  }, [result.exactLatex, result.approxPlain, result.preferApprox, approxUseful]);

  const picked = pickResultForm(result, showApprox && approxUseful);
  const numeric = result.numeric && Number.isFinite(result.numeric.re) && Number.isFinite(result.numeric.im) ? result.numeric : null;
  const numericDisplay = numeric && settings.numberNotation !== 'auto'
    ? displayExponent(groupForDisplay(formatComplex(numeric, settings.digits, settings.numberNotation).plain))
    : null;
  const showNumericPrimary = !!numericDisplay && (showApprox || !!result.numericLiteral);
  const alternateApprox = numericDisplay ?? displayExponent(groupForDisplay(result.approxPlain ?? ''));
  const markdownDelimiter = settings.markdownDelimiter;

  const copyOptions = useMemo<CopyOption[]>(() => {
    const options: Array<CopyOption & { format: string }> = [
      { id: 'md-block', format: 'markdown-block', label: 'Markdown 公式块', hint: '$$ 包裹，适合粘进笔记', text: markdownForFormula(picked.latex, 'markdown-block', markdownDelimiter) },
      { id: 'md-inline', format: 'markdown-inline', label: 'Markdown 行内', hint: '$...$ 或 \\(...\\)', text: markdownForFormula(picked.latex, 'markdown-inline', markdownDelimiter) },
      { id: 'latex', format: 'latex', label: 'LaTeX 源码', hint: '不带 $ 分隔符', text: picked.latex },
      { id: 'plain', format: 'plain', label: '纯文本', hint: '不含公式标记', text: picked.plain }
    ];
    const preferred = settings.defaultCopyFormat;
    return [...options].sort((a, b) => (a.format === preferred ? -1 : 0) - (b.format === preferred ? -1 : 0));
  }, [picked.latex, picked.plain, markdownDelimiter, settings.defaultCopyFormat]);

  const share = () => {
    openShare(buildSharePayloadFromResult(result, {
      inputLatex,
      inputPlain,
      source,
      useApprox: showApprox && approxUseful
    }));
  };

  const toggleForm = () => {
    if (approxUseful) setShowApprox(value => !value);
  };

  const label = picked.label === '≈' ? '≈' : '=';
  const hideLabel = result.kind === 'symbolic' && !approxUseful;
  return (
    <section className={'result-panel ' + className} aria-live="polite">
      <div className="result-panel__main">
        {!hideLabel && <span className={'result-panel__relation ' + (label === '≈' ? 'is-approx' : '')} aria-label={label === '≈' ? '约等于' : '等于'}>{label}</span>}
        <div className="result-panel__value">
          {showNumericPrimary ? (
            <span className="result-number">{numericDisplay}</span>
          ) : showApprox && approxUseful && picked.plain ? (
            <span className="result-number">{displayExponent(groupForDisplay(picked.plain))}</span>
          ) : (
            <MathFormula latex={result.exactLatex} className="result-formula" ariaLabel={result.exactPlain} />
          )}
        </div>
      </div>
      <div className="result-panel__meta">
        {approxUseful && (
          <div className="result-alternate">
            {showApprox ? (
              <><span className="meta-label">精确</span><MathFormula latex={result.exactLatex} ariaLabel={result.exactPlain} /></>
            ) : (
              <><span className="meta-label">近似</span><span className="result-alternate__plain">{alternateApprox}</span></>
            )}
          </div>
        )}
        {result.domain && result.domain !== 'real' && (
          <span className={'badge ' + (result.domain === 'complex' ? 'badge--violet' : 'badge--teal')}>
            {result.domain === 'complex' ? '复数解' : '实根与复根'}
          </span>
        )}
        {result.note && <p className="result-note">{result.note}</p>}
      </div>
      {showTools && (
        <div className="result-panel__tools">
          {approxUseful && (
            <button type="button" className="tool-button" onClick={toggleForm} title="精确形式与小数近似切换">
              <ArrowLeftRight size={15} /><span>{showApprox ? '精确形式' : '小数近似'}</span>
            </button>
          )}
          <CopyMenu options={copyOptions} compact />
          <button type="button" className="tool-button tool-button--primary" onClick={share}>
            <Share2 size={15} /><span>分享</span>
          </button>
          {onGraph && (
            <button type="button" className="tool-button" onClick={onGraph}>
              <LineChart size={15} /><span>{graphLabel}</span>
            </button>
          )}
          {onUse && (
            <button type="button" className="tool-button" onClick={onUse}>
              <CornerDownLeft size={15} /><span>{useLabel}</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
