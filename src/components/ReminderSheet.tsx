import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Play,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { CopyDeck } from '../domain/i18n';
import {
  buildWhatsAppUrl,
  formatRupees,
  type LanguageCode,
  type Party,
} from '../domain/ledger';
import { buildPaymentReminderMessage } from '../domain/queries';
import {
  requestMayuraReminder,
  type ReminderToneMode,
} from '../services/voiceClient';

type Props = {
  party: Party;
  duePaise: number;
  activeLanguage: LanguageCode;
  copy: CopyDeck;
  speechState: 'idle' | 'loading' | 'playing' | 'error';
  speechActiveKey: string | null;
  speechError: string | null;
  onSynthesize: (
    text: string,
    lang: LanguageCode,
    key: string,
  ) => Promise<{ blob: Blob; url: string } | null>;
  onPlayUrl: (url: string, key: string) => Promise<void>;
  onStopAudio: () => void;
  onClose: () => void;
  onSavePhone?: (partyId: string, phone: string) => Promise<void>;
};

export function ReminderSheet({
  party,
  duePaise,
  activeLanguage,
  copy,
  speechState,
  speechActiveKey,
  speechError,
  onSynthesize,
  onPlayUrl,
  onStopAudio,
  onClose,
  onSavePhone,
}: Props) {
  const [reminderLang, setReminderLang] = useState<LanguageCode>(
    party.preferredLanguage ?? activeLanguage,
  );
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState(party.phone ?? '');
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [refining, setRefining] = useState(false);
  const [toneMode, setToneMode] = useState<ReminderToneMode>('modern-colloquial');
  const [mayuraOverride, setMayuraOverride] = useState<{
    text: string;
    lang: LanguageCode;
    mode: ReminderToneMode;
    shopName: string;
  } | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [voiceNote, setVoiceNote] = useState<{
    blob: Blob;
    url: string;
    lang: LanguageCode;
    text: string;
  } | null>(null);

  const baseMessage = useMemo(
    () => buildPaymentReminderMessage(party, duePaise, reminderLang, shopName),
    [party, duePaise, reminderLang, shopName],
  );

  const activeMayura =
    mayuraOverride &&
    mayuraOverride.lang === reminderLang &&
    mayuraOverride.mode === toneMode &&
    mayuraOverride.shopName === shopName
      ? mayuraOverride.text
      : null;

  const message = useMemo(
    () => ({
      display: activeMayura ?? baseMessage.display,
      spoken: activeMayura ?? baseMessage.spoken,
    }),
    [activeMayura, baseMessage],
  );

  const clipKey = `reminder-${party.id}-${reminderLang}-${activeMayura ? toneMode : 'base'}`;
  const isPlayingThis = speechState === 'playing' && speechActiveKey === clipKey;

  const handleRefineWithMayura = async () => {
    setLocalError(null);
    setRefining(true);
    onStopAudio();
    const rupeesFormatted = new Intl.NumberFormat('en-IN').format(
      Math.round(Math.max(0, duePaise) / 100),
    );
    const fromClause = shopName.trim() ? ` from ${shopName.trim()}` : '';
    const englishSeed =
      toneMode === 'formal'
        ? `Hello ${party.name}, this is a polite reminder${fromClause} that Rs. ${rupeesFormatted} is pending on your account. Please pay at your convenience via cash or UPI. Thank you.`
        : toneMode === 'code-mixed'
          ? `Hi ${party.name}, friendly reminder${fromClause}: your Rs. ${rupeesFormatted} balance is pending. Whenever free, please clear via cash or UPI. Thanks!`
          : `Hello ${party.name}, just a warm quick reminder${fromClause} that Rs. ${rupeesFormatted} is still pending in the shop account. Please send it whenever convenient. Thank you!`;

    try {
      const result = await requestMayuraReminder(
        englishSeed,
        reminderLang,
        toneMode,
        rupeesFormatted,
      );
      setMayuraOverride({
        text: result.adaptedText,
        lang: reminderLang,
        mode: toneMode,
        shopName,
      });
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Mayura refinement failed.',
      );
    } finally {
      setRefining(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.display);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setLocalError('Copy failed. Please select and copy the message.');
    }
  };

  const handleOpenWhatsApp = () => {
    if (onSavePhone && phone.trim() !== (party.phone ?? '').trim()) {
      void onSavePhone(party.id, phone.trim());
    }
    const url = buildWhatsAppUrl(phone, message.display);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const handleGenerateVoiceNote = async () => {
    setLocalError(null);
    setGenerating(true);
    const result = await onSynthesize(message.spoken, reminderLang, clipKey);
    setGenerating(false);
    if (result) {
      setVoiceNote({
        blob: result.blob,
        url: result.url,
        lang: reminderLang,
        text: message.spoken,
      });
      await onPlayUrl(result.url, clipKey);
    }
  };

  const handleDownload = () => {
    if (!voiceNote) return;
    const safeName = party.name.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 30) || 'customer';
    const langTag = voiceNote.lang === 'hi-IN' ? 'hindi' : 'telugu';
    const a = document.createElement('a');
    a.href = voiceNote.url;
    a.download = `voice-khata-reminder-${safeName}-${langTag}.wav`;
    a.click();
  };

  const validVoiceReady =
    voiceNote &&
    voiceNote.lang === reminderLang &&
    voiceNote.text === message.spoken;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={copy.reminder.title}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-hairline bg-surface p-5 sm:rounded-2xl sm:p-6">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-hairline sm:hidden" />

        <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              {copy.reminder.title}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {party.name}
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono font-medium text-udhar tabular-nums">
                {formatRupees(duePaise, activeLanguage)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onStopAudio();
              onClose();
            }}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle"
            aria-label={copy.actions.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-muted">
              {copy.reminder.languageLabel}
            </span>
            <div className="inline-flex rounded-lg bg-surface-subtle p-1">
              {(['te-IN', 'hi-IN'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    onStopAudio();
                    setReminderLang(lang);
                  }}
                  className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    reminderLang === lang
                      ? 'bg-surface text-ledger shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {copy.langLabels[lang]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-ink-muted">
                {copy.reminder.phoneLabel}
              </span>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9848012345"
                className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-ink-muted">
                {copy.reminder.shopNameLabel}
              </span>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder={copy.reminder.shopNamePlaceholder}
                className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60"
              />
            </label>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-muted">
                {copy.reminder.messagePreview}
              </span>
              {activeMayura && (
                <button
                  type="button"
                  onClick={() => setMayuraOverride(null)}
                  className="text-xs font-medium text-ledger hover:underline"
                >
                  {copy.reminder.resetTemplate}
                </button>
              )}
            </div>
            <div className="whitespace-pre-line rounded-xl border border-hairline bg-canvas p-4 text-sm leading-relaxed text-ink">
              {message.display}
            </div>
            {activeMayura && (
              <p className="mt-1.5 text-[11px] font-medium text-ledger">
                {copy.reminder.mayuraApplied}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-hairline bg-canvas/60 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-lg bg-surface-subtle p-1">
              {(
                [
                  ['formal', copy.reminder.tonePolite],
                  ['modern-colloquial', copy.reminder.toneFriendly],
                  ['code-mixed', copy.reminder.toneCodeMixed],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setToneMode(mode)}
                  className={`min-h-[34px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    toneMode === mode
                      ? 'bg-surface text-ledger shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={refining}
              onClick={() => void handleRefineWithMayura()}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-ledger/30 bg-ledger-soft px-3 text-xs font-semibold text-ledger transition-colors hover:bg-ledger/15 disabled:opacity-60 whitespace-nowrap"
            >
              {refining && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {refining
                  ? copy.reminder.refining
                  : copy.reminder.refineWithMayura}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            <button
              type="button"
              onClick={handleOpenWhatsApp}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-ledger px-4 py-2.5 text-center text-sm font-semibold leading-tight text-white transition-colors hover:bg-ledger-hover"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              <span>{copy.actions.openWhatsApp}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5 text-center text-sm font-medium leading-tight text-ink transition-colors hover:bg-surface-subtle"
            >
              {copied ? (
                <Check className="h-4 w-4 shrink-0 text-ledger" />
              ) : (
                <Copy className="h-4 w-4 shrink-0 text-ink-muted" />
              )}
              <span>{copied ? copy.actions.copied : copy.actions.copyText}</span>
            </button>
          </div>

          <div className="border-t border-hairline pt-4">
            <div className="flex items-start gap-2.5">
              <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-udhar" />
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  {copy.reminder.voiceNoteTitle}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                  {copy.reminder.voiceNoteHint}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {!validVoiceReady ? (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void handleGenerateVoiceNote()}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-udhar-soft px-4 py-2.5 text-center text-sm font-semibold leading-tight text-udhar transition-colors hover:bg-udhar/15 disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  ) : (
                    <Volume2 className="h-4 w-4 shrink-0" />
                  )}
                  <span>{copy.actions.generateVoiceNote}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      isPlayingThis
                        ? onStopAudio()
                        : void onPlayUrl(voiceNote.url, clipKey)
                    }
                    className="inline-flex min-h-[44px] min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl bg-udhar-soft px-4 py-2.5 text-center text-sm font-semibold leading-tight text-udhar hover:bg-udhar/15"
                  >
                    {isPlayingThis ? (
                      <Square className="h-4 w-4 shrink-0" />
                    ) : (
                      <Play className="h-4 w-4 shrink-0" />
                    )}
                    <span>
                      {isPlayingThis
                        ? copy.actions.stopAudio
                        : copy.actions.replay}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex min-h-[44px] min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5 text-center text-sm font-semibold leading-tight text-ink hover:bg-surface-subtle"
                  >
                    <Download className="h-4 w-4 shrink-0 text-ledger" />
                    <span>{copy.actions.downloadVoiceNote}</span>
                  </button>
                </>
              )}
            </div>

            {(localError || speechError) && (
              <p className="mt-2.5 text-xs font-medium text-due">
                {localError || speechError}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
