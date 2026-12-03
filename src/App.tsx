import { useCallback, useState } from 'react';
import { HistoryView } from './components/HistoryView';
import { LanguageLibraryView } from './components/LanguageLibraryView';
import { SavedView } from './components/SavedView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { TranslationWorkspace } from './components/TranslationWorkspace';
import { useLinguaStore } from './hooks/useLinguaStore';
import type { NavSection, TranslationRecord, TranslationTone } from './types/translation';

interface WorkspaceDraft {
  sourceText: string;
  sourceLang: string;
  targetLang: string;
  tone: TranslationTone;
  translatedText?: string;
  detectedLangCode?: string;
  detectedLangName?: string;
  transliteration?: string;
  alternatives?: TranslationRecord['alternatives'];
  linguisticNotes?: TranslationRecord['linguisticNotes'];
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('translate');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [workspaceDraft, setWorkspaceDraft] = useState<WorkspaceDraft | null>(null);

  const {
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
  } = useLinguaStore();

  const handleNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    setSearchQuery('');
  }, []);

  const handleOpenInWorkspace = useCallback((record: TranslationRecord) => {
    setWorkspaceDraft({
      sourceText: record.sourceText,
      sourceLang: record.sourceLang,
      targetLang: record.targetLang,
      tone: record.tone,
      translatedText: record.translatedText,
      detectedLangCode: record.detectedLangCode,
      detectedLangName: record.detectedLangName,
      transliteration: record.transliteration,
      alternatives: record.alternatives,
      linguisticNotes: record.linguisticNotes,
    });
    setActiveSection('translate');
  }, []);

  const handleSelectLanguageFromLibrary = useCallback(
    (code: string, role: 'source' | 'target', sampleText?: string) => {
      if (role === 'source') {
        setWorkspaceDraft({
          sourceText: sampleText ?? '',
          sourceLang: code,
          targetLang: code === settings.defaultTargetLang ? 'en' : settings.defaultTargetLang,
          tone: settings.defaultTone,
        });
      } else {
        setWorkspaceDraft({
          sourceText: '',
          sourceLang: settings.defaultSourceLang === code ? 'auto' : settings.defaultSourceLang,
          targetLang: code,
          tone: settings.defaultTone,
        });
      }
      setActiveSection('translate');
    },
    [settings.defaultSourceLang, settings.defaultTargetLang, settings.defaultTone]
  );

  const consumeDraft = useCallback(() => {
    setWorkspaceDraft(null);
  }, []);

  return (
    <div className="min-h-screen flex bg-[#F7F9FC] text-[#172033]">
      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        historyCount={history.length}
        savedCount={saved.length}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          onNavigate={handleNavigate}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          settings={settings}
          onUpdateSettings={updateSettings}
        />

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Keep TranslationWorkspace mounted when hidden or preserve state via CSS? Keeping it mounted preserves in-progress draft when checking History/Library! */}
          <div className={activeSection === 'translate' ? 'block' : 'hidden'}>
            <TranslationWorkspace
              settings={settings}
              onUpdateSettings={updateSettings}
              onRecordLanguageUsage={recordLanguageUsage}
              onAddHistory={addHistoryEntry}
              isTranslationSaved={isTranslationSaved}
              onToggleSave={toggleSaveTranslation}
              externalDraft={workspaceDraft}
              onConsumeExternalDraft={consumeDraft}
            />
          </div>

          {activeSection === 'history' && (
            <HistoryView
              history={history}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenInWorkspace={handleOpenInWorkspace}
              isTranslationSaved={isTranslationSaved}
              onToggleSave={(record) => toggleSaveTranslation(record)}
              onDeleteEntry={deleteHistoryEntry}
              onClearHistory={clearHistory}
              onGoToTranslate={() => handleNavigate('translate')}
            />
          )}

          {activeSection === 'saved' && (
            <SavedView
              saved={saved}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenInWorkspace={handleOpenInWorkspace}
              onUpdateSavedMeta={updateSavedMeta}
              onRemoveSaved={removeSavedEntry}
              onGoToTranslate={() => handleNavigate('translate')}
            />
          )}

          {activeSection === 'library' && (
            <LanguageLibraryView
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectForTranslation={handleSelectLanguageFromLibrary}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={updateSettings}
              history={history}
              saved={saved}
              onResetAllData={resetAllData}
            />
          )}
        </main>
      </div>
    </div>
  );
}
