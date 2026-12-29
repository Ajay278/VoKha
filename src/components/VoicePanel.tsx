import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mic,
  Square,
  Volume2,
} from 'lucide-react';
import type { CopyDeck } from '../domain/i18n';
import {
  formatRupees,
  matchParties,
  parseRupeesToPaise,
  type EntryKind,
  type LanguageCode,
  type Party,
  type PaymentMethod,
  type TransactionIntent,
} from '../domain/ledger';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import {
  requestTransactionIntent,
  transcribeAudioBlob,
} from '../services/voiceClient';

type Props = {
  language: LanguageCode;
  copy: CopyDeck;
  parties: Party[];
  voiceConfigured: boolean | null;
  boostNames: boolean;
  onToggleBoostNames: (next: boolean) => void;
  onConfirmSave: (input: {
    kind: EntryKind;
    amountPaise: number;
    paymentMethod: PaymentMethod;
    note: string;
    partyId?: string;
    newPartyName?: string;
    occurredAt: string;
    idempotencyKey: string;
  }) => Promise<Party | null>;
  onSpeakText: (text: string, lang: LanguageCode, key: string) => Promise<void>;
};

const ALL_KINDS: EntryKind[] = [
  'sale',
  'receipt',
  'cashSale',
  'expense',
  'purchase',
  'payment',
];
const ALL_METHODS: PaymentMethod[] = [
  'credit',
  'cash',
  'upi',
  'bank',
  'card',
  'other',
];

function partyTypeForKind(kind: EntryKind): 'customer' | 'supplier' | null {
  if (kind === 'sale' || kind === 'receipt') return 'customer';
  if (kind === 'purchase' || kind === 'payment') return 'supplier';
  return null;
}

export function VoicePanel({
  language,
  copy,
  parties,
  voiceConfigured,
  boostNames,
  onToggleBoostNames,
  onConfirmSave,
  onSpeakText,
}: Props) {
  const recorder = useAudioRecorder();
  const [transcript, setTranscript] = useState('');
  const [phase, setPhase] = useState<'idle' | 'transcribing' | 'extracting'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<TransactionIntent | null>(null);

  // Editable review state
  const [kind, setKind] = useState<EntryKind>('sale');
  const [amountInput, setAmountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit');
  const [note, setNote] = useState('');
  const [selectedPartyId, setSelectedPartyId] = useState<string>('__new__');
  const [newPartyName, setNewPartyName] = useState('');
  const [occurredDate, setOccurredDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [saving, setSaving] = useState(false);
  const [lastSavedBanner, setLastSavedBanner] = useState<string | null>(null);
  const proposalKeyRef = useRef<string>('');
  const savedKeysRef = useRef<Set<string>>(new Set());

  const requiredPartyType = partyTypeForKind(kind);

  const partyCandidates = useMemo(() => {
    if (!requiredPartyType) return [];
    const base = parties.filter((p) => p.type === requiredPartyType);
    if (!proposal?.partyName) return base;
    const matched = matchParties(proposal.partyName, parties, requiredPartyType);
    const matchedIds = new Set(matched.map((m) => m.id));
    return [...matched, ...base.filter((p) => !matchedIds.has(p.id))];
  }, [parties, proposal?.partyName, requiredPartyType]);

  const localKeyterms = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const p of parties) {
      const candidate = p.name.trim().slice(0, 64);
      if (!candidate) continue;
      const key = candidate.toLocaleLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(candidate);
      if (list.length >= 50) break;
    }
    return list;
  }, [parties]);

  const hydrateProposal = (intent: TransactionIntent) => {
    const resolvedKind: EntryKind = intent.kind ?? 'sale';
    setKind(resolvedKind);
    setAmountInput(
      intent.amountPaise ? String(intent.amountPaise / 100) : '',
    );
    setPaymentMethod(
      intent.paymentMethod ??
        (resolvedKind === 'sale' || resolvedKind === 'purchase'
          ? 'credit'
          : 'cash'),
    );
    setNote(intent.note ?? '');
    if (intent.occurredAt && /^\d{4}-\d{2}-\d{2}/.test(intent.occurredAt)) {
      setOccurredDate(intent.occurredAt.slice(0, 10));
    } else {
      setOccurredDate(new Date().toISOString().slice(0, 10));
    }

    const pType = partyTypeForKind(resolvedKind);
    if (pType && intent.partyName) {
      const matches = matchParties(intent.partyName, parties, pType);
      if (matches[0]) {
        setSelectedPartyId(matches[0].id);
        setNewPartyName('');
      } else {
        setSelectedPartyId('__new__');
        setNewPartyName(intent.partyName);
      }
    } else {
      setSelectedPartyId('__new__');
      setNewPartyName(intent.partyName ?? '');
    }

    proposalKeyRef.current = `prop-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setProposal(intent);
  };

  const runIntentExtraction = async (textToExtract: string) => {
    const trimmed = textToExtract.trim();
    if (!trimmed) return;
    setError(null);
    setLastSavedBanner(null);
    setPhase('extracting');
    try {
      const intent = await requestTransactionIntent(trimmed, language);
      hydrateProposal(intent);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze phrase.');
    } finally {
      setPhase('idle');
    }
  };

  const handleToggleRecord = async () => {
    setError(null);
    setLastSavedBanner(null);
    if (!recorder.isRecording) {
      setProposal(null);
      await recorder.start();
      return;
    }

    const blob = await recorder.stop();
    if (!blob) return;

    setPhase('transcribing');
    try {
      const result = await transcribeAudioBlob(
        blob,
        language,
        boostNames ? localKeyterms : undefined,
      );
      setTranscript(result.transcript);
      if (result.transcript.trim()) {
        setPhase('extracting');
        const intent = await requestTransactionIntent(result.transcript, language);
        hydrateProposal(intent);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice processing failed.');
    } finally {
      setPhase('idle');
    }
  };

  const handleConfirm = async () => {
    if (saving || !proposal) return;
    const key = proposalKeyRef.current;
    if (savedKeysRef.current.has(key)) return;

    setError(null);
    let amountPaise: number;
    try {
      amountPaise = parseRupeesToPaise(amountInput);
    } catch {
      setError(
        language === 'hi-IN'
          ? 'कृपया सही रकम लिखें (0 से ज़्यादा)।'
          : 'దయచేసి సరైన మొత్తం నమోదు చేయండి (0 కంటే ఎక్కువ).',
      );
      return;
    }

    const pType = partyTypeForKind(kind);
    if (pType && selectedPartyId === '__new__' && !newPartyName.trim()) {
      setError(
        language === 'hi-IN'
          ? 'कृपया ग्राहक या सप्लायर का नाम चुनें या लिखें।'
          : 'దయచేసి కస్టమర్ లేదా సప్లయర్ పేరు ఎంచుకోండి లేదా రాయండి.',
      );
      return;
    }

    setSaving(true);
    savedKeysRef.current.add(key);
    try {
      const isoDate = new Date(`${occurredDate}T${new Date().toTimeString().slice(0, 8)}`).toISOString();
      const savedParty = await onConfirmSave({
        kind,
        amountPaise,
        paymentMethod,
        note: note.trim(),
        partyId: pType && selectedPartyId !== '__new__' ? selectedPartyId : undefined,
        newPartyName:
          pType && selectedPartyId === '__new__' ? newPartyName.trim() : undefined,
        occurredAt: isoDate,
        idempotencyKey: key,
      });

      const spoken = copy.voice.confirmedSpoken(
        copy.kinds[kind],
        formatRupees(amountPaise, language),
        savedParty?.name,
      );
      setLastSavedBanner(spoken);
      setProposal(null);
      setTranscript('');
      void onSpeakText(spoken, language, `confirm-${key}`);
    } catch (err) {
      savedKeysRef.current.delete(key);
      setError(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  };

  const recorderErrorText =
    recorder.errorCode === 'denied'
      ? copy.voice.micDenied
      : recorder.errorCode === 'unsupported'
        ? copy.voice.micUnsupported
        : recorder.errorCode === 'short'
          ? copy.voice.recordingTooShort
          : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: Recorder + Transcript */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-6">
        <h2 className="text-xl font-semibold text-ink">{copy.voice.title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          {copy.voice.subtitle}
        </p>

        {voiceConfigured === false && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-udhar/25 bg-udhar-soft p-3.5 text-xs leading-relaxed text-udhar">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{copy.home.voiceSetupNote}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col items-center rounded-2xl bg-canvas px-4 py-8 text-center">
          <button
            type="button"
            disabled={phase !== 'idle'}
            onClick={() => void handleToggleRecord()}
            className={`relative flex h-24 w-24 items-center justify-center rounded-full transition-transform active:scale-95 disabled:opacity-60 ${
              recorder.isRecording
                ? 'bg-due text-white shadow-lg shadow-due/25'
                : 'bg-ledger text-white shadow-lg shadow-ledger/20 hover:bg-ledger-hover'
            }`}
            aria-label={
              recorder.isRecording
                ? copy.actions.stopRecording
                : copy.actions.startRecording
            }
          >
            {phase !== 'idle' ? (
              <Loader2 className="h-9 w-9 animate-spin" />
            ) : recorder.isRecording ? (
              <Square className="h-8 w-8" />
            ) : (
              <Mic className="h-9 w-9" />
            )}
          </button>

          <p className="mt-4 text-sm font-semibold text-ink">
            {phase === 'transcribing'
              ? copy.voice.transcribing
              : phase === 'extracting'
                ? copy.voice.extracting
                : recorder.isRecording
                  ? `${copy.voice.recording} (${recorder.elapsedSeconds}s / ${recorder.maxSeconds}s)`
                  : copy.voice.tapToSpeak}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {copy.voice.maxDurationNote}
          </p>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-hairline bg-canvas p-3">
          <input
            type="checkbox"
            checked={boostNames}
            onChange={(e) => onToggleBoostNames(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-hairline accent-ledger"
          />
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-ink">
              {copy.voice.boostNamesLabel}
            </span>
            <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-muted">
              {copy.voice.boostNamesHint(localKeyterms.length)}
            </span>
          </span>
        </label>

        {(recorderErrorText || error) && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-due/25 bg-due-soft p-3 text-xs font-medium text-due">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{recorderErrorText || error}</span>
          </div>
        )}

        {lastSavedBanner && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-ledger/25 bg-ledger-soft p-3.5 text-sm text-ledger">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="font-medium">{lastSavedBanner}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                void onSpeakText(lastSavedBanner, language, `replay-saved-${Date.now()}`)
              }
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-surface px-2.5 text-xs font-semibold text-ledger shrink-0"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{copy.actions.replay}</span>
            </button>
          </div>
        )}

        <div className="mt-5">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-ink-muted">
              {copy.voice.transcriptLabel}
            </span>
            <textarea
              rows={3}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={copy.voice.transcriptPlaceholder}
              className="w-full rounded-xl border border-hairline bg-canvas p-3 text-sm text-ink placeholder:text-ink-muted/65"
            />
          </label>
          <button
            type="button"
            disabled={!transcript.trim() || phase !== 'idle'}
            onClick={() => void runIntentExtraction(transcript)}
            className="mt-3 w-full min-h-[46px] rounded-xl border border-ledger/30 bg-ledger-soft px-4 py-2.5 text-sm font-semibold text-ledger transition-colors hover:bg-ledger/15 disabled:opacity-50"
          >
            {copy.actions.extractProposal}
          </button>
        </div>

        <div className="mt-5 border-t border-hairline pt-4">
          <p className="text-xs font-medium text-ink-muted">
            {copy.voice.examplesTitle}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {copy.voice.examples.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setTranscript(sample)}
                className="min-h-[36px] rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-left text-xs text-ink transition-colors hover:bg-surface-subtle"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Right Column: Review & Explicit Confirmation */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-6">
        <div className="flex items-start justify-between gap-3 border-b border-hairline pb-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              {copy.voice.reviewTitle}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {copy.voice.reviewSubtitle}
            </p>
          </div>
        </div>

        {!proposal ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center py-10 text-center">
            <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
              {copy.voice.readyToReview}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {proposal.needsClarification && proposal.clarificationQuestion && (
              <div className="rounded-xl border border-udhar/25 bg-udhar-soft p-3 text-xs leading-relaxed text-udhar">
                <strong>{copy.voice.needsClarification}</strong>{' '}
                {proposal.clarificationQuestion}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-ink-muted">
                  {copy.parties.kindLabel}
                </span>
                <select
                  value={kind}
                  onChange={(e) => {
                    const next = e.target.value as EntryKind;
                    setKind(next);
                    const nextType = partyTypeForKind(next);
                    if (nextType) {
                      setSelectedPartyId('__new__');
                    }
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink"
                >
                  {ALL_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {copy.kinds[k]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-ink-muted">
                  {copy.parties.amountLabel}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 font-mono text-base font-semibold text-ink tabular-nums"
                />
              </label>
            </div>

            {requiredPartyType && (
              <div className="space-y-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-ink-muted">
                    {requiredPartyType === 'supplier'
                      ? copy.parties.supplier
                      : copy.parties.customer}
                    {proposal.partyName ? ` · "${proposal.partyName}"` : ''}
                  </span>
                  <select
                    value={selectedPartyId}
                    onChange={(e) => setSelectedPartyId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink"
                  >
                    {partyCandidates.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.altName ? ` (${p.altName})` : ''}
                      </option>
                    ))}
                    <option value="__new__">
                      + {copy.voice.createNewPartyOption}
                    </option>
                  </select>
                </label>

                {selectedPartyId === '__new__' && (
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-ink-muted">
                      {copy.parties.nameLabel}
                    </span>
                    <input
                      type="text"
                      value={newPartyName}
                      onChange={(e) => setNewPartyName(e.target.value)}
                      placeholder={copy.voice.newPartyNameHint}
                      className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink"
                    />
                  </label>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-ink-muted">
                  {copy.parties.methodLabel}
                </span>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink"
                >
                  {ALL_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {copy.methods[m]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-ink-muted">
                  Date
                </span>
                <input
                  type="date"
                  value={occurredDate}
                  onChange={(e) => setOccurredDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 font-mono text-sm text-ink tabular-nums"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-ink-muted">
                {copy.parties.noteLabel}
              </span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink"
              />
            </label>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirm()}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-ledger px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-ledger-hover disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{copy.actions.confirmSave}</span>
              </button>
              <button
                type="button"
                onClick={() => setProposal(null)}
                className="min-h-[48px] rounded-xl border border-hairline bg-surface px-5 py-3 text-sm font-medium text-ink-muted hover:bg-surface-subtle"
              >
                {copy.actions.cancel}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
