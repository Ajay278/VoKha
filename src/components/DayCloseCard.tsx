import { Loader2, Play, Square, Volume2 } from 'lucide-react';
import type { CopyDeck } from '../domain/i18n';
import { formatRupees, type LanguageCode } from '../domain/ledger';
import type { DayCloseSummary } from '../domain/queries';

type Props = {
  summary: DayCloseSummary;
  language: LanguageCode;
  copy: CopyDeck;
  speechState: 'idle' | 'loading' | 'playing' | 'error';
  speechActiveKey: string | null;
  speechError: string | null;
  onPlayBriefing: () => void;
  onStopAudio: () => void;
  onOpenTopDebtorReminder?: () => void;
};

export function DayCloseCard({
  summary,
  language,
  copy,
  speechState,
  speechActiveKey,
  speechError,
  onPlayBriefing,
  onStopAudio,
  onOpenTopDebtorReminder,
}: Props) {
  const isBriefingKey = speechActiveKey === 'day-close';
  const isLoading = speechState === 'loading' && isBriefingKey;
  const isPlaying = speechState === 'playing' && isBriefingKey;

  return (
    <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium text-ink-muted">
            {summary.dateLabel}
            <span className="mx-2" aria-hidden="true">·</span>
            {copy.actions.dayClose}
          </p>
          <h2 className="mt-1 text-lg font-semibold text-ink sm:text-xl">
            {copy.home.dayCloseTitle}
          </h2>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-muted">
            {copy.home.dayCloseHint}
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={isPlaying ? onStopAudio : onPlayBriefing}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-ledger px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ledger-hover disabled:opacity-65 whitespace-nowrap shrink-0"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying ? (
            <Square className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          <span>
            {isPlaying ? copy.actions.stopAudio : copy.actions.playBriefing}
          </span>
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-hairline pt-4 sm:grid-cols-4">
        <div>
          <span className="block text-xs text-ink-muted">
            {copy.home.cashSplit}
          </span>
          <span className="mt-1 block font-mono text-base font-semibold text-ink tabular-nums">
            {formatRupees(summary.cashSalesPaise, language)}
          </span>
        </div>
        <div>
          <span className="block text-xs text-ink-muted">
            {copy.home.upiSplit}
          </span>
          <span className="mt-1 block font-mono text-base font-semibold text-ink tabular-nums">
            {formatRupees(summary.upiSalesPaise, language)}
          </span>
        </div>
        <div>
          <span className="block text-xs text-ink-muted">
            {copy.home.creditSplit}
          </span>
          <span className="mt-1 block font-mono text-base font-semibold text-udhar tabular-nums">
            {formatRupees(summary.creditSalesPaise, language)}
          </span>
        </div>
        <div>
          <span className="block text-xs text-ink-muted">
            {copy.home.receiptsToday}
          </span>
          <span className="mt-1 block font-mono text-base font-semibold text-ledger tabular-nums">
            {formatRupees(summary.receiptsPaise, language)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 text-sm text-ink">
          <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-ledger" />
          <p className="leading-relaxed">{summary.displaySummary}</p>
        </div>
        {summary.topDebtor && onOpenTopDebtorReminder && (
          <button
            type="button"
            onClick={onOpenTopDebtorReminder}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-udhar/30 bg-udhar-soft px-3.5 py-2 text-xs font-semibold text-udhar transition-colors hover:bg-udhar/15 whitespace-nowrap shrink-0"
          >
            {copy.actions.sendReminder}: {summary.topDebtor.party.name}
          </button>
        )}
      </div>

      {speechError && isBriefingKey && (
        <p className="mt-3 text-xs font-medium text-due">{speechError}</p>
      )}
    </section>
  );
}
