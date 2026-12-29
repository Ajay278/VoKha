import 'dotenv/config';
import express, { type ErrorRequestHandler, type Express } from 'express';
import path from 'node:path';
import multer from 'multer';
import { languageCodeSchema } from '../src/domain/ledger';
import {
  adaptReminderRequestSchema,
  adaptReminderWithMayura,
  classifyQueryWithSarvam,
  extractTransactionIntentWithSarvam,
  intentRequestSchema,
  isAcceptedAudioMimeType,
  MAX_AUDIO_BYTES,
  readSarvamConfig,
  sanitizeKeyterms,
  speakRequestSchema,
  synthesizeWithSarvam,
  transcribeWithSarvam,
  VoiceApiError,
} from './sarvam';
import {
  isAcceptedScanMimeType,
  MAX_SCAN_BYTES,
  scanBillWithSarvamVision,
} from './vision';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AUDIO_BYTES, files: 1 },
});

const scanUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SCAN_BYTES, files: 1 },
});

/**
 * Shared Express API app used by both the local/production Node server (`server.ts`)
 * and the Vercel Serverless Function entrypoint (`api/index.ts`).
 */
export function createApiApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_request, response) => {
    const config = readSarvamConfig();
    response.json({
      ok: true,
      voiceConfigured: Boolean(config.apiKey),
      languages: ['te-IN', 'hi-IN'],
      models: {
        stt: config.sttModel,
        llm: config.llmModel,
        tts: config.ttsModel,
        translate: config.translateModel,
        vision: 'sarvam-vision-v1',
      },
    });
  });

  app.post('/api/voice/transcribe', upload.single('audio'), async (request, response) => {
    const file = request.file;
    if (!file) {
      response.status(400).json({
        code: 'missing_audio',
        message: 'Please attach an audio recording.',
      });
      return;
    }
    if (!isAcceptedAudioMimeType(file.mimetype)) {
      response.status(400).json({
        code: 'unsupported_audio_type',
        message: 'Unsupported audio format.',
      });
      return;
    }
    const rawLang =
      typeof request.body?.languageCode === 'string'
        ? request.body.languageCode
        : 'te-IN';
    const langParsed = languageCodeSchema.safeParse(rawLang);
    const languageCode = langParsed.success ? langParsed.data : 'te-IN';

    const keyterms = sanitizeKeyterms(request.body?.keyterms);

    try {
      const result = await transcribeWithSarvam(
        readSarvamConfig(),
        {
          buffer: file.buffer,
          mimeType: file.mimetype,
          fileName: path.basename(file.originalname || 'recording.webm'),
        },
        languageCode,
        keyterms,
      );
      response.json(result);
    } catch (error) {
      if (error instanceof VoiceApiError) {
        response.status(error.status).json({ code: error.code, message: error.message });
        return;
      }
      response.status(502).json({
        code: 'voice_provider_error',
        message: 'Could not transcribe recording.',
      });
    }
  });

  app.post('/api/voice/intent', async (request, response) => {
    const parsed = intentRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        code: 'invalid_intent_request',
        message: 'Provide a non-empty transcript.',
      });
      return;
    }
    try {
      const intent = await extractTransactionIntentWithSarvam(
        readSarvamConfig(),
        parsed.data.transcript,
        parsed.data.languageCode,
      );
      response.json({ intent });
    } catch (error) {
      if (error instanceof VoiceApiError) {
        response.status(error.status).json({ code: error.code, message: error.message });
        return;
      }
      response.status(502).json({
        code: 'intent_provider_error',
        message: 'Could not extract transaction proposal.',
      });
    }
  });

  app.post('/api/voice/query-intent', async (request, response) => {
    const parsed = intentRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        code: 'invalid_query_request',
        message: 'Provide a non-empty question.',
      });
      return;
    }
    try {
      const intent = await classifyQueryWithSarvam(
        readSarvamConfig(),
        parsed.data.transcript,
        parsed.data.languageCode,
      );
      response.json({ intent });
    } catch (error) {
      if (error instanceof VoiceApiError) {
        response.status(error.status).json({ code: error.code, message: error.message });
        return;
      }
      response.status(502).json({
        code: 'query_intent_provider_error',
        message: 'Could not classify this question.',
      });
    }
  });

  app.post('/api/voice/speak', async (request, response) => {
    const parsed = speakRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        code: 'invalid_tts_request',
        message: 'Provide valid text and language code.',
      });
      return;
    }
    try {
      const result = await synthesizeWithSarvam(
        readSarvamConfig(),
        parsed.data.text,
        parsed.data.languageCode,
      );
      response.setHeader('Content-Type', result.contentType);
      response.setHeader('Content-Length', String(result.audio.length));
      response.setHeader('Cache-Control', 'no-store, max-age=0');
      response.send(result.audio);
    } catch (error) {
      if (error instanceof VoiceApiError) {
        response.status(error.status).json({ code: error.code, message: error.message });
        return;
      }
      response.status(502).json({
        code: 'tts_provider_error',
        message: 'Could not synthesize speech.',
      });
    }
  });

  app.post('/api/voice/adapt-reminder', async (request, response) => {
    const parsed = adaptReminderRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        code: 'invalid_translate_request',
        message: 'Provide reminder text (1–1,000 characters), target language, and tone mode.',
      });
      return;
    }
    try {
      const result = await adaptReminderWithMayura(
        readSarvamConfig(),
        parsed.data.input,
        parsed.data.targetLanguageCode,
        parsed.data.mode,
        parsed.data.amountDigits,
      );
      response.json(result);
    } catch (error) {
      if (error instanceof VoiceApiError) {
        response.status(error.status).json({ code: error.code, message: error.message });
        return;
      }
      response.status(502).json({
        code: 'translate_provider_error',
        message: 'Could not refine reminder message with Mayura.',
      });
    }
  });

  app.post('/api/vision/scan-bill', scanUpload.single('file'), async (request, response) => {
    const file = request.file;
    if (!file) {
      response.status(400).json({
        code: 'missing_scan_file',
        message: 'Please attach a bill photo or PDF.',
      });
      return;
    }
    if (!isAcceptedScanMimeType(file.mimetype)) {
      response.status(400).json({
        code: 'unsupported_scan_type',
        message: 'Upload a JPG, PNG, WebP image, or PDF.',
      });
      return;
    }
    const rawLang =
      typeof request.body?.languageCode === 'string'
        ? request.body.languageCode
        : 'te-IN';
    const langParsed = languageCodeSchema.safeParse(rawLang);
    const languageCode = langParsed.success ? langParsed.data : 'te-IN';

    try {
      const result = await scanBillWithSarvamVision(
        {
          buffer: file.buffer,
          mimeType: file.mimetype,
          fileName: path.basename(file.originalname || 'bill.jpg'),
        },
        languageCode,
      );
      response.json(result);
    } catch (error) {
      if (error instanceof VoiceApiError) {
        response.status(error.status).json({ code: error.code, message: error.message });
        return;
      }
      response.status(502).json({
        code: 'vision_provider_error',
        message: 'Could not scan this bill image.',
      });
    }
  });

  const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
    if (error instanceof VoiceApiError) {
      response.status(error.status).json({ code: error.code, message: error.message });
      return;
    }
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      const isScan = request.path === '/api/vision/scan-bill';
      response.status(tooLarge ? 413 : 400).json({
        code: tooLarge
          ? isScan
            ? 'scan_too_large'
            : 'audio_too_large'
          : isScan
            ? 'invalid_scan_upload'
            : 'invalid_audio_upload',
        message: tooLarge
          ? isScan
            ? 'Bill image or PDF must be 6 MiB or smaller.'
            : 'Audio must be 4 MiB or smaller.'
          : isScan
            ? 'Invalid bill file upload.'
            : 'Invalid audio upload.',
      });
      return;
    }
    response.status(400).json({
      code: 'bad_request',
      message: 'Invalid request payload.',
    });
  };
  app.use(errorHandler);

  return app;
}
