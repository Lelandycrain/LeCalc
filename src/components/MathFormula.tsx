import { useMemo } from 'react';
import katex from 'katex';
import { normalizeEngineMacros } from '../core/math/engineOutput';

interface MathFormulaProps {
  latex: string;
  block?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function MathFormula({ latex, block = false, className = '', ariaLabel }: MathFormulaProps) {
  const html = useMemo(() => {
    const normalized = normalizeEngineMacros(latex || '');
    try {
      return katex.renderToString(normalized, {
        displayMode: block,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
        output: 'htmlAndMathml'
      });
    } catch {
      return '<span class="math-fallback">' + String(latex) + '</span>';
    }
  }, [latex, block]);
  return (
    <span
      className={'math-formula ' + (block ? 'math-formula--block ' : '') + className}
      role="math"
      aria-label={ariaLabel}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
