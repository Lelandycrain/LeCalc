import { describe, expect, it } from 'vitest';
import { createTableHistory, pushTableHistory, redoTableHistory, undoTableHistory } from './dataTableHistory';
import {
  TABLE_COLUMNS,
  TABLE_ROWS,
  adjustFormulaReferences,
  cellAddress,
  columnLabel,
  createEmptyDataTable,
  createSampleDataTable,
  evaluateDataTable,
  normalizeDataTable,
  normalizeTableSelection,
  parseTableText,
  resizeTable,
  planTablePaste,
  serializeTableRange,
  clearTableRange,
  tableSelectionBounds,
  updateTableCell,
  usedTableBounds,
  type CellResult,
  type DataTableResult
} from './dataTable';

function evaluateInput(entries: Record<string, string>): DataTableResult {
  const grid = createEmptyDataTable();
  for (const [address, value] of Object.entries(entries)) {
    const match = /^([A-E])(\d+)$/.exec(address);
    if (!match) throw new Error('bad address ' + address);
    const col = match[1].charCodeAt(0) - 65;
    grid[Number(match[2]) - 1][col] = value;
  }
  return evaluateDataTable(grid);
}

function cell(result: DataTableResult, address: string): CellResult {
  const match = /^([A-E])(\d+)$/.exec(address);
  if (!match) throw new Error('bad address ' + address);
  const col = match[1].charCodeAt(0) - 65;
  return result.cells[Number(match[2]) - 1][col];
}

describe('data table structure', () => {
  it('creates a 45 x 5 grid, addresses and a working sample', () => {
    const empty = createEmptyDataTable();
    expect(empty).toHaveLength(TABLE_ROWS);
    expect(empty.every(row => row.length === TABLE_COLUMNS)).toBe(true);
    expect(cellAddress(0, 0)).toBe('A1');
    expect(cellAddress(44, 4)).toBe('E45');
    const result = evaluateDataTable(createSampleDataTable());
    expect(cell(result, 'A1')).toMatchObject({ value: 10, display: '10' });
    expect(cell(result, 'A3')).toMatchObject({ value: 30, display: '30', formula: true });
    expect(cell(result, 'B2')).toMatchObject({ value: 30, display: '30' });
    expect(cell(result, 'B3')).toMatchObject({ value: 13, display: '13' });
    expect(cell(result, 'C1')).toMatchObject({ value: 63, display: '63' });
    expect(result.errorCount).toBe(0);
  });

  it('normalizes partial persisted tables and keeps updates immutable', () => {
    expect(normalizeDataTable(undefined)).toEqual(createEmptyDataTable());
    const partial = normalizeDataTable([['1', 2], [], ['x']]);
    expect(partial).toHaveLength(TABLE_ROWS);
    expect(partial[0]).toEqual(['1', '2', '', '', '']);
    expect(partial[2][0]).toBe('x');
    const original = createEmptyDataTable();
    const updated = updateTableCell(original, 0, 0, '5');
    expect(updated[0][0]).toBe('5');
    expect(original[0][0]).toBe('');
  });
});

describe('data table formulas', () => {
  it('evaluates arithmetic precedence, powers and parentheses', () => {
    const result = evaluateInput({ A1: '2', A2: '3', B1: '=A1+A2*2', B2: '=(A1+A2)*2', B3: '=A1^A2', B4: '=-A1^2', B5: '=2^-2' });
    expect(result.errorCount).toBe(0);
    expect(cell(result, 'B1').value).toBe(8);
    expect(cell(result, 'B2').value).toBe(10);
    expect(cell(result, 'B3').value).toBe(8);
    expect(cell(result, 'B4').value).toBe(-4);
    expect(cell(result, 'B5').value).toBe(0.25);
  });

  it('supports aggregate and scalar functions with ranges', () => {
    const result = evaluateInput({
      A1: '2', A2: '3', B1: '=SUM(A1:A2)', B2: '=AVERAGE(A1:A2)', B3: '=MIN(A1:A2)',
      B4: '=MAX(A1:A2)', B5: '=COUNT(A1:A2)', C1: '=ABS(-2.5)', C2: '=SQRT(9)',
      C3: '=ROUND(3.14159,2)', C4: '=MOD(7,3)', C5: '=SUM(A1:A2, 5)'
    });
    expect(result.errorCount).toBe(0);
    expect(cell(result, 'B1').value).toBe(5);
    expect(cell(result, 'B2').value).toBe(2.5);
    expect(cell(result, 'B3').value).toBe(2);
    expect(cell(result, 'B4').value).toBe(3);
    expect(cell(result, 'B5').value).toBe(2);
    expect(cell(result, 'C1').value).toBe(2.5);
    expect(cell(result, 'C2').value).toBe(3);
    expect(cell(result, 'C3').value).toBe(3.14);
    expect(cell(result, 'C4').value).toBe(1);
    expect(cell(result, 'C5').value).toBe(10);
  });

  it('supports product, median and numerical helper functions', () => {
    const result = evaluateInput({
      A1: '2', A2: '3',
      B1: '=PRODUCT(A1:A2)', B2: '=PRODUCT(A1:A2,5)', B3: '=MEDIAN(A1:A2)', B4: '=MEDIAN(1,3)', B5: '=MEDIAN(1,2,9)',
      C1: '=POWER(2,3)', C2: '=SIGN(-5)', C3: '=SIGN(0)', C4: '=FLOOR(-1.2)', C5: '=CEIL(-1.2)',
      D1: '=LN(EXP(1))', D2: '=LOG(100)', D3: '=LOG(10)', D4: '=EXP(0)', D5: '=FLOOR(2.8)',
      E1: '=CEIL(2.1)', E2: '=POWER(9,0.5)', E3: '=SIGN(2.5)'
    });
    expect(result.errorCount).toBe(0);
    expect(cell(result, 'B1').value).toBe(6);
    expect(cell(result, 'B2').value).toBe(30);
    expect(cell(result, 'B3').value).toBe(2.5);
    expect(cell(result, 'B4').value).toBe(2);
    expect(cell(result, 'B5').value).toBe(2);
    expect(cell(result, 'C1').value).toBe(8);
    expect(cell(result, 'C2').value).toBe(-1);
    expect(cell(result, 'C3').value).toBe(0);
    expect(cell(result, 'C4').value).toBe(-2);
    expect(cell(result, 'C5').value).toBe(-1);
    expect(cell(result, 'D1').value).toBe(1);
    expect(cell(result, 'D2').value).toBe(2);
    expect(cell(result, 'D3').value).toBe(1);
    expect(cell(result, 'D4').value).toBe(1);
    expect(cell(result, 'D5').value).toBe(2);
    expect(cell(result, 'E1').value).toBe(3);
    expect(cell(result, 'E2').value).toBe(3);
    expect(cell(result, 'E3').value).toBe(1);
  });

  it('resolves chains, forward references, blanks and absolute references', () => {
    const result = evaluateInput({ A1: '5', A2: '=A1*2', A3: '=A2+A1', B1: '=B2+1', B2: '4', C1: '=A1+$A$1', D1: '=D2+1', D2: '=E2+1', E2: '3', E4: '=SUM(D2:E2)' });
    expect(cell(result, 'A2').value).toBe(10);
    expect(cell(result, 'A3').value).toBe(15);
    expect(cell(result, 'B1').value).toBe(5);
    expect(cell(result, 'C1').value).toBe(10);
    expect(cell(result, 'D1').value).toBe(5);
    expect(cell(result, 'E4').value).toBe(7);
    expect(cell(result, 'A4')).toMatchObject({ value: 0, display: '' });
  });
});

describe('data table errors and references', () => {
  it('detects direct, indirect and self circular references', () => {
    const result = evaluateInput({ A1: '=A2', A2: '=A1', B1: '=A1+1', C1: '=C1+1' });
    expect(cell(result, 'A1').error).toBe('循环引用。');
    expect(cell(result, 'A2').error).toBe('循环引用。');
    expect(cell(result, 'B1').error).toBe('循环引用。');
    expect(cell(result, 'C1').error).toBe('循环引用。');
    expect(cell(result, 'A1').display).toBe('');
    expect(result.errorCount).toBe(4);
  });

  it('reports syntax, division, domain, name and reference errors', () => {
    const result = evaluateInput({
      A1: '=1/0', A2: '=1+', A3: 'abc', A4: '=', A5: '=A201', B1: '=FOO(1)',
      B2: '=ABS(1,2)', B3: '=ABS(A1:A2)', B4: '=SQRT(-1)', B5: '=AVERAGE(D1:D2)',
      C1: '=#REF!+1', C2: '=1E3+A1', C3: '=POWER(2)', C4: '=SIGN(A1:A2)', C5: '=LN(0)',
      D3: '=LOG(-1)', D4: '=POWER(-1,0.5)', D5: '=EXP(1000)'
    });
    expect(cell(result, 'A1').error).toBe('不能除以零。');
    expect(cell(result, 'A2').error).toBe('公式语法错误。');
    expect(cell(result, 'A3').error).toBe('单元格内容必须是数字或以 = 开头的公式。');
    expect(cell(result, 'A4').error).toBe('公式不能为空。');
    expect(cell(result, 'A5').error).toBe('引用了无效的单元格。');
    expect(cell(result, 'B1').error).toBe('未知函数。');
    expect(cell(result, 'B2').error).toBe('参数个数不正确。');
    expect(cell(result, 'B3').error).toBe('函数的参数必须是数值。');
    expect(cell(result, 'B4').error).toBe('负数不能开平方。');
    expect(cell(result, 'B5').error).toBe('范围中没有可计算的数值。');
    expect(cell(result, 'C1').error).toBe('引用了无效的单元格。');
    expect(cell(result, 'C2').error).toBe('不能除以零。');
    expect(cell(result, 'C3').error).toBe('参数个数不正确。');
    expect(cell(result, 'C4').error).toBe('函数的参数必须是数值。');
    expect(cell(result, 'C5').error).toBe('对数的真数必须大于零。');
    expect(cell(result, 'D3').error).toBe('对数的真数必须大于零。');
    expect(cell(result, 'D4').error).toBe('结果不是有限数字。');
    expect(cell(result, 'D5').error).toBe('结果不是有限数字。');
  });

  it('keeps aggregate functions working on empty ranges', () => {
    const result = evaluateInput({ A1: '=SUM(B1:C2)', A2: '=COUNT(B1:C2)', A3: '=MIN(B1:C2)', A4: '=PRODUCT(B1:C2)', A5: '=MEDIAN(B1:C2)' });
    expect(cell(result, 'A1').value).toBe(0);
    expect(cell(result, 'A2').value).toBe(0);
    expect(cell(result, 'A3').error).toBe('范围中没有可计算的数值。');
    expect(cell(result, 'A4').value).toBe(1);
    expect(cell(result, 'A5').error).toBe('范围中没有可计算的数值。');
  });
});

describe('data table copy and paste', () => {
  it('shifts relative references and keeps absolute markers', () => {
    expect(adjustFormulaReferences('=A1+B$2+$C1+$D$4', 2, 1)).toBe('=B3+C$2+$C3+$D$4');
    expect(adjustFormulaReferences('=SUM(A1:B2)', 1, 1)).toBe('=SUM(B2:C3)');
    expect(adjustFormulaReferences('=$A$1', 3, 2)).toBe('=$A$1');
    expect(adjustFormulaReferences('=1E3+A1', 0, 1)).toBe('=1E3+B1');
    expect(adjustFormulaReferences('=A1', -1, 0)).toBe('=#REF!');
    expect(adjustFormulaReferences('42', 1, 1)).toBe('42');
  });

  it('evaluates a pasted formula against the new location', () => {
    const source = '=A1+B1';
    const pasted = adjustFormulaReferences(source, 1, 0);
    expect(pasted).toBe('=A2+B2');
    const result = evaluateInput({ A1: '1', B1: '2', A2: '10', B2: '20', A3: pasted });
    expect(cell(result, 'A3').value).toBe(30);
    const broken = evaluateInput({ A1: '7', A3: adjustFormulaReferences('=A1', -1, 0) });
    expect(cell(broken, 'A3').error).toBe('引用了无效的单元格。');
  });
});

describe('data table bulk text', () => {
  it('parses TSV, CSV, quoted fields and rejects malformed quotes', () => {
    expect(parseTableText('1\t2\n3\t4')).toEqual({ ok: true, table: { rows: [['1', '2'], ['3', '4']], delimiter: '\t' } });
    expect(parseTableText('1,2\r\n3,4\r\n')).toEqual({ ok: true, table: { rows: [['1', '2'], ['3', '4']], delimiter: ',' } });
    expect(parseTableText('a,"b,c","d""e"\n"line\nbreak",2,3')).toEqual({
      ok: true,
      table: { rows: [['a', 'b,c', 'd"e'], ['line\nbreak', '2', '3']], delimiter: ',' }
    });
    expect(parseTableText('"a\tb"\tc')).toEqual({ ok: true, table: { rows: [['a\tb', 'c']], delimiter: '\t' } });
    expect(parseTableText('a,"b')).toEqual({ ok: false, message: '文本中的引号格式不正确。' });
    expect(parseTableText('a,"b"c')).toEqual({ ok: false, message: '文本中的引号格式不正确。' });
    expect(parseTableText('')).toEqual({ ok: false, message: '请粘贴要导入的 TSV 或 CSV 数据。' });
  });

  it('plans pastes with formula offsets, overwrite counts and truncation', () => {
    const current = createEmptyDataTable();
    current[0][0] = 'old';
    current[1][1] = 'keep';
    const outcome = planTablePaste('2\t=A1+1\n3\t=B1+1', current, 1, 1);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const plan = outcome.plan;
    expect(plan).toMatchObject({ startRow: 1, startCol: 1, sourceRows: 2, sourceColumns: 2, pastedRows: 2, pastedColumns: 2, truncatedRows: 0, truncatedColumns: 0, truncatedCells: 0, overwritten: 1 });
    expect(plan.cells[1][1]).toBe('2');
    expect(plan.cells[1][2]).toBe('=B2+1');
    expect(plan.cells[2][1]).toBe('3');
    expect(plan.cells[2][2]).toBe('=C2+1');
    expect(plan.cells).toHaveLength(TABLE_ROWS);
    expect(plan.cells[0][0]).toBe('old');
    expect(current[1][1]).toBe('keep');
    const evaluated = evaluateDataTable(plan.cells);
    expect(evaluated.cells[1][2].value).toBe(3);
    expect(evaluated.cells[2][2].value).toBe(4);

    const truncated = planTablePaste('7\t8\n9\t10', createEmptyDataTable(), TABLE_ROWS - 1, TABLE_COLUMNS - 1);
    expect(truncated.ok).toBe(true);
    if (truncated.ok) {
      expect(truncated.plan).toMatchObject({ pastedRows: 1, pastedColumns: 1, truncatedRows: 1, truncatedColumns: 1, truncatedCells: 3, overwritten: 0 });
      expect(truncated.plan.cells[TABLE_ROWS - 1][TABLE_COLUMNS - 1]).toBe('7');
    }
    expect(planTablePaste('"bad', createEmptyDataTable(), 0, 0)).toEqual({ ok: false, message: '文本中的引号格式不正确。' });
  });

  it('serializes CSV quoting without changing the default TSV output', () => {
    const grid = createEmptyDataTable();
    grid[0][0] = 'a,b';
    grid[0][1] = 'say "hi"';
    grid[1][0] = 'line\nbreak';
    grid[1][1] = 'plain';
    expect(serializeTableRange(grid, 0, 0, 2, 2)).toContain('a,b\t"say ""hi"""');
    const csv = serializeTableRange(grid, 0, 0, 2, 2, ',');
    expect(csv).toBe('"a,b","say ""hi"""\n"line\nbreak",plain');
    expect(parseTableText(csv)).toEqual({ ok: true, table: { rows: [['a,b', 'say "hi"'], ['line\nbreak', 'plain']], delimiter: ',' } });
  });

  it('finds the used rectangle and serializes quoted TSV', () => {
    const grid = createEmptyDataTable();
    grid[1][1] = '2';
    grid[1][2] = '=B2+1';
    grid[2][1] = '3';
    grid[2][2] = '4';
    expect(usedTableBounds(grid)).toEqual({ startRow: 1, startCol: 1, rows: 2, cols: 2 });
    expect(usedTableBounds(createEmptyDataTable())).toEqual({ startRow: 0, startCol: 0, rows: 0, cols: 0 });
    expect(serializeTableRange(grid, 1, 1, 2, 2)).toBe('2\t=B2+1\n3\t4');

    const special = createEmptyDataTable();
    special[0][0] = '1';
    special[0][1] = 'a\tb';
    special[1][0] = '=A1+1';
    special[1][1] = 'say "hi"\nnow';
    const serialized = serializeTableRange(special, 0, 0, 2, 2);
    expect(serialized).toBe('1\t"a\tb"\n=A1+1\t"say ""hi""\nnow"');
    expect(parseTableText(serialized)).toEqual({
      ok: true,
      table: { rows: [['1', 'a\tb'], ['=A1+1', 'say "hi"\nnow']], delimiter: '\t' }
    });
  });
});

describe('data table selection helpers', () => {
  it('normalizes selection endpoints and clears a rectangular range', () => {
    expect(normalizeTableSelection({ anchorRow: 3, anchorCol: 2, focusRow: 9, focusCol: 9 })).toEqual({ anchorRow: 3, anchorCol: 2, focusRow: 9, focusCol: 9 });
    expect(normalizeTableSelection({ anchorRow: 1, anchorCol: 1 })).toBeNull();
    expect(tableSelectionBounds({ anchorRow: 3, anchorCol: 2, focusRow: 1, focusCol: 4 })).toEqual({ startRow: 1, startCol: 2, endRow: 3, endCol: 4 });
    const grid = createEmptyDataTable(); grid[1][2] = 'B'; grid[1][4] = 'C'; grid[3][2] = 'D';
    const cleared = clearTableRange(grid, 1, 2, 3, 4);
    expect(cleared[1][2]).toBe(''); expect(cleared[1][4]).toBe(''); expect(cleared[3][2]).toBe('');
    expect(grid[1][2]).toBe('B');
  });
});

describe('data table history helpers', () => {
  it('keeps bounded undo snapshots and clears redo on new edits', () => {
    const snapshot = (value: string) => ({ cells: [[value]], selectedRow: 0, selectedCol: 0, selection: null });
    let history = createTableHistory();
    history = pushTableHistory(history, snapshot('a'));
    history = pushTableHistory(history, snapshot('b'));
    const undone = undoTableHistory(history, snapshot('c'));
    expect(undone?.snapshot.cells[0][0]).toBe('b');
    expect(undone?.history.redo).toHaveLength(1);
    const redone = redoTableHistory(undone!.history, undone!.snapshot);
    expect(redone?.snapshot.cells[0][0]).toBe('c');
    expect(redone?.history.redo).toHaveLength(0);
    expect(pushTableHistory(undone!.history, snapshot('d')).redo).toHaveLength(0);
  });
});

describe('dynamic table size', () => {
  it('expands rows and columns and evaluates references in the new area', () => {
    const grid = resizeTable(createEmptyDataTable(), 55, 6);
    expect(grid).toHaveLength(55);
    expect(grid[0]).toHaveLength(6);
    grid[0][5] = '=A1+1';
    grid[0][0] = '4';
    const result = evaluateDataTable(grid);
    expect(result.cells).toHaveLength(55);
    expect(result.cells[0]).toHaveLength(6);
    expect(result.cells[0][5].value).toBe(5);
    expect(cellAddress(0, 5)).toBe('F1');
    expect(columnLabel(25)).toBe('Z');
  });
});
