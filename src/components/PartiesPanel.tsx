import { useMemo, useState } from 'react';
import {
  ChevronRight,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { CopyDeck } from '../domain/i18n';
import {
  balancePaise,
  formatRupees,
  isReversed,
  parseRupeesToPaise,
  type EntryKind,
  type LanguageCode,
  type LedgerEntry,
  type Party,
  type PartyType,
  type PaymentMethod,
} from '../domain/ledger';

type FilterTab = 'all' | 'customer' | 'supplier' | 'dues';

type Props = {
  language: LanguageCode;
  copy: CopyDeck;
  parties: Party[];
  entries: LedgerEntry[];
  onAddParty: (input: {
    name: string;
    altName?: string;
    type: PartyType;
    phone?: string;
    preferredLanguage: LanguageCode;
  }) => Promise<Party>;
  onAddEntry: (input: {
    partyId: string;
    kind: EntryKind;
    amountPaise: number;
    paymentMethod: PaymentMethod;
    note?: string;
  }) => Promise<void>;
  onReverseEntry: (entryId: string) => Promise<void>;
  onOpenReminder: (party: Party, duePaise: number) => void;
};

export function PartiesPanel({
  language,
  copy,
  parties,
  entries,
  onAddParty,
  onAddEntry,
  onReverseEntry,
  onOpenReminder,
}: Props) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    parties[0]?.id ?? null,
  );
  const [showAddParty, setShowAddParty] = useState(false);

  // Add party form
  const [newName, setNewName] = useState('');
  const [newAltName, setNewAltName] = useState('');
  const [newType, setNewType] = useState<PartyType>('customer');
  const [newPhone, setNewPhone] = useState('');
  const [newPrefLang, setNewPrefLang] = useState<LanguageCode>(language);
  const [partyFormError, setPartyFormError] = useState<string | null>(null);

  // Add entry form
  const [entryKind, setEntryKind] = useState<EntryKind>('sale');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryMethod, setEntryMethod] = useState<PaymentMethod>('credit');
  const [entryNote, setEntryNote] = useState('');
  const [entryError, setEntryError] = useState<string | null>(null);

  const enrichedParties = useMemo(
    () =>
      parties.map((party) => ({
        party,
        balance: balancePaise(entries, party.id),
      })),
    [parties, entries],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedParties.filter(({ party, balance }) => {
      if (filter === 'customer' && party.type !== 'customer') return false;
      if (filter === 'supplier' && party.type !== 'supplier') return false;
      if (filter === 'dues' && balance <= 0) return false;
      if (!q) return true;
      return (
        party.name.toLowerCase().includes(q) ||
        (party.altName ?? '').toLowerCase().includes(q) ||
        (party.phone ?? '').includes(q)
      );
    });
  }, [enrichedParties, filter, search]);

  const activeParty =
    parties.find((p) => p.id === selectedId) ?? filtered[0]?.party ?? null;
  const activeBalance = activeParty
    ? balancePaise(entries, activeParty.id)
    : 0;
  const activeEntries = useMemo(
    () =>
      activeParty
        ? entries
            .filter((e) => e.partyId === activeParty.id)
            .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))
        : [],
    [entries, activeParty],
  );

  const handleSelectParty = (party: Party) => {
    setSelectedId(party.id);
    setEntryKind(party.type === 'supplier' ? 'purchase' : 'sale');
    setEntryMethod('credit');
    setEntryError(null);
  };

  const handleCreateParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setPartyFormError(copy.parties.nameLabel);
      return;
    }
    setPartyFormError(null);
    const created = await onAddParty({
      name: newName.trim(),
      altName: newAltName.trim() || undefined,
      type: newType,
      phone: newPhone.trim() || undefined,
      preferredLanguage: newPrefLang,
    });
    setNewName('');
    setNewAltName('');
    setNewPhone('');
    setShowAddParty(false);
    handleSelectParty(created);
  };

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeParty) return;
    setEntryError(null);
    let amountPaise: number;
    try {
      amountPaise = parseRupeesToPaise(entryAmount);
    } catch {
      setEntryError(
        language === 'hi-IN'
          ? 'सही रकम लिखें (0 से ज़्यादा)।'
          : 'సరైన మొత్తం నమోదు చేయండి.',
      );
      return;
    }
    await onAddEntry({
      partyId: activeParty.id,
      kind: entryKind,
      amountPaise,
      paymentMethod: entryMethod,
      note: entryNote.trim() || undefined,
    });
    setEntryAmount('');
    setEntryNote('');
  };

  const balanceLabel = (type: PartyType, balance: number) => {
    if (balance === 0) return copy.parties.settled;
    if (type === 'customer') {
      return balance > 0
        ? copy.parties.owedByCustomer
        : copy.parties.advanceCustomer;
    }
    return balance > 0
      ? copy.parties.owedToSupplier
      : copy.parties.advanceSupplier;
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Directory column */}
      <section className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 lg:col-span-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">
            {copy.parties.title}
          </h2>
          <button
            type="button"
            onClick={() => {
              setNewPrefLang(language);
              setShowAddParty(true);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-ledger px-3.5 py-2 text-xs font-semibold text-white hover:bg-ledger-hover whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{copy.actions.addParty}</span>
          </button>
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.parties.searchPlaceholder}
            className="min-h-[44px] w-full rounded-xl border border-hairline bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/65"
          />
        </div>

        <div className="mt-3 flex gap-1 rounded-xl bg-surface-subtle p-1">
          {(
            [
              ['all', copy.parties.filterAll],
              ['customer', copy.parties.filterCustomers],
              ['supplier', copy.parties.filterSuppliers],
              ['dues', copy.parties.filterDues],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-[36px] flex-1 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === key
                  ? 'bg-surface text-ledger shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3 divide-y divide-hairline">
          {!parties.length && (
            <p className="py-10 text-center text-sm text-ink-muted">
              {copy.parties.noParties}
            </p>
          )}
          {parties.length > 0 && !filtered.length && (
            <p className="py-10 text-center text-sm text-ink-muted">
              {copy.parties.noMatches}
            </p>
          )}
          {filtered.map(({ party, balance }) => {
            const isSelected = activeParty?.id === party.id;
            return (
              <button
                key={party.id}
                type="button"
                onClick={() => handleSelectParty(party)}
                className={`flex min-h-[64px] w-full items-center justify-between gap-3 px-2 py-3 text-left transition-colors ${
                  isSelected
                    ? 'rounded-xl bg-ledger-soft/75'
                    : 'hover:bg-canvas'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {party.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {party.type === 'supplier'
                      ? copy.parties.supplier
                      : copy.parties.customer}
                    {party.altName ? ` · ${party.altName}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <p
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        balance > 0
                          ? party.type === 'customer'
                            ? 'text-udhar'
                            : 'text-due'
                          : 'text-ledger'
                      }`}
                    >
                      {formatRupees(Math.abs(balance), language)}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {balanceLabel(party.type, balance)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-ink-muted" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Party Ledger */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
        {!activeParty ? (
          <div className="flex min-h-[260px] items-center justify-center text-center text-sm text-ink-muted">
            {copy.parties.selectPartyPrompt}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-ink-muted">
                  {activeParty.type === 'supplier'
                    ? copy.parties.supplier
                    : copy.parties.customer}
                  {activeParty.phone ? ` · ${activeParty.phone}` : ''}
                </p>
                <h2 className="mt-0.5 text-xl font-semibold text-ink">
                  {activeParty.name}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="sm:text-right">
                  <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                    {formatRupees(Math.abs(activeBalance), language)}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {balanceLabel(activeParty.type, activeBalance)}
                  </p>
                </div>

                {activeParty.type === 'customer' && activeBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenReminder(activeParty, activeBalance)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-udhar-soft px-4 py-2 text-xs font-semibold text-udhar hover:bg-udhar/15 whitespace-nowrap"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{copy.actions.sendReminder}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Manual Entry Form */}
            <form
              onSubmit={(e) => void handleCreateEntry(e)}
              className="rounded-xl border border-hairline bg-canvas p-4"
            >
              <h3 className="text-sm font-semibold text-ink">
                {copy.parties.newEntryTitle}
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={entryKind}
                  onChange={(e) => {
                    const next = e.target.value as EntryKind;
                    setEntryKind(next);
                    setEntryMethod(
                      next === 'sale' || next === 'purchase' ? 'credit' : 'cash',
                    );
                  }}
                  className="min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink"
                >
                  {activeParty.type === 'customer' ? (
                    <>
                      <option value="sale">{copy.kinds.sale}</option>
                      <option value="receipt">{copy.kinds.receipt}</option>
                    </>
                  ) : (
                    <>
                      <option value="purchase">{copy.kinds.purchase}</option>
                      <option value="payment">{copy.kinds.payment}</option>
                    </>
                  )}
                </select>

                <input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={entryAmount}
                  onChange={(e) => setEntryAmount(e.target.value)}
                  placeholder={copy.parties.amountLabel}
                  className="min-h-[44px] rounded-xl border border-hairline bg-surface px-3 font-mono text-sm font-semibold text-ink tabular-nums"
                />

                <select
                  value={entryMethod}
                  onChange={(e) =>
                    setEntryMethod(e.target.value as PaymentMethod)
                  }
                  className="min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink"
                >
                  <option value="credit">{copy.methods.credit}</option>
                  <option value="cash">{copy.methods.cash}</option>
                  <option value="upi">{copy.methods.upi}</option>
                  <option value="bank">{copy.methods.bank}</option>
                </select>
              </div>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={entryNote}
                  onChange={(e) => setEntryNote(e.target.value)}
                  placeholder={copy.parties.noteLabel}
                  className="min-h-[44px] flex-1 rounded-xl border border-hairline bg-surface px-3 text-sm text-ink"
                />
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-ledger px-5 text-sm font-semibold text-white hover:bg-ledger-hover whitespace-nowrap"
                >
                  {copy.actions.addEntry}
                </button>
              </div>
              {entryError && (
                <p className="mt-2 text-xs font-medium text-due">{entryError}</p>
              )}
            </form>

            {/* History */}
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-ink">
                  {copy.parties.ledgerHistory}
                </h3>
                <span className="text-xs text-ink-muted">
                  {activeEntries.length}
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                {copy.parties.deleteBlockedHint}
              </p>

              <div className="mt-3 divide-y divide-hairline">
                {!activeEntries.length && (
                  <p className="py-8 text-center text-sm text-ink-muted">
                    {copy.parties.noHistory}
                  </p>
                )}
                {activeEntries.map((entry) => {
                  const alreadyReversed = isReversed(entries, entry.id);
                  const isRevEntry = Boolean(entry.reversalOf);
                  const dateLabel = new Intl.DateTimeFormat(
                    language === 'hi-IN' ? 'hi-IN' : 'te-IN',
                    { dateStyle: 'medium', timeStyle: 'short' },
                  ).format(new Date(entry.occurredAt));

                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-3 py-3.5 ${
                        alreadyReversed || isRevEntry ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">
                          {copy.kinds[entry.kind]}
                          {isRevEntry ? ` · ${copy.actions.reversedLabel}` : ''}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {dateLabel}
                          {entry.paymentMethod
                            ? ` · ${copy.methods[entry.paymentMethod]}`
                            : ''}
                          {entry.note ? ` · ${entry.note}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            entry.kind === 'sale' || entry.kind === 'purchase'
                              ? 'text-ink'
                              : 'text-ledger'
                          }`}
                        >
                          {formatRupees(entry.amountPaise, language)}
                        </span>
                        {!isRevEntry && !alreadyReversed && (
                          <button
                            type="button"
                            onClick={() => void onReverseEntry(entry.id)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-hairline px-2.5 text-xs font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink"
                            title={copy.actions.reverseEntry}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">
                              {copy.actions.reverseEntry}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Add Party Modal */}
      {showAddParty && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void handleCreateParty(e)}
            className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-hairline bg-surface p-5 pb-safe sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <h3 className="text-base font-semibold text-ink">
                {copy.parties.addPartyTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddParty(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(['customer', 'supplier'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setNewType(t)}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold ${
                      newType === t
                        ? 'border-ledger bg-ledger-soft text-ledger'
                        : 'border-hairline bg-canvas text-ink-muted'
                    }`}
                  >
                    {copy.parties[t]}
                  </button>
                ))}
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-muted">
                  {copy.parties.nameLabel}
                </span>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-muted">
                  {copy.parties.altNameLabel}
                </span>
                <input
                  type="text"
                  value={newAltName}
                  onChange={(e) => setNewAltName(e.target.value)}
                  placeholder={copy.parties.altNameHint}
                  className="min-h-[44px] w-full rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-ink-muted">
                    {copy.parties.phoneLabel}
                  </span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-ink-muted">
                    {copy.parties.preferredLangLabel}
                  </span>
                  <select
                    value={newPrefLang}
                    onChange={(e) =>
                      setNewPrefLang(e.target.value as LanguageCode)
                    }
                    className="min-h-[44px] w-full rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink"
                  >
                    <option value="te-IN">{copy.langLabels['te-IN']}</option>
                    <option value="hi-IN">{copy.langLabels['hi-IN']}</option>
                  </select>
                </label>
              </div>

              {partyFormError && (
                <p className="text-xs font-medium text-due">{partyFormError}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="min-h-[44px] flex-1 rounded-xl bg-ledger px-4 text-sm font-semibold text-white hover:bg-ledger-hover"
                >
                  {copy.actions.save}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddParty(false)}
                  className="min-h-[44px] rounded-xl border border-hairline px-4 text-sm font-medium text-ink-muted"
                >
                  {copy.actions.cancel}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
