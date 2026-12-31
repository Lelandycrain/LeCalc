interface BrandProps {
  compact?: boolean;
  markOnly?: boolean;
  className?: string;
}

export function Brand({ compact = false, markOnly = false, className = '' }: BrandProps) {
  return (
    <span className={'brand ' + className}>
      <svg className="brand__mark" viewBox="0 0 56 56" aria-hidden="true">
        <rect x="2" y="2" width="52" height="52" rx="16" fill="currentColor" />
        <path d="M17 15 V33 H29" fill="none" stroke="#fff7ed" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M34 22 H46 M34 31 H46" fill="none" stroke="#fff7ed" strokeWidth="4.6" strokeLinecap="round" />
      </svg>
      {!markOnly && (
        <span className="brand__text">
          <span className="brand__name">LeCalc</span>
          {!compact && <span className="brand__tagline">数学工作台</span>}
        </span>
      )}
    </span>
  );
}
