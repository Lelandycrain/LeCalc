import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Copy, Trash2, Wrench } from 'lucide-react';
import { copyText } from '../lib/platform';
import { Modal } from '../components/Modal';
import {
  BIT_WIDTHS,
  NUM_BASES,
  OP_LABELS,
  SHIFT_MODES,
  applyShift,
  digitValue,
  evaluateTokens,
  expressionDisplay,
  formatBase,
  isValidDigit,
  maskToWidth,
  parseBaseDigits,
  type BinaryOp,
  type BitWidth,
  type NumBase,
  type ProgrammerToken as Token,
  type ShiftMode
} from '../core/domain/programmer';
import { newId, useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';

function groupDigits(text: string, base: NumBase): string {
  if (base !== 2 && base !== 16) return text;
  const sign = text.startsWith('-') ? '-' : '';
  const body = sign ? text.slice(1) : text;
  const groups = body.split('').reverse().join('').match(/.{1,4}/g) ?? [];
  return sign + groups.map(group => group.split('').reverse().join('')).reverse().join(' ');
}

const digitRow = ['7', '8', '9'];

export function ProgrammerPage() {
  const showToast = useToastStore(state => state.showToast);
  const programmer = useAppStore(state => state.programmer);
  const updateProgrammer = useAppStore(state => state.updateProgrammer);
  const allHistory = useAppStore(state => state.history);
  const addHistory = useAppStore(state => state.addHistory);
  const clearHistoryWorkspace = useAppStore(state => state.clearHistoryWorkspace);
  const angleMode = useAppStore(state => state.settings.angleMode);
  const location = useLocation();
  const navigate = useNavigate();
  const inputBase = programmer.inputBase;
  const width = programmer.width;
  const shiftMode = programmer.shiftMode;
  const carry: bigint = programmer.carry ? 1n : 0n;
  const memorySlots = programmer.memory;
  const history = useMemo(() => allHistory.flatMap(entry => entry.workspace === 'programmer' && entry.programmer
    ? [{ id: entry.id, ...entry.programmer, createdAt: entry.createdAt }]
    : []), [allHistory]);
  const setInputBase = (value: NumBase) => updateProgrammer({ inputBase: value });
  const setWidth = (value: BitWidth) => updateProgrammer({ width: value });
  const setShiftMode = (value: ShiftMode) => updateProgrammer({ shiftMode: value });
  const setCarry = (value: bigint) => updateProgrammer({ carry: value ? 1 : 0 });
  const [tokens, setTokens] = useState<Token[]>([]);
  const [entry, setEntry] = useState('');
  const [result, setResult] = useState<bigint | null>(null);
  const [lastTokens, setLastTokens] = useState<Token[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const widthLabel = BIT_WIDTHS.find(item => item.value === width)?.label ?? '';

  /** Value shown in the base rows and edited by the bit / NOT / sign controls. */
  const currentValue = useMemo(() => {
    if (entry) return maskToWidth(parseBaseDigits(entry, inputBase) ?? 0n, width);
    if (result !== null) return maskToWidth(result, width);
    if (tokens.length > 0) {
      const last = tokens[tokens.length - 1];
      if (last.type === 'rparen') {
        const evaluated = evaluateTokens(tokens, width, shiftMode, carry);
        if (evaluated.ok) return evaluated.value;
      }
      for (let index = tokens.length - 1; index >= 0; index -= 1) {
        const token = tokens[index];
        if (token.type === 'num') return maskToWidth(token.value, width);
      }
    }
    return 0n;
  }, [carry, entry, inputBase, result, shiftMode, tokens, width]);

  const expressionText = useMemo(() => {
    if (!entry && tokens.length === 0 && result !== null && lastTokens) {
      return expressionDisplay(lastTokens, inputBase, width) + ' =';
    }
    const parts = tokens.map(token => {
      if (token.type === 'num') return formatBase(token.value, inputBase, width);
      if (token.type === 'op') return OP_LABELS[token.op];
      return token.type === 'lparen' ? '(' : ')';
    });
    if (entry) {
      const value = parseBaseDigits(entry, inputBase);
      if (value !== null) parts.push(formatBase(value, inputBase, width));
    }
    if (parts.length === 0 && result !== null) return '= ' + formatBase(result, inputBase, width);
    return parts.join(' ');
  }, [entry, inputBase, lastTokens, result, tokens, width]);

  const applyCurrent = (nextValue: bigint) => {
    const next = maskToWidth(nextValue, width);
    if (entry) {
      setEntry(formatBase(next, inputBase, width, false));
      return;
    }
    if (tokens.length === 0) {
      setResult(next);
      setLastTokens(null);
      return;
    }
    const last = tokens[tokens.length - 1];
    if (last.type === 'num') {
      setTokens([...tokens.slice(0, -1), { type: 'num', value: next }]);
      return;
    }
    if (last.type === 'rparen') {
      const evaluated = evaluateTokens(tokens, width, shiftMode, carry);
      if (evaluated.ok) {
        setCarry(evaluated.carry ?? 0n);
        setLastTokens(tokens);
        setResult(next);
        setTokens([]);
      }
      return;
    }
    setEntry(formatBase(next, inputBase, width, false));
  };

  const appendDigit = (digit: string) => {
    if (!isValidDigit(inputBase, digit)) return;
    setError(null);
    if (!entry) {
      if (result !== null && tokens.length === 0) {
        setResult(null);
        setLastTokens(null);
      } else if (tokens.length > 0) {
        const last = tokens[tokens.length - 1];
        if (last.type === 'num' || last.type === 'rparen') return;
      }
    }
    const previous = entry ? parseBaseDigits(entry, inputBase) ?? 0n : 0n;
    const next = maskToWidth(previous * BigInt(inputBase) + BigInt(digitValue(digit)), width);
    setEntry(formatBase(next, inputBase, width, false));
  };

  const pressOperator = (operator: BinaryOp) => {
    setError(null);
    let nextTokens = [...tokens];
    if (entry) {
      nextTokens.push({ type: 'num', value: maskToWidth(parseBaseDigits(entry, inputBase) ?? 0n, width) });
      setEntry('');
    } else if (tokens.length === 0 && result !== null) {
      nextTokens.push({ type: 'num', value: maskToWidth(result, width) });
    }
    if (result !== null) setResult(null);
    setLastTokens(null);
    if (nextTokens.length === 0) nextTokens.push({ type: 'num', value: 0n });
    const last = nextTokens[nextTokens.length - 1];
    if (last.type === 'op') {
      nextTokens = [...nextTokens.slice(0, -1), { type: 'op', op: operator }];
      setTokens(nextTokens);
      return;
    }
    if (last.type === 'lparen') return;
    nextTokens.push({ type: 'op', op: operator });
    setTokens(nextTokens);
  };

  const pressParen = (paren: '(' | ')') => {
    setError(null);
    if (paren === '(') {
      if (result !== null && tokens.length === 0) {
        setResult(null);
        setLastTokens(null);
      }
      if (entry) return;
      const last = tokens[tokens.length - 1];
      if (last && (last.type === 'num' || last.type === 'rparen')) return;
      setTokens([...tokens, { type: 'lparen' }]);
      return;
    }
    let nextTokens = [...tokens];
    if (entry) {
      nextTokens.push({ type: 'num', value: maskToWidth(parseBaseDigits(entry, inputBase) ?? 0n, width) });
    }
    const last = nextTokens[nextTokens.length - 1];
    if (!last || last.type === 'op' || last.type === 'lparen') return;
    let depth = 0;
    for (const token of nextTokens) {
      if (token.type === 'lparen') depth += 1;
      if (token.type === 'rparen') depth -= 1;
    }
    if (depth <= 0) return;
    nextTokens.push({ type: 'rparen' });
    setTokens(nextTokens);
    setEntry('');
  };

  const evaluate = () => {
    let list = tokens;
    if (entry) {
      list = [...tokens, { type: 'num', value: maskToWidth(parseBaseDigits(entry, inputBase) ?? 0n, width) }];
    }
    if (list.length === 0) {
      if (result !== null) return;
      setError('请输入表达式');
      return;
    }
    const outcome = evaluateTokens(list, width, shiftMode, carry);
    if (!outcome.ok) {
      setError(outcome.message);
      setResult(null);
      return;
    }
    const rendered = expressionDisplay(list, inputBase, width);
    setError(null);
    setLastTokens(list);
    setTokens([]);
    setEntry('');
    setResult(outcome.value);
    setCarry(outcome.carry ?? 0n);
    const display = formatBase(outcome.value, inputBase, width);
    addHistory({
      workspace: 'programmer',
      inputLatex: rendered,
      inputPlain: rendered,
      label: '=',
      exactLatex: display,
      exactPlain: display,
      angleMode,
      kind: 'number',
      programmer: { expression: rendered, value: outcome.value.toString(), base: inputBase, width }
    });
  };

  const clearAll = () => {
    setTokens([]);
    setEntry('');
    setResult(null);
    setLastTokens(null);
    setError(null);
    setCarry(0n);
  };

  const pressBackspace = () => {
    setError(null);
    if (entry) {
      setEntry(entry.slice(0, -1));
      return;
    }
    if (tokens.length > 0) {
      setTokens(tokens.slice(0, -1));
      setLastTokens(null);
      return;
    }
    if (result !== null) {
      setResult(null);
      setLastTokens(null);
    }
  };

  const toggleSign = () => {
    setError(null);
    applyCurrent(-currentValue);
  };

  const pressNot = () => {
    setError(null);
    applyCurrent(~currentValue);
  };

  const toggleBit = (index: number) => {
    setError(null);
    applyCurrent(currentValue ^ (1n << BigInt(index)));
  };

  const selectBase = (nextBase: NumBase) => {
    if (nextBase === inputBase) return;
    if (entry) {
      const value = parseBaseDigits(entry, inputBase) ?? 0n;
      setEntry(formatBase(value, nextBase, width, false));
    }
    setInputBase(nextBase);
    setError(null);
  };

  const changeWidth = (nextWidth: BitWidth) => {
    if (nextWidth === width) return;
    const remask = (list: Token[]) => list.map(token => token.type === 'num' ? { ...token, value: maskToWidth(token.value, nextWidth) } : token);
    setWidth(nextWidth);
    setTokens(current => remask(current));
    setLastTokens(current => current ? remask(current) : null);
    setResult(current => current === null ? null : maskToWidth(current, nextWidth));
    if (entry) setEntry(formatBase(parseBaseDigits(entry, inputBase) ?? 0n, inputBase, nextWidth, false));
    setError(null);
    setCarry(0n);
  };

  const copyValue = async (item: (typeof NUM_BASES)[number]) => {
    const raw = formatBase(currentValue, item.value, width);
    const copied = await copyText(raw);
    showToast(copied ? '已复制 ' + item.label + ' 值' : '复制失败，请手动选择复制');
  };

  const memoryStore = () => {
    const value = maskToWidth(currentValue, width).toString();
    updateProgrammer({ memory: [{ id: newId('mem'), value }, ...memorySlots].slice(0, 20) });
  };

  const memoryAdd = (sign: 1 | -1) => {
    const value = maskToWidth(currentValue, width);
    if (memorySlots.length === 0) {
      const next = maskToWidth(sign === 1 ? value : -value, width);
      updateProgrammer({ memory: [{ id: newId('mem'), value: next.toString() }] });
      return;
    }
    const [top, ...rest] = memorySlots;
    const base = BigInt(top.value);
    const next = maskToWidth(sign === 1 ? base + value : base - value, width);
    updateProgrammer({ memory: [{ ...top, value: next.toString() }, ...rest] });
  };

  const memoryClear = () => {
    updateProgrammer({ memory: [] });
    setMemoryOpen(false);
  };

  const memoryRecall = () => {
    if (memorySlots.length === 0) return;
    setError(null);
    applyCurrent(BigInt(memorySlots[0].value));
  };

  const memoryRecallSlot = (slot: { id: string; value: string }) => {
    setError(null);
    applyCurrent(BigInt(slot.value));
    setMemoryOpen(false);
  };

  const memoryRemove = (id: string) => {
    updateProgrammer({ memory: memorySlots.filter(slot => slot.id !== id) });
  };

  const recallHistory = (item: (typeof history)[number]) => {
    setError(null);
    updateProgrammer({ inputBase: item.base, width: item.width, carry: 0 });
    setTokens([]);
    setEntry('');
    setLastTokens(null);
    setResult(maskToWidth(BigInt(item.value), item.width));
  };

  const clearHistory = () => clearHistoryWorkspace('programmer');

  const stepShift = (direction: 'left' | 'right') => {
    setError(null);
    const shifted = applyShift(currentValue, 1n, direction, width, shiftMode, carry);
    applyCurrent(shifted.value);
    updateProgrammer({ carry: shifted.carry ? 1 : 0 });
  };

  useEffect(() => {
    const state = location.state as { programmerRecall?: { value: string; base: NumBase; width: BitWidth; expression: string } } | null;
    const recall = state?.programmerRecall;
    if (!recall) return;
    setError(null);
    setTokens([]);
    setEntry('');
    setLastTokens(null);
    setResult(maskToWidth(BigInt(recall.value), recall.width));
    navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  useEffect(() => {
    const handleShortcut = (key: string): boolean => {
      if (/^[0-9a-fA-F]$/.test(key)) { appendDigit(key.toUpperCase()); return true; }
      if (key === '+' || key === '-' || key === '*' || key === '/' || key === '%' || key === '&' || key === '|' || key === '^') {
        pressOperator(key);
        return true;
      }
      if (key === '~' || key === '!') { pressNot(); return true; }
      if (key.toLowerCase() === 'n') { pressOperator('nand'); return true; }
      if (key.toLowerCase() === 'o') { pressOperator('nor'); return true; }
      if (key === '(' || key === ')') { pressParen(key); return true; }
      if (key === '<') { pressOperator('<<'); return true; }
      if (key === '>') { pressOperator('>>'); return true; }
      if (key === 'Enter' || key === '=') { evaluate(); return true; }
      if (key === 'Backspace') { pressBackspace(); return true; }
      if (key === 'Escape' || key === 'Delete') { clearAll(); return true; }
      return false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey) return;
      if (document.querySelector('.modal-layer')) return;
      const target = event.target as HTMLElement | null;
      let tag = '';
      if (target) {
        tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'MATH-FIELD' || target.isContentEditable) return;
      }
      if (event.ctrlKey || event.metaKey) {
        const shortcut = event.key.toLowerCase();
        if (shortcut === 'm') { memoryStore(); event.preventDefault(); return; }
        if (shortcut === 'p') { memoryAdd(1); event.preventDefault(); return; }
        if (shortcut === 'q') { memoryAdd(-1); event.preventDefault(); return; }
        if (shortcut === 'r') { memoryRecall(); event.preventDefault(); return; }
        if (shortcut === 'l') { memoryClear(); event.preventDefault(); return; }
        return;
      }
      if ((tag === 'BUTTON' || tag === 'A') && (event.key === 'Enter' || event.key === ' ')) return;
      if (handleShortcut(event.key)) event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const bitIndices = useMemo(() => Array.from({ length: width }, (_, index) => width - 1 - index), [width]);
  const memoryText = memorySlots.length === 0 ? '空' : groupDigits(formatBase(BigInt(memorySlots[0].value), inputBase, width), inputBase);
  const shiftModeLabel = SHIFT_MODES.find(mode => mode.value === shiftMode)?.label ?? '';

  const sidePanel = (
    <>
        <section className="card programmer-bits-card" aria-label="位视图">
          <div className="programmer-side__head">
            <h2>位视图</h2>
            <span className="badge badge--calc">{width} 位</span>
          </div>
          <p className="programmer-side__hint">点击任意一位直接翻转，高亮为 1；变更会同步到四种进制。</p>
          <div className="prog-bits" role="group" aria-label={width + ' 位二进制位视图'}>
            {bitIndices.map(index => {
              const bit = Number((currentValue >> BigInt(index)) & 1n);
              return (
                <button
                  key={index}
                  type="button"
                  className={'prog-bit' + (bit ? ' is-on' : '')}
                  aria-pressed={bit === 1}
                  aria-label={'翻转第 ' + index + ' 位'}
                  title={'第 ' + index + ' 位 · ' + bit}
                  onClick={() => toggleBit(index)}
                >
                  {bit}
                </button>
              );
            })}
          </div>
          <div className="prog-bits__legend">
            <span><i className="prog-bits__dot is-on" /> 1</span>
            <span><i className="prog-bits__dot" /> 0</span>
            <span>从左到右：高位 → 低位</span>
          </div>
        </section>

        <section className="card programmer-history-card" aria-label="计算历史">
          <div className="programmer-side__head">
            <h2>计算历史</h2>
            {history.length > 0 && <button type="button" className="text-button" onClick={clearHistory}>清空</button>}
          </div>
          {history.length === 0 ? (
            <p className="programmer-side__hint">按“=”完成的计算会记录在这里，点击可回填到当前显示。历史与记忆保存在本机。</p>
          ) : (
            <div className="prog-history">
              {history.map(item => {
                const raw = formatBase(BigInt(item.value), item.base, item.width);
                return (
                  <button type="button" key={item.id} className="prog-history-item" aria-label={'回填历史：' + item.expression + ' = ' + raw} onClick={() => recallHistory(item)}>
                    <span className="prog-history-item__expr">{item.expression} =</span>
                    <span className="prog-history-item__value">{groupDigits(raw, item.base)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="card programmer-help-card" aria-label="运算约定">
          <h2>运算约定</h2>
          <ul>
            <li>算术与位运算按当前字长取模；DEC 用补码显示负数，HEX / OCT / BIN 显示位模式；除法与取模按有符号整数向零截断，其余按无符号位模式计算。</li>
            <li>AND / OR / XOR / NOT / NAND / NOR 全部可用；NAND 与 AND 同优先级，NOR 与 OR 同优先级。键盘 <code>N</code> / <code>O</code> 分别是 NAND / NOR。</li>
            <li>移位模式：算术（左补 0、右保符号位）、逻辑（两侧补 0）、旋转（移出的位回绕）、带进位旋转（进位位参与循环）。运算符 <code>&lt;&lt;</code> / <code>&gt;&gt;</code> 后接移位数；旋转次数按字长取模，带进位旋转按字长 + 1 取模。</li>
            <li>“逐位”按钮立即把当前值移动 1 位并更新进位（等同 Windows 的单步移位）；带进位旋转的进位位可点击切换，清除或切换字长会归零。</li>
            <li>优先级：NOT（立即）→ × ÷ MOD → + − → &lt;&lt; &gt;&gt; → AND / NAND → XOR → OR / NOR；可用括号改变顺序。</li>
            <li>记忆：MS 把当前值存入记忆列表（可存多条），M+ / M− 修改最新一条，MR 读回最新一条，MC 清空全部；点击记忆栏可展开列表并单独读取或删除。快捷键 Ctrl+M / Ctrl+P / Ctrl+Q / Ctrl+R / Ctrl+L。</li>
            <li>示例：<code>FF AND 0F</code> = 0F；<code>80 &gt;&gt; 7</code> 算术得 FF、逻辑得 01；旋转左移 <code>81</code> 1 位得 03；带进位时 <code>80</code> 左移 1 位得 00 且进位变为 1。</li>
          </ul>
          <p className="programmer-help-card__note">64 位整数使用 BigInt 精确计算，不经过 JavaScript Number 的 53 位精度。</p>
        </section>
    </>
  );
  return (
    <div
      className="page page--programmer"
      onMouseDown={event => {
        // Keep keyboard focus off keypad/bit buttons after a mouse click so
        // Enter keeps meaning "=", while tabbing to a button still works.
        if ((event.target as HTMLElement).closest('button')) event.preventDefault();
      }}
    >
      <header className="page-header">
        <div>
          <p className="eyebrow">PROGRAMMER · 进制与位运算</p>
          <h1>程序员</h1>
          <p className="page-subtitle">HEX、DEC、OCT、BIN 同步显示；切换字长与移位模式，NAND/NOR 和记忆功能都放在手边。</p>
        </div>
        <div className="page-header__status">
          <span className="status-chip"><span className="status-chip__dot" /> {widthLabel} · {width} 位</span>
          <span className="badge badge--quiet">BigInt 精确计算</span>
        </div>
      </header>

      <div className="programmer-layout">
        <section className="card programmer-card" aria-label="程序员计算器">
          <div className="prog-topline">
            <span className="status-chip">按 <strong style={{ fontWeight: 650 }}>{NUM_BASES.find(item => item.value === inputBase)?.label}</strong> 输入</span>
            <div className="segmented prog-words" role="group" aria-label="字长">
              {BIT_WIDTHS.map(item => (
                <button
                  key={item.value}
                  type="button"
                  className={'segmented__item ' + (width === item.value ? 'is-active' : '')}
                  aria-pressed={width === item.value}
                  aria-label={'字长 ' + item.label + '（' + item.value + ' 位）'}
                  title={item.value + ' 位'}
                  onClick={() => changeWidth(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button type="button" className="prog-tools-button" aria-label="打开程序员工具" title="位视图、历史与运算约定" onClick={() => setToolsOpen(true)}>
              <Wrench size={14} /> 工具
            </button>
          </div>

          <div className={'prog-expression' + (expressionText ? '' : ' is-empty')} aria-live="polite">
            {expressionText || '输入表达式，或点击按键'}
          </div>

          <div className="prog-bases">
            {NUM_BASES.map(item => {
              const raw = formatBase(currentValue, item.value, width);
              const active = inputBase === item.value;
              return (
                <div className={'prog-base' + (active ? ' prog-base--active' : '')} key={item.value}>
                  <button
                    type="button"
                    className="prog-base__main"
                    aria-pressed={active}
                    aria-label={'以 ' + item.label + ' 为输入进制，当前值 ' + raw}
                    onClick={() => selectBase(item.value)}
                  >
                    <span className="prog-base__label">{item.label}</span>
                    <span className="prog-base__value">{groupDigits(raw, item.value)}</span>
                  </button>
                  <button
                    type="button"
                    className="prog-base__copy"
                    aria-label={'复制 ' + item.label + ' 值'}
                    title={'复制 ' + item.label}
                    onClick={() => void copyValue(item)}
                  >
                    <Copy size={14} />
                  </button>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <div><strong>{error}</strong></div>
            </div>
          )}

          <div className="prog-memory-row" role="group" aria-label="记忆">
            <span className="prog-ops-label">记忆</span>
            <button type="button" className="prog-tool" aria-label="清除记忆" title="清除全部记忆 (Ctrl+L)" disabled={memorySlots.length === 0} onClick={memoryClear}>MC</button>
            <button type="button" className="prog-tool" aria-label="读取记忆" title="读取最新记忆 (Ctrl+R)" disabled={memorySlots.length === 0} onClick={memoryRecall}>MR</button>
            <button type="button" className="prog-tool" aria-label="加到记忆" title="加到最新记忆 (Ctrl+P)" onClick={() => memoryAdd(1)}>M+</button>
            <button type="button" className="prog-tool" aria-label="从记忆减去" title="从最新记忆减去 (Ctrl+Q)" onClick={() => memoryAdd(-1)}>M−</button>
            <button type="button" className="prog-tool" aria-label="存入记忆" title="存入记忆 (Ctrl+M)" onClick={memoryStore}>MS</button>
            <button type="button" className="prog-memory__value" aria-haspopup="dialog" aria-expanded={memoryOpen} aria-label={'打开记忆列表，共 ' + memorySlots.length + ' 条'} title="打开记忆列表" onClick={() => setMemoryOpen(open => !open)}>{memoryText}</button>
          </div>
          {memoryOpen && (
            <div className="prog-memory-list" role="dialog" aria-label="记忆列表">
              <div className="prog-memory-list__head">
                <strong>记忆列表（{memorySlots.length}）</strong>
                <button type="button" className="text-button" onClick={memoryClear} disabled={memorySlots.length === 0}>全部清除</button>
              </div>
              {memorySlots.length === 0 ? (
                <p className="prog-memory-list__empty">还没有记忆值。按 MS 保存当前值。</p>
              ) : memorySlots.map(slot => {
                const raw = formatBase(BigInt(slot.value), inputBase, width);
                return (
                  <div className="prog-memory-item" key={slot.id}>
                    <button type="button" className="prog-memory-item__value" aria-label={'读取记忆值 ' + raw} onClick={() => memoryRecallSlot(slot)}>{groupDigits(raw, inputBase)}</button>
                    <button type="button" className="prog-memory-item__remove" aria-label="删除记忆值" title="删除这条记忆" onClick={() => memoryRemove(slot.id)}><Trash2 size={13} /></button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="prog-bitops-strip" role="group" aria-label="位运算">
            <span className="prog-ops-label">位运算</span>
            <button type="button" className="prog-op-key" aria-label="按位与" title="按位与 (AND)" onClick={() => pressOperator('&')}>AND</button>
            <button type="button" className="prog-op-key" aria-label="按位或" title="按位或 (OR)" onClick={() => pressOperator('|')}>OR</button>
            <button type="button" className="prog-op-key" aria-label="按位异或" title="按位异或 (XOR)" onClick={() => pressOperator('^')}>XOR</button>
            <button type="button" className="prog-op-key" aria-label="按位取反" title="按位取反 (NOT)" onClick={pressNot}>NOT</button>
            <button type="button" className="prog-op-key" aria-label="按位与非" title="按位与非 (NAND)" onClick={() => pressOperator('nand')}>NAND</button>
            <button type="button" className="prog-op-key" aria-label="按位或非" title="按位或非 (NOR)" onClick={() => pressOperator('nor')}>NOR</button>
          </div>

          <div className="prog-shift-row" role="group" aria-label="移位">
            <span className="prog-ops-label">移位</span>
            <select
              className="select prog-select"
              aria-label="移位模式"
              value={shiftMode}
              onChange={event => { setShiftMode(event.target.value as ShiftMode); event.currentTarget.blur(); }}
              title="选择算术、逻辑、旋转或带进位旋转"
            >
              {SHIFT_MODES.map(mode => <option key={mode.value} value={mode.value}>{mode.label}</option>)}
            </select>
            <button type="button" className="prog-op-key" aria-label="左移" title={'左移 (<<) · ' + shiftModeLabel} onClick={() => pressOperator('<<')}>{'<<'}</button>
            <button type="button" className="prog-op-key" aria-label="右移" title={'右移 (>>) · ' + shiftModeLabel} onClick={() => pressOperator('>>')}>{'>>'}</button>
            {shiftMode === 'rotateCarry' && (
              <button
                type="button"
                className={'prog-carry-chip' + (carry === 1n ? ' is-on' : '')}
                aria-label={'进位位，当前 ' + Number(carry) + '，点击切换'}
                aria-pressed={carry === 1n}
                title="带进位旋转的进位位；点击切换"
                onClick={() => setCarry(carry ? 0n : 1n)}
              >进位 {Number(carry)}</button>
            )}
          </div>

          <div className="prog-step-row" role="group" aria-label="逐位移位">
            <span className="prog-ops-label">逐位</span>
            <button type="button" className="prog-op-key" aria-label="左移一位" title="立即把当前值左移 1 位（按移位模式）" onClick={() => stepShift('left')}>左移 1 位</button>
            <button type="button" className="prog-op-key" aria-label="右移一位" title="立即把当前值右移 1 位（按移位模式）" onClick={() => stepShift('right')}>右移 1 位</button>
            <span className="prog-step-hint">立即作用于当前值</span>
          </div>

          <div className="prog-keypad-wrap">
            <div className="prog-hex-col" role="group" aria-label="十六进制数字 A–F">
              {['A', 'B', 'C', 'D', 'E', 'F'].map(digit => (
                <button
                  key={digit}
                  type="button"
                  className="key prog-key prog-hex-key"
                  disabled={!isValidDigit(inputBase, digit)}
                  aria-label={'十六进制数字 ' + digit}
                  onClick={() => appendDigit(digit)}
                >
                  {digit}
                </button>
              ))}
            </div>
            <div className="prog-keys" role="group" aria-label="程序员键盘">
              <button type="button" className="key key--action key--clear prog-key" aria-label="全部清除" title="全部清除" onClick={clearAll}>C</button>
              <button type="button" className="key key--action prog-key" aria-label="退格" title="退格" onClick={pressBackspace}>⌫</button>
              <button type="button" className="key key--action prog-key" aria-label="左括号" onClick={() => pressParen('(')}>(</button>
              <button type="button" className="key key--action prog-key" aria-label="右括号" onClick={() => pressParen(')')}>)</button>
              {digitRow.map(digit => (
                <button key={digit} type="button" className="key prog-key" disabled={!isValidDigit(inputBase, digit)} onClick={() => appendDigit(digit)}>{digit}</button>
              ))}
              <button type="button" className="key key--operator prog-key" aria-label="除" onClick={() => pressOperator('/')}>÷</button>
              {['4', '5', '6'].map(digit => (
                <button key={digit} type="button" className="key prog-key" disabled={!isValidDigit(inputBase, digit)} onClick={() => appendDigit(digit)}>{digit}</button>
              ))}
              <button type="button" className="key key--operator prog-key" aria-label="乘" onClick={() => pressOperator('*')}>×</button>
              {['1', '2', '3'].map(digit => (
                <button key={digit} type="button" className="key prog-key" disabled={!isValidDigit(inputBase, digit)} onClick={() => appendDigit(digit)}>{digit}</button>
              ))}
              <button type="button" className="key key--operator prog-key" aria-label="减" onClick={() => pressOperator('-')}>−</button>
              <button type="button" className="key key--action prog-key" aria-label="正负号" title="正负号" onClick={toggleSign}>±</button>
              <button type="button" className="key prog-key" disabled={!isValidDigit(inputBase, '0')} onClick={() => appendDigit('0')}>0</button>
              <button type="button" className="key key--operator prog-key" aria-label="取模" title="取模 (MOD)" onClick={() => pressOperator('%')}>MOD</button>
              <button type="button" className="key key--operator prog-key" aria-label="加" onClick={() => pressOperator('+')}>+</button>
              <button type="button" className="key key--equals prog-key prog-key--equals-wide" aria-label="等于" onClick={evaluate}>=</button>
            </div>
          </div>

          <p className="programmer-footnote">键盘：0–9、A–F、+ − * / % &amp; | ^ ~、<code>N</code> NAND、<code>O</code> NOR、括号、<code>&lt; &gt;</code>（左/右移）、Enter、Backspace、Esc；记忆：Ctrl+M / P / Q / R / L。</p>
        </section>

        <aside className="programmer-side">{sidePanel}</aside>
      </div>
      <Modal open={toolsOpen} onClose={() => setToolsOpen(false)} title="程序员工具" variant="drawer" size="md" bodyClassName="prog-tools-body">
        {sidePanel}
      </Modal>
    </div>
  );
}
