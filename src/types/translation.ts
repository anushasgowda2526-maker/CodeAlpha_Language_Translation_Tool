export type NavSection = 'translate' | 'history' | 'saved' | 'library' | 'settings';

export type TranslationTone = 'standard' | 'formal' | 'casual' | 'business' | 'technical';

export type LanguageRegion = 'European' | 'Asian' | 'Middle Eastern' | 'African & Americas';

export type SavedCategory = 'General' | 'Business' | 'Travel' | 'Technical' | 'Legal';

export interface LanguageInfo {
  code: string;
  name: string;
  nativeName: string;
  region: LanguageRegion;
  family: string;
  script: string;
  direction: 'ltr' | 'rtl';
  speechCode: string;
  sampleGreeting: string;
}

export interface AlternativeTranslation {
  label: string;
  text: string;
}

export interface TranslationApiResponse {
  translatedText: string;
  detectedLanguageCode: string;
  detectedLanguageName: string;
  transliteration: string;
  alternatives: AlternativeTranslation[];
  linguisticNotes: string[];
}

export interface DetectApiResponse {
  languageCode: string;
  languageName: string;
  confidence: string;
}

export interface TranslationRecord {
  id: string;
  sourceText: string;
  translatedText: string;
  sourceLang: string;
  detectedLangCode: string;
  detectedLangName: string;
  targetLang: string;
  tone: TranslationTone;
  transliteration: string;
  alternatives: AlternativeTranslation[];
  linguisticNotes: string[];
  createdAt: string;
  isSaved: boolean;
  category?: SavedCategory;
  note?: string;
}

export interface UserSettings {
  defaultSourceLang: string;
  defaultTargetLang: string;
  defaultTone: TranslationTone;
  autoTranslate: boolean;
  autoSaveHistory: boolean;
  showLinguisticNotes: boolean;
  compactDensity: boolean;
  recentLanguages: string[];
}
