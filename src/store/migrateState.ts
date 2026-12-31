import type { PersistedState } from './appStore';

/** Zustand persist state version for the local workspace. */
export const PERSIST_VERSION = 3;

/**
 * New installations default to RAD, 14 significant digits and complex roots.
 * Existing v1 workspaces that still had all three old defaults are upgraded
 * once; deliberate non-default choices made by the user are left untouched.
 */
export function migratePersistedState(state: Partial<PersistedState>): Partial<PersistedState> {
  let next = state;
  const settings = state.settings;
  const hadLegacyDefaults = !!settings && settings.angleMode === 'DEG' && settings.digits === 12 && settings.solverComplex === false;
  if (hadLegacyDefaults) {
    next = {
      ...next,
      settings: { ...settings, angleMode: 'RAD', digits: 14, solverComplex: true },
      solve: state.solve ? { ...state.solve, complex: true } : state.solve
    };
  }
  // v1.15 shipped an empty DeepSeek model and a /v1 base URL. If a user still
  // had those untouched defaults, fill in the v1.16 preset without touching a
  // saved key or any deliberate model/URL choice.
  const ai = next.ai;
  const oldDeepSeekDefaults = !!ai
    && ai.provider === 'deepseek'
    && ai.protocol === 'openai'
    && !ai.model.trim()
    && ai.baseUrl.trim().replace(/\/+$/, '') === 'https://api.deepseek.com/v1';
  if (oldDeepSeekDefaults) {
    next = { ...next, ai: { ...ai, baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' } };
  }
  return next;
}
