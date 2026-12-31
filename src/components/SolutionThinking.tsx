import { TriangleAlert } from 'lucide-react';
import type { SolutionGuide } from '../core/math/solutionGuide';
import { MathFormula } from './MathFormula';

interface SolutionThinkingProps {
  guide: SolutionGuide;
  eyebrow?: string;
  badge?: string;
}

/** Shows the method outline before the solver's final answer. */
export function SolutionThinking({ guide, eyebrow = 'SOLUTION PLAN', badge = '本地分步' }: SolutionThinkingProps) {
  return (
    <section className="guide-card" aria-labelledby="solution-guide-title">
      <header className="guide-card__head">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id="solution-guide-title">解题思路 · {guide.label}</h2>
        </div>
        <span className="local-badge"><span className="status-pill__dot" /> {badge}</span>
      </header>
      <p className="guide-card__approach">{guide.approach}</p>
      <ol className="guide-steps">
        {guide.steps.map((step, index) => (
          <li key={step.title} className="guide-step">
            <span className="guide-step__index" aria-hidden="true">{index + 1}</span>
            <div className="guide-step__body">
              <strong>{step.title}</strong>
              <p>{step.detail}</p>
              {step.latex && (
                <div className="guide-step__formula">
                  <MathFormula latex={step.latex} ariaLabel={step.title + '公式'} />
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
      {guide.caveats.length > 0 && (
        <div className="guide-card__caveats" role="note">
          <TriangleAlert size={16} />
          <div>
            <strong>注意事项</strong>
            <ul>
              {guide.caveats.map(caveat => <li key={caveat}>{caveat}</li>)}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
