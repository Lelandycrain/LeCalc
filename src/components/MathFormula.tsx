import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  block?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function MathFormula({ latex, block = false, className = '', ariaLabel }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex || '', {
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
