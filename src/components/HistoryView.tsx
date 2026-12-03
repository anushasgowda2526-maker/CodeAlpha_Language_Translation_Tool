import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  History,
  Search,
  Trash2,
} from 'lucide-react';
import { TONE_OPTIONS, getLanguageName } from '../data/languages';
import type { TranslationRecord, TranslationTone } from '../types/translation';

interface HistoryViewProps {
  history: TranslationRecord[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenInWorkspace: (record: TranslationRecord) => void;
  isTranslationSaved: (sourceText: string, targetLang: string, translatedText: string) => boolean;
  onToggleSave: (record: TranslationRecord) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
  onGoToTranslate: () => void;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function HistoryView({
  history,
  searchQuery,
  onSearchChange,
  onOpenInWorkspace,
  isTranslationSaved,
  onToggleSave,
  onDeleteEntry,
  onClearHistory,
  onGoToTranslate,
}: HistoryViewProps) {
  const [toneFilter, setToneFilter] = useState<'all' | TranslationTone>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      if (toneFilter !== 'all' && item.tone !== toneFilter) return false;
      if (!q) return true;
      const srcName = getLanguageName(item.detectedLangCode || item.sourceLang).toLowerCase();
      const tgtName = getLanguageName(item.targetLang).toLowerCase();
      return (
        item.sourceText.toLowerCase().includes(q) ||
        item.translatedText.toLowerCase().includes(q) ||
        srcName.includes(q) ||
        tgtName.includes(q)
      );
    });
  }, [history, searchQuery, toneFilter]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard rejection
    }
  };

  if (history.length === 0) {
    return (
      <div className="bg-white border border-[#E5EAF2] rounded-xl p-10 text-center max-w-xl mx-auto mt-6">
        <div className="w-11 h-11 rounded-xl bg-[#EEF3FE] text-[#356AE6] flex items-center justify-center mx-auto mb-4">
          <History className="w-5 h-5" />
        </div>
        <h2 className="font-display text-[17px] font-semibold text-[#14213D]">
          No translation history yet
        </h2>
        <p className="text-[14px] text-[#667085] mt-1.5 leading-relaxed">
          Completed translations are logged here automatically so you can revisit, copy, or reuse any previous phrasing.
        </p>
        <button
          type="button"
          onClick={onGoToTranslate}
          className="mt-5 h-9 px-4 rounded-lg bg-[#356AE6] hover:bg-[#2A58C7] text-white text-[13px] font-semibold transition-colors"
        >
          Start translating
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mobile Search Input */}
      <div className="sm:hidden relative">
        <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search translation history..."
          className="w-full h-9 pl-9 pr-3 text-[13px] bg-white border border-[#E5EAF2] rounded-lg text-[#172033] placeholder:text-[#667085] focus:outline-none focus:border-[#356AE6]"
        />
      </div>

      {/* Filter & Clear Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EDF1F7] border border-[#E5EAF2] rounded-xl overflow-x-auto linguapro-scroll">
          <button
            type="button"
            onClick={() => setToneFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${
              toneFilter === 'all'
                ? 'bg-white text-[#14213D] font-semibold shadow-xs'
                : 'text-[#667085] hover:text-[#172033]'
            }`}
          >
            All tones
          </button>
          {TONE_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setToneFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${
                toneFilter === t.id
                  ? 'bg-white text-[#14213D] font-semibold shadow-xs'
                  : 'text-[#667085] hover:text-[#172033]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span className="text-[12px] text-[#667085] font-mono tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
          </span>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="h-8 px-3 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#FEF2F2] hover:border-[#DC2626]/30 hover:text-[#DC2626] text-[12px] font-medium text-[#667085] transition-colors whitespace-nowrap"
            >
              Clear history
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="h-8 px-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[12px] font-semibold whitespace-nowrap transition-colors"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-8 px-2.5 rounded-lg border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#667085] hover:text-[#172033]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* History List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5EAF2] rounded-xl p-8 text-center">
          <p className="text-[14px] font-medium text-[#172033]">
            No history entries match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setToneFilter('all');
            }}
            className="mt-3 text-[13px] font-medium text-[#356AE6] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5EAF2] rounded-xl divide-y divide-[#E5EAF2]">
          {filtered.map((item) => {
            const saved = isTranslationSaved(
              item.sourceText,
              item.targetLang,
              item.translatedText
            );
            const srcLabel =
              item.sourceLang === 'auto'
                ? item.detectedLangName || getLanguageName(item.detectedLangCode)
                : getLanguageName(item.sourceLang);
            const tgtLabel = getLanguageName(item.targetLang);

            return (
              <article
                key={item.id}
                className="p-4 sm:px-5 hover:bg-[#FAFBFD] transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 text-[12px] text-[#667085]">
                    <span className="font-semibold text-[#14213D]">
                      {srcLabel} → {tgtLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{item.tone}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatTimestamp(item.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenInWorkspace(item)}
                      title="Open in translation workspace"
                      className="h-7 px-2.5 rounded-md border border-[#E5EAF2] bg-white hover:border-[#356AE6]/40 text-[12px] font-medium text-[#14213D] flex items-center gap-1 transition-colors"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#356AE6]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.translatedText)}
                      aria-label="Copy translation"
                      title="Copy translation"
                      className="p-1.5 rounded-md text-[#667085] hover:text-[#172033] hover:bg-[#F1F5F9] transition-colors"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSave(item)}
                      aria-label={saved ? 'Remove from saved' : 'Save translation'}
                      title={saved ? 'Saved in phrasebook' : 'Save to phrasebook'}
                      className={`p-1.5 rounded-md transition-colors ${
                        saved
                          ? 'text-[#356AE6] bg-[#EEF3FE]'
                          : 'text-[#667085] hover:text-[#172033] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-[#356AE6]' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(item.id)}
                      aria-label="Delete history entry"
                      title="Delete entry"
                      className="p-1.5 rounded-md text-[#667085] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
                  <p className="text-[14px] text-[#667085] line-clamp-2 leading-relaxed">
                    {item.sourceText}
                  </p>
                  <p className="text-[14px] text-[#172033] font-medium line-clamp-2 leading-relaxed">
                    {item.translatedText}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
