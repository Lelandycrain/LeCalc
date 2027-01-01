import type { TableSelection } from './dataTable';

export interface TableSnapshot {
  cells: string[][];
  selectedRow: number;
  selectedCol: number;
  selection: TableSelection | null;
}

export interface TableHistoryState {
  undo: TableSnapshot[];
  redo: TableSnapshot[];
}

export const TABLE_HISTORY_LIMIT = 50;

export function createTableHistory(): TableHistoryState {
  return { undo: [], redo: [] };
}

export function pushTableHistory(history: TableHistoryState, snapshot: TableSnapshot): TableHistoryState {
  const undo = [...history.undo, snapshot];
  if (undo.length > TABLE_HISTORY_LIMIT) undo.shift();
  return { undo, redo: [] };
}

export function undoTableHistory(history: TableHistoryState, current: TableSnapshot): { history: TableHistoryState; snapshot: TableSnapshot } | null {
  if (history.undo.length === 0) return null;
  const snapshot = history.undo[history.undo.length - 1];
  return { history: { undo: history.undo.slice(0, -1), redo: [...history.redo, current] }, snapshot };
}

export function redoTableHistory(history: TableHistoryState, current: TableSnapshot): { history: TableHistoryState; snapshot: TableSnapshot } | null {
  if (history.redo.length === 0) return null;
  const snapshot = history.redo[history.redo.length - 1];
  return { history: { undo: [...history.undo, current], redo: history.redo.slice(0, -1) }, snapshot };
}
