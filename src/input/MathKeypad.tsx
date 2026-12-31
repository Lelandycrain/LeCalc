import { useMemo, useState, type ReactNode } from 'react';
import { constantKeys, sectionsFor, type FunctionKey, type ScienceCategoryId, type SubmitKind } from '../core/input/keypadLayout';
export { scienceKeyGroups, sectionsFor, trigKeys, logKeys, powerKeys, calculusKeys, functionKeys, constantKeys, variableBaseKeys, variableSecondKeys, relationKeys } from '../core/input/keypadLayout';
export type { SubmitKind, ScienceCategoryId, FunctionKey } from '../core/input/keypadLayout';
import { Delete, RefreshCw } from 'lucide-react';
import { getActiveMathEditor } from '../input/mathEditorBus';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { tapHaptic } from '../lib/platform';

interface MathKeypadProps {
  submitKind?: SubmitKind;
  showScience?: boolean;
  showRelations?: boolean;
  second?: boolean;
  onToggleSecond?: () => void;
  onSubmit?: () => void;
  onClear?: () => void;
  disabled?: boolean;
}

const baseKey = 'key';

function insertAtActive(latex: string, template = false) {
  const editor = getActiveMathEditor();
  if (!editor) {
    useToastStore.getState().showToast('先点一下数学输入框，再按键盘');
    return;
  }
  if (template) editor.insertTemplate(latex);
  else editor.insert(latex, 'after');
}

function negateActive() {
  const editor = getActiveMathEditor();
  if (!editor) {
    useToastStore.getState().showToast('先点一下数学输入框，再按键盘');
    return;
  }
  const current = editor.getLatex();
  if (!current.trim()) { editor.insert('-', 'after'); return; }
  const wrapped = /^-\\left\\((.*)\\right\\)$/.exec(current);
  if (wrapped) editor.setLatex(wrapped[1]);
  else editor.setLatex('-\\left(' + current + '\\right)');
}

function keyButton(
  key: string,
  label: ReactNode,
  aria: string,
  className = 'key key--digit',
  onClick?: () => void,
  span = 1
) {
  return (
    <button
      type="button"
      key={key}
      className={className}
      style={span > 1 ? { gridColumn: 'span ' + span } : undefined}
      aria-label={aria}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export function MathKeypad({ submitKind = 'equals', showScience = true, showRelations = false, second = false, onToggleSecond, onSubmit, onClear }: MathKeypadProps) {
  const [category, setCategory] = useState<ScienceCategoryId>('trig');
  const haptics = useAppStore(state => state.settings.haptics);

  const press = (fn: () => void) => {
    tapHaptic(haptics);
    fn();
  };

  const handleFunction = (key: FunctionKey) => {
    if (key.action === 'rand') {
      const value = ('0.' + Math.random().toString().slice(2, 8));
      insertAtActive(value);
      return;
    }
    if (key.latex) insertAtActive(key.latex, !!key.template);
  };

  const sections = useMemo(() => sectionsFor(showRelations, submitKind), [showRelations, submitKind]);
  const active = sections.find(section => section.id === category) ?? sections[0];
  const supportsSecond = !!active.second;
  const keys = second && active.second ? active.second : active.base;
  const gridClass = 'science-grid science-grid--cols-' + active.columns;

  const selectCategory = (id: ScienceCategoryId) => {
    setCategory(id);
    const next = sections.find(section => section.id === id);
    // Leaving a category with a 2nd layer returns to the normal layer, so the next tab never opens silently shifted.
    if (!next?.second && second && onToggleSecond) onToggleSecond();
  };

  const submit = () => {
    if (onSubmit) onSubmit();
    else insertAtActive('=', false);
  };

  return (
    <div className="keypad-wrap">
      {showScience && (
        <div className="science-deck">
          <div className="science-tabs">
            <div className="science-tabs__scroll" role="tablist" aria-label="科学函数分类">
              {sections.map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active.id === tab.id}
                  className={'science-tab ' + (active.id === tab.id ? 'science-tab--active' : '')}
                  onClick={() => selectCategory(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {onToggleSecond && supportsSecond && (
              <button
                type="button"
                className={'second-toggle ' + (second ? 'second-toggle--active' : '')}
                aria-pressed={second}
                onClick={() => { press(() => onToggleSecond()); }}
                title={active.id === 'trig' ? '第二层：反函数' : active.id === 'vars' ? '第二层：希腊字母' : '第二功能'}
              >
                <RefreshCw size={13} /> 2nd
              </button>
            )}
          </div>
          <div className="science-constants" role="group" aria-label="常用常数">
            <span className="science-constants__label">常数</span>
            {constantKeys.map(key => (
              <button key={key.id} type="button" className="sci-key" aria-label={key.aria} onClick={() => press(() => handleFunction(key))}>
                {key.label}
              </button>
            ))}
          </div>
          <div className={gridClass}>
            {keys.map(key => (
              <button key={key.id} type="button" className="sci-key" aria-label={key.aria} onClick={() => press(() => handleFunction(key))}>
                {key.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="keypad" aria-label="数字键盘">
        {keyButton('clear', 'AC', '全部清除', 'key key--action key--clear', () => {
          press(() => {
            if (onClear) onClear();
            else getActiveMathEditor()?.clear();
          });
        })}
        {keyButton('open', '(', '左括号', baseKey, () => press(() => insertAtActive('(')))}
        {keyButton('close', ')', '右括号', baseKey, () => press(() => insertAtActive(')')))}
        {keyButton('percent', '%', '百分号', 'key key--operator', () => press(() => insertAtActive('\\%')))}
        {keyButton('divide', '÷', '除以', 'key key--operator', () => press(() => insertAtActive('\\div')))}

        {['7', '8', '9'].map(n => keyButton('n' + n, n, n, baseKey, () => press(() => insertAtActive(n))))}
        {keyButton('backspace', <Delete size={21} />, '退格', 'key key--action', () => {
          press(() => getActiveMathEditor()?.backspace());
        })}
        {keyButton('times', '×', '乘以', 'key key--operator', () => press(() => insertAtActive('\\times')))}

        {['4', '5', '6'].map(n => keyButton('n' + n, n, n, baseKey, () => press(() => insertAtActive(n))))}
        {keyButton('sign', '±', '取相反数', 'key key--action', () => press(negateActive))}
        {keyButton('minus', '−', '减去', 'key key--operator', () => press(() => insertAtActive('-')))}

        {['1', '2', '3'].map(n => keyButton('n' + n, n, n, baseKey, () => press(() => insertAtActive(n))))}
        {keyButton('comma', ',', '逗号', baseKey, () => press(() => insertAtActive(',')))}
        {keyButton('plus', '+', '加上', 'key key--operator', () => press(() => insertAtActive('+')))}

        {keyButton('zero', '0', '0', baseKey, () => press(() => insertAtActive('0')))}
        {keyButton('dot', '.', '小数点', baseKey, () => press(() => insertAtActive('.')))}
        {keyButton('fraction', 'a/b', '分式', 'key key--operator', () => press(() => insertAtActive('\\frac{\\placeholder{}}{\\placeholder{}}', true)))}
        {keyButton('submit', submitKind === 'solve' ? '求解' : '=', submitKind === 'solve' ? '求解' : '等于', 'key key--equals', () => press(submit), 2)}
      </div>
    </div>
  );
}
