import { describe, expect, it } from 'vitest';
import type { PersistedState } from './appStore';
import { migratePersistedState, PERSIST_VERSION } from './migrateState';

function legacyState(overrides: { angleMode?: 'DEG' | 'RAD'; digits?: number; solverComplex?: boolean } = {}): Partial<PersistedState> {
  return {
    settings: {
      theme: 'system',
      angleMode: overrides.angleMode ?? 'DEG',
      digits: overrides.digits ?? 12,
      numberNotation: 'auto',
      defaultCopyFormat: 'markdown-block',
      markdownDelimiter: 'dollar',
      haptics: true,
      solverComplex: overrides.solverComplex ?? false
    },
    solve: { latex: '', result: null, complex: false, variable: '' },
    calcLatex: '1+1',
    notePages: []
  };
}

describe('workspace defaults migration', () => {
  it('moves old default settings to RAD, 14 digits and complex roots', () => {
    expect(PERSIST_VERSION).toBe(3);
    const migrated = migratePersistedState(legacyState());
    expect(migrated.settings).toMatchObject({ angleMode: 'RAD', digits: 14, solverComplex: true });
    expect(migrated.solve?.complex).toBe(true);
    expect(migrated.calcLatex).toBe('1+1');
    expect(migrated.notePages).toEqual([]);
  });

  it('preserves user choices that are not the legacy defaults', () => {
    const customDigits = legacyState({ digits: 10 });
    expect(migratePersistedState(customDigits)).toBe(customDigits);
    const alreadyRad = legacyState({ angleMode: 'RAD' });
    expect(migratePersistedState(alreadyRad)).toBe(alreadyRad);
    const complexOn = legacyState({ solverComplex: true });
    expect(migratePersistedState(complexOn)).toBe(complexOn);
  });

  it('upgrades untouched v1.15 DeepSeek defaults while keeping the saved key', () => {
    const state = {
      ai: {
        provider: 'deepseek',
        protocol: 'openai' as const,
        baseUrl: 'https://api.deepseek.com/v1',
        model: '',
        apiKey: 'sk-keep'
      }
    };
    const migrated = migratePersistedState(state);
    expect(migrated.ai).toEqual({
      provider: 'deepseek',
      protocol: 'openai',
      baseUrl: 'https://api.deepseek.com',
      model: 'deepseek-flash',
      apiKey: 'sk-keep'
    });
  });

  it('preserves deliberate AI provider settings', () => {
    const state = {
      ai: {
        provider: 'deepseek',
        protocol: 'openai' as const,
        baseUrl: 'https://api.deepseek.com/v1',
        model: 'deepseek-chat',
        apiKey: 'sk-keep'
      }
    };
    expect(migratePersistedState(state)).toBe(state);
  });
});
