import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type, type GenerateContentParameters } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

const VALID_TONES = ['standard', 'formal', 'casual', 'business', 'technical'] as const;
type TranslationTone = (typeof VALID_TONES)[number];

const LANGUAGE_CODE_NAMES: Record<string, string> = {
  en: 'English',
  es: 'Spanish',
  'es-MX': 'Spanish (Latin America)',
  fr: 'French',
  'fr-CA': 'French (Canada)',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  'pt-BR': 'Portuguese (Brazil)',
  nl: 'Dutch',
  pl: 'Polish',
  ru: 'Russian',
  uk: 'Ukrainian',
  sv: 'Swedish',
  no: 'Norwegian',
  da: 'Danish',
  fi: 'Finnish',
  el: 'Greek',
  cs: 'Czech',
  ro: 'Romanian',
  hu: 'Hungarian',
  ca: 'Catalan',
  hr: 'Croatian',
  bg: 'Bulgarian',
  ja: 'Japanese',
  ko: 'Korean',
  'zh-CN': 'Chinese (Simplified)',
  'zh-TW': 'Chinese (Traditional)',
  hi: 'Hindi',
  bn: 'Bengali',
  ta: 'Tamil',
  kn: 'Kannada',
  vi: 'Vietnamese',
  th: 'Thai',
  id: 'Indonesian',
  ms: 'Malay',
  tl: 'Filipino',
  ur: 'Urdu',
  ar: 'Arabic',
  he: 'Hebrew',
  tr: 'Turkish',
  fa: 'Persian',
  ka: 'Georgian',
  sw: 'Swahili',
  am: 'Amharic',
};

function resolveLanguageLabel(code: string): string {
  const name = LANGUAGE_CODE_NAMES[code] ?? LANGUAGE_CODE_NAMES[code.toLowerCase()];
  return name ? `${name} (code: "${code}")` : `"${code}"`;
}

interface TranslateRequestBody {
  text?: unknown;
  sourceLang?: unknown;
  targetLang?: unknown;
  tone?: unknown;
  includeNotes?: unknown;
}

interface DetectRequestBody {
  text?: unknown;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 22000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeErrorText(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]')
    .replace(/(key=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/(Bearer\s+)[^\s"']+/gi, '$1[REDACTED]');
}

function extractErrorInfo(err: unknown): {
  status?: number;
  code?: string;
  name?: string;
  safeMessage: string;
} {
  const errObj = err as {
    status?: number;
    code?: string;
    name?: string;
    message?: string;
    cause?: { code?: string; message?: string };
  };
  const rawMessage = err instanceof Error ? err.message : String(err);
  const causeMsg = errObj?.cause?.message ? ` (${errObj.cause.message})` : '';
  const safeMessage = sanitizeErrorText(`${rawMessage}${causeMsg}`);
  const code =
    errObj?.cause?.code ??
    errObj?.code ??
    (errObj?.status ? String(errObj.status) : undefined);

  return {
    status: errObj?.status,
    code,
    name: errObj?.name,
    safeMessage,
  };
}

function isTransientError(err: unknown): boolean {
  const info = extractErrorInfo(err);
  const msg = info.safeMessage.toLowerCase();
  return (
    info.status === 503 ||
    info.status === 502 ||
    info.status === 504 ||
    info.status === 500 ||
    info.status === 429 ||
    msg.includes('"code":503') ||
    msg.includes('"code":504') ||
    msg.includes('unavailable') ||
    msg.includes('deadline_exceeded') ||
    msg.includes('high demand') ||
    msg.includes('resource_exhausted') ||
    msg.includes('etimedout') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed') ||
    msg.includes('aborted') ||
    msg.includes('timeout')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithRetryAndFallback(
  ai: GoogleGenAI,
  endpoint: string,
  buildParams: (model: string, thinkingLevel: ThinkingLevel) => GenerateContentParameters
) {
  const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel; delayBeforeMs: number }> = [
    { model: PRIMARY_MODEL, thinkingLevel: ThinkingLevel.LOW, delayBeforeMs: 0 },
    { model: FALLBACK_MODEL, thinkingLevel: ThinkingLevel.MINIMAL, delayBeforeMs: 400 },
    { model: PRIMARY_MODEL, thinkingLevel: ThinkingLevel.LOW, delayBeforeMs: 900 },
    { model: FALLBACK_MODEL, thinkingLevel: ThinkingLevel.MINIMAL, delayBeforeMs: 1400 },
  ];

  let lastError: unknown;
  const attemptSummaries: string[] = [];

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (attempt.delayBeforeMs > 0) {
      await sleep(attempt.delayBeforeMs);
    }

    try {
      const response = await ai.models.generateContent(
        buildParams(attempt.model, attempt.thinkingLevel)
      );
      if (i > 0) {
        console.info(`[LinguaPro] ${endpoint} succeeded on attempt ${i + 1} (${attempt.model})`);
      }
      return response;
    } catch (err) {
      lastError = err;
      const info = extractErrorInfo(err);
      attemptSummaries.push(
        `${attempt.model}:${info.status ?? info.code ?? 'ERR'}:${info.safeMessage.slice(0, 120)}`
      );
      console.warn(`[LinguaPro] ${endpoint} attempt ${i + 1} (${attempt.model}) failed`, {
        status: info.status,
        code: info.code,
        message: info.safeMessage.slice(0, 240),
      });

      if (!isTransientError(err)) {
        throw err;
      }
    }
  }

  if (lastError instanceof Error) {
    (lastError as Error & { attemptSummaries?: string[] }).attemptSummaries = attemptSummaries;
  }
  throw lastError;
}

function parseModelJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '{}')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}') as T;
}

function normalizeError(
  err: unknown,
  endpoint: string
): { status: number; message: string; code?: string; details?: string[] } {
  const info = extractErrorInfo(err);
  const msg = info.safeMessage;
  const attemptSummaries = (err as { attemptSummaries?: string[] })?.attemptSummaries;

  console.error(`[LinguaPro] ${endpoint} final failure`, {
    name: info.name,
    status: info.status,
    code: info.code,
    message: msg,
    attemptSummaries,
  });

  if (
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    info.status === 403
  ) {
    return {
      status: 502,
      code: 'AUTH_ERROR',
      message: 'Translation service authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
      details: attemptSummaries,
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || info.status === 429) {
    return {
      status: 429,
      code: 'RATE_LIMIT',
      message: 'Translation rate limit reached. Please wait a moment and try again.',
      details: attemptSummaries,
    };
  }
  if (
    info.status === 503 ||
    msg.includes('"code":503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand')
  ) {
    return {
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Translation service is temporarily busy due to high demand. Please try again in a moment.',
      details: attemptSummaries,
    };
  }
  if (msg.includes('NOT_FOUND') || info.status === 404) {
    return {
      status: 502,
      code: 'MODEL_NOT_FOUND',
      message: 'Configured translation model is unavailable. Please try again shortly.',
      details: attemptSummaries,
    };
  }
  if (
    info.status === 504 ||
    msg.includes('"code":504') ||
    msg.includes('DEADLINE_EXCEEDED') ||
    msg.includes('fetch failed') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('ENOTFOUND') ||
    msg.includes('timeout')
  ) {
    return {
      status: 504,
      code: info.code || 'NETWORK_TIMEOUT',
      message: 'Translation request timed out due to upstream load. Please click Retry.',
      details: attemptSummaries,
    };
  }
  return {
    status: 500,
    code: info.code || 'TRANSLATION_ERROR',
    message: 'Unable to complete translation right now. Please try again.',
    details: attemptSummaries,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/detect', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as DetectRequestBody;
    const text = typeof body.text === 'string' ? body.text.trim() : '';

    if (!text) {
      res.status(400).json({ error: 'Text is required for language detection.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      console.error('[LinguaPro] /api/detect missing GEMINI_API_KEY');
      res.status(503).json({
        error: 'Translation service is not configured. Please ensure GEMINI_API_KEY is set in Settings > Secrets.',
      });
      return;
    }

    try {
      const snippet = text.slice(0, 600);
      const response = await generateWithRetryAndFallback(ai, '/api/detect', (model, thinkingLevel) => ({
        model,
        contents: `Identify the primary natural language of the following text.\n\nText:\n"""\n${snippet}\n"""`,
        config: {
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          systemInstruction:
            'You are a precise language identification engine. Return the ISO 639-1 (or BCP-47 like zh-CN, zh-TW, pt-BR) code, English language name, and confidence level (high, medium, low).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              languageCode: { type: Type.STRING },
              languageName: { type: Type.STRING },
              confidence: { type: Type.STRING },
            },
            required: ['languageCode', 'languageName', 'confidence'],
          },
        },
      }));

      const parsed = parseModelJson<{
        languageCode?: string;
        languageName?: string;
        confidence?: string;
      }>(response.text);

      res.json({
        languageCode: parsed.languageCode ?? 'en',
        languageName: parsed.languageName ?? 'English',
        confidence: parsed.confidence ?? 'medium',
      });
    } catch (err) {
      const normalized = normalizeError(err, '/api/detect');
      res.status(normalized.status).json({ error: normalized.message, code: normalized.code });
    }
  });

  app.post('/api/translate', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as TranslateRequestBody;
    const text = typeof body.text === 'string' ? body.text : '';
    const trimmed = text.trim();
    const sourceLang = typeof body.sourceLang === 'string' ? body.sourceLang.trim() : 'auto';
    const targetLang = typeof body.targetLang === 'string' ? body.targetLang.trim() : '';
    const requestedTone = typeof body.tone === 'string' ? body.tone.trim().toLowerCase() : 'standard';
    const tone: TranslationTone = VALID_TONES.includes(requestedTone as TranslationTone)
      ? (requestedTone as TranslationTone)
      : 'standard';
    const includeNotes = body.includeNotes !== false;

    if (!trimmed) {
      res.status(400).json({ error: 'Please enter text to translate.' });
      return;
    }

    if (text.length > 10000) {
      res.status(400).json({ error: 'Text exceeds the 10,000 character limit per request.' });
      return;
    }

    if (!targetLang || targetLang === 'auto') {
      res.status(400).json({ error: 'Please select a valid target language.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      console.error('[LinguaPro] /api/translate missing GEMINI_API_KEY');
      res.status(503).json({
        error: 'Translation service is not configured. Please ensure GEMINI_API_KEY is set in Settings > Secrets.',
      });
      return;
    }

    const toneGuidance: Record<TranslationTone, string> = {
      standard: 'Natural, accurate, and clear everyday phrasing faithful to the original register.',
      formal: 'Polished, respectful, elevated register suitable for official correspondence or academic prose.',
      casual: 'Warm, relaxed, conversational phrasing used by native speakers in everyday speech.',
      business: 'Crisp, executive, professional communication suitable for client and enterprise correspondence.',
      technical: 'Exact domain terminology, unambiguous phrasing, and strict preservation of technical identifiers.',
    };

    const sourceInstruction =
      sourceLang === 'auto'
        ? 'Automatically detect the source language accurately (including Indic/Dravidian scripts such as Kannada "kn", Tamil "ta", Hindi "hi", Bengali "bn").'
        : `Source language: ${resolveLanguageLabel(sourceLang)}.`;

    const notesInstruction = includeNotes
      ? 'Provide up to 2 concise linguistic or cultural nuance notes explaining idiom choices or register, and up to 3 brief alternative phrasings with labels.'
      : 'Return empty arrays for alternatives and linguisticNotes.';

    try {
      const response = await generateWithRetryAndFallback(ai, '/api/translate', (model, thinkingLevel) => ({
        model,
        contents: [
          `${sourceInstruction}`,
          `Target language: ${resolveLanguageLabel(targetLang)}.`,
          `Requested tone: ${tone} (${toneGuidance[tone]}).`,
          `${notesInstruction}`,
          `Translate the following text accurately while preserving paragraph structure, line breaks, markdown/punctuation, and proper nouns:\n"""\n${text}\n"""`,
        ].join('\n'),
        config: {
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          systemInstruction:
            'You are LinguaPro, an enterprise-grade multilingual translation engine. Translate with native fluency, preserve meaning and paragraph formatting, and never add meta commentary inside translatedText. When translating to or from Kannada (kn), use accurate, natural Kannada Unicode script (ಕನ್ನಡ). For non-Latin target scripts (e.g. Kannada, Tamil, Hindi, Bengali, Japanese, Korean, Chinese, Arabic, Russian, Greek, Thai, Hebrew), provide an accurate romanized transliteration in the transliteration field; otherwise return an empty string for transliteration.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: {
                type: Type.STRING,
                description: 'The complete translated text preserving formatting and line breaks.',
              },
              detectedLanguageCode: {
                type: Type.STRING,
                description: 'ISO 639-1 or BCP-47 code of the source text.',
              },
              detectedLanguageName: {
                type: Type.STRING,
                description: 'English name of the detected source language.',
              },
              transliteration: {
                type: Type.STRING,
                description: 'Romanization/phonetic reading when target uses non-Latin script, else empty string.',
              },
              alternatives: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    text: { type: Type.STRING },
                  },
                  required: ['label', 'text'],
                },
              },
              linguisticNotes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'translatedText',
              'detectedLanguageCode',
              'detectedLanguageName',
              'transliteration',
              'alternatives',
              'linguisticNotes',
            ],
          },
        },
      }));

      const parsed = parseModelJson<{
        translatedText?: string;
        detectedLanguageCode?: string;
        detectedLanguageName?: string;
        transliteration?: string;
        alternatives?: Array<{ label: string; text: string }>;
        linguisticNotes?: string[];
      }>(response.text);

      if (!parsed.translatedText || !parsed.translatedText.trim()) {
        throw new Error('Model returned an empty translation payload.');
      }

      res.json({
        translatedText: parsed.translatedText,
        detectedLanguageCode: parsed.detectedLanguageCode ?? (sourceLang === 'auto' ? 'en' : sourceLang),
        detectedLanguageName: parsed.detectedLanguageName ?? 'Detected',
        transliteration: parsed.transliteration ?? '',
        alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives.slice(0, 3) : [],
        linguisticNotes: Array.isArray(parsed.linguisticNotes) ? parsed.linguisticNotes.slice(0, 2) : [],
      });
    } catch (err) {
      const normalized = normalizeError(err, '/api/translate');
      res.status(normalized.status).json({ error: normalized.message, code: normalized.code });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LinguaPro server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LinguaPro server:', err);
  process.exit(1);
});
