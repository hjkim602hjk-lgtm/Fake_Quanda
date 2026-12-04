import type { ApiSettings, HistoryEntry, ThemeMode } from '../types/solver.ts';

const THEME_KEY = 'quietsolve.theme';
const SETTINGS_KEY = 'quietsolve.settings';
const HISTORY_KEY = 'quietsolve.history';
const MAX_HISTORY = 15;

export function loadTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === 'light' || val === 'dark' ? val : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#111315' : '#FAF8F4');
    }
  } catch {
    // ignore storage failures
  }
}

export function loadApiSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return { wolframAppId: '', geminiApiKey: '', thinkingLevel: 'HIGH' };
    }
    const parsed = JSON.parse(raw) as Partial<ApiSettings>;
    return {
      wolframAppId: parsed.wolframAppId || '',
      geminiApiKey: parsed.geminiApiKey || '',
      thinkingLevel:
        parsed.thinkingLevel === 'LOW' ||
        parsed.thinkingLevel === 'MEDIUM' ||
        parsed.thinkingLevel === 'HIGH'
          ? parsed.thinkingLevel
          : 'HIGH',
    };
  } catch {
    return { wolframAppId: '', geminiApiKey: '', thinkingLevel: 'HIGH' };
  }
}

export function saveApiSettings(settings: ApiSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)));
  } catch {
    // ignore quota errors
  }
}
