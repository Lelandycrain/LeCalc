import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  BookOpen, ChevronDown, ChevronUp, Copy, Download, FileCode2, LoaderCircle, PenLine, Plus,
  Redo2, Share2, Sigma, Trash2, Type, Undo2, LineChart
} from 'lucide-react';
import { MathField } from '../input/MathField';
import { MathInputTools } from '../input/MathInputTools';
import { MathKeypad } from '../input/MathKeypad';
import { getActiveMathEditor } from '../input/mathEditorBus';
import { ResultDisplay } from '../components/ResultDisplay';
import { NoteGraph } from '../notes/NoteGraph';
import { InkPad } from '../notes/InkPad';
import { extractAssignment, substituteVariables } from '../core/notes/variables';
import { calculate, solve } from '../math/client';
import { userFunctionsSignature } from '../core/math/userFunctions';
import { notesLatex, notesMarkdown } from '../core/domain/formats';
import { copyText, downloadBlob, shareFile } from '../lib/platform';
import { useAppStore, newId, type NoteBlock, type NotePage } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { getLanguage } from '../i18n/language';
import { formatTimestamp } from '../core/domain/formats';

function clonePage(page: NotePage): NotePage {
  return JSON.parse(JSON.stringify(page)) as NotePage;
}

function safeFileName(title: string): string {
  return (title.trim() || '数学笔记').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
}

const RELATION_RE = /[=<>]|\\le\b|\\ge\b|\\ne\b/;

export function NotesPage() {
  const pages = useAppStore(state => state.notePages);
  const activePageId = useAppStore(state => state.activePageId);
  const settings = useAppStore(state => state.settings);
  const functions = useAppStore(state => state.functions);
  const createNotePage = useAppStore(state => state.createNotePage);
  const deleteNotePage = useAppStore(state => state.deleteNotePage);
  const renameNotePage = useAppStore(state => state.renameNotePage);
  const setActivePage = useAppStore(state => state.setActivePage);
  const addNoteBlock = useAppStore(state => state.addNoteBlock);
  const updateNoteBlock = useAppStore(state => state.updateNoteBlock);
  const removeNoteBlock = useAppStore(state => state.removeNoteBlock);
  const moveNoteBlock = useAppStore(state => state.moveNoteBlock);
  const replaceNotePage = useAppStore(state => state.replaceNotePage);
  const showToast = useToastStore(state => state.showToast);

  const page = pages.find(item => item.id === activePageId) ?? pages[0];
  const pageRef = useRef(page);
  pageRef.current = page;

  const [undoStack, setUndoStack] = useState<NotePage[]>([]);
  const [redoStack, setRedoStack] = useState<NotePage[]>([]);
  const [graphVars, setGraphVars] = useState<Record<string, Record<string, string>>>({});
  const [deletingPageId, setDeletingPageId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [keypadSecond, setKeypadSecond] = useState(false);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const activeBlockIdRef = useRef<string | null>(null);

  useEffect(() => {
    setUndoStack([]);
    setRedoStack([]);
    setGraphVars({});
    setDeletingPageId(null);
    setKeypadOpen(false);
    setKeypadSecond(false);
    setActiveBlockId(null);
    activeBlockIdRef.current = null;
  }, [activePageId]);

  useEffect(() => {
    if (!exportOpen) return;
    const close = (event: PointerEvent) => {
      if (!exportRef.current?.contains(event.target as Node)) setExportOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [exportOpen]);

  const pushUndo = () => {
    setUndoStack(stack => [...stack.slice(-24), clonePage(pageRef.current)]);
    setRedoStack([]);
  };

  const undo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack(undoStack.slice(0, -1));
    setRedoStack([...redoStack, clonePage(pageRef.current)]);
    replaceNotePage(previous);
    showToast('已撤销');
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(redoStack.slice(0, -1));
    setUndoStack([...undoStack, clonePage(pageRef.current)]);
    replaceNotePage(next);
    showToast('已重做');
  };

  const mathSignature = useMemo(() => JSON.stringify({
    id: page.id,
    angleMode: settings.angleMode,
    digits: settings.digits,
    complex: settings.solverComplex,
    functions: userFunctionsSignature(functions),
    blocks: page.blocks.map(block => ({
      id: block.id,
      type: block.type,
      latex: block.latex ?? '',
      graphExpressions: block.graphExpressions ?? []
    }))
  }), [page.id, page.blocks, settings.angleMode, settings.digits, settings.solverComplex, functions]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const state = useAppStore.getState();
      const currentPage = state.notePages.find(item => item.id === page.id);
      if (!currentPage) return;
      const variables = new Map<string, string>();
      const nextGraphVars: Record<string, Record<string, string>> = {};
      let graphVarsChanged = false;
      for (const block of currentPage.blocks) {
        if (cancelled) return;
        if (block.type === 'math') {
          if (!block.latex || !block.latex.trim()) {
            if (block.result || block.computeError) updateNoteBlock(page.id, block.id, { result: null, computeError: null });
            continue;
          }
          const assignment = extractAssignment(block.latex);
          if (assignment) {
            const rhs = substituteVariables(assignment.rhs, variables);
            try {
              const outcome = await calculate(rhs, settings.angleMode, settings.digits, state.functions);
              if (cancelled) return;
              if (outcome.ok) {
                variables.set(assignment.name, outcome.exactLatex);
                updateNoteBlock(page.id, block.id, {
                  result: { ...outcome, inputLatex: block.latex, inputPlain: outcome.inputPlain ?? rhs },
                  computeError: null
                });
              } else {
                updateNoteBlock(page.id, block.id, { result: null, computeError: outcome.message });
              }
            } catch {
              if (cancelled) return;
              updateNoteBlock(page.id, block.id, { result: null, computeError: '这个赋值暂时无法计算。' });
            }
            continue;
          }
          const substituted = substituteVariables(block.latex, variables);
          try {
            const outcome = RELATION_RE.test(substituted)
              ? await solve(substituted, settings.angleMode, { complex: settings.solverComplex }, settings.digits, state.functions)
              : await calculate(substituted, settings.angleMode, settings.digits, state.functions);
            if (cancelled) return;
            if (outcome.ok) {
              updateNoteBlock(page.id, block.id, {
                result: { ...outcome, inputLatex: block.latex, inputPlain: outcome.inputPlain ?? substituted },
                computeError: null
              });
            } else {
              updateNoteBlock(page.id, block.id, { result: null, computeError: outcome.message });
            }
          } catch {
            if (cancelled) return;
            updateNoteBlock(page.id, block.id, { result: null, computeError: '这一行暂时无法计算。' });
          }
        } else if (block.type === 'graph') {
          nextGraphVars[block.id] = Object.fromEntries(variables);
          graphVarsChanged = true;
        }
      }
      if (!cancelled && graphVarsChanged) setGraphVars(nextGraphVars);
    };
    const timer = window.setTimeout(run, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mathSignature, page.id]);

  const focusNewBlock = (blockId: string) => {
    window.setTimeout(() => {
      const root = sheetRef.current?.querySelector('[data-block-id="' + blockId + '"]');
      const field = root?.querySelector('textarea, math-field') as HTMLElement | null;
      field?.focus();
    }, 80);
  };

  const markActiveBlock = (blockId: string) => {
    activeBlockIdRef.current = blockId;
    setActiveBlockId(blockId);
  };

  const toggleKeypad = () => {
    if (keypadOpen) {
      setKeypadOpen(false);
      return;
    }
    const editor = getActiveMathEditor();
    if (!editor) {
      showToast('先在笔记里插入一个数学块，再调出键盘');
      return;
    }
    editor.focus();
    window.setTimeout(() => { if (getActiveMathEditor() === editor) editor.focus(); }, 0);
    setKeypadOpen(true);
    setKeypadSecond(false);
    window.setTimeout(() => {
      const blockId = activeBlockIdRef.current;
      if (!blockId) return;
      const block = Array.from(sheetRef.current?.querySelectorAll<HTMLElement>('.note-block') ?? []).find(element => element.dataset.blockId === blockId);
      block?.scrollIntoView({ block: 'start' });
    }, 100);
  };

  useEffect(() => {
    if (!keypadOpen || !activeBlockId) return;
    const stillExists = page.blocks.some(block => block.id === activeBlockId && (block.type === 'math' || block.type === 'graph'));
    if (!stillExists) {
      activeBlockIdRef.current = null;
      setActiveBlockId(null);
      setKeypadOpen(false);
      setKeypadSecond(false);
    }
  }, [keypadOpen, activeBlockId, page.blocks]);

  const addBlock = (type: NoteBlock['type']) => {
    pushUndo();
    const id = addNoteBlock(page.id, type);
    focusNewBlock(id);
  };

  const removeBlock = (blockId: string) => {
    pushUndo();
    removeNoteBlock(page.id, blockId);
  };

  const moveBlock = (blockId: string, direction: -1 | 1) => {
    pushUndo();
    moveNoteBlock(page.id, blockId, direction);
  };

  const createPage = () => {
    createNotePage();
    showToast('已新建页面');
  };

  const requestDeletePage = (id: string) => {
    if (deletingPageId !== id) {
      setDeletingPageId(id);
      return;
    }
    deleteNotePage(id);
    setDeletingPageId(null);
    showToast('页面已删除');
  };

  const setMath = (block: NoteBlock, latex: string) => {
    updateNoteBlock(page.id, block.id, { latex, result: null, computeError: null });
  };

  const setGraphExpression = (block: NoteBlock, latex: string) => {
    updateNoteBlock(page.id, block.id, { graphExpressions: [latex] });
  };

  const copyMarkdown = async () => {
    const ok = await copyText(notesMarkdown(page, settings.markdownDelimiter));
    showToast(ok ? '已复制 Markdown（图形/墨迹用导出包获取图像）' : '复制没有成功，请检查剪贴板权限');
  };

  const collectAssets = async (): Promise<Array<{ name: string; blob: Blob }>> => {
    const assets: Array<{ name: string; blob: Blob }> = [];
    const canvases = document.querySelectorAll<HTMLCanvasElement>('canvas[data-note-canvas="' + page.id + '"]');
    for (const canvas of canvases) {
      const blockId = canvas.dataset.blockId;
      const type = canvas.dataset.blockType;
      if (!blockId || !type) continue;
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      if (blob) assets.push({ name: 'assets/' + type + '-' + blockId + '.png', blob });
    }
    return assets;
  };

  const buildNotesZip = async (kind: 'md' | 'tex') => {
    const zip = new JSZip();
    const text = kind === 'md' ? notesMarkdown(page, settings.markdownDelimiter) : notesLatex(page);
    zip.file(safeFileName(page.title) + (kind === 'md' ? '.md' : '.tex'), text);
    const assets = await collectAssets();
    for (const asset of assets) zip.file(asset.name, asset.blob);
    return zip.generateAsync({ type: 'blob' });
  };

  const exportZip = async (kind: 'md' | 'tex') => {
    setExportOpen(false);
    try {
      const blob = await buildNotesZip(kind);
      downloadBlob(safeFileName(page.title) + '-' + kind + '.zip', blob);
      showToast('已导出 ' + (kind === 'md' ? 'Markdown' : 'LaTeX') + ' 文档包');
    } catch {
      showToast('导出没有完成');
    }
  };

  const shareZip = async () => {
    setExportOpen(false);
    try {
      const blob = await buildNotesZip('md');
      const result = await shareFile(safeFileName(page.title) + '-md.zip', blob, page.title);
      if (result === 'downloaded') showToast('此设备不能唤起文件分享，已保存到下载');
      else if (result === 'failed') showToast('分享没有完成');
    } catch {
      showToast('分享没有完成');
    }
  };

  const formatOptions = settings.markdownDelimiter === 'dollar' ? '$ / $$' : '\\( \\) / \\[ \\]';
  const isEmpty = page.blocks.length === 0;

  const keypadPanel = (
    <section className="note-keypad" aria-label="数学键盘">
      <div className="note-keypad__head">
        <p className="note-keypad__label">数学键盘 · 跟随当前数学块或图形表达式</p>
        <button type="button" className="tool-button" onClick={() => setKeypadOpen(false)}>收起键盘</button>
      </div>
      <MathKeypad
        submitKind="equals"
        showScience
        showRelations
        second={keypadSecond}
        onToggleSecond={() => setKeypadSecond(value => !value)}
      />
    </section>
  );

  return (
    <div className="page page--notes">
      <header className="page-header">
        <div>
          <p className="eyebrow">MATH NOTES · 会计算的纸张</p>
          <h1>笔记</h1>
          <p className="page-subtitle">写下来就开始计算；变量、图形和手写都留在同一页上。</p>
        </div>
        <div className="page-header__status">
          <span className="status-pill"><span className="status-pill__dot" /> 自动保存</span>
          <span className="status-pill">{pages.length} 页</span>
        </div>
      </header>

      <div className="notes-layout">
        <aside className="notes-side card" aria-label="笔记页面">
          <div className="section-heading">
            <div><p className="eyebrow">PAGES</p><h2>页面</h2></div>
            <button type="button" className="icon-button icon-button--small icon-button--accent" aria-label="新建笔记页面" title="新建页面" onClick={createPage}><Plus size={18} /></button>
          </div>
          <div className="notes-page-list">
            {pages.map(item => (
              <div key={item.id} className={'notes-page-item ' + (item.id === page.id ? 'is-active' : '')}>
                <button type="button" className="notes-page-item__main" onClick={() => setActivePage(item.id)}>
                  <span className="notes-page-item__icon"><BookOpen size={16} /></span>
                  <span className="notes-page-item__text">
                    <strong>{item.title || (getLanguage() === 'en' ? 'Untitled note' : '未命名笔记')}</strong>
                    <small>{item.blocks.length} 个块 · {formatTimestamp(item.updatedAt).split(' ').slice(-1)[0]}</small>
                  </span>
                </button>
                <button type="button" className={'icon-button icon-button--small icon-button--danger notes-page-item__delete ' + (deletingPageId === item.id ? 'is-confirming' : '')} aria-label={deletingPageId === item.id ? '确认删除页面' : '删除页面'} title={deletingPageId === item.id ? '再点一次删除' : '删除页面'} onClick={() => requestDeletePage(item.id)}>
                  {deletingPageId === item.id ? <span className="confirm-text">确认</span> : <Trash2 size={15} />}
                </button>
              </div>
            ))}
          </div>
          <p className="notes-side__hint">页面保存在本机；在导出菜单里可以打包成 Markdown 或 LaTeX。</p>
        </aside>

        <section className="note-sheet card" ref={sheetRef} aria-label="当前笔记">
          <div className="note-sheet__top">
            <div className="note-title-wrap">
              <label htmlFor="note-title" className="sr-only">笔记标题</label>
              <input id="note-title" className="note-title" value={page.title} placeholder="给这一页起个名字" onChange={event => renameNotePage(page.id, event.target.value)} />
              <p className="note-title-meta">{page.blocks.length} 个块 · 最后修改 {formatTimestamp(page.updatedAt)}</p>
            </div>
            <div className="note-actions">
              <button type="button" className="icon-button icon-button--small" aria-label="撤销" title="撤销" disabled={undoStack.length === 0} onClick={undo}><Undo2 size={17} /></button>
              <button type="button" className="icon-button icon-button--small" aria-label="重做" title="重做" disabled={redoStack.length === 0} onClick={redo}><Redo2 size={17} /></button>
              <button type="button" className="tool-button" onClick={copyMarkdown}><Copy size={15} /> 复制 MD</button>
              <div className="export-wrap" ref={exportRef}>
                <button type="button" className="tool-button" aria-haspopup="menu" aria-expanded={exportOpen} onClick={() => setExportOpen(value => !value)}><Download size={15} /> 导出</button>
                {exportOpen && (
                  <div className="export-menu" role="menu">
                    <button type="button" role="menuitem" onClick={() => exportZip('md')}><FileCode2 size={15} /><span><strong>Markdown 包</strong><small>.md + 图像资源</small></span></button>
                    <button type="button" role="menuitem" onClick={() => exportZip('tex')}><FileCode2 size={15} /><span><strong>LaTeX 包</strong><small>.tex + 图像资源</small></span></button>
                    <button type="button" role="menuitem" onClick={shareZip}><Share2 size={15} /><span><strong>分享 Markdown 包</strong><small>通过系统分享发送 .zip</small></span></button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="note-toolbar">
            <span className="note-toolbar__label">插入</span>
            <button type="button" className="tool-button" onClick={() => addBlock('text')}><Type size={15} /> 文字</button>
            <button type="button" className="tool-button" onClick={() => addBlock('math')}><Sigma size={15} /> 数学</button>
            <button type="button" className="tool-button" onClick={() => addBlock('graph')}><LineChart size={15} /> 图形</button>
            <button type="button" className="tool-button" onClick={() => addBlock('ink')}><PenLine size={15} /> 墨迹</button>
            <MathInputTools compact className="note-toolbar__input-tools" onKeyboard={toggleKeypad} keyboardOpen={keypadOpen} />
            <span className="note-toolbar__format">{formatOptions}</span>
          </div>

          <div className={'note-blocks ' + (isEmpty ? 'is-empty' : '')}>
            {isEmpty && (
              <div className="empty-state note-empty">
                <svg viewBox="0 0 220 140" className="empty-illustration" aria-hidden="true">
                  <path d="M38 104 C52 78 76 40 110 42 C144 43 166 78 182 104" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M34 106 H186" stroke="currentColor" strokeWidth="1.4" opacity="0.55" />
                  <path d="M66 88 H154 M66 98 H128" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
                </svg>
                <p className="empty-state__title">这一页还是一张空白纸</p>
                <p className="empty-state__hint">插入一个数学块，写下第一个式子；或者先留一段文字说明。</p>
              </div>
            )}
            {page.blocks.map((block, index) => (
              <Fragment key={block.id}>
              <article className={'note-block note-block--' + block.type} data-block-id={block.id}>
                <div className="note-block__gutter">
                  <span className="note-block__index">{String(index + 1).padStart(2, '0')}</span>
                  <div className="note-block__actions">
                    <button type="button" className="icon-button icon-button--small" aria-label="上移" title="上移" disabled={index === 0} onClick={() => moveBlock(block.id, -1)}><ChevronUp size={15} /></button>
                    <button type="button" className="icon-button icon-button--small" aria-label="下移" title="下移" disabled={index === page.blocks.length - 1} onClick={() => moveBlock(block.id, 1)}><ChevronDown size={15} /></button>
                    <button type="button" className="icon-button icon-button--small icon-button--danger" aria-label="删除块" title="删除块" onClick={() => removeBlock(block.id)}><Trash2 size={14} /></button>
                  </div>
                </div>
                <div className="note-block__body">
                  {block.type === 'text' && (
                    <textarea
                      className="note-text"
                      value={block.text ?? ''}
                      placeholder="写下一段说明、标题或解题思路…"
                      aria-label="笔记文字"
                      onChange={event => updateNoteBlock(page.id, block.id, { text: event.target.value })}
                    />
                  )}
                  {block.type === 'math' && (
                    <>
                      <MathField
                        compact
                        allowSoftKeyboard
                        value={block.latex ?? ''}
                        onChange={latex => setMath(block, latex)}
                        onActivate={() => markActiveBlock(block.id)}
                        placeholder="输入公式、赋值或方程，例如 a = 2 或 x^2 - 5x + 6 = 0"
                        ariaLabel="笔记数学块"
                        onSubmit={() => { /* live recomputation is automatic */ }}
                      />
                      {block.computeError && <p className="note-block__error">{block.computeError}</p>}
                      {block.result && (
                        <ResultDisplay
                          result={block.result}
                          inputLatex={block.latex ?? ''}
                          inputPlain={block.result.inputPlain ?? block.latex ?? ''}
                          source="笔记"
                          className="note-result"
                        />
                      )}
                    </>
                  )}
                  {block.type === 'graph' && (
                    <>
                      <NoteGraph
                        latex={block.graphExpressions?.[0] ?? ''}
                        variables={new Map(Object.entries(graphVars[block.id] ?? {}))}
                        variablesKey={JSON.stringify(graphVars[block.id] ?? {})}
                        angleMode={settings.angleMode}
                        pageId={page.id}
                        blockId={block.id}
                      />
                      <MathField
                        compact
                        allowSoftKeyboard
                        value={block.graphExpressions?.[0] ?? ''}
                        onChange={latex => setGraphExpression(block, latex)}
                        onActivate={() => markActiveBlock(block.id)}
                        placeholder="y = x² + 1，或 x² + y² = 4"
                        ariaLabel="笔记图形表达式"
                      />
                    </>
                  )}
                  {block.type === 'ink' && (
                    <InkPad
                      pageId={page.id}
                      blockId={block.id}
                      value={block.ink ?? { width: 640, height: 180, strokes: [] }}
                      onChange={ink => updateNoteBlock(page.id, block.id, { ink })}
                      onRecognized={latex => {
                        pushUndo();
                        const blockId = addNoteBlock(page.id, 'math', block.id);
                        updateNoteBlock(page.id, blockId, { latex });
                        focusNewBlock(blockId);
                        showToast('已识别为新数学块，原笔迹保留');
                      }}
                    />
                  )}
                </div>
              </article>
              {keypadOpen && activeBlockId === block.id && (block.type === 'math' || block.type === 'graph') && keypadPanel}
              </Fragment>
            ))}
          </div>
          <div className="note-sheet__footer">
            {!isEmpty && <button type="button" className="add-block-inline" onClick={() => addBlock('math')}><Plus size={15} /> 在末尾添加数学块</button>}
            <span>修改变量后，后面的数学块和图形会自动重算。</span>
          </div>
        </section>
      </div>
    </div>
  );
}

export type { NoteBlock };
