import { createElement, useEffect, useMemo, useRef } from 'react';
import { activateMathEditor, registerMathEditor, type MathEditorHandle } from './mathEditorBus';
import { isNative } from '../lib/platform';

let editorCounter = 0;

interface MathFieldProps {
  value: string;
  onChange: (latex: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  onSubmit?: () => void;
  onFocus?: () => void;
  /** Called whenever this field becomes the active math editor (focus or pointer). */
  onActivate?: () => void;
  /** Exposes the editor handle to callers that need to route a local keypad to this field. */
  onEditorReady?: (handle: MathEditorHandle) => void;
  readOnly?: boolean;
  /** Smaller typography for list rows and notes. */
  compact?: boolean;
  autoRegister?: boolean;
  allowSoftKeyboard?: boolean;
}

export function MathField({ value, onChange, placeholder = '输入数学表达式', className = '', ariaLabel, onSubmit, onFocus, onActivate, onEditorReady, readOnly = false, compact = false, autoRegister = true, allowSoftKeyboard = false }: MathFieldProps) {
  const id = useMemo(() => 'mf-' + (++editorCounter), []);
  const hostRef = useRef<HTMLDivElement>(null);
  const elementRef = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  const onSubmitRef = useRef(onSubmit);
  const onFocusRef = useRef(onFocus);
  const onActivateRef = useRef(onActivate);
  const onEditorReadyRef = useRef(onEditorReady);
  const busyRef = useRef(false);
  onChangeRef.current = onChange;
  onSubmitRef.current = onSubmit;
  onFocusRef.current = onFocus;
  onActivateRef.current = onActivate;
  onEditorReadyRef.current = onEditorReady;

  const handle = useMemo<MathEditorHandle>(() => ({
    id,
    insert: (latex, selectionMode = 'after') => {
      const el = elementRef.current;
      if (!el) return;
      el.focus();
      el.insert(latex, { selectionMode });
      onChangeRef.current(el.getValue('latex'));
    },
    insertTemplate: (latex) => {
      const el = elementRef.current;
      if (!el) return;
      el.focus();
      el.insert(latex, { selectionMode: 'placeholder' });
      onChangeRef.current(el.getValue('latex'));
    },
    backspace: () => {
      const el = elementRef.current;
      if (!el) return;
      el.focus();
      el.executeCommand('deleteBackward');
      onChangeRef.current(el.getValue('latex'));
    },
    clear: () => {
      const el = elementRef.current;
      if (!el) return;
      el.value = '';
      onChangeRef.current('');
      el.focus();
    },
    focus: () => elementRef.current?.focus(),
    getLatex: () => elementRef.current?.getValue('latex') ?? '',
    setLatex: (latex) => {
      const el = elementRef.current;
      if (!el) return;
      el.value = latex;
      onChangeRef.current(latex);
    },
    press: (command) => {
      const el = elementRef.current;
      if (!el) return false;
      el.focus();
      const applied = !!el.executeCommand(command);
      onChangeRef.current(el.getValue('latex'));
      return applied;
    }
  }), [id]);

  // Mount the custom element once; updates are applied in the second effect.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const el = createElement('math-field', {
      ref: (node: any) => { elementRef.current = node; },
      class: 'math-field',
      'aria-label': ariaLabel || placeholder
    });
    // The custom element cannot be inserted with React's normal prop handling
    // across versions, so it is appended imperatively.
    const node = document.createElement('math-field') as any;
    node.className = 'math-field';
    node.setAttribute('aria-label', ariaLabel || placeholder);
    node.mathVirtualKeyboardPolicy = 'manual';
    node.smartFence = true;
    node.smartSuperscript = true;
    node.value = value;
    try {
      if (!allowSoftKeyboard && (isNative() || window.matchMedia('(pointer: coarse)').matches)) node.inputMode = 'none';
    } catch { /* ignore */ }
    host.appendChild(node);
    elementRef.current = node;

    const onInput = () => {
      if (busyRef.current) return;
      onChangeRef.current(node.getValue('latex'));
    };
    const handleFocus = () => {
      activateMathEditor(handle);
      onActivateRef.current?.();
      onFocusRef.current?.();
    };
    const handlePointer = () => {
      activateMathEditor(handle);
      onActivateRef.current?.();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        onSubmitRef.current?.();
      }
    };
    node.addEventListener('input', onInput);
    node.addEventListener('focus', handleFocus);
    node.addEventListener('pointerdown', handlePointer);
    node.addEventListener('keydown', handleKeyDown);
    onEditorReadyRef.current?.(handle);
    const unregister = autoRegister ? registerMathEditor(handle) : () => undefined;
    return () => {
      unregister();
      node.removeEventListener('input', onInput);
      node.removeEventListener('focus', handleFocus);
      node.removeEventListener('pointerdown', handlePointer);
      node.removeEventListener('keydown', handleKeyDown);
      node.remove();
      elementRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, autoRegister, allowSoftKeyboard]);

  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;
    const current = el.getValue('latex');
    if (current !== value) {
      busyRef.current = true;
      el.value = value;
      busyRef.current = false;
    }
    el.readOnly = readOnly;
  }, [value, readOnly]);

  useEffect(() => {
    const el = elementRef.current;
    if (el) el.setAttribute('aria-label', ariaLabel || placeholder);
  }, [ariaLabel, placeholder]);

  const empty = !value || value.trim() === '';
  return (
    <div className={'math-editor ' + (compact ? 'math-editor--compact ' : '') + (readOnly ? 'math-editor--readonly ' : '') + (empty ? 'is-empty ' : '') + className}>
      <div ref={hostRef} className="math-editor__host" />
      {empty && <div className="math-editor__placeholder" aria-hidden="true">{placeholder}</div>}
    </div>
  );
}
