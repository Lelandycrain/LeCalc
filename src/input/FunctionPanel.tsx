import { useEffect, useRef, useState } from 'react';
import { Pencil, Plus, Trash2, Wand2 } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MathFormula } from '../components/MathFormula';
import { MathField } from './MathField';
import { MathKeypad } from './MathKeypad';
import { activateMathEditor, type MathEditorHandle } from './mathEditorBus';
import { useAppStore, type StoredUserFunction } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { formatUserFunction, parseFunctionDefinition } from '../core/math/userFunctions';

const DEFAULT_DRAFT = 'f\\left(x\\right)=';

interface FunctionPanelProps {
  open: boolean;
  onClose: () => void;
  /** Page editor that opened the panel; calls are inserted there, not in the draft. */
  insertTarget?: MathEditorHandle | null;
}

export function FunctionPanel({ open, onClose, insertTarget = null }: FunctionPanelProps) {
  const functions = useAppStore(state => state.functions);
  const upsertFunction = useAppStore(state => state.upsertFunction);
  const removeFunction = useAppStore(state => state.removeFunction);
  const clearFunctions = useAppStore(state => state.clearFunctions);
  const showToast = useToastStore(state => state.showToast);
  const [draft, setDraft] = useState(DEFAULT_DRAFT);
  const [error, setError] = useState<string | null>(null);
  const [second, setSecond] = useState(false);
  const draftEditorRef = useRef<MathEditorHandle | null>(null);

  const activateDraftEditor = () => {
    const editor = draftEditorRef.current;
    if (editor) activateMathEditor(editor);
  };

  useEffect(() => {
    if (open) return;
    setDraft(DEFAULT_DRAFT);
    setError(null);
    setSecond(false);
  }, [open]);

  const parsedDraft = parseFunctionDefinition(draft);

  const save = () => {
    const parsed = parseFunctionDefinition(draft);
    if (!parsed) {
      setError('请按 f(x)=表达式 的格式输入，例如 f(x)=x^2。');
      return;
    }
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    const saved = upsertFunction(parsed.definition);
    setDraft(DEFAULT_DRAFT);
    setError(null);
    showToast('已保存函数 ' + saved.name + '(' + saved.params.join(', ') + ')；在计算、求解、绘图和笔记中都可以调用它。');
  };

  const edit = (fn: StoredUserFunction) => {
    setDraft(formatUserFunction(fn));
    setError(null);
  };

  const insertCall = (fn: StoredUserFunction) => {
    const editor = insertTarget;
    if (!editor) {
      showToast('先关闭面板，点一下数学输入框，再回来插入函数调用');
      return;
    }
    editor.insertTemplate(fn.name + '\\left(' + fn.params.map(() => '\\placeholder{}').join(',') + '\\right)');
    showToast('已插入 ' + fn.name + '(…) 调用模板');
    onClose();
  };

  const remove = (fn: StoredUserFunction) => {
    removeFunction(fn.name);
    showToast('已删除函数 ' + fn.name);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="自定义函数"
      size="lg"
      footer={(
        <>
          <button type="button" className="button button--secondary" onClick={onClose}>关闭</button>
          <button type="button" className="button button--primary" onClick={save}><Plus size={16} /> 保存函数</button>
        </>
      )}
    >
      <div className="panel-lead">
        <p>定义一个或多个变量的函数，例如 <code>f(x)=x^2</code>、<code>g(x,y)=x+y</code>。保存后可在计算、求解、绘图和笔记的公式里直接使用，例如 <code>f(3)</code>、<code>f'(x)</code> 或 <code>f(x)=0</code>。</p>
        <span className="local-badge"><span className="status-pill__dot" /> 函数定义保存在本机</span>
      </div>
      <p className="panel-hint">组合示例：f(x^2)、(f(x))^2、g(f(x))、f(3)+g(4)；多个函数请分别保存，函数名和参数目前是单个字母。</p>

      <div className="function-editor">
        <label className="panel-preview__label" htmlFor="function-draft">定义函数</label>
        <MathField
          value={draft}
          onChange={setDraft}
          onSubmit={save}
          placeholder="f(x)=x^2"
          ariaLabel="函数定义"
          onEditorReady={(handle) => { draftEditorRef.current = handle; }}
          autoRegister
          allowSoftKeyboard={false}
          compact
          className="function-editor__field"
        />
        <div className="function-editor__preview">
          {parsedDraft?.ok ? (
            <MathFormula latex={formatUserFunction(parsedDraft.definition)} block ariaLabel="函数定义预览" />
          ) : (
            <p className="panel-preview__empty">输入 f(x)=x^2 这样的定义后，这里会出现预览。</p>
          )}
        </div>
        {error && <div className="panel-error" role="alert">{error}</div>}
        <p className="panel-hint function-editor__hint">函数名和参数使用单个字母；定义右边只能是一个表达式。按回车或“保存函数”完成定义。</p>
      </div>

      <div
        className="function-editor__keypad"
        onPointerDownCapture={activateDraftEditor}
        onFocusCapture={activateDraftEditor}
      >
        <MathKeypad
          submitKind="equals"
          showScience
          showRelations={false}
          second={second}
          onToggleSecond={() => setSecond(value => !value)}
        />
      </div>

      <div className="function-list-head">
        <span className="panel-preview__label">已定义函数（{functions.length}）</span>
        {functions.length > 0 && (
          <button type="button" className="tool-button tool-button--danger" onClick={() => { clearFunctions(); showToast('已清空自定义函数'); }}>
            清空全部
          </button>
        )}
      </div>
      {functions.length === 0 ? (
        <p className="panel-hint function-list-empty">还没有自定义函数。先在上面写一个 <code>f(x)=x^2</code> 并保存。</p>
      ) : (
        <div className="function-list">
          {functions.map(fn => (
            <div className="function-card" key={fn.id}>
              <div className="function-card__formula">
                <MathFormula latex={formatUserFunction(fn)} ariaLabel={'函数 ' + fn.name} />
              </div>
              <div className="function-card__actions">
                <button type="button" className="icon-button icon-button--small" aria-label={'编辑函数 ' + fn.name} title="编辑" onClick={() => edit(fn)}><Pencil size={15} /></button>
                <button type="button" className="icon-button icon-button--small" aria-label={'插入函数 ' + fn.name + ' 的调用'} title="插入调用" onClick={() => insertCall(fn)}><Wand2 size={15} /></button>
                <button type="button" className="icon-button icon-button--small icon-button--danger" aria-label={'删除函数 ' + fn.name} title="删除" onClick={() => remove(fn)}><Trash2 size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="panel-tip">在计算页输入 <code>f(x)=x^2</code> 后按等号也会保存定义；计算、求解、绘图与笔记会使用这份全局函数表。函数不能与 e、i、P、C、D 等内置符号重名，也不能循环定义。</p>
    </Modal>
  );
}
