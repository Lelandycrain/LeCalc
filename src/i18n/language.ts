export type Language = 'zh' | 'en';

const STORAGE_KEY = 'lecalc-language';
let cached: Language | null = null;

/** Read synchronously so module-level UI data is localized before first render. */
export function getLanguage(): Language {
  if (cached) return cached;
  try {
    cached = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'zh';
  } catch {
    cached = 'zh';
  }
  return cached;
}

export function setLanguage(language: Language): void {
  cached = language;
  try { localStorage.setItem(STORAGE_KEY, language); } catch { /* storage unavailable */ }
  if (typeof document !== 'undefined') document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
}

export function isEnglish(): boolean {
  return getLanguage() === 'en';
}
