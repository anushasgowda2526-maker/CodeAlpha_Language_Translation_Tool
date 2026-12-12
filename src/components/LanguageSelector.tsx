import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Sparkles } from 'lucide-react';
import { LANGUAGES, getLanguageByCode } from '../data/languages';

interface LanguageSelectorProps {
  value: string;
  onChange: (code: string) => void;
  includeAuto?: boolean;
  detectedCode?: string;
  detectedName?: string;
  recentLanguages?: string[];
  excludeCode?: string;
  label: string;
}

export function LanguageSelector({
  value,
  onChange,
  includeAuto = false,
  detectedCode,
  detectedName,
  recentLanguages = [],
  excludeCode,
  label,
}: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const availableLanguages = useMemo(() => {
    return LANGUAGES.filter((lang) => lang.code !== excludeCode);
  }, [excludeCode]);

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return availableLanguages;
    return availableLanguages.filter(
      (lang) =>
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q)
    );
  }, [availableLanguages, query]);

  const recentItems = useMemo(() => {
    if (query.trim()) return [];
    return recentLanguages
      .map((code) => availableLanguages.find((l) => l.code === code))
      .filter((l): l is NonNullable<typeof l> => Boolean(l))
      .slice(0, 4);
  }, [availableLanguages, query, recentLanguages]);

  const selectedInfo = value === 'auto' ? undefined : getLanguageByCode(value);

  const buttonPrimaryLabel =
    value === 'auto'
      ? detectedName
        ? `Auto · ${detectedName}`
        : 'Auto Detect'
      : selectedInfo?.name ?? value;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className="h-9 px-3 rounded-lg bg-[#F7F9FC] hover:bg-[#EEF3FE] border border-[#E5EAF2] text-[13px] font-semibold text-[#14213D] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6]"
      >
        {value === 'auto' && <Sparkles className="w-3.5 h-3.5 text-[#356AE6] shrink-0" />}
        <span className="truncate max-w-[165px]">{buttonPrimaryLabel}</span>
        {value !== 'auto' && selectedInfo && (
          <span className="hidden sm:inline font-mono text-[11px] font-medium text-[#667085] uppercase">
            {selectedInfo.code}
          </span>
        )}
        {value === 'auto' && detectedCode && (
          <span className="hidden sm:inline font-mono text-[11px] font-medium text-[#356AE6] uppercase">
            {detectedCode}
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#667085] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute left-0 mt-2 w-72 sm:w-80 bg-white border border-[#E5EAF2] rounded-xl shadow-xl z-40 overflow-hidden"
        >
          {/* Search box */}
          <div className="p-2.5 border-b border-[#E5EAF2]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#667085] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search language or ISO code..."
                className="w-full h-8 pl-8 pr-3 text-[13px] bg-[#F7F9FC] border border-[#E5EAF2] rounded-lg text-[#172033] placeholder:text-[#667085] focus:outline-none focus:bg-white focus:border-[#356AE6]"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto linguapro-scroll p-1.5">
            {includeAuto && (!query.trim() || 'auto detect'.includes(query.trim().toLowerCase())) && (
              <button
                type="button"
                role="option"
                aria-selected={value === 'auto'}
                onClick={() => {
                  onChange('auto');
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors mb-1 ${
                  value === 'auto'
                    ? 'bg-[#EEF3FE] text-[#14213D]'
                    : 'hover:bg-[#F7F9FC] text-[#172033]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#356AE6] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold">Auto Detect</p>
                    <p className="text-[11px] text-[#667085]">Identify source language automatically</p>
                  </div>
                </div>
                {value === 'auto' && <Check className="w-4 h-4 text-[#356AE6] shrink-0" />}
              </button>
            )}

            {recentItems.length > 0 && (
              <div className="mb-1.5">
                <p className="px-2.5 py-1 text-[11px] font-medium text-[#667085]">Recent</p>
                {recentItems.map((lang) => {
                  const selected = value === lang.code;
                  return (
                    <button
                      key={`recent-${lang.code}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChange(lang.code);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                        selected
                          ? 'bg-[#EEF3FE] text-[#14213D]'
                          : 'hover:bg-[#F7F9FC] text-[#172033]'
                      }`}
                    >
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="text-[13px] font-medium truncate">{lang.name}</span>
                        <span className="text-[12px] text-[#667085] truncate">{lang.nativeName}</span>
                      </div>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-[11px] text-[#667085] uppercase">
                          {lang.code}
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#356AE6]" />}
                      </span>
                    </button>
                  );
                })}
                <div className="my-1.5 border-t border-[#E5EAF2]" />
              </div>
            )}

            <p className="px-2.5 py-1 text-[11px] font-medium text-[#667085]">
              {query.trim() ? 'Matching languages' : 'All languages'}
            </p>

            {filteredLanguages.length === 0 ? (
              <div className="px-3 py-6 text-center text-[13px] text-[#667085]">
                No languages match "{query}".
              </div>
            ) : (
              filteredLanguages.map((lang) => {
                const selected = value === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(lang.code);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                      selected
                        ? 'bg-[#EEF3FE] text-[#14213D]'
                        : 'hover:bg-[#F7F9FC] text-[#172033]'
                    }`}
                  >
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="text-[13px] font-medium truncate">{lang.name}</span>
                      <span className="text-[12px] text-[#667085] truncate">{lang.nativeName}</span>
                    </div>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {lang.direction === 'rtl' && (
                        <span className="font-mono text-[10px] text-[#667085]">RTL</span>
                      )}
                      <span className="font-mono text-[11px] text-[#667085] uppercase">
                        {lang.code}
                      </span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#356AE6]" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
