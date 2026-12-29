import { z } from 'zod';
import {
  entryKindSchema,
  type EntryKind,
  type LanguageCode,
} from '../src/domain/ledger.js';
import { readSarvamConfig, VoiceApiError } from './sarvam.js';

export const MAX_SCAN_BYTES = 6 * 1024 * 1024;
export const SARVAM_DOC_AI_BASE = 'https://api.sarvam.ai/doc-ai/v1';

export const acceptedScanMimeTypes = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

const acceptedScanMimeSchema = z.enum(acceptedScanMimeTypes);

export function isAcceptedScanMimeType(mimeType: string): boolean {
  const normalized = mimeType.split(';', 1)[0]?.trim().toLowerCase() ?? '';
  return acceptedScanMimeSchema.safeParse(normalized).success;
}

export const scannedRowSchema = z.object({
  id: z.string(),
  partyName: z.string().nullable(),
  kind: entryKindSchema,
  amountPaise: z.number().int().positive().safe().nullable(),
  note: z.string().max(300),
  occurredDate: z.string().nullable(),
  confidence: z.number().min(0).max(1).nullable(),
});

export type ScannedBillRow = z.infer<typeof scannedRowSchema>;

export const scannedBillResultSchema = z.object({
  jobId: z.string(),
  vendorOrParty: z.string().nullable(),
  billDate: z.string().nullable(),
  totalPaise: z.number().int().positive().safe().nullable(),
  rows: z.array(scannedRowSchema),
  rawSummary: z.string().max(2000),
});

export type ScannedBillResult = z.infer<typeof scannedBillResultSchema>;

const extractSchema = {
  type: 'object',
  properties: {
    document_type: {
      type: 'string',
      description:
        'Either "supplier_invoice", "customer_khata_page", "cash_receipt", or "expense_bill"',
    },
    vendor_or_party_name: {
      type: 'string',
      description: 'Main shop, supplier, or customer name shown on the bill or page',
    },
    bill_date: {
      type: 'string',
      description: 'Date in YYYY-MM-DD format if clearly visible, otherwise empty string',
    },
    total_amount_rupees: {
      type: 'number',
      description: 'Grand total amount in Indian rupees if visible',
    },
    entries: {
      type: 'array',
      description:
        'List of individual ledger rows or bill items if handwritten khata page or multi-entry list; include party_name per row when written.',
      items: {
        type: 'object',
        properties: {
          party_name: { type: 'string' },
          description: { type: 'string' },
          amount_rupees: { type: 'number' },
          entry_type: {
            type: 'string',
            description: 'One of: sale, receipt, purchase, payment, cashSale, expense',
          },
          date: { type: 'string' },
        },
      },
    },
  },
};

function rupeesToPaiseSafe(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    const p = Math.round(value * 100);
    return Number.isSafeInteger(p) && p > 0 ? p : null;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[₹,\s]/g, '');
    const num = Number(cleaned);
    if (Number.isFinite(num) && num > 0) {
      const p = Math.round(num * 100);
      return Number.isSafeInteger(p) && p > 0 ? p : null;
    }
  }
  return null;
}

function normalizeDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  return null;
}

function inferKind(rawType: unknown, docType: unknown): EntryKind {
  if (typeof rawType === 'string') {
    const parsed = entryKindSchema.safeParse(rawType.trim());
    if (parsed.success) return parsed.data;
    const low = rawType.toLowerCase();
    if (low.includes('receipt') || low.includes('paid') || low.includes('got')) return 'receipt';
    if (low.includes('purchase') || low.includes('wholesale')) return 'purchase';
    if (low.includes('payment')) return 'payment';
    if (low.includes('expense') || low.includes('bill')) return 'expense';
    if (low.includes('cash')) return 'cashSale';
    if (low.includes('sale') || low.includes('credit') || low.includes('udhar')) return 'sale';
  }
  if (typeof docType === 'string') {
    const d = docType.toLowerCase();
    if (d.includes('supplier') || d.includes('invoice')) return 'purchase';
    if (d.includes('expense')) return 'expense';
    if (d.includes('receipt')) return 'receipt';
  }
  return 'purchase';
}

function cleanString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const t = value.trim();
  return t ? t : null;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function scanBillWithSarvamVision(
  file: { buffer: Buffer; mimeType: string; fileName: string },
  languageCode: LanguageCode,
): Promise<ScannedBillResult> {
  const config = readSarvamConfig();
  if (!config.apiKey) {
    throw new VoiceApiError(
      503,
      'vision_not_configured',
      'Sarvam API key is not configured on the server.',
    );
  }

  const form = new FormData();
  const normalizedMime = file.mimeType.split(';', 1)[0]?.trim().toLowerCase() || 'image/jpeg';
  form.append(
    'file',
    new Blob([new Uint8Array(file.buffer)], { type: normalizedMime }),
    file.fileName,
  );
  form.append('language', languageCode);
  form.append('schema', JSON.stringify(extractSchema));

  let submitRes: Response;
  try {
    submitRes = await fetch(`${SARVAM_DOC_AI_BASE}/job/extract`, {
      method: 'POST',
      headers: { 'api-subscription-key': config.apiKey },
      body: form,
      signal: AbortSignal.timeout(25_000),
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === 'TimeoutError' || error.name === 'AbortError')
    ) {
      throw new VoiceApiError(504, 'vision_timeout', 'Bill upload timed out.');
    }
    throw new VoiceApiError(
      502,
      'vision_unavailable',
      'Could not reach Sarvam Vision service.',
    );
  }

  if (!submitRes.ok) {
    const errText = await submitRes.text().catch(() => '');
    if (submitRes.status === 401 || submitRes.status === 403) {
      throw new VoiceApiError(
        503,
        'vision_not_authorized',
        'Sarvam API key does not have Document AI access enabled.',
      );
    }
    if (submitRes.status === 429) {
      throw new VoiceApiError(
        503,
        'vision_busy',
        'Sarvam Vision is busy right now. Try again shortly.',
      );
    }
    throw new VoiceApiError(
      submitRes.status >= 400 && submitRes.status < 500 ? 400 : 502,
      'vision_submit_failed',
      errText
        ? `Sarvam Vision could not start the scan (${submitRes.status}).`
        : 'Sarvam Vision could not start the scan.',
    );
  }

  let jobPayload: { job_id?: string; status?: string };
  try {
    jobPayload = (await submitRes.json()) as { job_id?: string; status?: string };
  } catch {
    throw new VoiceApiError(
      502,
      'vision_invalid_response',
      'Invalid response from Sarvam Vision.',
    );
  }

  const jobId = jobPayload.job_id;
  if (!jobId) {
    throw new VoiceApiError(
      502,
      'vision_missing_job',
      'Sarvam Vision did not return a job ID.',
    );
  }

  // Poll up to ~30 seconds for single-page kirana bills / khata pages
  const deadline = Date.now() + 30_000;
  let status = jobPayload.status ?? 'pending';
  while (
    status !== 'completed' &&
    status !== 'partially_completed' &&
    status !== 'failed' &&
    status !== 'rejected' &&
    Date.now() < deadline
  ) {
    await sleep(1500);
    let statusRes: Response;
    try {
      statusRes = await fetch(
        `${SARVAM_DOC_AI_BASE}/job/${encodeURIComponent(jobId)}/status`,
        {
          headers: { 'api-subscription-key': config.apiKey },
          signal: AbortSignal.timeout(10_000),
        },
      );
    } catch {
      continue;
    }
    if (!statusRes.ok) continue;
    const statusBody = (await statusRes.json().catch(() => ({}))) as {
      status?: string;
    };
    status = statusBody.status ?? status;
  }

  if (status === 'failed' || status === 'rejected') {
    throw new VoiceApiError(
      502,
      'vision_job_failed',
      'Sarvam Vision could not read this image. Try a clearer photo.',
    );
  }
  if (status !== 'completed' && status !== 'partially_completed') {
    throw new VoiceApiError(
      504,
      'vision_timeout',
      'Bill scan is taking too long. Try a smaller or clearer single-page photo.',
    );
  }

  const resultsRes = await fetch(
    `${SARVAM_DOC_AI_BASE}/job/${encodeURIComponent(jobId)}/results`,
    {
      headers: { 'api-subscription-key': config.apiKey },
      signal: AbortSignal.timeout(15_000),
    },
  );
  if (!resultsRes.ok) {
    throw new VoiceApiError(
      502,
      'vision_results_failed',
      'Could not fetch extracted bill results.',
    );
  }

  const rawBody = (await resultsRes.json()) as {
    result?: Record<string, unknown>;
    annotations?: Record<string, { confidence?: number }>;
  };
  const data = (rawBody.result ?? {}) as Record<string, unknown>;
  const annotations = rawBody.annotations ?? {};

  const docType = data.document_type;
  const vendorOrParty = cleanString(data.vendor_or_party_name);
  const billDate = normalizeDate(data.bill_date);
  const totalPaise = rupeesToPaiseSafe(data.total_amount_rupees);
  const overallConfidence =
    typeof annotations.total_amount_rupees?.confidence === 'number'
      ? annotations.total_amount_rupees.confidence
      : null;

  const rawEntries = Array.isArray(data.entries) ? data.entries : [];
  const rows: ScannedBillRow[] = [];

  rawEntries.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const amt = rupeesToPaiseSafe(obj.amount_rupees);
    const party = cleanString(obj.party_name) ?? vendorOrParty;
    const desc = cleanString(obj.description) ?? '';
    if (!amt && !desc && !party) return;
    rows.push({
      id: `scan-${jobId.slice(0, 8)}-${index}`,
      partyName: party,
      kind: inferKind(obj.entry_type, docType),
      amountPaise: amt,
      note: desc,
      occurredDate: normalizeDate(obj.date) ?? billDate,
      confidence: overallConfidence,
    });
  });

  // Fallback: if no line entries were extracted, create one editable summary row from the bill total
  if (rows.length === 0 && (totalPaise || vendorOrParty)) {
    rows.push({
      id: `scan-${jobId.slice(0, 8)}-total`,
      partyName: vendorOrParty,
      kind: inferKind(undefined, docType),
      amountPaise: totalPaise,
      note:
        languageCode === 'hi-IN'
          ? 'स्कैन किया गया बिल'
          : 'స్కాన్ చేసిన బిల్లు',
      occurredDate: billDate,
      confidence: overallConfidence,
    });
  }

  const rawSummary = JSON.stringify(
    {
      document_type: docType ?? null,
      vendor_or_party_name: vendorOrParty,
      bill_date: billDate,
      total_amount_rupees: totalPaise ? totalPaise / 100 : null,
      entries_found: rows.length,
    },
    null,
    2,
  ).slice(0, 2000);

  return scannedBillResultSchema.parse({
    jobId,
    vendorOrParty,
    billDate,
    totalPaise,
    rows,
    rawSummary,
  });
}
