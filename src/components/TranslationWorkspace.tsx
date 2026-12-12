import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Bookmark,
  Check,
  ClipboardPaste,
  Copy,
  FileText,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  SAMPLE_PHRASES,
  TONE_OPTIONS,
  getLanguageByCode,
  getLanguageName,
} from '../data/languages';
import { detectLanguage, translateText } from '../services/translationApi';
import type {
  AlternativeTranslation,
  TranslationRecord,
  TranslationTone,
  UserSettings,
} from '../types/translation';
import { LanguageSelector } from './LanguageSelector';

interface WorkspaceDraft {
  sourceText: string;
  sourceLang: string;
  targetLang: string;
  tone: TranslationTone;
  translatedText?: string;
  detectedLangCode?: string;
  detectedLangName?: string;
  transliteration?: string;
  alternatives?: AlternativeTranslation[];
  linguisticNotes?: string[];
}

interface TranslationWorkspaceProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onRecordLanguageUsage: (code: string) => void;
  onAddHistory: (entry: Omit<TranslationRecord, 'id' | 'createdAt' | 'isSaved'>) => void;
  isTranslationSaved: (sourceText: string, targetLang: string, translatedText: string) => boolean;
  onToggleSave: (entry: Omit<TranslationRecord, 'id' | 'createdAt' | 'isSaved'>) => boolean;
  externalDraft: WorkspaceDraft | null;
  onConsumeExternalDraft: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function TranslationWorkspace({
  settings,
  onUpdateSettings,
  onRecordLanguageUsage,
  onAddHistory,
  isTranslationSaved,
  onToggleSave,
  externalDraft,
  onConsumeExternalDraft,
}: TranslationWorkspaceProps) {
  const [sourceText, setSourceText] = useState('');
  const [sourceLang, setSourceLang] = useState(settings.defaultSourceLang);
  const [targetLang, setTargetLang] = useState(settings.defaultTargetLang);
  const [tone, setTone] = useState<TranslationTone>(settings.defaultTone);

  const [translatedText, setTranslatedText] = useState('');
  const [detectedLangCode, setDetectedLangCode] = useState('');
  const [detectedLangName, setDetectedLangName] = useState('');
  const [transliteration, setTransliteration] = useState('');
  const [alternatives, setAlternatives] = useState<AlternativeTranslation[]>([]);
  const [linguisticNotes, setLinguisticNotes] = useState<string[]>([]);

  const [isTranslating, setIsTranslating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState(false);
  const [copiedAltIndex, setCopiedAltIndex] = useState<number | null>(null);
  const [swapRotated, setSwapRotated] = useState(false);
  const [speakingSide, setSpeakingSide] = useState<'source' | 'target' | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [transientNotice, setTransientNotice] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const detectAbortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const skipNextAutoTranslateRef = useRef(false);

  const showNotice = useCallback((msg: string) => {
    setTransientNotice(msg);
    setTimeout(() => {
      setTransientNotice((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  // Load external draft when navigating from History, Saved, or Language Library
  useEffect(() => {
    if (!externalDraft) return;
    skipNextAutoTranslateRef.current = Boolean(externalDraft.translatedText);
    setSourceText(externalDraft.sourceText);
    setSourceLang(externalDraft.sourceLang);
    setTargetLang(externalDraft.targetLang);
    setTone(externalDraft.tone);
    setTranslatedText(externalDraft.translatedText ?? '');
    setDetectedLangCode(externalDraft.detectedLangCode ?? '');
    setDetectedLangName(externalDraft.detectedLangName ?? '');
    setTransliteration(externalDraft.transliteration ?? '');
    setAlternatives(externalDraft.alternatives ?? []);
    setLinguisticNotes(externalDraft.linguisticNotes ?? []);
    setErrorMsg(null);
    onConsumeExternalDraft();
  }, [externalDraft, onConsumeExternalDraft]);

  // Cleanup speech synthesis & recognition on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      detectAbortRef.current?.abort();
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const executeTranslation = useCallback(
    async (
      textToTranslate: string,
      srcLang: string,
      tgtLang: string,
      selectedTone: TranslationTone
    ) => {
      const trimmed = textToTranslate.trim();
      if (!trimmed) {
        setTranslatedText('');
        setTransliteration('');
        setAlternatives([]);
        setLinguisticNotes([]);
        setErrorMsg(null);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsTranslating(true);
      setErrorMsg(null);

      try {
        const result = await translateText(
          {
            text: textToTranslate,
            sourceLang: srcLang,
            targetLang: tgtLang,
            tone: selectedTone,
            includeNotes: settings.showLinguisticNotes,
          },
          controller.signal
        );

        if (controller.signal.aborted) return;

        setTranslatedText(result.translatedText);
        setDetectedLangCode(result.detectedLanguageCode);
        setDetectedLangName(result.detectedLanguageName);
        setTransliteration(result.transliteration);
        setAlternatives(result.alternatives);
        setLinguisticNotes(result.linguisticNotes);

        onRecordLanguageUsage(tgtLang);
        if (srcLang !== 'auto') {
          onRecordLanguageUsage(srcLang);
        } else if (result.detectedLanguageCode) {
          onRecordLanguageUsage(result.detectedLanguageCode);
        }

        if (settings.autoSaveHistory && result.translatedText.trim()) {
          onAddHistory({
            sourceText: textToTranslate,
            translatedText: result.translatedText,
            sourceLang: srcLang,
            detectedLangCode: result.detectedLanguageCode,
            detectedLangName: result.detectedLanguageName,
            targetLang: tgtLang,
            tone: selectedTone,
            transliteration: result.transliteration,
            alternatives: result.alternatives,
            linguisticNotes: result.linguisticNotes,
          });
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to translate text right now.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsTranslating(false);
        }
      }
    },
    [onAddHistory, onRecordLanguageUsage, settings.autoSaveHistory, settings.showLinguisticNotes]
  );

  // Debounced auto-translate when enabled
  useEffect(() => {
    if (skipNextAutoTranslateRef.current) {
      skipNextAutoTranslateRef.current = false;
      return;
    }

    const trimmed = sourceText.trim();
    if (!trimmed) {
      abortRef.current?.abort();
      setTranslatedText('');
      setDetectedLangCode('');
      setDetectedLangName('');
      setTransliteration('');
      setAlternatives([]);
      setLinguisticNotes([]);
      setErrorMsg(null);
      setIsTranslating(false);
      return;
    }

    if (settings.autoTranslate) {
      const timer = setTimeout(() => {
        executeTranslation(sourceText, sourceLang, targetLang, tone);
      }, 650);
      return () => clearTimeout(timer);
    }

    // When manual mode is active and sourceLang is auto, still run lightweight detection
    if (!settings.autoTranslate && sourceLang === 'auto' && trimmed.length >= 6) {
      const timer = setTimeout(async () => {
        detectAbortRef.current?.abort();
        const controller = new AbortController();
        detectAbortRef.current = controller;
        try {
          const detected = await detectLanguage(trimmed, controller.signal);
          if (!controller.signal.aborted) {
            setDetectedLangCode(detected.languageCode);
            setDetectedLangName(detected.languageName);
          }
        } catch {
          // Non-blocking detection hint
        }
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [sourceText, sourceLang, targetLang, tone, settings.autoTranslate, executeTranslation]);

  const handleSwapLanguages = () => {
    const effectiveSource = sourceLang === 'auto' ? detectedLangCode || 'en' : sourceLang;
    if (effectiveSource === targetLang) return;

    setSwapRotated((r) => !r);
    skipNextAutoTranslateRef.current = false;

    const nextSource = targetLang;
    const nextTarget = effectiveSource;
    setSourceLang(nextSource);
    setTargetLang(nextTarget);
    setDetectedLangCode('');
    setDetectedLangName('');

    if (translatedText.trim()) {
      setSourceText(translatedText);
      setTranslatedText('');
      setTransliteration('');
      setAlternatives([]);
      setLinguisticNotes([]);
    }
  };

  const handleClear = () => {
    abortRef.current?.abort();
    setSourceText('');
    setTranslatedText('');
    setDetectedLangCode('');
    setDetectedLangName('');
    setTransliteration('');
    setAlternatives([]);
    setLinguisticNotes([]);
    setErrorMsg(null);
    setIsTranslating(false);
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setSourceText(clip.slice(0, 10000));
      } else {
        showNotice('Clipboard is empty');
      }
    } catch {
      showNotice('Clipboard access blocked — use Ctrl/Cmd+V inside the editor');
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      showNotice('File is too large (max 200 KB plain text)');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (content.trim()) {
        setSourceText(content.slice(0, 10000));
        showNotice(`Loaded ${file.name}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleToggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      showNotice('Voice dictation is not supported in this browser');
      return;
    }

    const recognition = new SpeechRec();
    const langInfo =
      sourceLang !== 'auto'
        ? getLanguageByCode(sourceLang)
        : detectedLangCode
          ? getLanguageByCode(detectedLangCode)
          : undefined;
    recognition.lang = langInfo?.speechCode ?? 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0]?.transcript ?? '')
        .join(' ')
        .trim();
      if (transcript) {
        setSourceText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      showNotice('Microphone access denied or unavailable');
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleSpeak = (side: 'source' | 'target') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showNotice('Text-to-speech is unavailable in this browser');
      return;
    }

    if (speakingSide === side) {
      window.speechSynthesis.cancel();
      setSpeakingSide(null);
      return;
    }

    const text = side === 'source' ? sourceText.trim() : translatedText.trim();
    if (!text) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const code =
      side === 'source'
        ? sourceLang === 'auto'
          ? detectedLangCode || 'en'
          : sourceLang
        : targetLang;
    const langInfo = getLanguageByCode(code);
    utterance.lang = langInfo?.speechCode ?? code;
    utterance.onend = () => setSpeakingSide(null);
    utterance.onerror = () => setSpeakingSide(null);

    setSpeakingSide(side);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopyTarget = async () => {
    if (!translatedText.trim()) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopiedTarget(true);
      setTimeout(() => setCopiedTarget(false), 1800);
    } catch {
      showNotice('Copy failed — select text manually');
    }
  };

  const handleCopyAlternative = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAltIndex(idx);
      setTimeout(() => setCopiedAltIndex(null), 1500);
    } catch {
      showNotice('Copy failed');
    }
  };

  const handleSaveCurrent = () => {
    if (!sourceText.trim() || !translatedText.trim()) return;
    const savedNow = onToggleSave({
      sourceText,
      translatedText,
      sourceLang,
      detectedLangCode: detectedLangCode || (sourceLang === 'auto' ? 'en' : sourceLang),
      detectedLangName: detectedLangName || getLanguageName(sourceLang),
      targetLang,
      tone,
      transliteration,
      alternatives,
      linguisticNotes,
    });
    showNotice(savedNow ? 'Saved to phrasebook' : 'Removed from phrasebook');
  };

  const isSaved = useMemo(() => {
    if (!sourceText.trim() || !translatedText.trim()) return false;
    return isTranslationSaved(sourceText, targetLang, translatedText);
  }, [isTranslationSaved, sourceText, targetLang, translatedText]);

  const sourceDirection = useMemo(() => {
    const code = sourceLang === 'auto' ? detectedLangCode : sourceLang;
    return getLanguageByCode(code)?.direction ?? 'ltr';
  }, [sourceLang, detectedLangCode]);

  const targetDirection = useMemo(() => {
    return getLanguageByCode(targetLang)?.direction ?? 'ltr';
  }, [targetLang]);

  const sourceCharCount = sourceText.length;
  const sourceWordCount = sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0;
  const targetCharCount = translatedText.length;
  const targetWordCount = translatedText.trim() ? translatedText.trim().split(/\s+/).length : 0;

  const canSwap = sourceLang !== 'auto' || Boolean(detectedLangCode);

  return (
    <div className="space-y-5">
      {/* Workspace Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Tone Segmented Selector */}
        <div
          className="flex items-center gap-1 p-1 bg-[#EDF1F7] border border-[#E5EAF2] rounded-xl overflow-x-auto linguapro-scroll"
          role="group"
          aria-label="Translation tone"
        >
          {TONE_OPTIONS.map((item) => {
            const active = tone === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTone(item.id)}
                title={item.description}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6] ${
                  active
                    ? 'bg-white text-[#14213D] font-semibold shadow-[0_1px_2px_rgba(20,33,61,0.08)]'
                    : 'text-[#667085] hover:text-[#172033]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Right Workspace Controls */}
        <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0">
          {transientNotice && (
            <span className="text-[12px] font-medium text-[#356AE6] whitespace-nowrap">
              {transientNotice}
            </span>
          )}

          <button
            type="button"
            onClick={() => onUpdateSettings({ autoTranslate: !settings.autoTranslate })}
            className="h-9 px-3 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#F7F9FC] text-[13px] font-medium text-[#172033] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6]"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                settings.autoTranslate ? 'bg-[#356AE6]' : 'bg-[#CBD5E1]'
              }`}
              aria-hidden="true"
            />
            <span>Auto-translate</span>
          </button>

          <button
            type="button"
            onClick={() => executeTranslation(sourceText, sourceLang, targetLang, tone)}
            disabled={!sourceText.trim() || isTranslating}
            className="h-9 px-4 rounded-lg bg-[#356AE6] hover:bg-[#2A58C7] active:bg-[#234BA9] disabled:bg-[#93B0F4] disabled:cursor-not-allowed text-white text-[13px] font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6] focus-visible:ring-offset-2"
          >
            {isTranslating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Translating</span>
              </>
            ) : (
              <span>Translate</span>
            )}
          </button>
        </div>
      </div>

      {/* Main Dual-Pane Translation Card */}
      <section
        aria-label="Translation workspace"
        className="bg-white border border-[#E5EAF2] rounded-xl shadow-[0_1px_3px_rgba(20,33,61,0.04)]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E5EAF2]">
          {/* SOURCE LANGUAGE PANEL */}
          <div className="flex flex-col">
            {/* Source Header */}
            <div className="px-4 sm:px-5 py-3 border-b border-[#E5EAF2] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <LanguageSelector
                  label="Source language"
                  value={sourceLang}
                  onChange={(code) => {
                    setSourceLang(code);
                    if (code === targetLang) {
                      setTargetLang(code === 'en' ? 'es' : 'en');
                    }
                  }}
                  includeAuto
                  detectedCode={detectedLangCode}
                  detectedName={detectedLangName}
                  recentLanguages={settings.recentLanguages}
                />
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.csv,.json"
                  onChange={handleFileImport}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Import plain text file (.txt, .md)"
                  aria-label="Import text file"
                  className="p-2 rounded-lg text-[#667085] hover:text-[#172033] hover:bg-[#F7F9FC] transition-colors"
                >
                  <FileText className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handlePaste}
                  title="Paste from clipboard"
                  aria-label="Paste from clipboard"
                  className="p-2 rounded-lg text-[#667085] hover:text-[#172033] hover:bg-[#F7F9FC] transition-colors"
                >
                  <ClipboardPaste className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleVoiceInput}
                  title={isListening ? 'Stop voice dictation' : 'Voice dictation'}
                  aria-label={isListening ? 'Stop voice dictation' : 'Voice dictation'}
                  className={`p-2 rounded-lg transition-colors ${
                    isListening
                      ? 'bg-[#EEF3FE] text-[#356AE6]'
                      : 'text-[#667085] hover:text-[#172033] hover:bg-[#F7F9FC]'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                {sourceText && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title="Clear source text"
                    aria-label="Clear source text"
                    className="p-2 rounded-lg text-[#667085] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Source Input Body */}
            <div className="relative flex-1 flex flex-col px-4 sm:px-5 pt-4 pb-3">
              <textarea
                value={sourceText}
                dir={sourceDirection}
                onChange={(e) => setSourceText(e.target.value.slice(0, 10000))}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    executeTranslation(sourceText, sourceLang, targetLang, tone);
                  }
                }}
                placeholder="Enter or paste text to translate..."
                aria-label="Source text to translate"
                className={`w-full flex-1 resize-none bg-transparent text-[16px] leading-[1.65] text-[#172033] placeholder:text-[#98A2B3] focus:outline-none linguapro-scroll ${
                  settings.compactDensity ? 'min-h-[210px]' : 'min-h-[260px] lg:min-h-[310px]'
                }`}
              />

              {/* Empty state quick sample prompts */}
              {!sourceText && (
                <div className="mt-3 pt-3 border-t border-[#E5EAF2]/80">
                  <p className="text-[12px] text-[#667085] mb-2">Try a sample text</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SAMPLE_PHRASES.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => {
                          setSourceLang(sample.sourceLang);
                          setTargetLang(sample.targetLang);
                          setTone(sample.tone);
                          setSourceText(sample.text);
                          if (!settings.autoTranslate) {
                            executeTranslation(
                              sample.text,
                              sample.sourceLang,
                              sample.targetLang,
                              sample.tone
                            );
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-[#F7F9FC] hover:bg-[#EEF3FE] hover:border-[#356AE6]/30 text-[12px] font-medium text-[#172033] transition-colors whitespace-nowrap"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Source Footer */}
            <div className="px-4 sm:px-5 py-2.5 border-t border-[#E5EAF2] bg-[#FAFBFD] rounded-b-none lg:rounded-bl-xl flex items-center justify-between gap-3 text-[12px] text-[#667085]">
              <div className="flex items-center gap-2 font-mono tabular-nums">
                <span className={sourceCharCount >= 9500 ? 'text-[#D97706] font-medium' : ''}>
                  {sourceCharCount.toLocaleString()} / 10,000
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {sourceWordCount} {sourceWordCount === 1 ? 'word' : 'words'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleSpeak('source')}
                disabled={!sourceText.trim()}
                className="h-7 px-2.5 rounded-md hover:bg-white border border-transparent hover:border-[#E5EAF2] disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5 text-[12px] font-medium text-[#667085] hover:text-[#172033] transition-colors"
              >
                {speakingSide === 'source' ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#356AE6]" />
                    <span className="text-[#356AE6]">Stop</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Listen</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* TARGET LANGUAGE PANEL */}
          <div className="flex flex-col">
            {/* Target Header */}
            <div className="px-4 sm:px-5 py-3 border-b border-[#E5EAF2] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={handleSwapLanguages}
                  disabled={!canSwap}
                  title="Swap source and target languages"
                  aria-label="Swap source and target languages"
                  className="h-9 w-9 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#F7F9FC] disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center text-[#14213D] transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6]"
                >
                  <ArrowLeftRight
                    className={`w-4 h-4 transition-transform duration-200 ${
                      swapRotated ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <LanguageSelector
                  label="Target language"
                  value={targetLang}
                  onChange={(code) => setTargetLang(code)}
                  excludeCode={sourceLang !== 'auto' ? sourceLang : undefined}
                  recentLanguages={settings.recentLanguages}
                />
              </div>

              <div className="text-[12px] text-[#667085] whitespace-nowrap shrink-0">
                {isTranslating ? (
                  <span className="inline-flex items-center gap-1.5 text-[#356AE6] font-medium">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Translating
                  </span>
                ) : translatedText ? (
                  <span>
                    {TONE_OPTIONS.find((t) => t.id === tone)?.label ?? 'Standard'} tone
                  </span>
                ) : null}
              </div>
            </div>

            {/* Target Output Body */}
            <div
              className={`flex-1 px-4 sm:px-5 pt-4 pb-3 overflow-y-auto linguapro-scroll ${
                settings.compactDensity ? 'min-h-[210px]' : 'min-h-[260px] lg:min-h-[310px]'
              }`}
            >
              {isTranslating && !translatedText ? (
                <div className="space-y-3 pt-1" aria-busy="true" aria-label="Translating text">
                  <div className="h-4 bg-[#EEF2F7] rounded w-11/12 animate-pulse" />
                  <div className="h-4 bg-[#EEF2F7] rounded w-9/12 animate-pulse" />
                  <div className="h-4 bg-[#EEF2F7] rounded w-10/12 animate-pulse" />
                  <div className="h-4 bg-[#EEF2F7] rounded w-6/12 animate-pulse" />
                </div>
              ) : errorMsg ? (
                <div
                  role="alert"
                  className="rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] p-4 flex items-start gap-3"
                >
                  <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                  <div className="space-y-2 min-w-0">
                    <p className="text-[13px] font-medium text-[#991B1B]">{errorMsg}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setTranslatedText('');
                        executeTranslation(sourceText, sourceLang, targetLang, tone);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DC2626]/30 text-[12px] font-semibold text-[#991B1B] hover:bg-[#FEE2E2] transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retry translation
                    </button>
                  </div>
                </div>
              ) : translatedText ? (
                <div className={isTranslating ? 'opacity-65 transition-opacity' : ''}>
                  <p
                    dir={targetDirection}
                    className="text-[16px] leading-[1.65] text-[#172033] whitespace-pre-wrap break-words select-text"
                  >
                    {translatedText}
                  </p>
                  {transliteration && (
                    <div className="mt-4 pt-3 border-t border-[#E5EAF2]/80">
                      <p className="text-[11px] font-medium text-[#667085] mb-1">
                        Pronunciation / Romanization
                      </p>
                      <p className="text-[13px] text-[#14213D] font-mono leading-relaxed select-text">
                        {transliteration}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-full flex flex-col justify-between text-[#98A2B3]">
                  <p className="text-[16px] leading-[1.65]">Translation will appear here</p>
                  <p className="text-[12px] text-[#667085] mt-6">
                    Tip: Press{' '}
                    <kbd className="px-1.5 py-0.5 rounded border border-[#E5EAF2] bg-[#F7F9FC] font-mono text-[11px] text-[#172033]">
                      Ctrl / Cmd + Enter
                    </kbd>{' '}
                    for instant translation anytime.
                  </p>
                </div>
              )}
            </div>

            {/* Target Footer */}
            <div className="px-4 sm:px-5 py-2.5 border-t border-[#E5EAF2] bg-[#FAFBFD] rounded-b-xl lg:rounded-bl-none flex items-center justify-between gap-2 text-[12px] text-[#667085]">
              <div className="font-mono tabular-nums">
                {translatedText ? (
                  <span>
                    {targetCharCount.toLocaleString()} chars · {targetWordCount}{' '}
                    {targetWordCount === 1 ? 'word' : 'words'}
                  </span>
                ) : (
                  <span>Ready</span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSpeak('target')}
                  disabled={!translatedText.trim()}
                  className="h-7 px-2.5 rounded-md hover:bg-white border border-transparent hover:border-[#E5EAF2] disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5 text-[12px] font-medium text-[#667085] hover:text-[#172033] transition-colors"
                >
                  {speakingSide === 'target' ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-[#356AE6]" />
                      <span className="text-[#356AE6]">Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSaveCurrent}
                  disabled={!translatedText.trim()}
                  className={`h-7 px-2.5 rounded-md border disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5 text-[12px] font-medium transition-colors ${
                    isSaved
                      ? 'bg-[#EEF3FE] border-[#356AE6]/30 text-[#356AE6]'
                      : 'border-transparent hover:bg-white hover:border-[#E5EAF2] text-[#667085] hover:text-[#172033]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#356AE6]' : ''}`} />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyTarget}
                  disabled={!translatedText.trim()}
                  className="h-7 px-2.5 rounded-md bg-white border border-[#E5EAF2] hover:border-[#356AE6]/40 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5 text-[12px] font-semibold text-[#14213D] transition-colors"
                >
                  {copiedTarget ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                      <span className="text-[#16A34A]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#667085]" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Linguistic Insights & Alternative Phrasings */}
      {settings.showLinguisticNotes &&
        translatedText &&
        (alternatives.length > 0 || linguisticNotes.length > 0) && (
          <section
            aria-label="Linguistic alternatives and context"
            className="bg-white border border-[#E5EAF2] rounded-xl shadow-[0_1px_3px_rgba(20,33,61,0.03)]"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E5EAF2]">
              {/* Alternative Phrasings */}
              <div className="p-4 sm:p-5">
                <h2 className="text-[13px] font-semibold text-[#14213D] mb-3">
                  Alternative Phrasings
                </h2>
                {alternatives.length === 0 ? (
                  <p className="text-[13px] text-[#667085]">
                    No alternative variations suggested for this text.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E5EAF2]">
                    {alternatives.map((alt, idx) => (
                      <li
                        key={`${alt.label}-${idx}`}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span className="text-[11px] font-medium text-[#356AE6]">
                            {alt.label}
                          </span>
                          <p
                            dir={targetDirection}
                            className="text-[14px] text-[#172033] leading-relaxed mt-0.5 break-words"
                          >
                            {alt.text}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 pt-1">
                          <button
                            type="button"
                            onClick={() => setTranslatedText(alt.text)}
                            className="px-2 py-1 rounded text-[11px] font-medium text-[#667085] hover:text-[#14213D] hover:bg-[#F7F9FC] transition-colors"
                          >
                            Use
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyAlternative(alt.text, idx)}
                            aria-label="Copy alternative phrasing"
                            className="p-1.5 rounded text-[#667085] hover:text-[#14213D] hover:bg-[#F7F9FC] transition-colors"
                          >
                            {copiedAltIndex === idx ? (
                              <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Context & Nuance Notes */}
              <div className="p-4 sm:p-5">
                <h2 className="text-[13px] font-semibold text-[#14213D] mb-3">
                  Context & Nuance Notes
                </h2>
                {linguisticNotes.length === 0 ? (
                  <p className="text-[13px] text-[#667085]">
                    Direct translation with no special idiom adjustments required.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {linguisticNotes.map((note, idx) => (
                      <li
                        key={idx}
                        className="text-[13px] text-[#172033] leading-relaxed flex items-start gap-2.5"
                      >
                        <span className="font-mono text-[11px] text-[#667085] tabular-nums mt-0.5 shrink-0">
                          0{idx + 1}.
                        </span>
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        )}
    </div>
  );
}
