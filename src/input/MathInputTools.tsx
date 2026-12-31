import { useRef, useState } from 'react';
import { Atom, ClipboardPaste, Keyboard, PenLine, ScanLine, SquareFunction } from 'lucide-react';
import { activateMathEditor, getActiveMathEditor, type MathEditorHandle } from './mathEditorBus';
import { HandwritingPanel } from './HandwritingPanel';
import { ScanPanel } from './ScanPanel';
import { LatexPanel } from './LatexPanel';
import { FunctionPanel } from './FunctionPanel';
import { ScientificConstantsPanel } from './ScientificConstantsPanel';
import { useToastStore } from '../store/toastStore';
import { useAppStore } from '../store/appStore';

type Tool = 'handwriting' | 'scan' | 'latex' | 'functions' | 'constants' | null;

interface MathInputToolsProps {
  compact?: boolean;
  /** Use 'dark' on a paper-like light surface such as handwriting or share cards. */
  className?: string;
  /** Replace the default focus action with a page-specific math keyboard toggle. */
  onKeyboard?: () => void;
  keyboardOpen?: boolean;
}

export function MathInputTools({ compact = false, className = '', onKeyboard, keyboardOpen = false }: MathInputToolsProps) {
  const [tool, setTool] = useState<Tool>(null);
  const functionTargetRef = useRef<MathEditorHandle | null>(null);
  const showToast = useToastStore(state => state.showToast);
  const functionCount = useAppStore(state => state.functions.length);

  const requireEditor = (next: Exclude<Tool, null>) => {
    if (next === 'functions') {
      // Remember the page field that was active before the function editor's
      // own keypad takes over the global editor focus.
      functionTargetRef.current = getActiveMathEditor();
      setTool(next);
      return;
    }
    if (!getActiveMathEditor()) {
      showToast('先点一下数学输入框，再选择输入方式');
      return;
    }
    setTool(next);
  };

  const insertFormula = (latex: string) => {
    const editor = getActiveMathEditor();
    if (!editor) {
      showToast('没有找到正在编辑的数学输入框');
      return;
    }
    editor.insert(latex, 'after');
    showToast('公式已插入，可继续修改');
  };

  const focusKeyboard = () => {
    const editor = getActiveMathEditor();
    if (!editor) {
      showToast('先点一下数学输入框，或直接使用键盘输入');
      return;
    }
    editor.focus();
    // The browser may move focus back to the tapped button after the click
    // event. Re-apply the focus on the next task if the editor is still active.
    window.setTimeout(() => {
      if (getActiveMathEditor() === editor) editor.focus();
    }, 0);
  };

  return (
    <>
      <div className={'input-tools ' + (compact ? 'input-tools--compact ' : '') + className} role="toolbar" aria-label="数学输入方式">
        <button type="button" className="input-tool" onClick={onKeyboard ?? focusKeyboard} title={onKeyboard ? '调出数学键盘' : '聚焦数学输入框'} aria-label="键盘输入" aria-expanded={onKeyboard ? keyboardOpen : undefined}>
          <Keyboard size={16} /><span className="input-tool__label">键盘</span>
        </button>
        <button type="button" className="input-tool" onClick={() => requireEditor('handwriting')} title="手写公式（本地模型）" aria-label="手写输入">
          <PenLine size={16} /><span className="input-tool__label">手写</span>
        </button>
        <button type="button" className="input-tool" onClick={() => requireEditor('scan')} title="拍照或选择图片识别公式（本地模型）" aria-label="扫描输入">
          <ScanLine size={16} /><span className="input-tool__label">扫描</span>
        </button>
        <button type="button" className="input-tool" onClick={() => requireEditor('latex')} title="粘贴 LaTeX 或 Markdown 公式" aria-label="粘贴 LaTeX">
          <ClipboardPaste size={16} /><span className="input-tool__label">LaTeX</span>
        </button>
        <button type="button" className="input-tool" onClick={() => requireEditor('functions')} title="自定义函数 f(x)" aria-label={functionCount > 0 ? '自定义函数（已定义 ' + functionCount + ' 个）' : '自定义函数'}>
          <SquareFunction size={16} /><span className="input-tool__label">函数{functionCount > 0 ? ' ' + functionCount : ''}</span>
        </button>
        <button type="button" className="input-tool" onClick={() => requireEditor('constants')} title="科学常数库（插入 SI 数值）" aria-label="科学常数库">
          <Atom size={16} /><span className="input-tool__label">常数</span>
        </button>
      </div>
      {tool === 'handwriting' && <HandwritingPanel open onClose={() => setTool(null)} onInsert={insertFormula} />}
      {tool === 'scan' && <ScanPanel open onClose={() => setTool(null)} onInsert={insertFormula} />}
      {tool === 'latex' && <LatexPanel open onClose={() => setTool(null)} onInsert={insertFormula} />}
      {tool === 'constants' && <ScientificConstantsPanel open onClose={() => setTool(null)} onInsert={insertFormula} />}
      {tool === 'functions' && (
        <FunctionPanel
          open
          insertTarget={functionTargetRef.current}
          onClose={() => {
            setTool(null);
            const target = functionTargetRef.current;
            if (target) activateMathEditor(target);
          }}
        />
      )}
    </>
  );
}
