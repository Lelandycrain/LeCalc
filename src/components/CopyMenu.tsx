import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Copy } from 'lucide-react';
import { copyText } from '../lib/platform';
import { useToastStore } from '../store/toastStore';

export interface CopyOption {
  id: string;
  label: string;
  hint?: string;
  text: string;
}

interface CopyMenuProps {
  options: CopyOption[];
  label?: string;
  compact?: boolean;
  className?: string;
  onCopied?: (option: CopyOption) => void;
}

export function CopyMenu({ options, label = '复制', compact = false, className = '', onCopied }: CopyMenuProps) {
  const [open, setOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const showToast = useToastStore(state => state.showToast);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const esc = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  if (options.length === 0) return null;

  const doCopy = async (option: CopyOption) => {
    const ok = await copyText(option.text);
    if (ok) {
      setCopiedId(option.id);
      setOpen(false);
      window.setTimeout(() => setCopiedId(null), 1600);
      showToast('已复制：' + option.label);
      onCopied?.(option);
    } else {
      showToast('复制没有成功，请检查剪贴板权限');
    }
  };

  const primary = options[0];
  return (
    <div className={'copy-menu ' + className} ref={wrapRef}>
      <div className={'copy-menu__split ' + (compact ? 'copy-menu__split--compact' : '')}>
        <button
          type="button"
          className="tool-button tool-button--primary"
          onClick={() => doCopy(primary)}
          title={'复制为' + primary.label}
          aria-label={'复制为' + primary.label}
        >
          {copiedId === primary.id ? <Check size={16} /> : <Copy size={16} />}
          {!compact && <span>{copiedId === primary.id ? '已复制' : label}</span>}
        </button>
        <button
          type="button"
          className="tool-button tool-button--chevron"
          aria-label="选择复制格式"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen(value => !value)}
        >
          <ChevronDown size={15} />
        </button>
      </div>
      {open && (
        <div className="copy-menu__popover" role="menu">
          <div className="copy-menu__title">复制为</div>
          {options.map(option => (
            <button key={option.id} type="button" role="menuitem" className="copy-menu__item" onClick={() => doCopy(option)}>
              <span>
                <strong>{option.label}</strong>
                {option.hint && <small>{option.hint}</small>}
              </span>
              {copiedId === option.id && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
