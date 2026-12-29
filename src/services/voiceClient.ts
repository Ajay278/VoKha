import {
  businessQueryIntentSchema,
  transactionIntentSchema,
  transcriptResponseSchema,
  type BusinessQueryIntent,
  type LanguageCode,
  type TransactionIntent,
  type TranscriptResponse,
} from '../domain/ledger';

export type ApiHealth = {
  ok: boolean;
  voiceConfigured: boolean;
  languages: string[];
  models: {
    stt: string;
    llm: string;
    tts: string;
    translate?: string;
    vision?: string;
  };
};

export type ScannedBillRow = {
  id: string;
  partyName: string | null;
  kind: 'sale' | 'receipt' | 'purchase' | 'payment' | 'cashSale' | 'expense';
  amountPaise: number | null;
  note: string;
  occurredDate: string | null;
  confidence: number | null;
};

export type ScannedBillResult = {
  jobId: string;
  vendorOrParty: string | null;
  billDate: string | null;
  totalPaise: number | null;
  rows: ScannedBillRow[];
  rawSummary: string;
};

export type ReminderToneMode =
  | 'formal'
  | 'classic-colloquial'
  | 'modern-colloquial'
  | 'code-mixed';

export class VoiceServiceError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = 'VoiceServiceError';
  }
}

async function parseError(response: Response, fallback: string): Promise<VoiceServiceError> {
  try {
    const body = (await response.json()) as { code?: string; message?: string };
    return new VoiceServiceError(
      body.code ?? 'request_failed',
      body.message ?? fallback,
    );
  } catch {
    return new VoiceServiceError('request_failed', fallback);
  }
}

export async function fetchVoiceHealth(): Promise<ApiHealth | null> {
  try {
    const response = await fetch('/api/health');
    if (!response.ok) return null;
    return (await response.json()) as ApiHealth;
  } catch {
    return null;
  }
}

export async function transcribeAudioBlob(
  audioBlob: Blob,
  languageCode: LanguageCode,
  keyterms?: readonly string[],
): Promise<TranscriptResponse> {
  const form = new FormData();
  const ext = audioBlob.type.includes('mp4')
    ? 'mp4'
    : audioBlob.type.includes('ogg')
      ? 'ogg'
      : 'webm';
  form.append('audio', audioBlob, `voice-khata.${ext}`);
  form.append('languageCode', languageCode);
  if (keyterms && keyterms.length > 0) {
    form.append('keyterms', JSON.stringify(keyterms.slice(0, 50)));
  }

  const response = await fetch('/api/voice/transcribe', {
    method: 'POST',
    body: form,
  });
  if (!response.ok) {
    throw await parseError(response, 'Could not transcribe audio.');
  }
  const data: unknown = await response.json();
  return transcriptResponseSchema.parse(data);
}

export async function requestTransactionIntent(
  transcript: string,
  languageCode: LanguageCode,
): Promise<TransactionIntent> {
  const response = await fetch('/api/voice/intent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ transcript, languageCode }),
  });
  if (!response.ok) {
    throw await parseError(response, 'Could not extract transaction details.');
  }
  const data = (await response.json()) as { intent?: unknown };
  return transactionIntentSchema.parse(data.intent);
}

export async function requestBusinessQueryIntent(
  transcript: string,
  languageCode: LanguageCode,
): Promise<BusinessQueryIntent> {
  const response = await fetch('/api/voice/query-intent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ transcript, languageCode }),
  });
  if (!response.ok) {
    throw await parseError(response, 'Could not understand the question.');
  }
  const data = (await response.json()) as { intent?: unknown };
  return businessQueryIntentSchema.parse(data.intent);
}

export async function requestSpeechWav(
  text: string,
  languageCode: LanguageCode,
): Promise<Blob> {
  const response = await fetch('/api/voice/speak', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text, languageCode }),
  });
  if (!response.ok) {
    throw await parseError(response, 'Could not generate speech audio.');
  }
  return await response.blob();
}

export async function requestMayuraReminder(
  input: string,
  targetLanguageCode: LanguageCode,
  mode: ReminderToneMode,
  amountDigits: string,
): Promise<{ adaptedText: string; amountVerified: boolean }> {
  const response = await fetch('/api/voice/adapt-reminder', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      input,
      targetLanguageCode,
      mode,
      amountDigits,
    }),
  });
  if (!response.ok) {
    throw await parseError(response, 'Could not refine reminder with Mayura.');
  }
  return (await response.json()) as {
    adaptedText: string;
    amountVerified: boolean;
  };
}

export async function requestBillScan(
  file: File,
  languageCode: LanguageCode,
): Promise<ScannedBillResult> {
  const form = new FormData();
  form.append('file', file);
  form.append('languageCode', languageCode);

  const response = await fetch('/api/vision/scan-bill', {
    method: 'POST',
    body: form,
  });
  if (!response.ok) {
    throw await parseError(response, 'Could not scan this bill.');
  }
  return (await response.json()) as ScannedBillResult;
}


