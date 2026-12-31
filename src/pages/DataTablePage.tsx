import { Fragment, useMemo } from 'react';
import { ClipboardPaste, Copy, Eraser, RefreshCw, Sheet, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import {
  TABLE_COLUMNS,
  TABLE_COLUMN_LABELS,
  TABLE_ROWS,
  adjustFormulaReferences,
  cellAddress,
  createEmptyDataTable,
  createSampleDataTable,
  evaluateDataTable,
  updateTableCell
} from '../core/math/dataTable';

export function DataTablePage() {
  const dataTable = useAppStore(state => state.dataTable);
  const updateDataTable = useAppStore(state => state.updateDataTable);
  const result = useMemo(() => evaluateDataTable(dataTable.cells), [dataTable.cells]);
  const row = Math.min(Math.max(0, dataTable.selectedRow), TABLE_ROWS - 1);
  const col = Math.min(Math.max(0, dataTable.selectedCol), TABLE_COLUMNS - 1);
  const address = cellAddress(row, col);
  const raw = dataTable.cells[row]?.[col] ?? '';
  const selected = result.cells[row][col];
  const setRaw = (value: string) => updateDataTable({ cells: updateTableCell(dataTable.cells, row, col, value) });
  const copy = () => updateDataTable({ clipboard: { content: raw, row, col } });
  const paste = () => {
    const clipboard = dataTable.clipboard;
    if (!clipboard) return;
    const content = adjustFormulaReferences(clipboard.content, row - clipboard.row, col - clipboard.col);
    updateDataTable({ cells: updateTableCell(dataTable.cells, row, col, content) });
  };
  return (
    <div className="page page--table">
      <header className="page-header">
        <div>
          <p className="eyebrow">SPREADSHEET · 公式与引用</p>
          <h1>数据表格</h1>
          <p className="page-subtitle">45 行 × 5 列（A–E）：录入数字或 = 公式，使用相对/绝对单元格引用；修改后自动重算。</p>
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
          <input className="table-input" aria-label="单元格内容" value={raw} spellCheck={false} placeholder="输入数字，或以 = 开头的公式" onChange={event => setRaw(event.target.value)} />
        </div>
        {selected.error ? (
          <div className="panel-error" role="alert">{selected.error}</div>
        ) : raw.trim() !== '' ? (
          <p className="table-result">结果：{selected.display}</p>
        ) : null}
        <div className="table-actions">
          <button type="button" className="button button--secondary" onClick={copy}><Copy size={15} /> 复制单元格</button>
          <button type="button" className="button button--secondary" onClick={paste} disabled={!dataTable.clipboard}><ClipboardPaste size={15} /> 粘贴</button>
          <button type="button" className="button button--secondary" onClick={() => setRaw('')}><Eraser size={15} /> 清空当前</button>
          <button type="button" className="button button--secondary" onClick={() => updateDataTable({ cells: createEmptyDataTable(), clipboard: null })}><Trash2 size={15} /> 清空表格</button>
          <button type="button" className="button button--secondary" onClick={() => updateDataTable({ cells: createSampleDataTable(), selectedRow: 0, selectedCol: 0, clipboard: null })}><RefreshCw size={15} /> 填入示例</button>
        </div>
        {dataTable.clipboard && <p className="table-hint">剪贴板：{cellAddress(dataTable.clipboard.row, dataTable.clipboard.col)}</p>}
        <p className="table-hint">公式示例：=A1+B1、=SUM(A1:B3)、=$A$1*2。复制公式后粘贴到其他单元格时会自动调整相对引用；$ 锁定列或行。支持的函数：SUM、AVERAGE、MIN、MAX、COUNT、ABS、SQRT、ROUND、MOD。</p>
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
          <div className="data-grid" role="group" aria-label="数据表格网格">
            <span className="data-grid__corner" aria-hidden="true" />
            {TABLE_COLUMN_LABELS.map(label => <span key={label} className="data-grid__col" aria-hidden="true">{label}</span>)}
            {Array.from({ length: TABLE_ROWS }, (_, index) => (
              <Fragment key={index}>
                <span className="data-grid__row" aria-hidden="true">{index + 1}</span>
                {Array.from({ length: TABLE_COLUMNS }, (_, column) => {
                  const cellResult = result.cells[index][column];
                  const cellId = cellAddress(index, column);
                  const isSelected = index === row && column === col;
                  return (
                    <button
                      key={cellId}
                      type="button"
                      data-address={cellId}
                      aria-label={cellId}
                      aria-pressed={isSelected}
                      title={cellResult.error ?? undefined}
                      className={'data-cell ' + (isSelected ? 'is-selected ' : '') + (cellResult.error ? 'is-error' : '')}
                      onClick={() => updateDataTable({ selectedRow: index, selectedCol: column })}
                    >
                      {cellResult.error ? '错误' : cellResult.display}
                    </button>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
        <p className="table-hint">网格显示计算结果；点击单元格后在上方编辑原始数字或公式。错误单元格会显示“错误”，选中后可见具体原因。</p>
      </section>
    </div>
  );
}
