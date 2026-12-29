import type { PersistedState } from './appStore';

/** Zustand persist state version for the local workspace. */
export const PERSIST_VERSION = 2;

/**
 * New installations default to RAD, 14 significant digits and complex roots.
 * Existing v1 workspaces that still had all three old defaults are upgraded
 * once; deliberate non-default choices made by the user are left untouched.
 */
export function migratePersistedState(state: Partial<PersistedState>): Partial<PersistedState> {
  const settings = state.settings;
  if (!settings) return state;
  const hadLegacyDefaults = settings.angleMode === 'DEG' && settings.digits === 12 && settings.solverComplex === false;
  if (!hadLegacyDefaults) return state;
  return {
    ...state,
    settings: { ...settings, angleMode: 'RAD', digits: 14, solverComplex: true },
    solve: state.solve ? { ...state.solve, complex: true } : state.solve
  };
}
