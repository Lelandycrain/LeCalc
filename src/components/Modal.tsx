import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'modal' | 'sheet' | 'drawer';
  className?: string;
  bodyClassName?: string;
  layerClassName?: string;
  hideClose?: boolean;
  headerExtra?: ReactNode;
}

export function Modal({ open, onClose, title, children, footer, size = 'md', variant = 'modal', className = '', bodyClassName = '', layerClassName = '', hideClose = false, headerExtra }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => (closeRef.current ?? ref.current)?.focus(), 30);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const root = ref.current;
      if (!root) return;
      const focusable = Array.from(root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(el => el.offsetParent !== null);
      if (focusable.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      // A panel may deliberately move focus back into the page while closing
      // (for example after inserting a function call). Only restore the
      // trigger when focus has not already been placed somewhere useful.
      const active = document.activeElement as HTMLElement | null;
      if (!active || active === document.body || ref.current?.contains(active)) previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className={'modal-layer modal-layer--' + variant + (layerClassName ? ' ' + layerClassName : '')}>
      <button type="button" className="modal-backdrop" aria-label="关闭面板" tabIndex={-1} onClick={onClose} />
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={'modal modal--' + variant + ' modal--' + size + ' ' + className}
      >
        <header className="modal__header">
          <div className="modal__heading">
            <h2 id={titleId}>{title}</h2>
            {headerExtra}
          </div>
          {!hideClose && (
            <button ref={closeRef} type="button" className="icon-button modal__close" onClick={onClose} aria-label="关闭">
              <X size={20} />
            </button>
          )}
        </header>
        <div className={'modal__body ' + bodyClassName}>{children}</div>
        {footer && <footer className="modal__footer">{footer}</footer>}
      </section>
    </div>,
    document.body
  );
}
