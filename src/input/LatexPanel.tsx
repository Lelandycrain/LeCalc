import { useMemo, useState } from 'react';
import { ClipboardPaste, Copy } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MathFormula } from '../components/MathFormula';
import { extractFormulaText } from '../core/input/latexText';
import { useToastStore } from '../store/toastStore';

interface LatexPanelProps {
  open: boolean;
  onClose: () => void;
  onInsert: (latex: string) => void;
}

export function LatexPanel({ open, onClose, onInsert }: LatexPanelProps) {
  const [raw, setRaw] = useState('');
  const showToast = useToastStore(state => state.showToast);
  const formula = useMemo(() => extractFormulaText(raw), [raw]);

  const readClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setRaw(text);
      else showToast('剪贴板里没有文字');
    } catch {
      showToast('浏览器没有开放剪贴板读取，请直接在框里粘贴');
    }
  };

  const insert = () => {
    if (!formula) return;
    onInsert(formula);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="粘贴 LaTeX 或 Markdown 公式"
      size="md"
      footer={(
        <>
          <button type="button" className="button button--secondary" onClick={onClose}>取消</button>
          <button type="button" className="button button--primary" disabled={!formula} onClick={insert}><ClipboardPaste size={16} /> 插入公式</button>
        </>
      )}
    >
      <p className="panel-hint">可以粘贴 <code>$...$</code>、<code>$$...$$</code>、<code>\\(...\\)</code>、<code>\\[...\\]</code>，或直接粘贴 LaTeX 源码。</p>
      <div className="latex-paste-wrap">
        <textarea
          className="latex-paste-input"
          value={raw}
          onChange={event => setRaw(event.target.value)}
          placeholder="例如：\frac{1}{2} + \sqrt{x} = 0"
          aria-label="LaTeX 或 Markdown 文本"
          spellCheck={false}
        />
        <button type="button" className="tool-button latex-paste-reader" onClick={() => void readClipboard()}><Copy size={14} /> 从剪贴板读取</button>
      </div>
      <div className="panel-preview">
        <div className="panel-preview__label">预览</div>
        {formula ? <MathFormula latex={formula} block /> : <p className="panel-preview__empty">粘贴或输入公式后在这里预览。</p>}
        {formula && <code className="panel-preview__code">{formula}</code>}
      </div>
    </Modal>
  );
}
