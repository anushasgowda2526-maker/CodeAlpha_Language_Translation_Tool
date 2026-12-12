import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  Globe,
  Menu,
  Search,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { NavSection, UserSettings } from '../types/translation';
import { getLanguageName } from '../data/languages';

interface TopBarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenMobileMenu: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  translate: 'Translate',
  history: 'Translation History',
  saved: 'Saved Translations',
  library: 'Language Library',
  settings: 'Settings',
};

const SEARCH_PLACEHOLDERS: Partial<Record<NavSection, string>> = {
  history: 'Search translation history...',
  saved: 'Search saved phrases or notes...',
  library: 'Search 44+ supported languages...',
};

const AVATAR_URL = '/src/assets/images/avatar_linguapro_user_1796223573175.jpg';

export function TopBar({
  activeSection,
  onNavigate,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
  settings,
  onUpdateSettings,
}: TopBarProps) {
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const prefsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const showSearch = activeSection === 'history' || activeSection === 'saved' || activeSection === 'library';

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (prefsRef.current && !prefsRef.current.contains(e.target as Node)) {
        setPrefsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPrefsOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E5EAF2] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Current Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-[#667085] hover:text-[#172033] hover:bg-[#F7F9FC] transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="font-display text-[18px] sm:text-[20px] font-semibold tracking-tight text-[#14213D] truncate">
          {SECTION_TITLES[activeSection]}
        </h1>
      </div>

      {/* Right: Contextual Search + Quick Preferences + User Profile Menu */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {showSearch && (
          <div className="relative hidden sm:block w-56 md:w-72">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={SEARCH_PLACEHOLDERS[activeSection] ?? 'Search...'}
              aria-label={SEARCH_PLACEHOLDERS[activeSection] ?? 'Search'}
              className="w-full h-9 pl-9 pr-8 text-[13px] bg-[#F7F9FC] border border-[#E5EAF2] rounded-lg text-[#172033] placeholder:text-[#667085] focus:outline-none focus:bg-white focus:border-[#356AE6] focus:ring-2 focus:ring-[#356AE6]/15 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#172033]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Language & Translation Quick Preferences */}
        <div className="relative" ref={prefsRef}>
          <button
            type="button"
            onClick={() => {
              setPrefsOpen((o) => !o);
              setProfileOpen(false);
            }}
            aria-expanded={prefsOpen}
            className="h-9 px-3 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#F7F9FC] text-[13px] font-medium text-[#172033] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#356AE6]" />
            <span className="hidden md:inline">
              {getLanguageName(settings.defaultSourceLang)} → {getLanguageName(settings.defaultTargetLang)}
            </span>
            <span className="md:hidden">Preferences</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#667085]" />
          </button>

          {prefsOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-[#E5EAF2] rounded-xl shadow-lg p-3 z-40">
              <div className="px-2 py-1.5 border-b border-[#E5EAF2] mb-2">
                <p className="text-[13px] font-semibold text-[#14213D]">Translation Preferences</p>
                <p className="text-[12px] text-[#667085]">Quick workspace defaults</p>
              </div>

              <button
                type="button"
                onClick={() => onUpdateSettings({ autoTranslate: !settings.autoTranslate })}
                className="w-full flex items-center justify-between px-2 py-2 rounded-lg hover:bg-[#F7F9FC] text-left transition-colors"
              >
                <div>
                  <p className="text-[13px] font-medium text-[#172033]">Instant auto-translate</p>
                  <p className="text-[11px] text-[#667085]">Translate shortly after typing stops</p>
                </div>
                <span
                  className={`w-5 h-5 rounded flex items-center justify-center border ${
                    settings.autoTranslate
                      ? 'bg-[#356AE6] border-[#356AE6] text-white'
                      : 'border-[#E5EAF2] bg-white'
                  }`}
                >
                  {settings.autoTranslate && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ showLinguisticNotes: !settings.showLinguisticNotes })
                }
                className="w-full flex items-center justify-between px-2 py-2 rounded-lg hover:bg-[#F7F9FC] text-left transition-colors"
              >
                <div>
                  <p className="text-[13px] font-medium text-[#172033]">Linguistic insights</p>
                  <p className="text-[11px] text-[#667085]">Show alternatives & nuance notes</p>
                </div>
                <span
                  className={`w-5 h-5 rounded flex items-center justify-center border ${
                    settings.showLinguisticNotes
                      ? 'bg-[#356AE6] border-[#356AE6] text-white'
                      : 'border-[#E5EAF2] bg-white'
                  }`}
                >
                  {settings.showLinguisticNotes && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ autoSaveHistory: !settings.autoSaveHistory })}
                className="w-full flex items-center justify-between px-2 py-2 rounded-lg hover:bg-[#F7F9FC] text-left transition-colors"
              >
                <div>
                  <p className="text-[13px] font-medium text-[#172033]">Save to history</p>
                  <p className="text-[11px] text-[#667085]">Log translations automatically</p>
                </div>
                <span
                  className={`w-5 h-5 rounded flex items-center justify-center border ${
                    settings.autoSaveHistory
                      ? 'bg-[#356AE6] border-[#356AE6] text-white'
                      : 'border-[#E5EAF2] bg-white'
                  }`}
                >
                  {settings.autoSaveHistory && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>

              <div className="mt-2 pt-2 border-t border-[#E5EAF2]">
                <button
                  type="button"
                  onClick={() => {
                    setPrefsOpen(false);
                    onNavigate('settings');
                  }}
                  className="w-full px-2 py-1.5 text-[12px] font-medium text-[#356AE6] hover:text-[#14213D] text-left rounded-lg hover:bg-[#F7F9FC] transition-colors"
                >
                  Open full settings →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setPrefsOpen(false);
            }}
            aria-expanded={profileOpen}
            aria-label="User profile menu"
            className="h-9 pl-1.5 pr-2.5 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#F7F9FC] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6]"
          >
            {!avatarFailed ? (
              <img
                src={AVATAR_URL}
                alt="Anusha Gowda"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-6 h-6 rounded-md object-cover shrink-0"
              />
            ) : (
              <span className="w-6 h-6 rounded-md bg-[#14213D] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                AG
              </span>
            )}
            <span className="hidden sm:inline text-[13px] font-medium text-[#172033]">
              Anusha Gowda
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#667085]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E5EAF2] rounded-xl shadow-lg p-2 z-40">
              <div className="px-2.5 py-2 border-b border-[#E5EAF2] mb-1.5">
                <p className="text-[13px] font-semibold text-[#14213D]">Anusha Gowda</p>
                <p className="text-[12px] text-[#667085] truncate">anushasgowda2526@gmail.com</p>
                <p className="text-[11px] text-[#667085] mt-1">
                  Workspace Pro · 44 Languages
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('saved');
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-[#172033] hover:bg-[#F7F9FC] transition-colors text-left"
              >
                <Bookmark className="w-4 h-4 text-[#667085]" />
                Saved Translations
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('library');
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-[#172033] hover:bg-[#F7F9FC] transition-colors text-left"
              >
                <Globe className="w-4 h-4 text-[#667085]" />
                Language Library
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('settings');
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-[#172033] hover:bg-[#F7F9FC] transition-colors text-left"
              >
                <Settings className="w-4 h-4 text-[#667085]" />
                Account & Preferences
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
