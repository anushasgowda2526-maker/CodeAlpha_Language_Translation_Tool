import type { DetectApiResponse, TranslationApiResponse, TranslationTone } from '../types/translation';

export async function translateText(
  params: {
    text: string;
    sourceLang: string;
    targetLang: string;
    tone: TranslationTone;
    includeNotes: boolean;
  },
  signal?: AbortSignal
): Promise<TranslationApiResponse> {
  let response: Response;
  try {
    response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new Error('Unable to reach the translation server. Check your connection and retry.');
  }

  const rawBody = await response.text();
  let payload: Partial<TranslationApiResponse> & { error?: string } = {};
  if (rawBody) {
    try {
      payload = JSON.parse(rawBody) as Partial<TranslationApiResponse> & { error?: string };
    } catch {
      payload = {};
    }
  }

  if (!response.ok) {
    throw new Error(payload.error || `Translation failed (HTTP ${response.status}). Please retry.`);
  }

  if (typeof payload.translatedText !== 'string' || !payload.translatedText.trim()) {
    throw new Error('Translation response was incomplete. Please try again.');
  }

  return {
    translatedText: payload.translatedText,
    detectedLanguageCode: payload.detectedLanguageCode ?? 'en',
    detectedLanguageName: payload.detectedLanguageName ?? 'English',
    transliteration: payload.transliteration ?? '',
    alternatives: Array.isArray(payload.alternatives) ? payload.alternatives : [],
    linguisticNotes: Array.isArray(payload.linguisticNotes) ? payload.linguisticNotes : [],
  };
}

export async function detectLanguage(
  text: string,
  signal?: AbortSignal
): Promise<DetectApiResponse> {
  let response: Response;
  try {
    response = await fetch('/api/detect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new Error('Unable to reach the language detection endpoint.');
  }

  const rawBody = await response.text();
  let payload: Partial<DetectApiResponse> & { error?: string } = {};
  if (rawBody) {
    try {
      payload = JSON.parse(rawBody) as Partial<DetectApiResponse> & { error?: string };
    } catch {
      payload = {};
    }
  }

  if (!response.ok) {
    throw new Error(payload.error || `Language detection failed (HTTP ${response.status})`);
  }

  return {
    languageCode: payload.languageCode ?? 'en',
    languageName: payload.languageName ?? 'English',
    confidence: payload.confidence ?? 'medium',
  };
}
