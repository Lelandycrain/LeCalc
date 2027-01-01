import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { openDB } from 'idb';
import type { AngleMode, HistoryEntry, MathSuccess, UserFunction } from '../core/math/types';
import { migratePersistedState, PERSIST_VERSION } from './migrateState';
import { DEFAULT_AI_SETTINGS, type AiSettings } from '../lib/aiSolver';
import type { BitWidth, NumBase, ShiftMode } from '../core/domain/programmer';
import { getLanguage } from '../i18n/language';
import type { CopyFormat, DataTableState, GraphExpression, GraphViewport, InkData, MarkdownDelimiter, MatrixState, NoteBlock, NotePage, ProgrammerMemoryEntry, ProgrammerState, Settings, ShareCardData, SharePayload, SolveState, StatsState, StoredUserFunction, Stroke, ThemeSetting } from '../core/model/app';
import { DEFAULT_DATA_TABLE_STATE, DEFAULT_MATRIX_STATE, DEFAULT_PROGRAMMER_STATE, DEFAULT_STATS_STATE } from '../core/model/app';
import { MAX_TABLE_COLUMNS, MAX_TABLE_ROWS, normalizeDataTable, normalizeTableSelection } from '../core/math/dataTable';
import { DEFAULT_SCIENCE_TOOLS_STATE, SCIENCE_TOOL_IDS, type ScienceToolsState } from '../core/math/scienceTools';
export type { CopyFormat, DataTableState, GraphExpression, GraphViewport, InkData, MarkdownDelimiter, MatrixState, NoteBlock, NotePage, ProgrammerMemoryEntry, ProgrammerState, Settings, ShareCardData, SharePayload, SolveState, StatsState, StoredUserFunction, Stroke, ThemeSetting } from '../core/model/app';
export { DEFAULT_DATA_TABLE_STATE, DEFAULT_MATRIX_STATE, DEFAULT_PROGRAMMER_STATE, DEFAULT_STATS_STATE } from '../core/model/app';

export type Workspace = 'calc' | 'solve' | 'graph' | 'notes' | 'convert';
export interface PersistedState {
  settings: Settings;
  calcLatex: string;
  calcSecond: boolean;
  memoryLatex: string | null;
  memoryPlain: string | null;
  solve: SolveState;
  graphExpressions: GraphExpression[];
  graphViewport: GraphViewport;
  traceX: number | null;
  notePages: NotePage[];
  activePageId: string;
  history: HistoryEntry[];
  functions: StoredUserFunction[];
  ai: AiSettings;
  programmer: ProgrammerState;
  stats: StatsState;
  matrixState: MatrixState;
  dataTable: DataTableState;
  scienceTools: ScienceToolsState;
}

export interface AppState extends PersistedState {
  hydrated: boolean;
  shareRequest: SharePayload | null;
  setHydrated: (value: boolean) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setCalcLatex: (value: string) => void;
  setCalcSecond: (value: boolean) => void;
  setMemory: (plain: string, latex: string) => void;
  clearMemory: () => void;
  addHistory: (entry: Omit<HistoryEntry, 'id' | 'createdAt'>) => void;
  removeHistory: (id: string) => void;
  clearHistory: () => void;
  clearHistoryWorkspace: (workspace: HistoryEntry['workspace']) => void;
  setSolveLatex: (latex: string) => void;
  setSolveResult: (result: MathSuccess | null) => void;
  setSolveComplex: (value: boolean) => void;
  setSolveVariable: (value: string) => void;
  updateAi: (patch: Partial<AiSettings>) => void;
  updateProgrammer: (patch: Partial<ProgrammerState>) => void;
  updateStats: (patch: Partial<StatsState>) => void;
  updateMatrixState: (patch: Partial<MatrixState>) => void;
  updateDataTable: (patch: Partial<DataTableState>) => void;
  updateScienceTools: (patch: Partial<ScienceToolsState>) => void;
  addGraphExpression: (latex: string) => string;
  updateGraphExpression: (id: string, patch: Partial<Omit<GraphExpression, 'id'>>) => void;
  removeGraphExpression: (id: string) => void;
  setGraphViewport: (patch: Partial<GraphViewport>) => void;
  setTraceX: (value: number | null) => void;
  upsertFunction: (definition: UserFunction) => StoredUserFunction;
  removeFunction: (name: string) => void;
  clearFunctions: () => void;
  createNotePage: (title?: string) => string;
  deleteNotePage: (id: string) => void;
  renameNotePage: (id: string, title: string) => void;
  setActivePage: (id: string) => void;
  addNoteBlock: (pageId: string, type: NoteBlock['type'], afterBlockId?: string) => string;
  updateNoteBlock: (pageId: string, blockId: string, patch: Partial<NoteBlock>) => void;
  removeNoteBlock: (pageId: string, blockId: string) => void;
  moveNoteBlock: (pageId: string, blockId: string, direction: -1 | 1) => void;
  replaceNotePage: (page: NotePage) => void;
  openShare: (payload: SharePayload) => void;
  closeShare: () => void;
}

export const GRAPH_COLORS = ['#d9541f', '#0e766e', '#6658c7', '#b7791f', '#b4436c', '#3f6ea5'];

export function newId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return prefix + '-' + crypto.randomUUID();
  return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

function english(): boolean {
  return getLanguage() === 'en';
}

function untitledNote(): string {
  return english() ? 'Untitled note' : '未命名笔记';
}

function newNoteTitle(): string {
  return english() ? 'New note' : '新笔记';
}

function makePage(title = untitledNote()): NotePage {
  const now = Date.now();
  return { id: newId('page'), title, blocks: [], createdAt: now, updatedAt: now };
}

function initialPage(): NotePage {
  const now = Date.now();
  const page: NotePage = {
    id: newId('page'),
    title: english() ? 'First Note' : '第一页笔记',
    blocks: [
      { id: newId('block'), type: 'text', text: english() ? 'Record your derivations here. Math blocks calculate automatically, and graph and ink blocks can be inserted at any time.' : '在这里记录推导。数学块会自动计算，图形块和墨迹块可以随时插入。' },
      { id: newId('block'), type: 'math', latex: 'x^2-5x+6=0', result: null }
    ],
    createdAt: now,
    updatedAt: now
  };
  return page;
}

const initialNotePage = initialPage();
const initialSettings: Settings = {
  theme: 'system',
  angleMode: 'RAD',
  digits: 14,
  numberNotation: 'auto',
  defaultCopyFormat: 'markdown-block',
  markdownDelimiter: 'dollar',
  haptics: true,
  solverComplex: true
};

export const DEMO_GRAPH: GraphExpression[] = [
  { id: 'demo-parabola', latex: 'y=x^2', color: GRAPH_COLORS[0], visible: true },
  { id: 'demo-sine', latex: 'y=\\sin(2x)', color: GRAPH_COLORS[1], visible: true }
];

const STATE_STORAGE_KEY = 'lecalc-state-v1';
const LEGACY_STATE_STORAGE_KEY = 'lecal-state-v1';
const LEGACY_STATE_DATABASE = 'lecal-storage';

function rebrandLegacyState(value: string): string {
  return value.replaceAll('LeCal', 'LeCalc');
}

let legacyIndexedState: Promise<string | null> | null = null;
async function readLegacyIndexedState(): Promise<string | null> {
  if (!legacyIndexedState) {
    legacyIndexedState = (async () => {
      try {
        const databases = await (indexedDB as IDBFactory & { databases?: () => Promise<Array<{ name?: string }>> }).databases?.();
        if (!databases?.some(database => database.name === LEGACY_STATE_DATABASE)) return null;
        const legacyDb = await openDB(LEGACY_STATE_DATABASE, 1);
        try {
          const value = await legacyDb.get('kv', LEGACY_STATE_STORAGE_KEY);
          return typeof value === 'string' ? rebrandLegacyState(value) : null;
        } finally {
          legacyDb.close();
        }
      } catch {
        return null;
      }
    })();
  }
  return legacyIndexedState;
}

let dbPromise: Promise<import('idb').IDBPDatabase<unknown>> | null = null;
function getDb() {
  if (!dbPromise) {
    dbPromise = openDB('lecalc-storage', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      }
    });
  }
  return dbPromise;
}

const indexedStorage: StateStorage = {
  async getItem(name) {
    const db = await getDb();
    const value = (await db.get('kv', name)) as string | null | undefined;
    if (value != null || name !== STATE_STORAGE_KEY) return value ?? null;
    // One-time bridge for users who saved notes/history under the old name.
    const legacy = await readLegacyIndexedState();
    if (legacy == null) return null;
    await db.put('kv', legacy, name);
    return legacy;
  },
  async setItem(name, value) {
    const db = await getDb();
    await db.put('kv', value, name);
  },
  async removeItem(name) {
    const db = await getDb();
    await db.delete('kv', name);
  }
};

const fallbackStorage: StateStorage = {
  getItem(name) {
    try {
      const value = localStorage.getItem(name);
      if (value !== null || name !== STATE_STORAGE_KEY) return value;
      // One-time bridge for browsers where IndexedDB is unavailable.
      const legacy = localStorage.getItem(LEGACY_STATE_STORAGE_KEY);
      if (legacy === null) return null;
      const migrated = rebrandLegacyState(legacy);
      localStorage.setItem(name, migrated);
      return migrated;
    } catch { return null; }
  },
  setItem(name, value) {
    try { localStorage.setItem(name, value); } catch { /* storage unavailable */ }
  },
  removeItem(name) {
    try { localStorage.removeItem(name); } catch { /* storage unavailable */ }
  }
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      shareRequest: null,
      settings: initialSettings,
      calcLatex: '',
      calcSecond: false,
      memoryLatex: null,
      memoryPlain: null,
      solve: { latex: '', result: null, complex: true, variable: '' },
      graphExpressions: DEMO_GRAPH,
      graphViewport: { xMin: -10, xMax: 10, yMin: -6.2, yMax: 6.2 },
      traceX: null,
      notePages: [initialNotePage],
      activePageId: initialNotePage.id,
      history: [],
      functions: [],
      ai: DEFAULT_AI_SETTINGS,
      programmer: DEFAULT_PROGRAMMER_STATE,
      stats: DEFAULT_STATS_STATE,
      matrixState: DEFAULT_MATRIX_STATE,
      dataTable: DEFAULT_DATA_TABLE_STATE,
      scienceTools: DEFAULT_SCIENCE_TOOLS_STATE,
      setHydrated: (value) => set({ hydrated: value }),
      updateSettings: (patch) => set(state => ({ settings: { ...state.settings, ...patch } })),
      setCalcLatex: (value) => set({ calcLatex: value }),
      setCalcSecond: (value) => set({ calcSecond: value }),
      setMemory: (plain, latex) => set({ memoryPlain: plain, memoryLatex: latex }),
      clearMemory: () => set({ memoryLatex: null, memoryPlain: null }),
      addHistory: (entry) => set(state => ({
        history: [
          { ...entry, id: newId('history'), createdAt: Date.now() },
          ...state.history
        ].slice(0, 1000)
      })),
      removeHistory: (id) => set(state => ({ history: state.history.filter(e => e.id !== id) })),
      clearHistory: () => set({ history: [] }),
      clearHistoryWorkspace: (workspace) => set(state => ({ history: state.history.filter(entry => entry.workspace !== workspace) })),
      setSolveLatex: (latex) => set(state => ({ solve: { ...state.solve, latex, result: null } })),
      setSolveResult: (result) => set(state => ({ solve: { ...state.solve, result } })),
      setSolveComplex: (complex) => set(state => ({ solve: { ...state.solve, complex }, settings: { ...state.settings, solverComplex: complex } })),
      setSolveVariable: (variable) => set(state => ({ solve: { ...state.solve, variable } })),
      updateAi: (patch) => set(state => ({ ai: { ...state.ai, ...patch } })),
      updateProgrammer: (patch) => set(state => ({ programmer: { ...state.programmer, ...patch } })),
      updateStats: (patch) => set(state => ({ stats: { ...state.stats, ...patch } })),
      updateMatrixState: (patch) => set(state => ({ matrixState: { ...state.matrixState, ...patch } })),
      updateDataTable: (patch) => set(state => ({ dataTable: { ...state.dataTable, ...patch } })),
      updateScienceTools: (patch) => set(state => ({ scienceTools: { ...state.scienceTools, ...patch } })),
      addGraphExpression: (latex) => {
        const state = get();
        const id = newId('graph');
        const color = GRAPH_COLORS[state.graphExpressions.length % GRAPH_COLORS.length];
        set({ graphExpressions: [...state.graphExpressions, { id, latex, color, visible: true }] });
        return id;
      },
      updateGraphExpression: (id, patch) => set(state => ({
        graphExpressions: state.graphExpressions.map(expr => expr.id === id ? { ...expr, ...patch } : expr)
      })),
      removeGraphExpression: (id) => set(state => ({ graphExpressions: state.graphExpressions.filter(expr => expr.id !== id) })),
      setGraphViewport: (patch) => set(state => ({ graphViewport: { ...state.graphViewport, ...patch } })),
      setTraceX: (value) => set({ traceX: value }),
      upsertFunction: (definition) => {
        const state = get();
        const now = Date.now();
        const existing = state.functions.find(fn => fn.name === definition.name);
        if (existing) {
          const next: StoredUserFunction = { ...existing, params: [...definition.params], body: definition.body, updatedAt: now };
          set({ functions: state.functions.map(fn => fn.name === definition.name ? next : fn) });
          return next;
        }
        const created: StoredUserFunction = {
          id: newId('fn'),
          name: definition.name,
          params: [...definition.params],
          body: definition.body,
          createdAt: now,
          updatedAt: now
        };
        set({ functions: [...state.functions, created] });
        return created;
      },
      removeFunction: (name) => set(state => ({ functions: state.functions.filter(fn => fn.name !== name) })),
      clearFunctions: () => set({ functions: [] }),
      createNotePage: (title) => {
        const page = makePage(title || untitledNote());
        set(state => ({ notePages: [...state.notePages, page], activePageId: page.id }));
        return page.id;
      },
      deleteNotePage: (id) => set(state => {
        const remaining = state.notePages.filter(p => p.id !== id);
        if (remaining.length === 0) {
          const fresh = makePage(newNoteTitle());
          return { notePages: [fresh], activePageId: fresh.id };
        }
        return {
          notePages: remaining,
          activePageId: state.activePageId === id ? remaining[remaining.length - 1].id : state.activePageId
        };
      }),
      renameNotePage: (id, title) => set(state => ({
        notePages: state.notePages.map(p => p.id === id ? { ...p, title, updatedAt: Date.now() } : p)
      })),
      setActivePage: (id) => set({ activePageId: id }),
      addNoteBlock: (pageId, type, afterBlockId) => {
        const block: NoteBlock = type === 'math'
          ? { id: newId('block'), type, latex: '', result: null }
          : type === 'graph' ? { id: newId('block'), type, graphExpressions: [] }
          : type === 'ink' ? { id: newId('block'), type, ink: { width: 640, height: 180, strokes: [] } }
          : { id: newId('block'), type, text: '' };
        set(state => ({
          notePages: state.notePages.map(page => {
            if (page.id !== pageId) return page;
            const blocks = [...page.blocks];
            const index = afterBlockId ? blocks.findIndex(b => b.id === afterBlockId) : -1;
            if (index >= 0) blocks.splice(index + 1, 0, block);
            else blocks.push(block);
            return { ...page, blocks, updatedAt: Date.now() };
          })
        }));
        return block.id;
      },
      updateNoteBlock: (pageId, blockId, patch) => set(state => ({
        notePages: state.notePages.map(page => page.id !== pageId ? page : {
          ...page,
          blocks: page.blocks.map(block => block.id === blockId ? { ...block, ...patch } : block),
          updatedAt: Date.now()
        })
      })),
      removeNoteBlock: (pageId, blockId) => set(state => ({
        notePages: state.notePages.map(page => page.id !== pageId ? page : {
          ...page, blocks: page.blocks.filter(block => block.id !== blockId), updatedAt: Date.now()
        })
      })),
      moveNoteBlock: (pageId, blockId, direction) => set(state => ({
        notePages: state.notePages.map(page => {
          if (page.id !== pageId) return page;
          const index = page.blocks.findIndex(b => b.id === blockId);
          const target = index + direction;
          if (index < 0 || target < 0 || target >= page.blocks.length) return page;
          const blocks = [...page.blocks];
          const [item] = blocks.splice(index, 1);
          blocks.splice(target, 0, item);
          return { ...page, blocks, updatedAt: Date.now() };
        })
      })),
      replaceNotePage: (page) => set(state => ({ notePages: state.notePages.map(p => p.id === page.id ? page : p) })),
      openShare: (payload) => set({ shareRequest: payload }),
      closeShare: () => set({ shareRequest: null })
    }),
    {
      name: STATE_STORAGE_KEY,
      version: PERSIST_VERSION,
      migrate: (persisted) => migratePersistedState(persisted as Partial<PersistedState>) as PersistedState,
      storage: createJSONStorage(() => (typeof indexedDB !== 'undefined' ? indexedStorage : fallbackStorage)),
      partialize: (state) => ({
        settings: state.settings,
        calcLatex: state.calcLatex,
        calcSecond: state.calcSecond,
        memoryLatex: state.memoryLatex,
        memoryPlain: state.memoryPlain,
        solve: state.solve,
        graphExpressions: state.graphExpressions,
        graphViewport: state.graphViewport,
        traceX: state.traceX,
        notePages: state.notePages,
        activePageId: state.activePageId,
        history: state.history,
        functions: state.functions,
        ai: state.ai,
        programmer: state.programmer,
        stats: state.stats,
        matrixState: state.matrixState,
        dataTable: state.dataTable,
        scienceTools: state.scienceTools
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedState>;
        const pages = Array.isArray(p.notePages) && p.notePages.length > 0 ? p.notePages : current.notePages;
        const functions = Array.isArray(p.functions)
          ? p.functions.filter(fn => !!fn && typeof fn.name === 'string' && Array.isArray(fn.params) && typeof fn.body === 'string')
          : current.functions;
        const savedTable = p.dataTable;
        const savedRow = savedTable?.selectedRow;
        const savedCol = savedTable?.selectedCol;
        const tableRow = typeof savedRow === 'number' && Number.isInteger(savedRow) && savedRow >= 0 && savedRow < MAX_TABLE_ROWS ? savedRow : 0;
        const tableCol = typeof savedCol === 'number' && Number.isInteger(savedCol) && savedCol >= 0 && savedCol < MAX_TABLE_COLUMNS ? savedCol : 0;
        const savedSelection = normalizeTableSelection(savedTable?.selection);
        const savedClipboard = savedTable?.clipboard;
        const clipboard = savedClipboard
          && typeof savedClipboard.content === 'string'
          && Number.isInteger(savedClipboard.row) && savedClipboard.row >= 0 && savedClipboard.row < MAX_TABLE_ROWS
          && Number.isInteger(savedClipboard.col) && savedClipboard.col >= 0 && savedClipboard.col < MAX_TABLE_COLUMNS
          ? savedClipboard
          : null;
        return {
          ...current,
          ...p,
          functions,
          settings: { ...current.settings, ...(p.settings ?? {}) },
          solve: { ...current.solve, ...(p.solve ?? {}) },
          ai: { ...current.ai, ...(p.ai ?? {}) },
          programmer: { ...current.programmer, ...(p.programmer ?? {}) },
          stats: { ...DEFAULT_STATS_STATE, ...current.stats, ...(p.stats ?? {}) },
          matrixState: { ...DEFAULT_MATRIX_STATE, ...current.matrixState, ...(p.matrixState ?? {}) },
          dataTable: {
            cells: normalizeDataTable(savedTable?.cells ?? current.dataTable.cells),
            selectedRow: tableRow,
            selectedCol: tableCol,
            clipboard,
            selection: savedSelection
          },
          scienceTools: {
            ...DEFAULT_SCIENCE_TOOLS_STATE,
            ...current.scienceTools,
            ...(p.scienceTools ?? {}),
            tool: p.scienceTools && SCIENCE_TOOL_IDS.includes(p.scienceTools.tool) ? p.scienceTools.tool : DEFAULT_SCIENCE_TOOLS_STATE.tool
          },
          notePages: pages,
          activePageId: p.activePageId && pages.some(page => page.id === p.activePageId) ? p.activePageId : pages[0].id
        };
      },
      onRehydrateStorage: () => (state, error) => {
        if (!error) state?.setHydrated(true);
        else state?.setHydrated(true);
      }
    }
  )
);
