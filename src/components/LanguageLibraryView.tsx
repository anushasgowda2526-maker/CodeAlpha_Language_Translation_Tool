import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { LANGUAGES } from '../data/languages';
import type { LanguageInfo, LanguageRegion } from '../types/translation';

interface LanguageLibraryViewProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectForTranslation: (code: string, role: 'source' | 'target', sampleText?: string) => void;
}

const REGIONS: Array<'All' | LanguageRegion> = [
  'All',
  'European',
  'Asian',
  'Middle Eastern',
  'African & Americas',
];

export function LanguageLibraryView({
  searchQuery,
  onSearchChange,
  onSelectForTranslation,
}: LanguageLibraryViewProps) {
  const [regionFilter, setRegionFilter] = useState<'All' | LanguageRegion>('All');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LANGUAGES.filter((lang) => {
      if (regionFilter !== 'All' && lang.region !== regionFilter) return false;
      if (!q) return true;
      return (
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q) ||
        lang.family.toLowerCase().includes(q) ||
        lang.script.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Mobile Search */}
      <div className="sm:hidden relative">
        <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search 44+ supported languages..."
          className="w-full h-9 pl-9 pr-3 text-[13px] bg-white border border-[#E5EAF2] rounded-lg text-[#172033] placeholder:text-[#667085] focus:outline-none focus:border-[#356AE6]"
        />
      </div>

      {/* Region Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EDF1F7] border border-[#E5EAF2] rounded-xl overflow-x-auto linguapro-scroll">
          {REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${
                regionFilter === region
                  ? 'bg-white text-[#14213D] font-semibold shadow-xs'
                  : 'text-[#667085] hover:text-[#172033]'
              }`}
            >
              {region}
            </button>
          ))}
        </div>

        <span className="text-[12px] text-[#667085] font-mono tabular-nums shrink-0">
          {filtered.length} of {LANGUAGES.length} languages
        </span>
      </div>

      {/* Language Directory Table / Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5EAF2] rounded-xl p-8 text-center">
          <p className="text-[14px] font-medium text-[#172033]">
            No supported languages match "{searchQuery}".
          </p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setRegionFilter('All');
            }}
            className="mt-3 text-[13px] font-medium text-[#356AE6] hover:underline"
          >
            Show all languages
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((lang: LanguageInfo) => (
            <article
              key={lang.code}
              className="bg-white border border-[#E5EAF2] rounded-xl p-4 flex flex-col justify-between hover:border-[#C9D5E8] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] font-semibold text-[#14213D] truncate">
                      {lang.name}
                    </h2>
                    <p
                      dir={lang.direction}
                      className="text-[14px] text-[#356AE6] font-medium mt-0.5 truncate"
                    >
                      {lang.nativeName}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#667085] uppercase shrink-0 pt-0.5">
                    {lang.code}
                  </span>
                </div>

                <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-[12px] text-[#667085] mt-2.5">
                  <span>{lang.family}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lang.script} script</span>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase">{lang.direction}</span>
                </div>

                <p
                  dir={lang.direction}
                  className="mt-3 pt-3 border-t border-[#E5EAF2]/80 text-[13px] text-[#172033] line-clamp-2 leading-relaxed"
                >
                  “{lang.sampleGreeting}”
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E5EAF2]/80 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectForTranslation(lang.code, 'source', lang.sampleGreeting)}
                  className="text-[12px] font-medium text-[#667085] hover:text-[#14213D] transition-colors whitespace-nowrap"
                >
                  Load sample phrase
                </button>
                <button
                  type="button"
                  onClick={() => onSelectForTranslation(lang.code, 'target')}
                  className="h-7 px-2.5 rounded-md bg-[#F7F9FC] hover:bg-[#EEF3FE] border border-[#E5EAF2] text-[12px] font-semibold text-[#14213D] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <span>Translate to {lang.code.toUpperCase()}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#356AE6]" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
