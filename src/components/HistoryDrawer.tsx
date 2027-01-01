import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { MathFormula } from './MathFormula';
import { ResultDisplay } from './ResultDisplay';
import { useAppStore } from '../store/appStore';
import { HISTORY_WORKSPACES, type HistoryEntry } from '../core/math/types';
import { historyEntryToResult, formatTimestamp, HISTORY_SOURCE_LABEL, plainInputForHistoryEntry } from '../core/domain/formats';
import { formatBase } from '../core/domain/programmer';
import { copyText } from '../lib/platform';
import { useToastStore } from '../store/toastStore';
import { isEnglish } from '../i18n/language';

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
}

const SOURCE_LABEL = HISTORY_SOURCE_LABEL;
const SOURCE_FILTERS = HISTORY_WORKSPACES.map(id => ({ id, label: SOURCE_LABEL[id] }));
const BASE_LABEL: Record<number, string> = { 2: 'BIN', 8: 'OCT', 10: 'DEC', 16: 'HEX' };

export function HistoryDrawer({ open, onClose }: HistoryDrawerProps) {
  const history = useAppStore(state => state.history);
  const removeHistory = useAppStore(state => state.removeHistory);
  const clearHistory = useAppStore(state => state.clearHistory);
  const setCalcLatex = useAppStore(state => state.setCalcLatex);
  const setSolveLatex = useAppStore(state => state.setSolveLatex);
  const setSolveResult = useAppStore(state => state.setSolveResult);
  const addGraphExpression = useAppStore(state => state.addGraphExpression);
  const updateProgrammer = useAppStore(state => state.updateProgrammer);
  const showToast = useToastStore(state => state.showToast);
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | HistoryEntry['workspace']>('all');
  const [confirmingClear, setConfirmingClear] = useState(false);
  const entries = useMemo(() => history.filter(entry => filter === 'all' || entry.workspace === filter), [history, filter]);

  const loadEntry = (entry: HistoryEntry) => {
    if (entry.workspace === 'programmer' && entry.programmer) {
      updateProgrammer({ inputBase: entry.programmer.base, width: entry.programmer.width, carry: 0 });
      navigate('/programmer', { state: { programmerRecall: entry.programmer } });
      showToast('已回填到程序员');
    } else if (entry.workspace === 'ai' && entry.ai) {
      navigate('/cloud-ai', { state: { aiRecall: { question: entry.ai.question, image: entry.ai.image } } });
      showToast(entry.ai.question ? '已回填云端 AI 题目' : (entry.ai.image ? '历史不保存图片，请重新上传题目图片' : '已打开云端 AI'));
    } else if (entry.workspace === 'solve') {
      setSolveLatex(entry.inputLatex);
      setSolveResult(historyEntryToResult(entry));
      navigate('/solve');
      showToast('已回填到求解');
    } else if (entry.workspace === 'calc') {
      setCalcLatex(entry.inputLatex);
      navigate('/calc');
      showToast('已回填到计算');
    }
    onClose();
  };

  const plotEntry = (entry: HistoryEntry) => {
    addGraphExpression(entry.inputLatex);
    navigate('/graph');
    onClose();
  };

  const copyEntry = async (entry: HistoryEntry) => {
    let text = '';
    if (entry.workspace === 'programmer' && entry.programmer) {
      text = entry.programmer.expression + ' = ' + formatBase(BigInt(entry.programmer.value), entry.programmer.base, entry.programmer.width);
    } else if (entry.workspace === 'ai' && entry.ai) {
      text = [entry.ai.title, entry.ai.question, entry.ai.answer].filter(Boolean).join('\n');
    }
    if (!text) return;
    const copied = await copyText(text);
    showToast(copied ? '已复制' : '复制失败，请手动选择复制');
  };

  const isCustom = (entry: HistoryEntry) => entry.workspace === 'programmer' || entry.workspace === 'ai';

  return (
    <Modal open={open} onClose={onClose} title="历史记录" variant="drawer" size="md" bodyClassName="history-drawer__body" headerExtra={<span className="modal-count">{isEnglish() ? entries.length + (entries.length === 1 ? ' entry' : ' entries') : entries.length + ' 条'}</span>}>
      <div className="history-toolbar">
        <div className="chip-row" role="tablist" aria-label="按来源筛选">
          <button type="button" role="tab" aria-selected={filter === 'all'} className={'chip ' + (filter === 'all' ? 'chip--active' : '')} onClick={() => setFilter('all')}>全部</button>
          {SOURCE_FILTERS.map(({ id, label }) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} className={'chip ' + (filter === id ? 'chip--active' : '')} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
        {history.length > 0 && (
          confirmingClear ? (
            <div className="history-confirm">
              <span>确定清空？</span>
              <button type="button" className="text-button text-button--danger" onClick={() => { clearHistory(); setConfirmingClear(false); showToast('历史记录已清空'); }}>清空</button>
              <button type="button" className="text-button" onClick={() => setConfirmingClear(false)}>取消</button>
            </div>
          ) : (
            <button type="button" className="text-button text-button--danger" onClick={() => setConfirmingClear(true)}>
              <Trash2 size={14} /> 清空
            </button>
          )
        )}
      </div>

      {entries.length === 0 ? (
        <div className="empty-state empty-state--history">
          <svg viewBox="0 0 220 140" className="empty-illustration" aria-hidden="true">
            <path d="M22 116 C56 110 78 88 94 62 C110 36 130 28 156 42 C176 53 188 76 196 116" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M22 116 H196" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
            <path d="M56 116 V24" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
            <circle cx="132" cy="50" r="4" fill="currentColor" />
            <path d="M132 50 L160 27" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" opacity="0.7" />
          </svg>
          <p className="empty-state__title">{history.length === 0 ? '第一道算式还没开始' : '这个分类里还没有记录'}</p>
          <p className="empty-state__hint">完成计算、程序员、求解或云端 AI 回答后，结果会留在这里，可回填；程序员与云端 AI 记录可复制。</p>
        </div>
      ) : (
        <div className="history-list">
          {entries.map(entry => {
            const result = historyEntryToResult(entry);
            const inputPlain = plainInputForHistoryEntry(entry);
            return (
              <article className="history-item" key={entry.id}>
                <header className="history-item__header">
                  <div className="history-item__meta">
                    <span className={'badge ' + (entry.workspace === 'programmer' ? 'badge--violet' : entry.workspace === 'ai' ? 'badge--teal' : 'badge--' + entry.workspace)}>{SOURCE_LABEL[entry.workspace] ?? '计算'}</span>
                    <time dateTime={new Date(entry.createdAt).toISOString()}>{formatTimestamp(entry.createdAt)}</time>
                    {!isCustom(entry) && <span className="badge badge--quiet">{entry.angleMode}</span>}
                  </div>
                  <button type="button" className="icon-button icon-button--small icon-button--danger" aria-label="删除这条历史" onClick={() => { removeHistory(entry.id); showToast('已删除这条历史'); }}>
                    <Trash2 size={15} />
                  </button>
                </header>
                {entry.workspace === 'programmer' && entry.programmer ? (
                  <div className="history-custom">
                    <div className="history-item__input history-custom__expression"><code>{entry.programmer.expression}</code></div>
                    <div className="history-custom__result">
                      <span className="history-custom__meta">{BASE_LABEL[entry.programmer.base]} · {entry.programmer.width} 位</span>
                      <strong>{formatBase(BigInt(entry.programmer.value), entry.programmer.base, entry.programmer.width)}</strong>
                    </div>
                    <div className="history-custom__actions">
                      <button type="button" className="tool-button tool-button--primary tool-button--mini" onClick={() => loadEntry(entry)}>回填</button>
                      <button type="button" className="tool-button tool-button--mini" onClick={() => void copyEntry(entry)}>复制</button>
                    </div>
                  </div>
                ) : entry.workspace === 'ai' && entry.ai ? (
                  <div className="history-custom">
                    {entry.ai.title && <strong className="history-custom__title">{entry.ai.title}</strong>}
                    <p className="history-custom__question">{entry.ai.question || (entry.ai.image ? '题目图片（历史未保存图片）' : '（无题目文字）')}</p>
                    {entry.ai.approach && <p className="history-custom__approach">{entry.ai.approach}</p>}
                    <div className="history-custom__result"><strong>{entry.ai.answer}</strong></div>
                    <span className="history-custom__meta">{entry.ai.provider} · {entry.ai.model}{entry.ai.image ? ' · 含题目图片' : ''}</span>
                    <div className="history-custom__actions">
                      <button type="button" className="tool-button tool-button--primary tool-button--mini" onClick={() => loadEntry(entry)}>回填题目</button>
                      <button type="button" className="tool-button tool-button--mini" onClick={() => void copyEntry(entry)}>复制回答</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="history-item__input">
                      <MathFormula latex={entry.inputLatex} ariaLabel={inputPlain} />
                    </div>
                    <ResultDisplay
                      result={result}
                      inputLatex={entry.inputLatex}
                      inputPlain={inputPlain}
                      source={'LeCalc ' + (SOURCE_LABEL[entry.workspace] ?? '计算')}
                      useLabel="回填"
                      onUse={() => loadEntry(entry)}
                      onGraph={() => plotEntry(entry)}
                      className="history-item__result"
                    />
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
