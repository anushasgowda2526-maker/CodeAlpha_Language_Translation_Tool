import { useCallback, useEffect, useState } from 'react';
import type { SavedCategory, TranslationRecord, UserSettings } from '../types/translation';

const STORAGE_KEYS = {
  history: 'linguapro_history_v1',
  saved: 'linguapro_saved_v1',
  settings: 'linguapro_settings_v1',
} as const;

export const DEFAULT_SETTINGS: UserSettings = {
  defaultSourceLang: 'auto',
  defaultTargetLang: 'es',
  defaultTone: 'standard',
  autoTranslate: true,
  autoSaveHistory: true,
  showLinguisticNotes: true,
  compactDensity: false,
  recentLanguages: ['en', 'es', 'fr', 'de', 'ja'],
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useLinguaStore() {
  const [history, setHistory] = useState<TranslationRecord[]>(() =>
    readStorage<TranslationRecord[]>(STORAGE_KEYS.history, [])
  );
  const [saved, setSaved] = useState<TranslationRecord[]>(() =>
    readStorage<TranslationRecord[]>(STORAGE_KEYS.saved, [])
  );
  const [settings, setSettings] = useState<UserSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<UserSettings>>(STORAGE_KEYS.settings, {}),
  }));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {
      // Ignore quota issues cleanly
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(saved));
    } catch {
      // Ignore quota issues cleanly
    }
  }, [saved]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore quota issues cleanly
    }
  }, [settings]);

  const recordLanguageUsage = useCallback((langCode: string) => {
    if (!langCode || langCode === 'auto') return;
    setSettings((prev) => {
      const nextRecent = [langCode, ...prev.recentLanguages.filter((c) => c !== langCode)].slice(0, 6);
      return { ...prev, recentLanguages: nextRecent };
    });
  }, []);

  const addHistoryEntry = useCallback(
    (entry: Omit<TranslationRecord, 'id' | 'createdAt' | 'isSaved'>): TranslationRecord => {
      const newRecord: TranslationRecord = {
        ...entry,
        id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        isSaved: false,
      };

      setHistory((prev) => {
        const duplicate = prev.find(
          (item) =>
            item.sourceText === entry.sourceText &&
            item.targetLang === entry.targetLang &&
            item.tone === entry.tone &&
            item.translatedText === entry.translatedText
        );
        if (duplicate) {
          return [
            { ...duplicate, createdAt: newRecord.createdAt },
            ...prev.filter((item) => item.id !== duplicate.id),
          ].slice(0, 100);
        }
        return [newRecord, ...prev].slice(0, 100);
      });

      return newRecord;
    },
    []
  );

  const isTranslationSaved = useCallback(
    (sourceText: string, targetLang: string, translatedText: string) => {
      return saved.some(
        (item) =>
          item.sourceText === sourceText &&
          item.targetLang === targetLang &&
          item.translatedText === translatedText
      );
    },
    [saved]
  );

  const toggleSaveTranslation = useCallback(
    (
      entry: Omit<TranslationRecord, 'id' | 'createdAt' | 'isSaved'>,
      category: SavedCategory = 'General'
    ): boolean => {
      let nowSaved = false;
      setSaved((prev) => {
        const existing = prev.find(
          (item) =>
            item.sourceText === entry.sourceText &&
            item.targetLang === entry.targetLang &&
            item.translatedText === entry.translatedText
        );
        if (existing) {
          nowSaved = false;
          return prev.filter((item) => item.id !== existing.id);
        }
        nowSaved = true;
        const record: TranslationRecord = {
          ...entry,
          id: `sv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
          isSaved: true,
          category,
          note: '',
        };
        return [record, ...prev];
      });
      return nowSaved;
    },
    []
  );

  const updateSavedMeta = useCallback(
    (id: string, patch: { category?: SavedCategory; note?: string }) => {
      setSaved((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const removeSavedEntry = useCallback((id: string) => {
    setSaved((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const deleteHistoryEntry = useCallback((id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetAllData = useCallback(() => {
    setHistory([]);
    setSaved([]);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return {
    history,
    saved,
    settings,
    recordLanguageUsage,
    addHistoryEntry,
    isTranslationSaved,
    toggleSaveTranslation,
    updateSavedMeta,
    removeSavedEntry,
    deleteHistoryEntry,
    clearHistory,
    updateSettings,
    resetAllData,
  };
}
