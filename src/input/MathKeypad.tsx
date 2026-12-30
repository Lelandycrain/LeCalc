import { useMemo, useState, type ReactNode } from 'react';
import { Delete, RefreshCw } from 'lucide-react';
import { getActiveMathEditor } from '../input/mathEditorBus';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { tapHaptic } from '../lib/platform';

export type SubmitKind = 'equals' | 'solve';
export type ScienceCategoryId = 'trig' | 'log' | 'power' | 'calculus' | 'functions' | 'vars' | 'relations';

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

export interface FunctionKey {
  id: string;
  label: ReactNode;
  latex?: string;
  template?: boolean;
  action?: 'rand' | 'second';
  aria: string;
}

interface ScienceSection {
  id: ScienceCategoryId;
  label: string;
  columns: 3 | 4 | 5;
  base: FunctionKey[];
  second?: FunctionKey[];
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

const fnKey = (label: string, latex: string, aria: string): FunctionKey => ({ id: 'k-' + aria, label, latex, template: true, aria });

/* ---------- 三角：普通层是六个三角 + 四个双曲，2nd 层是对应的反函数 ---------- */
const trigBase: FunctionKey[] = [
  fnKey('sin', '\\sin\\left(\\placeholder{}\\right)', '正弦'),
  fnKey('cos', '\\cos\\left(\\placeholder{}\\right)', '余弦'),
  fnKey('tan', '\\tan\\left(\\placeholder{}\\right)', '正切'),
  fnKey('cot', '\\cot\\left(\\placeholder{}\\right)', '余切'),
  fnKey('sec', '\\sec\\left(\\placeholder{}\\right)', '正割'),
  fnKey('csc', '\\csc\\left(\\placeholder{}\\right)', '余割'),
  fnKey('sinh', '\\sinh\\left(\\placeholder{}\\right)', '双曲正弦'),
  fnKey('cosh', '\\cosh\\left(\\placeholder{}\\right)', '双曲余弦'),
  fnKey('tanh', '\\tanh\\left(\\placeholder{}\\right)', '双曲正切'),
  fnKey('coth', '\\coth\\left(\\placeholder{}\\right)', '双曲余切')
];

const trigSecond: FunctionKey[] = [
  fnKey('sin⁻¹', '\\arcsin\\left(\\placeholder{}\\right)', '反正弦'),
  fnKey('cos⁻¹', '\\arccos\\left(\\placeholder{}\\right)', '反余弦'),
  fnKey('tan⁻¹', '\\arctan\\left(\\placeholder{}\\right)', '反正切'),
  fnKey('cot⁻¹', '\\operatorname{arccot}\\left(\\placeholder{}\\right)', '反余切'),
  fnKey('sec⁻¹', '\\operatorname{arcsec}\\left(\\placeholder{}\\right)', '反正割'),
  fnKey('csc⁻¹', '\\operatorname{arccsc}\\left(\\placeholder{}\\right)', '反余割'),
  fnKey('sinh⁻¹', '\\operatorname{arcsinh}\\left(\\placeholder{}\\right)', '反双曲正弦'),
  fnKey('cosh⁻¹', '\\operatorname{arccosh}\\left(\\placeholder{}\\right)', '反双曲余弦'),
  fnKey('tanh⁻¹', '\\operatorname{arctanh}\\left(\\placeholder{}\\right)', '反双曲正切'),
  fnKey('coth⁻¹', '\\operatorname{arccoth}\\left(\\placeholder{}\\right)', '反双曲余切')
];

export const trigKeys = (second: boolean): FunctionKey[] => second ? trigSecond : trigBase;

/* ---------- 对数 / 指数：对数、以 e/10/2 为底的幂、科学计数法 ---------- */
export const logKeys: FunctionKey[] = [
  fnKey('ln', '\\ln\\left(\\placeholder{}\\right)', '自然对数'),
  fnKey('log', '\\log\\left(\\placeholder{}\\right)', '常用对数'),
  fnKey('log_b', '\\log_{\\placeholder{}}\\left(\\placeholder{}\\right)', '任意底数对数'),
  fnKey('eˣ', 'e^{\\placeholder{}}', '指数函数'),
  fnKey('10ˣ', '10^{\\placeholder{}}', '10 的幂'),
  fnKey('2ˣ', '2^{\\placeholder{}}', '2 的幂'),
  { id: 'ee', label: 'EE', latex: '\\times10^{\\placeholder{}}', template: true, aria: '科学计数法' }
];

/* ---------- 幂 / 根：只放幂、根、倒数与绝对值 ---------- */
export const powerKeys: FunctionKey[] = [
  { id: 'sq', label: 'x²', latex: '^{2}', aria: '平方' },
  { id: 'cube', label: 'x³', latex: '^{3}', aria: '立方' },
  { id: 'pow', label: 'xʸ', latex: '^{\\placeholder{}}', template: true, aria: '乘方' },
  fnKey('√', '\\sqrt{\\placeholder{}}', '平方根'),
  fnKey('∛', '\\sqrt[3]{\\placeholder{}}', '立方根'),
  fnKey('ʸ√x', '\\sqrt[\\placeholder{}]{\\placeholder{}}', '任意次根'),
  fnKey('1/x', '\\frac{1}{\\placeholder{}}', '倒数'),
  fnKey('|x|', '\\left|\\placeholder{}\\right|', '绝对值')
];

/* ---------- 微积分：导数的两种写法、定/不定积分、极限、求和/连乘 ---------- */
export const calculusKeys: FunctionKey[] = [
  fnKey('d/dx', '\\frac{d}{dx}\\left(\\placeholder{}\\right)', '求导'),
  fnKey('d/d□', '\\frac{d}{d\\placeholder{}}(\\placeholder{})', '求导（自定义变量）'),
  fnKey('∫ 不定', '\\int\\placeholder{}\\,dx', '不定积分'),
  fnKey('∫ 定', '\\int_{\\placeholder{}}^{\\placeholder{}}\\placeholder{}dx', '定积分'),
  fnKey('lim', '\\lim_{x\\to\\placeholder{}}\\left(\\placeholder{}\\right)', '极限'),
  { id: 'sum', label: 'Σ', latex: '\\sum_{k=1}^{\\placeholder{}}\\left(\\placeholder{}\\right)', template: true, aria: '求和' },
  { id: 'product', label: 'Π', latex: '\\prod_{k=1}^{\\placeholder{}}\\left(\\placeholder{}\\right)', template: true, aria: '连乘' }
];

/* ---------- 函数 / 其他：数论、取整、阶乘、自定义函数与随机数 ---------- */
export const functionKeys: FunctionKey[] = [
  fnKey('max', '\\max\\left(\\placeholder{},\\placeholder{}\\right)', '最大值'),
  fnKey('min', '\\min\\left(\\placeholder{},\\placeholder{}\\right)', '最小值'),
  fnKey('gcd', '\\gcd\\left(\\placeholder{},\\placeholder{}\\right)', '最大公约数'),
  fnKey('lcm', '\\operatorname{lcm}\\left(\\placeholder{},\\placeholder{}\\right)', '最小公倍数'),
  fnKey('P', '\\operatorname{P}\\left(\\placeholder{},\\placeholder{}\\right)', '排列'),
  fnKey('C', '\\operatorname{C}\\left(\\placeholder{},\\placeholder{}\\right)', '组合'),
  fnKey('⌊x⌋', '\\lfloor\\placeholder{}\\rfloor', '向下取整'),
  fnKey('⌈x⌉', '\\lceil\\placeholder{}\\rceil', '向上取整'),
  { id: 'fact', label: 'x!', latex: '!', aria: '阶乘' },
  fnKey('f(x)=', 'f\\left(\\placeholder{}\\right)=\\placeholder{}', '定义函数'),
  fnKey('f(x)', 'f\\left(\\placeholder{}\\right)', '调用函数'),
  { id: 'rand', label: 'Rand', action: 'rand', aria: '随机数' }
];

/* ---------- 变量 / 常数：普通层 a–z（i 放入虚数单位），2nd 层希腊字母与常数 ---------- */
export const variableBaseKeys: FunctionKey[] = 'abcdefghjklmnopqrstuvwxyz'.split('').map(ch => ({
  id: 'v-' + ch,
  label: ch,
  latex: ch,
  aria: ch === 'e' ? '自然常数 e' : '变量 ' + ch
}));

const greekLetters: Array<[string, string, string]> = [
  ['α', '\\alpha', 'alpha'], ['β', '\\beta', 'beta'], ['γ', '\\gamma', 'gamma'], ['δ', '\\delta', 'delta'],
  ['θ', '\\theta', 'theta'], ['λ', '\\lambda', 'lambda'], ['μ', '\\mu', 'mu'], ['σ', '\\sigma', 'sigma'],
  ['φ', '\\phi', 'phi'], ['ω', '\\omega', 'omega'], ['τ', '\\tau', 'tau']
];

export const variableSecondKeys: FunctionKey[] = [
  ...greekLetters.map(([label, latex, name]) => ({ id: 'g-' + name, label, latex, aria: '希腊字母 ' + name })),
  { id: 'pi', label: 'π', latex: '\\pi', aria: '圆周率' },
  { id: 'imag', label: 'i', latex: 'i', aria: '虚数单位 i' },
  { id: 'inf', label: '∞', latex: '\\infty', aria: '无穷' },
  { id: 'deg', label: '°', latex: '^{\\circ}', aria: '度' }
];

const relationCommon: FunctionKey[] = [
  { id: 'rel-lt', label: '<', latex: '<', aria: '小于' },
  { id: 'rel-gt', label: '>', latex: '>', aria: '大于' },
  { id: 'rel-le', label: '≤', latex: '\\le', aria: '小于等于' },
  { id: 'rel-ge', label: '≥', latex: '\\ge', aria: '大于等于' },
  { id: 'rel-ne', label: '≠', latex: '\\ne', aria: '不等于' },
  { id: 'rel-to', label: '→', latex: '\\to', aria: '趋于' }
];

const relationEquals: FunctionKey = { id: 'rel-eq', label: '=', latex: '=', aria: '等于' };

/** 求解页的底部是“求解”，需要关系页的等号；绘图页底部已有“=”，关系页不再重复。 */
export const relationKeys = (includeEquals: boolean): FunctionKey[] => includeEquals ? [relationEquals, ...relationCommon] : relationCommon;

const sectionsFor = (showRelations: boolean, submitKind: SubmitKind): ScienceSection[] => {
  const sections: ScienceSection[] = [
    { id: 'trig', label: '三角', columns: 5, base: trigBase, second: trigSecond },
    { id: 'log', label: '对数', columns: 4, base: logKeys },
    { id: 'power', label: '幂根', columns: 4, base: powerKeys },
    { id: 'calculus', label: '微积分', columns: 4, base: calculusKeys },
    { id: 'functions', label: '函数', columns: 4, base: functionKeys },
    { id: 'vars', label: '变量', columns: 5, base: variableBaseKeys, second: variableSecondKeys }
  ];
  if (showRelations) {
    const includeEquals = submitKind === 'solve';
    sections.push({ id: 'relations', label: '关系', columns: includeEquals ? 4 : 3, base: relationKeys(includeEquals) });
  }
  return sections;
};

/** 所有普通层 / 2nd 层按键（测试与文档检查用）。 */
export const scienceKeyGroups: FunctionKey[][] = [
  trigBase, trigSecond, logKeys, powerKeys, calculusKeys, functionKeys, variableBaseKeys, variableSecondKeys, relationKeys(true)
];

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
                title={active.id === 'trig' ? '第二层：反函数' : active.id === 'vars' ? '第二层：希腊字母与常数' : '第二功能'}
              >
                <RefreshCw size={13} /> 2nd
              </button>
            )}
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
