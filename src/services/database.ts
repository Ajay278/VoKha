import Dexie, { type Table } from 'dexie';
import {
  ledgerEntrySchema,
  makeReversal,
  partySchema,
  type LanguageCode,
  type LedgerEntry,
  type Party,
} from '../domain/ledger';
import { buildSampleShopData } from '../domain/sampleData';

class VoiceKhataDatabase extends Dexie {
  parties!: Table<Party, string>;
  entries!: Table<LedgerEntry, string>;

  constructor() {
    super('voice_khata_bilingual_v1');
    this.version(1).stores({
      parties: 'id, name, type, createdAt',
      entries: 'id, partyId, kind, occurredAt, reversalOf',
    });
  }
}

export const db = new VoiceKhataDatabase();

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function loadSnapshot(): Promise<{
  parties: Party[];
  entries: LedgerEntry[];
}> {
  const [parties, entries] = await Promise.all([
    db.parties.orderBy('createdAt').reverse().toArray(),
    db.entries.orderBy('occurredAt').reverse().toArray(),
  ]);
  return { parties, entries };
}

export async function saveParty(
  input: Omit<Party, 'id' | 'createdAt'> & { id?: string; createdAt?: string },
): Promise<Party> {
  const party = partySchema.parse({
    ...input,
    id: input.id ?? createId('party'),
    createdAt: input.createdAt ?? new Date().toISOString(),
  });
  await db.parties.put(party);
  return party;
}

export async function saveLedgerEntry(
  input: Omit<LedgerEntry, 'id' | 'occurredAt'> & {
    id?: string;
    occurredAt?: string;
  },
): Promise<LedgerEntry> {
  const entry = ledgerEntrySchema.parse({
    ...input,
    id: input.id ?? createId('entry'),
    occurredAt: input.occurredAt ?? new Date().toISOString(),
  });
  await db.entries.put(entry);
  return entry;
}

export async function reverseLedgerEntry(
  entryId: string,
  language: LanguageCode,
): Promise<LedgerEntry> {
  const all = await db.entries.toArray();
  const original = all.find((item) => item.id === entryId);
  if (!original) {
    throw new Error('Entry not found.');
  }
  if (original.reversalOf) {
    throw new Error('A reversal cannot be reversed.');
  }
  if (all.some((item) => item.reversalOf === entryId)) {
    throw new Error('This entry has already been reversed.');
  }
  const reversal = makeReversal(original, createId('rev'), language);
  await db.entries.put(reversal);
  return reversal;
}

export async function seedSampleShop(language: LanguageCode): Promise<void> {
  const sample = buildSampleShopData(language);
  await db.transaction('rw', db.parties, db.entries, async () => {
    await db.parties.bulkPut(sample.parties);
    await db.entries.bulkPut(sample.entries);
  });
}

export async function clearAllLedgerData(): Promise<void> {
  await db.transaction('rw', db.parties, db.entries, async () => {
    await db.entries.clear();
    await db.parties.clear();
  });
}
