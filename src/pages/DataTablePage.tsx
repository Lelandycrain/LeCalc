import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardPaste, Copy, Eraser, Redo2, RefreshCw, Sheet, Trash2, Undo2 } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { Modal } from '../components/Modal';
import { copyText, exportFile } from '../lib/platform';
import { displayExponent, formatNumber } from '../core/math/format';
import {
  MAX_TABLE_COLUMNS,
  MAX_TABLE_ROWS,
  TABLE_COLUMNS,
  adjustFormulaReferences,
  cellAddress,
  clearTableRange,
  columnLabel,
  createEmptyDataTable,
  createSampleDataTable,
  evaluateDataTable,
  planTablePaste,
  resizeTable,
  serializeTableRange,
  tableSelectionBounds,
  updateTableCell,
  usedTableBounds
} from '../core/math/dataTable';
import { createTableHistory, pushTableHistory, redoTableHistory, undoTableHistory, type TableHistoryState, type TableSnapshot } from '../core/math/dataTableHistory';

export function DataTablePage() {
  const dataTable = useAppStore(state => state.dataTable);
  const updateDataTable = useAppStore(state => state.updateDataTable);
  const result = useMemo(() => evaluateDataTable(dataTable.cells), [dataTable.cells]);
  const rowCount = dataTable.cells.length;
  const colCount = dataTable.cells[0]?.length ?? TABLE_COLUMNS;
  const row = Math.min(Math.max(0, dataTable.selectedRow), rowCount - 1);
  const col = Math.min(Math.max(0, dataTable.selectedCol), colCount - 1);
  const address = cellAddress(row, col);
  const raw = dataTable.cells[row]?.[col] ?? '';
  const selected = result.cells[row][col];
  const formatCell = (cell: (typeof result.cells)[number][number]) => {
    if (cell.error) return '错误';
    if (!cell.input.trim()) return '';
    return numberNotation === 'auto' ? cell.display : displayExponent(formatNumber(cell.value ?? 0, 12, numberNotation).plain);
  };
  const numberNotation = useAppStore(state => state.settings.numberNotation);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [notice, setNotice] = useState('');
  const [pasteFileError, setPasteFileError] = useState('');
  const [rangeMode, setRangeMode] = useState(false);
  const [history, setHistory] = useState<TableHistoryState>(() => createTableHistory());
  const historyRef = useRef(history);
  historyRef.current = history;
  const editSessionRef = useRef(false);
  const selectionRange = useMemo(() => dataTable.selection ? tableSelectionBounds(dataTable.selection) : null, [dataTable.selection]);
  const usedRange = useMemo(() => usedTableBounds(dataTable.cells), [dataTable.cells]);
  const pasteOutcome = useMemo(
    () => (pasteText.trim() ? planTablePaste(pasteText, dataTable.cells, row, col) : null),
    [pasteText, dataTable.cells, row, col]
  );
  const selectCell = (targetRow: number, targetCol: number, shiftKey: boolean) => {
    if (!rangeMode && !shiftKey) {
      updateDataTable({ selectedRow: targetRow, selectedCol: targetCol, selection: null });
      return;
    }
    const existing = dataTable.selection;
    const anchorRow = existing ? existing.anchorRow : shiftKey ? row : targetRow;
    const anchorCol = existing ? existing.anchorCol : shiftKey ? col : targetCol;
    updateDataTable({ selectedRow: anchorRow, selectedCol: anchorCol, selection: { anchorRow, anchorCol, focusRow: targetRow, focusCol: targetCol } });
  };
  const snapshot = (): TableSnapshot => ({ cells: dataTable.cells, selectedRow: row, selectedCol: col, selection: dataTable.selection });
  const recordHistory = () => {
    const next = pushTableHistory(historyRef.current, snapshot());
    historyRef.current = next;
    setHistory(next);
  };
  const applyCell = (value: string, coalesce: boolean) => {
    if (!coalesce || !editSessionRef.current) {
      recordHistory();
      if (coalesce) editSessionRef.current = true;
    }
    updateDataTable({ cells: updateTableCell(dataTable.cells, row, col, value) });
  };
  const setRaw = (value: string) => applyCell(value, true);
  const undo = () => {
    const result = undoTableHistory(historyRef.current, snapshot());
    if (!result) return;
    historyRef.current = result.history;
    setHistory(result.history);
    editSessionRef.current = false;
    updateDataTable({ cells: result.snapshot.cells, selectedRow: result.snapshot.selectedRow, selectedCol: result.snapshot.selectedCol, selection: result.snapshot.selection });
  };
  const redo = () => {
    const result = redoTableHistory(historyRef.current, snapshot());
    if (!result) return;
    historyRef.current = result.history;
    setHistory(result.history);
    editSessionRef.current = false;
    updateDataTable({ cells: result.snapshot.cells, selectedRow: result.snapshot.selectedRow, selectedCol: result.snapshot.selectedCol, selection: result.snapshot.selection });
  };
  const copy = () => updateDataTable({ clipboard: { content: raw, row, col } });
  const paste = () => {
    const clipboard = dataTable.clipboard;
    if (!clipboard) return;
    const content = adjustFormulaReferences(clipboard.content, row - clipboard.row, col - clipboard.col);
    recordHistory();
    updateDataTable({ cells: updateTableCell(dataTable.cells, row, col, content) });
  };
  const openBatchPaste = () => {
    setPasteText('');
    setPasteFileError('');
    setPasteOpen(true);
  };
  const closeBatchPaste = () => {
    setPasteOpen(false);
    setPasteText('');
    setPasteFileError('');
  };
  const readPasteFile = async (file: File | undefined) => {
    setPasteFileError('');
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setPasteFileError('文件超过 1 MB，无法导入。');
      return;
    }
    try {
      setPasteText(await file.text());
    } catch {
      setPasteFileError('无法读取文件。');
    }
  };
  const exportCsv = async () => {
    if (usedRange.rows === 0 || usedRange.cols === 0) return;
    const csv = serializeTableRange(dataTable.cells, usedRange.startRow, usedRange.startCol, usedRange.rows, usedRange.cols, ',');
    const outcome = await exportFile('lecalc-table.csv', new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    setNotice(
      outcome === 'downloaded' ? '已导出 CSV。'
        : outcome === 'saved' ? '已保存到 Documents。'
          : outcome === 'shared' ? '已打开系统分享，请选择保存位置。'
            : '导出没有完成。'
    );
  };
  const applyBatchPaste = () => {
    if (!pasteOutcome?.ok) return;
    recordHistory();
    updateDataTable({ cells: pasteOutcome.plan.cells });
    setPasteOpen(false);
    setPasteText('');
    setNotice('已粘贴所选区域。');
  };
  const copySelection = async () => {
    if (!selectionRange) return;
    const text = serializeTableRange(dataTable.cells, selectionRange.startRow, selectionRange.startCol, selectionRange.endRow - selectionRange.startRow + 1, selectionRange.endCol - selectionRange.startCol + 1);
    const ok = await copyText(text);
    setNotice(ok ? '已复制选区为 TSV。' : '复制没有成功，请检查剪贴板权限');
  };
  const clearSelection = () => {
    if (!selectionRange) return;
    recordHistory();
    updateDataTable({ cells: clearTableRange(dataTable.cells, selectionRange.startRow, selectionRange.startCol, selectionRange.endRow, selectionRange.endCol), selection: null });
    setNotice('已清空选区。');
  };
  const addRows = () => {
    recordHistory();
    updateDataTable({ cells: resizeTable(dataTable.cells, Math.min(MAX_TABLE_ROWS, rowCount + 10), colCount) });
  };
  const addColumns = () => {
    recordHistory();
    updateDataTable({ cells: resizeTable(dataTable.cells, rowCount, Math.min(MAX_TABLE_COLUMNS, colCount + 1)) });
  };
  const copyUsedRange = async () => {
    if (usedRange.rows === 0 || usedRange.cols === 0) return;
    const text = serializeTableRange(dataTable.cells, usedRange.startRow, usedRange.startCol, usedRange.rows, usedRange.cols);
    const ok = await copyText(text);
    setNotice(ok ? '已复制已用区域为 TSV。' : '复制没有成功，请检查剪贴板权限');
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const key = event.key.toLowerCase();
      if (key === 'z') { event.preventDefault(); if (event.shiftKey) redo(); else undo(); }
      else if (key === 'y') { event.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });
  return (
    <div className="page page--table">
      <header className="page-header">
        <div>
          <p className="eyebrow">SPREADSHEET · 公式与引用</p>
          <h1>数据表格</h1>
          <p className="page-subtitle">{rowCount} 行 × {colCount} 列（A–{columnLabel(colCount - 1)}）：录入数字或 = 公式，使用相对/绝对单元格引用；修改后自动重算。</p>
        </div>
        <div className="page-header__status">
          <span className="status-pill"><span className="status-pill__dot" /> 本机计算</span>
          <span className="status-pill">自动保存</span>
        </div>
      </header>

      <section className="card table-toolbar" aria-labelledby="table-edit-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">EDIT</p>
            <h2 id="table-edit-title">单元格编辑</h2>
          </div>
          <Sheet size={19} />
        </div>
        <div className="table-editrow">
          <span className="table-address" aria-label="当前单元格">{address}</span>
          <input className="table-input" aria-label="单元格内容" value={raw} spellCheck={false} placeholder="输入数字，或以 = 开头的公式" onFocus={() => { editSessionRef.current = false; }}
          onBlur={() => { editSessionRef.current = false; }}
          onChange={event => setRaw(event.target.value)} />
        </div>
        {selected.error ? (
          <div className="panel-error" role="alert">{selected.error}</div>
        ) : raw.trim() !== '' ? (
          <p className="table-result">结果：{formatCell(selected)}</p>
        ) : null}
        <div className="table-actions">
          <button type="button" className="button button--secondary" onClick={undo} disabled={history.undo.length === 0}><Undo2 size={15} /> 撤销</button>
          <button type="button" className="button button--secondary" onClick={redo} disabled={history.redo.length === 0}><Redo2 size={15} /> 重做</button>
          <button type="button" className="button button--secondary" onClick={copy}><Copy size={15} /> 复制单元格</button>
          <button type="button" className={'button button--secondary' + (rangeMode ? ' is-active' : '')} aria-pressed={rangeMode} onClick={() => setRangeMode(value => !value)}><Sheet size={15} /> 范围选择</button>
          <button type="button" className="button button--secondary" onClick={() => void copySelection()} disabled={!selectionRange}><Copy size={15} /> 复制选区</button>
          <button type="button" className="button button--secondary" onClick={clearSelection} disabled={!selectionRange}><Eraser size={15} /> 清空选区</button>
          <button type="button" className="button button--secondary" onClick={paste} disabled={!dataTable.clipboard}><ClipboardPaste size={15} /> 粘贴</button>
          <button type="button" className="button button--secondary" onClick={openBatchPaste}><ClipboardPaste size={15} /> 批量粘贴</button>
          <button type="button" className="button button--secondary" onClick={() => void copyUsedRange()} disabled={usedRange.rows === 0}><Copy size={15} /> 复制已用区域</button>
<button type="button" className="button button--secondary" onClick={() => void exportCsv()} disabled={usedRange.rows === 0}><Copy size={15} /> 导出 CSV</button>
          <button type="button" className="button button--secondary" onClick={() => applyCell('', false)}><Eraser size={15} /> 清空当前</button>
          <button type="button" className="button button--secondary" onClick={() => { recordHistory(); updateDataTable({ cells: createEmptyDataTable(), clipboard: null, selection: null }); }}><Trash2 size={15} /> 清空表格</button>
          <button type="button" className="button button--secondary" onClick={() => { recordHistory(); updateDataTable({ cells: createSampleDataTable(), selectedRow: 0, selectedCol: 0, clipboard: null, selection: null }); }}><RefreshCw size={15} /> 填入示例</button>
          <button type="button" className="button button--secondary" onClick={addRows} disabled={rowCount >= MAX_TABLE_ROWS}><RefreshCw size={15} /> 添加 10 行</button>
          <button type="button" className="button button--secondary" onClick={addColumns} disabled={colCount >= MAX_TABLE_COLUMNS}><RefreshCw size={15} /> 添加 1 列</button>
        </div>
        {dataTable.selection && selectionRange && <p className="table-hint">选区：{cellAddress(selectionRange.startRow, selectionRange.startCol)}–{cellAddress(selectionRange.endRow, selectionRange.endCol)}</p>}
        {dataTable.clipboard && <p className="table-hint">剪贴板：{cellAddress(dataTable.clipboard.row, dataTable.clipboard.col)}</p>}
        {notice && <p className="table-hint table-notice" role="status">{notice}</p>}
        <p className="table-hint">公式示例：=A1+B1、=SUM(A1:B3)、=$A$1*2。复制公式后粘贴到其他单元格时会自动调整相对引用；$ 锁定列或行。支持的聚合函数：SUM、AVERAGE、MIN、MAX、COUNT、PRODUCT、MEDIAN；数值函数：ABS、SQRT、ROUND、MOD、POWER、SIGN、FLOOR、CEIL、LN、LOG、EXP（LOG 以 10 为底，LN 为自然对数）。</p>
      </section>

      <section className="card table-grid-card" aria-labelledby="table-grid-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">GRID</p>
            <h2 id="table-grid-title">数据网格</h2>
          </div>
          <span className="table-counts">
            <span className="chip">已填 {result.valueCount}</span>
            {result.errorCount > 0 && <span className="chip">错误 {result.errorCount}</span>}
          </span>
        </div>
        <div className="data-grid-wrap">
          <div className="data-grid" role="group" aria-label="数据表格网格" style={{ gridTemplateColumns: '30px repeat(' + colCount + ', minmax(' + (colCount > TABLE_COLUMNS ? '72px' : '0') + ', 1fr))' }}>
            <span className="data-grid__corner" aria-hidden="true" />
            {Array.from({ length: colCount }, (_, index) => columnLabel(index)).map(label => <span key={label} className="data-grid__col" aria-hidden="true">{label}</span>)}
            {Array.from({ length: rowCount }, (_, index) => (
              <Fragment key={index}>
                <span className="data-grid__row" aria-hidden="true">{index + 1}</span>
                {Array.from({ length: colCount }, (_, column) => {
                  const cellResult = result.cells[index][column];
                  const cellId = cellAddress(index, column);
                  const isSelected = index === row && column === col;
                  const inRange = !!selectionRange && index >= selectionRange.startRow && index <= selectionRange.endRow && column >= selectionRange.startCol && column <= selectionRange.endCol;
                  return (
                    <button
                      key={cellId}
                      type="button"
                      data-address={cellId}
                      aria-label={cellId}
                      aria-pressed={isSelected || inRange}
                      title={cellResult.error ?? undefined}
                      className={'data-cell ' + (isSelected ? 'is-selected ' : '') + (inRange ? 'is-in-range ' : '') + (cellResult.error ? 'is-error' : '')}
                      onClick={event => selectCell(index, column, event.shiftKey)}
                    >
                      {formatCell(cellResult)}
                    </button>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
        <p className="table-hint">网格显示计算结果；点击单元格后在上方编辑原始数字或公式。错误单元格会显示“错误”，选中后可见具体原因。</p>
      </section>
      <Modal
        open={pasteOpen}
        onClose={closeBatchPaste}
        title="批量粘贴"
        size="lg"
        footer={<>
          <button type="button" className="button button--secondary" onClick={closeBatchPaste}>取消</button>
          <button type="button" className="button button--primary" disabled={!pasteOutcome?.ok} onClick={applyBatchPaste}>粘贴到表格</button>
        </>}
      >
        <p className="panel-hint">从电子表格复制整块单元格后粘贴到这里；支持 TSV（制表符）与 CSV（逗号）文本、带引号的字段和公式。公式的相对引用会按粘贴起点偏移；超出行列上限的内容会被截断。</p>
        <div className="table-file-row"><input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" aria-label="选择 CSV 或 TSV 文件" onChange={event => { void readPasteFile(event.target.files?.[0]); event.target.value = ''; }} /><span className="table-hint">可从 UTF-8 CSV/TSV 文件读入上面的文本框，再预览确认。</span></div>
        {pasteFileError && <div className="panel-error" role="alert">{pasteFileError}</div>}
        <textarea
          className="table-paste-area"
          aria-label="批量粘贴文本"
          value={pasteText}
          placeholder="从电子表格复制后粘贴到这里。"
          spellCheck={false}
          onChange={event => setPasteText(event.target.value)}
        />
        <p className="table-hint"><span>粘贴起点： </span><code>{cellAddress(row, col)}</code></p>
        {pasteOutcome && !pasteOutcome.ok && <div className="panel-error" role="alert">{pasteOutcome.message}</div>}
        {pasteOutcome?.ok && (
          <div className="table-paste-summary">
            <p className="table-hint"><span>识别格式： </span>{pasteOutcome.plan.delimiter === '\t' ? <span>TSV（制表符）</span> : <span>CSV（逗号）</span>}</p>
            <p className="table-hint"><span>粘贴区域： </span><code>{cellAddress(pasteOutcome.plan.startRow, pasteOutcome.plan.startCol)}–{cellAddress(pasteOutcome.plan.startRow + pasteOutcome.plan.pastedRows - 1, pasteOutcome.plan.startCol + pasteOutcome.plan.pastedColumns - 1)}</code></p>
            <p className="table-hint"><span>将粘贴： </span>{pasteOutcome.plan.pastedRows}<span> 行 × </span>{pasteOutcome.plan.pastedColumns}<span> 列</span></p>
            <p className="table-hint"><span>覆盖非空单元格： </span>{pasteOutcome.plan.overwritten}</p>
            <p className="table-hint"><span>截断丢弃单元格： </span>{pasteOutcome.plan.truncatedCells}</p>
            <p className="table-hint"><span>截断（行/列）： </span>{pasteOutcome.plan.truncatedRows} / {pasteOutcome.plan.truncatedColumns}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
