import { useState } from 'react';
import { Check, Download, RotateCcw } from 'lucide-react';
import { LANGUAGES, TONE_OPTIONS } from '../data/languages';
import type { TranslationRecord, TranslationTone, UserSettings } from '../types/translation';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  history: TranslationRecord[];
  saved: TranslationRecord[];
  onResetAllData: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  history,
  saved,
  onResetAllData,
}: SettingsViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const triggerSavedNotice = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1600);
  };

  const handleUpdate = (patch: Partial<UserSettings>) => {
    onUpdateSettings(patch);
    triggerSavedNotice();
  };

  const handleExportWorkspaceJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      savedTranslations: saved,
      translationHistory: history,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `linguapro-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-[#E5EAF2] rounded-xl divide-y divide-[#E5EAF2]">
        {/* Section 1: Translation Defaults */}
        <section className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-[#14213D]">
                Translation Defaults
              </h2>
              <p className="text-[13px] text-[#667085] mt-0.5">
                Configure your starting language pair and default tone for new workspace sessions.
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#16A34A] shrink-0">
                <Check className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="default-source-lang"
                className="block text-[12px] font-semibold text-[#14213D] mb-1.5"
              >
                Default Source Language
              </label>
              <select
                id="default-source-lang"
                value={settings.defaultSourceLang}
                onChange={(e) => handleUpdate({ defaultSourceLang: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#E5EAF2] bg-[#F7F9FC] text-[13px] text-[#172033] focus:outline-none focus:bg-white focus:border-[#356AE6]"
              >
                <option value="auto">Auto Detect</option>
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="default-target-lang"
                className="block text-[12px] font-semibold text-[#14213D] mb-1.5"
              >
                Default Target Language
              </label>
              <select
                id="default-target-lang"
                value={settings.defaultTargetLang}
                onChange={(e) => handleUpdate({ defaultTargetLang: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#E5EAF2] bg-[#F7F9FC] text-[13px] text-[#172033] focus:outline-none focus:bg-white focus:border-[#356AE6]"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="default-tone"
                className="block text-[12px] font-semibold text-[#14213D] mb-1.5"
              >
                Default Tone
              </label>
              <select
                id="default-tone"
                value={settings.defaultTone}
                onChange={(e) => handleUpdate({ defaultTone: e.target.value as TranslationTone })}
                className="w-full h-9 px-3 rounded-lg border border-[#E5EAF2] bg-[#F7F9FC] text-[13px] text-[#172033] focus:outline-none focus:bg-white focus:border-[#356AE6]"
              >
                {TONE_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Section 2: Workflow Preferences */}
        <section className="p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-[16px] font-semibold text-[#14213D]">
              Workflow & Interface
            </h2>
            <p className="text-[13px] text-[#667085] mt-0.5">
              Customize live translation behavior, linguistic notes, and editor density.
            </p>
          </div>

          <div className="space-y-3">
            <label className="flex items-start justify-between gap-4 cursor-pointer py-1">
              <div>
                <p className="text-[14px] font-medium text-[#172033]">
                  Instant auto-translate while typing
                </p>
                <p className="text-[12px] text-[#667085]">
                  Automatically translates text shortly after you pause typing. Disable for manual Ctrl/Cmd+Enter mode.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoTranslate}
                onChange={(e) => handleUpdate({ autoTranslate: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[#356AE6] rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer py-1">
              <div>
                <p className="text-[14px] font-medium text-[#172033]">
                  Show alternative phrasings & linguistic notes
                </p>
                <p className="text-[12px] text-[#667085]">
                  Displays alternative phrasing suggestions, romanized transliteration, and register notes below translations.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.showLinguisticNotes}
                onChange={(e) => handleUpdate({ showLinguisticNotes: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[#356AE6] rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer py-1">
              <div>
                <p className="text-[14px] font-medium text-[#172033]">
                  Automatically save to Translation History
                </p>
                <p className="text-[12px] text-[#667085]">
                  Keeps a local log of up to 100 recent translations for quick lookup.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoSaveHistory}
                onChange={(e) => handleUpdate({ autoSaveHistory: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[#356AE6] rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer py-1">
              <div>
                <p className="text-[14px] font-medium text-[#172033]">
                  Compact workspace editor height
                </p>
                <p className="text-[12px] text-[#667085]">
                  Reduces vertical editor height so alternative phrasings appear higher on smaller laptop screens.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.compactDensity}
                onChange={(e) => handleUpdate({ compactDensity: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[#356AE6] rounded cursor-pointer shrink-0"
              />
            </label>
          </div>
        </section>

        {/* Section 3: Data Management */}
        <section className="p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-semibold text-[#14213D]">
            Workspace Data
          </h2>
          <p className="text-[13px] text-[#667085] mt-0.5 mb-4">
            Currently storing{' '}
            <span className="font-mono tabular-nums text-[#172033]">{history.length}</span> history{' '}
            {history.length === 1 ? 'entry' : 'entries'} and{' '}
            <span className="font-mono tabular-nums text-[#172033]">{saved.length}</span> saved{' '}
            {saved.length === 1 ? 'phrase' : 'phrases'} in this browser.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportWorkspaceJson}
              className="h-9 px-3.5 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#F7F9FC] text-[13px] font-medium text-[#14213D] inline-flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4 text-[#356AE6]" />
              Export backup (JSON)
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="h-9 px-3.5 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#FEF2F2] hover:border-[#DC2626]/30 hover:text-[#DC2626] text-[13px] font-medium text-[#667085] inline-flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset all local data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAllData();
                    setConfirmReset(false);
                    triggerSavedNotice();
                  }}
                  className="h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-semibold transition-colors"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-9 px-3 rounded-lg border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#667085] hover:text-[#172033]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
