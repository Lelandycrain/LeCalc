import { describe, expect, it } from 'vitest';
import {
  TABLE_COLUMNS,
  TABLE_ROWS,
  adjustFormulaReferences,
  cellAddress,
  createEmptyDataTable,
  createSampleDataTable,
  evaluateDataTable,
  evaluateNumericExpression,
  normalizeDataTable,
  updateTableCell,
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
      A1: '=1/0', A2: '=1+', A3: 'abc', A4: '=', A5: '=Z1', B1: '=FOO(1)',
      B2: '=ABS(1,2)', B3: '=ABS(A1:A2)', B4: '=SQRT(-1)', B5: '=AVERAGE(D1:D2)',
      C1: '=#REF!+1', C2: '=1E3+A1'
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
  });

  it('keeps aggregate functions working on empty ranges', () => {
    const result = evaluateInput({ A1: '=SUM(B1:C2)', A2: '=COUNT(B1:C2)', A3: '=MIN(B1:C2)' });
    expect(cell(result, 'A1').value).toBe(0);
    expect(cell(result, 'A2').value).toBe(0);
    expect(cell(result, 'A3').error).toBe('范围中没有可计算的数值。');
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

describe('numeric expression evaluation with variables', () => {
  it('evaluates arithmetic, functions and A-F variables', () => {
    expect(evaluateNumericExpression('1+2*3')).toMatchObject({ ok: true, value: 7 });
    expect(evaluateNumericExpression('=A*B+1', { A: 2, B: 3 })).toMatchObject({ ok: true, value: 7 });
    expect(evaluateNumericExpression('SUM(1,2,3)')).toMatchObject({ ok: true, value: 6 });
    expect(evaluateNumericExpression('2^3^2')).toMatchObject({ ok: true, value: 512 });
    expect(evaluateNumericExpression('1E3')).toMatchObject({ ok: true, value: 1000 });
    const pi = evaluateNumericExpression('PI');
    expect(pi.ok).toBe(true);
    if (pi.ok) expect(pi.value).toBeCloseTo(Math.PI, 12);
    expect(evaluateNumericExpression('E+1', { E: 5 })).toMatchObject({ ok: true, value: 6 });
  });

  it('reports expression errors and missing variables', () => {
    expect(evaluateNumericExpression('')).toMatchObject({ ok: false });
    expect(evaluateNumericExpression('1/0')).toMatchObject({ ok: false, message: '不能除以零。' });
    expect(evaluateNumericExpression('A+1')).toMatchObject({ ok: false, message: '变量尚未定义。' });
    expect(evaluateNumericExpression('ZZ+1')).toMatchObject({ ok: false });
    expect(evaluateNumericExpression('1+')).toMatchObject({ ok: false });
    expect(evaluateNumericExpression('A1+1', { A: 2 })).toMatchObject({ ok: false, message: '引用了无效的单元格。' });
  });
});

});
