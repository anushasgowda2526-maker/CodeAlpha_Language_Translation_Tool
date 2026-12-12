import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  Download,
  Search,
  Trash2,
} from 'lucide-react';
import { getLanguageName } from '../data/languages';
import type { SavedCategory, TranslationRecord } from '../types/translation';

interface SavedViewProps {
  saved: TranslationRecord[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenInWorkspace: (record: TranslationRecord) => void;
  onUpdateSavedMeta: (id: string, patch: { category?: SavedCategory; note?: string }) => void;
  onRemoveSaved: (id: string) => void;
  onGoToTranslate: () => void;
}

const CATEGORIES: Array<'All' | SavedCategory> = [
  'All',
  'General',
  'Business',
  'Travel',
  'Technical',
  'Legal',
];

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function SavedView({
  saved,
  searchQuery,
  onSearchChange,
  onOpenInWorkspace,
  onUpdateSavedMeta,
  onRemoveSaved,
  onGoToTranslate,
}: SavedViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | SavedCategory>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return saved.filter((item) => {
      const cat = item.category ?? 'General';
      if (categoryFilter !== 'All' && cat !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.sourceText.toLowerCase().includes(q) ||
        item.translatedText.toLowerCase().includes(q) ||
        (item.note ?? '').toLowerCase().includes(q) ||
        getLanguageName(item.detectedLangCode || item.sourceLang).toLowerCase().includes(q) ||
        getLanguageName(item.targetLang).toLowerCase().includes(q)
      );
    });
  }, [saved, searchQuery, categoryFilter]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) return;
    const headers = ['Source Language', 'Target Language', 'Category', 'Source Text', 'Translated Text', 'Note'];
    const rows = filtered.map((item) => [
      escapeCsvCell(item.detectedLangName || getLanguageName(item.sourceLang)),
      escapeCsvCell(getLanguageName(item.targetLang)),
      escapeCsvCell(item.category ?? 'General'),
      escapeCsvCell(item.sourceText),
      escapeCsvCell(item.translatedText),
      escapeCsvCell(item.note ?? ''),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `linguapro-phrasebook-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (saved.length === 0) {
    return (
      <div className="bg-white border border-[#E5EAF2] rounded-xl p-10 text-center max-w-xl mx-auto mt-6">
        <div className="w-11 h-11 rounded-xl bg-[#EEF3FE] text-[#356AE6] flex items-center justify-center mx-auto mb-4">
          <Bookmark className="w-5 h-5" />
        </div>
        <h2 className="font-display text-[17px] font-semibold text-[#14213D]">
          Your phrasebook is empty
        </h2>
        <p className="text-[14px] text-[#667085] mt-1.5 leading-relaxed">
          Click Save on any translation in the workspace or history to build a reusable multilingual glossary with notes and CSV export.
        </p>
        <button
          type="button"
          onClick={onGoToTranslate}
          className="mt-5 h-9 px-4 rounded-lg bg-[#356AE6] hover:bg-[#2A58C7] text-white text-[13px] font-semibold transition-colors"
        >
          Go to workspace
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mobile search */}
      <div className="sm:hidden relative">
        <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search saved phrases or notes..."
          className="w-full h-9 pl-9 pr-3 text-[13px] bg-white border border-[#E5EAF2] rounded-lg text-[#172033] placeholder:text-[#667085] focus:outline-none focus:border-[#356AE6]"
        />
      </div>

      {/* Category Filter & Export Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EDF1F7] border border-[#E5EAF2] rounded-xl overflow-x-auto linguapro-scroll">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'bg-white text-[#14213D] font-semibold shadow-xs'
                  : 'text-[#667085] hover:text-[#172033]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span className="text-[12px] text-[#667085] font-mono tabular-nums">
            {filtered.length} saved
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-8 px-3 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#F7F9FC] disabled:opacity-40 text-[12px] font-medium text-[#14213D] flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#356AE6]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5EAF2] rounded-xl p-8 text-center">
          <p className="text-[14px] font-medium text-[#172033]">
            No saved translations match your search.
          </p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setCategoryFilter('All');
            }}
            className="mt-3 text-[13px] font-medium text-[#356AE6] hover:underline"
          >
            Show all saved translations
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5EAF2] rounded-xl divide-y divide-[#E5EAF2]">
          {filtered.map((item) => {
            const srcLabel =
              item.sourceLang === 'auto'
                ? item.detectedLangName || getLanguageName(item.detectedLangCode)
                : getLanguageName(item.sourceLang);
            const tgtLabel = getLanguageName(item.targetLang);
            const isEditingNote = editingNoteId === item.id;

            return (
              <article key={item.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-[12px] text-[#667085]">
                    <span className="font-semibold text-[#14213D]">
                      {srcLabel} → {tgtLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <select
                      aria-label="Phrase category"
                      value={item.category ?? 'General'}
                      onChange={(e) =>
                        onUpdateSavedMeta(item.id, {
                          category: e.target.value as SavedCategory,
                        })
                      }
                      className="bg-transparent text-[12px] font-medium text-[#356AE6] focus:outline-none cursor-pointer"
                    >
                      {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{item.tone}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenInWorkspace(item)}
                      className="h-7 px-2.5 rounded-md border border-[#E5EAF2] bg-white hover:border-[#356AE6]/40 text-[12px] font-medium text-[#14213D] flex items-center gap-1 transition-colors"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#356AE6]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.translatedText)}
                      aria-label="Copy saved translation"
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
                      onClick={() => onRemoveSaved(item.id)}
                      aria-label="Remove from phrasebook"
                      className="p-1.5 rounded-md text-[#667085] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
                  <div>
                    <p className="text-[14px] text-[#667085] leading-relaxed whitespace-pre-wrap">
                      {item.sourceText}
                    </p>
                  </div>
                  <div>
                    <p className="text-[15px] text-[#172033] font-medium leading-relaxed whitespace-pre-wrap">
                      {item.translatedText}
                    </p>
                    {item.transliteration && (
                      <p className="text-[12px] font-mono text-[#667085] mt-1">
                        {item.transliteration}
                      </p>
                    )}
                  </div>
                </div>

                {/* Inline Personal Note */}
                <div className="mt-3 pt-2.5 border-t border-[#E5EAF2]/80">
                  {isEditingNote ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onUpdateSavedMeta(item.id, { note: noteDraft.trim() });
                            setEditingNoteId(null);
                          }
                        }}
                        placeholder="Add a usage note or context reminder..."
                        autoFocus
                        className="flex-1 h-8 px-2.5 text-[12px] bg-[#F7F9FC] border border-[#E5EAF2] rounded-lg text-[#172033] focus:outline-none focus:border-[#356AE6]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSavedMeta(item.id, { note: noteDraft.trim() });
                          setEditingNoteId(null);
                        }}
                        className="h-8 px-3 rounded-lg bg-[#14213D] text-white text-[12px] font-medium"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(null)}
                        className="h-8 px-2.5 rounded-lg text-[12px] text-[#667085] hover:text-[#172033]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteId(item.id);
                        setNoteDraft(item.note ?? '');
                      }}
                      className="text-[12px] text-[#667085] hover:text-[#14213D] text-left transition-colors"
                    >
                      {item.note ? (
                        <span>
                          <span className="font-medium text-[#14213D]">Note:</span> {item.note}
                        </span>
                      ) : (
                        <span className="hover:underline">+ Add note</span>
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
