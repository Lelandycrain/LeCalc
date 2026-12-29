import { useMemo, useState, type ReactNode } from 'react';
import { Delete, RefreshCw } from 'lucide-react';
import { getActiveMathEditor } from '../input/mathEditorBus';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { tapHaptic } from '../lib/platform';

export type SubmitKind = 'equals' | 'solve';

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

interface FunctionKey {
  id: string;
  label: ReactNode;
  latex?: string;
  template?: boolean;
  action?: 'rand' | 'second';
  aria: string;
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
  const wrapped = /^-\\left\((.*)\\right\)$/.exec(current);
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

export const trigKeys = (second: boolean): FunctionKey[] => {
  const inv = (label: string, latex: string, aria: string): FunctionKey => ({ id: 'k-' + aria, label, latex, template: true, aria });
  const direct: FunctionKey[] = [
    inv('sin', '\\sin\\left(\\placeholder{}\\right)', '正弦'),
    inv('cos', '\\cos\\left(\\placeholder{}\\right)', '余弦'),
    inv('tan', '\\tan\\left(\\placeholder{}\\right)', '正切'),
    inv('ln', '\\ln\\left(\\placeholder{}\\right)', '自然对数'),
    inv('log', '\\log\\left(\\placeholder{}\\right)', '常用对数'),
    inv('sinh', '\\sinh\\left(\\placeholder{}\\right)', '双曲正弦'),
    inv('cosh', '\\cosh\\left(\\placeholder{}\\right)', '双曲余弦'),
    inv('tanh', '\\tanh\\left(\\placeholder{}\\right)', '双曲正切'),
    { id: 'pi', label: 'π', latex: '\\pi', aria: '圆周率' },
    { id: 'e', label: 'e', latex: 'e', aria: '自然常数 e' },
    { id: 'sq', label: 'x²', latex: '^{2}', aria: '平方' },
    { id: 'pow', label: 'xʸ', latex: '^{\\placeholder{}}', template: true, aria: '乘方' },
    inv('√', '\\sqrt{\\placeholder{}}', '平方根'),
    inv('1/x', '\\frac{1}{\\placeholder{}}', '倒数'),
    { id: 'fact', label: 'x!', latex: '!', aria: '阶乘' },
    inv('log_b', '\\log_{\\placeholder{}}\\left(\\placeholder{}\\right)', '任意底数对数')
  ];
  if (!second) return direct;
  return [
    inv('sin⁻¹', '\\arcsin\\left(\\placeholder{}\\right)', '反正弦'),
    inv('cos⁻¹', '\\arccos\\left(\\placeholder{}\\right)', '反余弦'),
    inv('tan⁻¹', '\\arctan\\left(\\placeholder{}\\right)', '反正切'),
    inv('eˣ', 'e^{\\placeholder{}}', '指数函数'),
    inv('10ˣ', '10^{\\placeholder{}}', '10 的幂'),
    inv('sinh⁻¹', '\\sinh^{-1}\\left(\\placeholder{}\\right)', '反双曲正弦'),
    inv('cosh⁻¹', '\\cosh^{-1}\\left(\\placeholder{}\\right)', '反双曲余弦'),
    inv('tanh⁻¹', '\\tanh^{-1}\\left(\\placeholder{}\\right)', '反双曲正切'),
    { id: 'pi', label: 'π', latex: '\\pi', aria: '圆周率' },
    { id: 'e', label: 'e', latex: 'e', aria: '自然常数 e' },
    { id: 'cube', label: 'x³', latex: '^{3}', aria: '立方' },
    { id: 'nth', label: 'ʸ√x', latex: '\\sqrt[\\placeholder{}]{\\placeholder{}}', template: true, aria: '任意次根' },
    inv('∛', '\\sqrt[3]{\\placeholder{}}', '立方根'),
    inv('|x|', '\\left|\\placeholder{}\\right|', '绝对值'),
    { id: 'fact', label: 'x!', latex: '!', aria: '阶乘' },
    inv('log_b', '\\log_{\\placeholder{}}\\left(\\placeholder{}\\right)', '任意底数对数')
  ];
};

export const powerCalculusKeys: FunctionKey[] = [
  { id: 'pow', label: 'xʸ', latex: '^{\\placeholder{}}', template: true, aria: '乘方' },
  { id: 'root', label: 'ʸ√x', latex: '\\sqrt[\\placeholder{}]{\\placeholder{}}', template: true, aria: '任意次根' },
  { id: 'cbrt', label: '∛', latex: '\\sqrt[3]{\\placeholder{}}', template: true, aria: '立方根' },
  { id: 'reciprocal', label: '1/x', latex: '\\frac{1}{\\placeholder{}}', template: true, aria: '倒数' },
  { id: 'abs', label: '|x|', latex: '\\left|\\placeholder{}\\right|', template: true, aria: '绝对值' },
  { id: 'fact', label: 'x!', latex: '!', aria: '阶乘' },
  { id: 'floor', label: '⌊x⌋', latex: '\\lfloor\\placeholder{}\\rfloor', template: true, aria: '向下取整' },
  { id: 'ceil', label: '⌈x⌉', latex: '\\lceil\\placeholder{}\\rceil', template: true, aria: '向上取整' },
  { id: 'max', label: 'max', latex: '\\max\\left(\\placeholder{},\\placeholder{}\\right)', template: true, aria: '最大值' },
  { id: 'min', label: 'min', latex: '\\min\\left(\\placeholder{},\\placeholder{}\\right)', template: true, aria: '最小值' },
  { id: 'gcd', label: 'gcd', latex: '\\gcd\\left(\\placeholder{},\\placeholder{}\\right)', template: true, aria: '最大公约数' },
  { id: 'lcm', label: 'lcm', latex: '\\operatorname{lcm}\\left(\\placeholder{},\\placeholder{}\\right)', template: true, aria: '最小公倍数' },
  { id: 'perm', label: 'P', latex: '\\operatorname{P}\\left(\\placeholder{},\\placeholder{}\\right)', template: true, aria: '排列' },
  { id: 'comb', label: 'C', latex: '\\operatorname{C}\\left(\\placeholder{},\\placeholder{}\\right)', template: true, aria: '组合' },
  { id: 'inf', label: '∞', latex: '\\infty', aria: '无穷' },
  { id: 'ee', label: 'EE', latex: '\\times10^{\\placeholder{}}', template: true, aria: '科学计数法' },
  { id: 'deriv', label: 'd/dx', latex: '\\frac{d}{dx}\\left(\\placeholder{}\\right)', template: true, aria: '求导' },
  { id: 'integral', label: '∫', latex: '\\int_{\\placeholder{}}^{\\placeholder{}}\\placeholder{}dx', template: true, aria: '定积分' },
  { id: 'limit', label: 'lim', latex: '\\lim_{x\\to\\placeholder{}}\\left(\\placeholder{}\\right)', template: true, aria: '极限' },
  { id: 'sum', label: 'Σ', latex: '\\sum_{k=1}^{\\placeholder{}}\\left(\\placeholder{}\\right)', template: true, aria: '求和' },
  { id: 'product', label: 'Π', latex: '\\prod_{k=1}^{\\placeholder{}}\\left(\\placeholder{}\\right)', template: true, aria: '连乘' },
  { id: 'funcdef', label: 'f(x)=', latex: 'f\\left(\\placeholder{}\\right)=\\placeholder{}', template: true, aria: '定义函数' },
  { id: 'funccall', label: 'f(x)', latex: 'f\\left(\\placeholder{}\\right)', template: true, aria: '调用函数' },
  { id: 'rand', label: 'Rand', action: 'rand', aria: '随机数' }
];

export const powerCalculusSecondKeys: FunctionKey[] = [
  { id: 'sq', label: 'x²', latex: '^{2}', aria: '平方' },
  { id: 'sqrt', label: '√', latex: '\\sqrt{\\placeholder{}}', template: true, aria: '平方根' },
  { id: 'deriv-variable', label: 'd/d□', latex: '\\frac{d}{d\\placeholder{}}(\\placeholder{})', template: true, aria: '求导（自定义变量）' },
  { id: 'integral-indefinite', label: '∫ 不定', latex: '\\int\\placeholder{}\\,dx', template: true, aria: '不定积分' },
  { id: 'logb-second', label: 'log_b', latex: '\\log_{\\placeholder{}}(\\placeholder{})', template: true, aria: '任意底数对数' },
  ...powerCalculusKeys
];

const variableKeys: FunctionKey[] = [
  ...'abcdefghijklmnopqrstuvwxyz'.split('').map(ch => ({ id: 'v-' + ch, label: ch, latex: ch, aria: '变量 ' + ch })),
  { id: 'i', label: 'i', latex: 'i', aria: '虚数单位' },
  { id: 'alpha', label: 'α', latex: '\\alpha', aria: '希腊字母 alpha' },
  { id: 'beta', label: 'β', latex: '\\beta', aria: '希腊字母 beta' },
  { id: 'gamma', label: 'γ', latex: '\\gamma', aria: '希腊字母 gamma' },
  { id: 'delta', label: 'δ', latex: '\\delta', aria: '希腊字母 delta' },
  { id: 'theta', label: 'θ', latex: '\\theta', aria: '希腊字母 theta' },
  { id: 'lambda', label: 'λ', latex: '\\lambda', aria: '希腊字母 lambda' },
  { id: 'mu', label: 'μ', latex: '\\mu', aria: '希腊字母 mu' },
  { id: 'sigma', label: 'σ', latex: '\\sigma', aria: '希腊字母 sigma' },
  { id: 'phi', label: 'φ', latex: '\\phi', aria: '希腊字母 phi' },
  { id: 'omega', label: 'ω', latex: '\\omega', aria: '希腊字母 omega' }
];

const relationKeys: FunctionKey[] = [
  { id: 'eq', label: '=', latex: '=', aria: '等于' },
  { id: 'lt', label: '<', latex: '<', aria: '小于' },
  { id: 'gt', label: '>', latex: '>', aria: '大于' },
  { id: 'le', label: '≤', latex: '\\le', aria: '小于等于' },
  { id: 'ge', label: '≥', latex: '\\ge', aria: '大于等于' },
  { id: 'ne', label: '≠', latex: '\\ne', aria: '不等于' },
  { id: 'to', label: '→', latex: '\\to', aria: '趋于' },
  { id: 'comma', label: ',', latex: ',', aria: '逗号' }
];

export function MathKeypad({ submitKind = 'equals', showScience = true, showRelations = false, second = false, onToggleSecond, onSubmit, onClear }: MathKeypadProps) {
  const [category, setCategory] = useState<'trig' | 'power' | 'vars' | 'relations'>('trig');
  const haptics = useAppStore(state => state.settings.haptics);
  const showToast = useToastStore(state => state.showToast);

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

  const tabs = useMemo(() => {
    const list: Array<{ id: typeof category; label: string }> = [
      { id: 'trig', label: '三角 / 对数' },
      { id: 'power', label: '幂 / 微积分' },
      { id: 'vars', label: '变量 / 希腊' }
    ];
    if (showRelations) list.push({ id: 'relations', label: '关系' });
    return list;
  }, [showRelations]);

  const supportsSecond = category === 'trig' || category === 'power';
  const keys = category === 'trig'
    ? trigKeys(second)
    : category === 'power' ? (second ? powerCalculusSecondKeys : powerCalculusKeys)
    : category === 'vars' ? variableKeys
    : relationKeys;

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
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={category === tab.id}
                  className={'science-tab ' + (category === tab.id ? 'science-tab--active' : '')}
                  onClick={() => { setCategory(tab.id); }}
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
                title="第二功能"
              >
                <RefreshCw size={13} /> 2nd
              </button>
            )}
          </div>
          <div className={'science-grid ' + (category === 'vars' ? 'science-grid--many' : '')}>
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
        {keyButton('dot', '.', '小数点', baseKey, () => press(() => insertAtActive('.')))}
        {keyButton('plus', '+', '加上', 'key key--operator', () => press(() => insertAtActive('+')))}

        {keyButton('zero', '0', '0', baseKey, () => press(() => insertAtActive('0')))}
        {keyButton('comma', ',', '逗号', baseKey, () => press(() => insertAtActive(',')))}
        {keyButton('fraction', 'a/b', '分式', 'key key--operator', () => press(() => insertAtActive('\\frac{\\placeholder{}}{\\placeholder{}}', true)))}
        {keyButton('submit', submitKind === 'solve' ? '求解' : '=', submitKind === 'solve' ? '求解' : '等于', 'key key--equals', () => press(submit), 2)}
      </div>
    </div>
  );
}
