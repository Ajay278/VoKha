import { z } from 'zod';

export const supportedLanguages = ['te-IN', 'hi-IN'] as const;
export const languageCodeSchema = z.enum(supportedLanguages);
export type LanguageCode = z.infer<typeof languageCodeSchema>;

export const partyTypeSchema = z.enum(['customer', 'supplier']);
export const entryKindSchema = z.enum([
  'sale',
  'receipt',
  'purchase',
  'payment',
  'cashSale',
  'expense',
]);
export const paymentMethodSchema = z.enum([
  'credit',
  'cash',
  'upi',
  'bank',
  'card',
  'other',
]);

export const partySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  altName: z.string().trim().max(120).optional().or(z.literal('')),
  type: partyTypeSchema,
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  preferredLanguage: languageCodeSchema.optional(),
  createdAt: z.string().datetime(),
});

export const ledgerEntrySchema = z
  .object({
    id: z.string().min(1),
    partyId: z.string().min(1).optional(),
    kind: entryKindSchema,
    amountPaise: z.number().int().positive().safe(),
    occurredAt: z.string().datetime(),
    paymentMethod: paymentMethodSchema.optional(),
    note: z.string().trim().max(500).optional().or(z.literal('')),
    reversalOf: z.string().min(1).optional(),
  })
  .superRefine((entry, context) => {
    const needsParty =
      entry.kind === 'sale' ||
      entry.kind === 'receipt' ||
      entry.kind === 'purchase' ||
      entry.kind === 'payment';
    if (needsParty && !entry.partyId) {
      context.addIssue({
        code: 'custom',
        path: ['partyId'],
        message: 'This entry kind requires a party',
      });
    }
    if (!needsParty && entry.partyId) {
      context.addIssue({
        code: 'custom',
        path: ['partyId'],
        message: 'Cash sales and expenses do not belong to a party ledger',
      });
    }
  });

export const transactionIntentSchema = z
  .object({
    kind: entryKindSchema.nullable(),
    partyName: z.string().trim().min(1).max(120).nullable(),
    amountPaise: z.number().int().positive().safe().nullable(),
    paymentMethod: paymentMethodSchema.nullable(),
    occurredAt: z.string().trim().min(1).max(60).nullable(),
    note: z.string().trim().max(300).nullable(),
    needsClarification: z.boolean(),
    clarificationQuestion: z.string().trim().max(300).nullable(),
  })
  .strict();

export const businessQueryTypeSchema = z.enum([
  'customer_balance',
  'supplier_balance',
  'daily_sales',
  'date_sales',
  'monthly_sales',
  'daily_expenses',
  'monthly_expenses',
  'customer_last_payment',
  'top_debtors',
  'daily_cash_sales',
  'unknown',
]);

export const queryPeriodSchema = z.enum([
  'today',
  'yesterday',
  'current_month',
  'previous_month',
  'explicit_date',
  'unspecified',
]);

export const businessQueryIntentSchema = z
  .object({
    type: businessQueryTypeSchema,
    partyName: z.string().trim().min(1).max(120).nullable(),
    period: queryPeriodSchema,
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    requiresClarification: z.boolean(),
    clarificationQuestion: z.string().trim().max(300).nullable(),
  })
  .strict();

export const transcriptResponseSchema = z.object({
  transcript: z.string().max(10_000),
  languageCode: z.string().nullable().optional(),
});

export type PartyType = z.infer<typeof partyTypeSchema>;
export type EntryKind = z.infer<typeof entryKindSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type Party = z.infer<typeof partySchema>;
export type LedgerEntry = z.infer<typeof ledgerEntrySchema>;
export type TransactionIntent = z.infer<typeof transactionIntentSchema>;
export type BusinessQueryType = z.infer<typeof businessQueryTypeSchema>;
export type QueryPeriod = z.infer<typeof queryPeriodSchema>;
export type BusinessQueryIntent = z.infer<typeof businessQueryIntentSchema>;
export type TranscriptResponse = z.infer<typeof transcriptResponseSchema>;

export function signedPaise(entry: LedgerEntry): number {
  if (entry.kind === 'expense' || entry.kind === 'cashSale') return 0;
  const base =
    entry.kind === 'sale' || entry.kind === 'purchase'
      ? entry.amountPaise
      : -entry.amountPaise;
  return entry.reversalOf ? -base : base;
}

export function balancePaise(
  entries: readonly LedgerEntry[],
  partyId: string,
): number {
  return entries.reduce(
    (sum, entry) => (entry.partyId === partyId ? sum + signedPaise(entry) : sum),
    0,
  );
}

export function isReversed(
  entries: readonly LedgerEntry[],
  entryId: string,
): boolean {
  return entries.some((entry) => entry.reversalOf === entryId);
}

export function makeReversal(
  original: LedgerEntry,
  id: string,
  language: LanguageCode,
  occurredAt = new Date().toISOString(),
): LedgerEntry {
  if (original.reversalOf) {
    throw new Error('A reversal entry cannot be reversed again.');
  }
  const label = language === 'hi-IN' ? 'उलटी प्रविष्टि' : 'వ్యతిరేక నమోదు';
  return ledgerEntrySchema.parse({
    ...original,
    id,
    occurredAt,
    note: `${label}: ${original.id}`,
    reversalOf: original.id,
  });
}

export function formatRupees(
  amountPaise: number,
  language: LanguageCode = 'te-IN',
): string {
  if (!Number.isSafeInteger(amountPaise)) {
    throw new Error('Amount must be a safe integer in paise');
  }
  const locale = language === 'hi-IN' ? 'hi-IN' : 'te-IN';
  const abs = Math.abs(amountPaise) / 100;
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
  }).format(abs);
  return amountPaise < 0 ? `-${formatted}` : formatted;
}

export function formatRupeesSpoken(
  amountPaise: number,
  language: LanguageCode,
): string {
  const rupees = Math.round(Math.abs(amountPaise) / 100);
  const formatted = new Intl.NumberFormat('en-IN').format(rupees);
  return language === 'hi-IN' ? `${formatted} रुपये` : `${formatted} రూపాయలు`;
}

export function parseRupeesToPaise(value: string): number {
  const normalized = value.trim().replace(/[₹,\s]/g, '');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    throw new Error('Enter an amount with up to two decimal places');
  }
  const [rupees, paise = ''] = normalized.split('.');
  const result = Number(rupees) * 100 + Number(paise.padEnd(2, '0'));
  if (!Number.isSafeInteger(result) || result <= 0) {
    throw new Error('Amount must be greater than zero');
  }
  return result;
}

export function normalizePartyName(name: string): string {
  return name
    .normalize('NFKC')
    .trim()
    .toLocaleLowerCase()
    .replace(/[.,،]/g, '')
    .replace(/\s+/g, ' ');
}

export function nameSimilarity(left: string, right: string): number {
  const a = [...normalizePartyName(left)];
  const b = [...normalizePartyName(right)];
  if (!a.length || !b.length) return 0;
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = row[0] ?? 0;
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const previous = row[j] ?? 0;
      row[j] = Math.min(
        (row[j - 1] ?? 0) + 1,
        previous + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = previous;
    }
  }
  return (
    1 -
    (row[b.length] ?? Math.max(a.length, b.length)) / Math.max(a.length, b.length)
  );
}

export function matchParties(
  queryName: string,
  parties: readonly Party[],
  expectedType?: PartyType,
): Party[] {
  const eligible = expectedType
    ? parties.filter((party) => party.type === expectedType)
    : [...parties];
  const normalized = normalizePartyName(queryName);
  if (!normalized) return [];

  const exact = eligible.filter(
    (party) =>
      normalizePartyName(party.name) === normalized ||
      (party.altName ? normalizePartyName(party.altName) === normalized : false),
  );
  if (exact.length) return exact;

  return eligible
    .map((party) => {
      const primaryScore = nameSimilarity(party.name, queryName);
      const altScore = party.altName
        ? nameSimilarity(party.altName, queryName)
        : 0;
      const containsBoost =
        normalizePartyName(party.name).includes(normalized) ||
        normalized.includes(normalizePartyName(party.name)) ||
        (party.altName &&
          (normalizePartyName(party.altName).includes(normalized) ||
            normalized.includes(normalizePartyName(party.altName))))
          ? 0.85
          : 0;
      return { party, score: Math.max(primaryScore, altScore, containsBoost) };
    })
    .filter(({ score }) => score >= 0.58)
    .sort((left, right) => right.score - left.score)
    .map(({ party }) => party);
}

export function buildWhatsAppUrl(phone: string | undefined, text: string): string {
  const rawDigits = (phone ?? '').replace(/\D/g, '');
  const normalizedPhone =
    rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
  const encoded = encodeURIComponent(text);
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
