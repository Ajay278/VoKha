import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CopyDeck } from '../domain/i18n';
import {
  matchParties,
  parseRupeesToPaise,
  type EntryKind,
  type LanguageCode,
  type Party,
  type PaymentMethod,
} from '../domain/ledger';
import {
  requestBillScan,
  type ScannedBillResult,
} from '../services/voiceClient';
import { CameraCaptureModal } from './CameraCaptureModal';
import sampleBillTeluguUrl from '../assets/images/sample_bill_telugu_1798562231459.jpg';
import sampleBillHindiUrl from '../assets/images/sample_bill_hindi_1798562233319.jpg';

const SAMPLE_BILLS = [
  {
    id: 'sample-te',
    lang: 'te-IN' as const,
    url: sampleBillTeluguUrl,
    fileName: 'sample-kirana-bill-telugu.jpg',
  },
  {
    id: 'sample-hi',
    lang: 'hi-IN' as const,
    url: sampleBillHindiUrl,
    fileName: 'sample-kirana-bill-hindi.jpg',
  },
];

type EditableRow = {
  id: string;
  kind: EntryKind;
  amountInput: string;
  paymentMethod: PaymentMethod;
  partyChoice: string;
  newPartyName: string;
  note: string;
  occurredDate: string;
  saved: boolean;
};

type Props = {
  language: LanguageCode;
  copy: CopyDeck;
  parties: Party[];
  voiceConfigured: boolean | null;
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
};

const ALL_KINDS: EntryKind[] = [
  'purchase',
  'sale',
  'receipt',
  'payment',
  'cashSale',
  'expense',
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

export function ScanBillPanel({
  language,
  copy,
  parties,
  voiceConfigured,
  onConfirmSave,
}: Props) {
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScannedBillResult | null>(null);
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [savingRowId, setSavingRowId] = useState<string | null>(null);
  const savedKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!selectedFile || !selectedFile.type.startsWith('image/')) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedFile]);

  const handleFileChange = (file: File | null, sampleId: string | null = null) => {
    setError(null);
    setScanResult(null);
    setRows([]);
    setSelectedSampleId(sampleId);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError(copy.scan.fileTooLarge);
      return;
    }
    setSelectedFile(file);
  };

  const handleSelectSample = async (sample: (typeof SAMPLE_BILLS)[number]) => {
    if (scanning || loadingSampleId) return;
    setError(null);
    setLoadingSampleId(sample.id);
    try {
      const res = await fetch(sample.url);
      if (!res.ok) throw new Error('fetch_failed');
      const blob = await res.blob();
      const file = new File([blob], sample.fileName, {
        type: blob.type || 'image/jpeg',
      });
      handleFileChange(file, sample.id);
    } catch {
      setError(copy.scan.sampleLoadFailed);
    } finally {
      setLoadingSampleId(null);
    }
  };

  const hydrateRows = (result: ScannedBillResult) => {
    const today = new Date().toISOString().slice(0, 10);
    const mapped: EditableRow[] = result.rows.map((item) => {
      const pType = partyTypeForKind(item.kind);
      let partyChoice = '__new__';
      let newPartyName = item.partyName ?? '';
      if (pType && item.partyName) {
        const matches = matchParties(item.partyName, parties, pType);
        if (matches[0]) {
          partyChoice = matches[0].id;
          newPartyName = '';
        }
      }
      return {
        id: item.id,
        kind: item.kind,
        amountInput: item.amountPaise ? String(item.amountPaise / 100) : '',
        paymentMethod:
          item.kind === 'sale' || item.kind === 'purchase' ? 'credit' : 'cash',
        partyChoice,
        newPartyName,
        note: item.note,
        occurredDate: item.occurredDate ?? result.billDate ?? today,
        saved: false,
      };
    });
    setRows(mapped);
  };

  const compressImageForUpload = async (file: File): Promise<File> => {
    const TARGET_THRESHOLD_BYTES = 1.8 * 1024 * 1024;
    const VERCEL_SAFE_MAX_BYTES = 3.5 * 1024 * 1024;
    if (!file.type.startsWith('image/') || file.size <= TARGET_THRESHOLD_BYTES) {
      return file;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('image_load_failed'));
        el.src = objectUrl;
      });
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, width, height);

      const encode = (quality: number) =>
        new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', quality),
        );

      let blob = await encode(0.85);
      if (blob && blob.size > VERCEL_SAFE_MAX_BYTES) {
        blob = await encode(0.72);
      }
      if (!blob || blob.size >= file.size) return file;

      const baseName = file.name.replace(/\.[^.]+$/, '') || 'bill';
      return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
    } catch {
      return file;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleScan = async () => {
    if (!selectedFile || scanning) return;
    setError(null);
    setScanning(true);
    try {
      const uploadFile = await compressImageForUpload(selectedFile);
      const result = await requestBillScan(uploadFile, language);
      setScanResult(result);
      hydrateRows(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.scan.scanFailed);
    } finally {
      setScanning(false);
    }
  };

  const updateRow = (id: string, patch: Partial<EditableRow>) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  };

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleSaveRow = async (row: EditableRow) => {
    if (row.saved || savingRowId === row.id || savedKeysRef.current.has(row.id)) {
      return;
    }
    setError(null);
    let amountPaise: number;
    try {
      amountPaise = parseRupeesToPaise(row.amountInput);
    } catch {
      setError(
        language === 'hi-IN'
          ? 'कृपया सही रकम लिखें (0 से ज़्यादा)।'
          : 'దయచేసి సరైన మొత్తం నమోదు చేయండి (0 కంటే ఎక్కువ).',
      );
      return;
    }

    const pType = partyTypeForKind(row.kind);
    if (pType && row.partyChoice === '__new__' && !row.newPartyName.trim()) {
      setError(
        language === 'hi-IN'
          ? 'कृपया ग्राहक या सप्लायर का नाम चुनें या लिखें।'
          : 'దయచేసి కస్టమర్ లేదా సప్లయర్ పేరు ఎంచుకోండి లేదా రాయండి.',
      );
      return;
    }

    setSavingRowId(row.id);
    savedKeysRef.current.add(row.id);
    try {
      const occurredAt = new Date(
        `${row.occurredDate}T${new Date().toTimeString().slice(0, 8)}`,
      ).toISOString();
      await onConfirmSave({
        kind: row.kind,
        amountPaise,
        paymentMethod: row.paymentMethod,
        note: row.note.trim(),
        partyId:
          pType && row.partyChoice !== '__new__' ? row.partyChoice : undefined,
        newPartyName:
          pType && row.partyChoice === '__new__'
            ? row.newPartyName.trim()
            : undefined,
        occurredAt,
        idempotencyKey: `vision-${row.id}`,
      });
      updateRow(row.id, { saved: true });
    } catch (err) {
      savedKeysRef.current.delete(row.id);
      setError(err instanceof Error ? err.message : copy.scan.scanFailed);
    } finally {
      setSavingRowId(null);
    }
  };

  const pendingCount = useMemo(
    () => rows.filter((r) => !r.saved).length,
    [rows],
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Photo / PDF Upload & Preview */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
        <h2 className="text-xl font-semibold text-ink">{copy.scan.title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          {copy.scan.subtitle}
        </p>

        {voiceConfigured === false && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-udhar/25 bg-udhar-soft p-3.5 text-xs leading-relaxed text-udhar">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{copy.home.voiceSetupNote}</span>
          </div>
        )}

        <input
          ref={uploadInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => {
            handleFileChange(e.target.files?.[0] ?? null, null);
            e.target.value = '';
          }}
        />

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={scanning}
            onClick={() => setCameraOpen(true)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-3 py-2 text-center text-sm font-semibold leading-tight text-ink hover:bg-surface-subtle disabled:opacity-55"
          >
            <Camera className="h-4 w-4 shrink-0 text-ledger" />
            <span>{copy.scan.takePhoto}</span>
          </button>
          <button
            type="button"
            disabled={scanning}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-3 py-2 text-center text-sm font-semibold leading-tight text-ink hover:bg-surface-subtle disabled:opacity-55"
          >
            <Upload className="h-4 w-4 shrink-0 text-ledger" />
            <span>{copy.scan.uploadFile}</span>
          </button>
        </div>

        <div className="mt-4">
          <p className="text-xs font-medium text-ink-muted">
            {copy.scan.sampleBillsTitle}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {SAMPLE_BILLS.map((sample) => {
              const label =
                sample.lang === 'te-IN'
                  ? copy.scan.sampleTelugu
                  : copy.scan.sampleHindi;
              const active = selectedSampleId === sample.id;
              const busy = loadingSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  disabled={scanning || Boolean(loadingSampleId)}
                  onClick={() => void handleSelectSample(sample)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition-colors disabled:opacity-55 ${
                    active
                      ? 'border-ledger bg-ledger-soft/45'
                      : 'border-hairline bg-canvas hover:bg-surface-subtle'
                  }`}
                >
                  <img
                    src={sample.url}
                    alt={label}
                    className="h-11 w-9 shrink-0 rounded-md border border-hairline object-cover"
                  />
                  <span className="min-w-0 flex-1 text-xs font-semibold leading-snug text-ink">
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-ledger" />
                    ) : (
                      label
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex min-h-[220px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-hairline bg-canvas p-4 text-center">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={selectedFile?.name ?? 'Bill preview'}
              className="max-h-72 w-auto rounded-xl object-contain"
            />
          ) : selectedFile ? (
            <div className="flex flex-col items-center gap-2 text-ink-muted">
              <FileText className="h-10 w-10 text-ledger" />
              <p className="text-sm font-medium text-ink">
                {selectedFile.name}
              </p>
              <p className="text-xs">
                {(selectedFile.size / 1024).toFixed(0)} KB
              </p>
            </div>
          ) : (
            <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
              {copy.scan.dropHint}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!selectedFile || scanning}
          onClick={() => void handleScan()}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-ledger px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-ledger-hover disabled:opacity-55"
        >
          {scanning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
          <span>{scanning ? copy.scan.scanning : copy.scan.scanAction}</span>
        </button>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-due/25 bg-due-soft p-3 text-xs font-medium text-due">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <p className="mt-4 text-xs leading-relaxed text-ink-muted">
          {copy.scan.privacyNote}
        </p>
      </section>

      {/* Right: Editable Review Queue */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
        <div className="flex items-baseline justify-between border-b border-hairline pb-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              {copy.scan.reviewTitle}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {copy.scan.reviewSubtitle}
            </p>
          </div>
          {rows.length > 0 && (
            <span className="text-xs font-medium text-ink-muted">
              {pendingCount} / {rows.length}
            </span>
          )}
        </div>

        {!scanResult && !scanning && (
          <div className="flex min-h-[260px] items-center justify-center text-center text-sm text-ink-muted">
            {copy.scan.emptyReview}
          </div>
        )}

        {scanning && (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-ledger" />
            <p className="text-sm font-medium text-ink">{copy.scan.scanning}</p>
            <p className="max-w-xs text-xs text-ink-muted">
              {copy.scan.scanningHint}
            </p>
          </div>
        )}

        {scanResult && !scanning && rows.length === 0 && (
          <p className="py-10 text-center text-sm text-ink-muted">
            {copy.scan.noRowsFound}
          </p>
        )}

        {!scanning && rows.length > 0 && (
          <div className="mt-4 space-y-4">
            {rows.map((row) => {
              const pType = partyTypeForKind(row.kind);
              const eligibleParties = pType
                ? parties.filter((p) => p.type === pType)
                : [];
              return (
                <div
                  key={row.id}
                  className={`rounded-xl border border-hairline p-4 ${
                    row.saved ? 'bg-ledger-soft/45 opacity-80' : 'bg-canvas'
                  }`}
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <select
                      disabled={row.saved}
                      value={row.kind}
                      onChange={(e) => {
                        const next = e.target.value as EntryKind;
                        updateRow(row.id, { kind: next, partyChoice: '__new__' });
                      }}
                      className="min-h-[42px] rounded-lg border border-hairline bg-surface px-3 text-sm text-ink"
                    >
                      {ALL_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {copy.kinds[k]}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      disabled={row.saved}
                      value={row.amountInput}
                      onChange={(e) =>
                        updateRow(row.id, { amountInput: e.target.value })
                      }
                      placeholder={copy.parties.amountLabel}
                      className="min-h-[42px] rounded-lg border border-hairline bg-surface px-3 font-mono text-sm font-semibold text-ink tabular-nums"
                    />

                    <select
                      disabled={row.saved}
                      value={row.paymentMethod}
                      onChange={(e) =>
                        updateRow(row.id, {
                          paymentMethod: e.target.value as PaymentMethod,
                        })
                      }
                      className="min-h-[42px] rounded-lg border border-hairline bg-surface px-3 text-sm text-ink"
                    >
                      {ALL_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {copy.methods[m]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {pType && (
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <select
                        disabled={row.saved}
                        value={row.partyChoice}
                        onChange={(e) =>
                          updateRow(row.id, { partyChoice: e.target.value })
                        }
                        className="min-h-[42px] rounded-lg border border-hairline bg-surface px-3 text-sm text-ink"
                      >
                        {eligibleParties.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                        <option value="__new__">
                          + {copy.voice.createNewPartyOption}
                        </option>
                      </select>
                      {row.partyChoice === '__new__' && (
                        <input
                          type="text"
                          disabled={row.saved}
                          value={row.newPartyName}
                          onChange={(e) =>
                            updateRow(row.id, { newPartyName: e.target.value })
                          }
                          placeholder={copy.parties.nameLabel}
                          className="min-h-[42px] rounded-lg border border-hairline bg-surface px-3 text-sm text-ink"
                        />
                      )}
                    </div>
                  )}

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="date"
                      disabled={row.saved}
                      value={row.occurredDate}
                      onChange={(e) =>
                        updateRow(row.id, { occurredDate: e.target.value })
                      }
                      className="min-h-[42px] rounded-lg border border-hairline bg-surface px-3 font-mono text-xs text-ink tabular-nums"
                    />
                    <input
                      type="text"
                      disabled={row.saved}
                      value={row.note}
                      onChange={(e) =>
                        updateRow(row.id, { note: e.target.value })
                      }
                      placeholder={copy.parties.noteLabel}
                      className="min-h-[42px] rounded-lg border border-hairline bg-surface px-3 text-sm text-ink sm:col-span-2"
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    {row.saved ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ledger">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{copy.scan.rowSaved}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={savingRowId === row.id}
                        onClick={() => void handleSaveRow(row)}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-ledger px-4 text-xs font-semibold text-white hover:bg-ledger-hover disabled:opacity-60"
                      >
                        {savingRowId === row.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        <span>{copy.scan.saveRow}</span>
                      </button>
                    )}

                    {!row.saved && (
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-due-soft hover:text-due"
                        aria-label={copy.actions.cancel}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <CameraCaptureModal
        open={cameraOpen}
        copy={copy}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => handleFileChange(file, null)}
        onFallbackUpload={() => uploadInputRef.current?.click()}
      />
    </div>
  );
}
