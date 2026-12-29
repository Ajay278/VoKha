import { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  Search,
  Square,
  Volume2,
} from 'lucide-react';
import type { CopyDeck } from '../domain/i18n';
import type {
  BusinessQueryIntent,
  LanguageCode,
  LedgerEntry,
  Party,
} from '../domain/ledger';
import {
  resolveBusinessQuery,
  type BusinessQueryAnswer,
} from '../domain/queries';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import {
  requestBusinessQueryIntent,
  transcribeAudioBlob,
} from '../services/voiceClient';

type Props = {
  language: LanguageCode;
  copy: CopyDeck;
  parties: Party[];
  entries: LedgerEntry[];
  voiceConfigured: boolean | null;
  boostNames: boolean;
  onToggleBoostNames: (next: boolean) => void;
  speechState: 'idle' | 'loading' | 'playing' | 'error';
  speechActiveKey: string | null;
  onSpeakText: (text: string, lang: LanguageCode, key: string) => Promise<void>;
  onStopAudio: () => void;
};

export function QueriesPanel({
  language,
  copy,
  parties,
  entries,
  voiceConfigured,
  boostNames,
  onToggleBoostNames,
  speechState,
  speechActiveKey,
  onSpeakText,
  onStopAudio,
}: Props) {
  const recorder = useAudioRecorder();
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastIntent, setLastIntent] = useState<BusinessQueryIntent | null>(null);
  const [answer, setAnswer] = useState<BusinessQueryAnswer | null>(null);

  const runQuery = async (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    setQuestion(cleaned);
    setBusy(true);
    setError(null);
    setAnswer(null);
    try {
      const intent = await requestBusinessQueryIntent(cleaned, language);
      setLastIntent(intent);
      const resolved = resolveBusinessQuery(intent, parties, entries, language);
      setAnswer(resolved);
      void onSpeakText(resolved.spokenText, language, `query-${Date.now()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Query failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleVoiceQuestion = async () => {
    setError(null);
    if (!recorder.isRecording) {
      await recorder.start();
      return;
    }
    const blob = await recorder.stop();
    if (!blob) return;

    setBusy(true);
    try {
      const keyterms = boostNames
        ? Array.from(
            new Set(
              parties.map((p) => p.name.trim().slice(0, 64)).filter(Boolean),
            ),
          ).slice(0, 50)
        : undefined;
      const transcript = await transcribeAudioBlob(blob, language, keyterms);
      setQuestion(transcript.transcript);
      if (transcript.transcript.trim()) {
        await runQuery(transcript.transcript);
      } else {
        setBusy(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not hear question.');
      setBusy(false);
    }
  };

  const handleChooseCandidate = (candidate: Party) => {
    if (!lastIntent) return;
    const updatedIntent: BusinessQueryIntent = {
      ...lastIntent,
      partyName: candidate.name,
      requiresClarification: false,
      clarificationQuestion: null,
    };
    const resolved = resolveBusinessQuery(updatedIntent, [candidate], entries, language);
    setAnswer(resolved);
    void onSpeakText(resolved.spokenText, language, `query-party-${candidate.id}`);
  };

  const isPlayingQuery =
    speechState === 'playing' && Boolean(speechActiveKey?.startsWith('query-'));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
        <h2 className="text-xl font-semibold text-ink">{copy.queries.title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          {copy.queries.subtitle}
        </p>

        {voiceConfigured === false && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-udhar/25 bg-udhar-soft p-3.5 text-xs leading-relaxed text-udhar">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{copy.home.voiceSetupNote}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runQuery(question);
          }}
          className="mt-5 flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={copy.queries.placeholder}
            className="min-h-[48px] flex-1 rounded-xl border border-hairline bg-canvas px-4 text-sm text-ink placeholder:text-ink-muted/65"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleVoiceQuestion()}
            className={`inline-flex h-[48px] w-[48px] items-center justify-center rounded-xl transition-colors shrink-0 ${
              recorder.isRecording
                ? 'bg-due text-white'
                : 'border border-hairline bg-canvas text-ledger hover:bg-surface-subtle'
            }`}
            aria-label={
              recorder.isRecording
                ? copy.actions.stopRecording
                : copy.actions.startRecording
            }
          >
            {recorder.isRecording ? (
              <Square className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </button>
          <button
            type="submit"
            disabled={busy || !question.trim()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-ledger px-4 text-sm font-semibold text-white transition-colors hover:bg-ledger-hover disabled:opacity-55 whitespace-nowrap shrink-0"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">{copy.actions.askQuestion}</span>
          </button>
        </form>

        <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl border border-hairline bg-canvas p-3">
          <input
            type="checkbox"
            checked={boostNames}
            onChange={(e) => onToggleBoostNames(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-hairline accent-ledger"
          />
          <span className="text-xs leading-relaxed text-ink-muted">
            <strong className="font-semibold text-ink">
              {copy.voice.boostNamesLabel}
            </strong>{' '}
            — {copy.voice.boostNamesHint(Math.min(50, parties.length))}
          </span>
        </label>

        <div className="mt-5">
          <p className="text-xs font-medium text-ink-muted">
            {copy.queries.quickTitle}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {copy.queries.quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={busy}
                onClick={() => void runQuery(prompt)}
                className="min-h-[40px] rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-60"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {(error || recorder.errorCode) && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-due/25 bg-due-soft p-3 text-xs font-medium text-due">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {error ||
                (recorder.errorCode === 'denied'
                  ? copy.voice.micDenied
                  : copy.voice.micUnsupported)}
            </span>
          </div>
        )}

        <p className="mt-5 border-t border-hairline pt-4 text-xs text-ink-muted">
          {copy.queries.noMutationNote}
        </p>
      </section>

      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
        <h3 className="text-base font-semibold text-ink">
          {busy ? copy.queries.thinking : copy.queries.readAloud}
        </h3>

        {!answer && !busy && (
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            {copy.queries.placeholder}
          </p>
        )}

        {busy && (
          <div className="mt-8 flex items-center gap-3 text-sm text-ink-muted">
            <Loader2 className="h-5 w-5 animate-spin text-ledger" />
            <span>{copy.queries.thinking}</span>
          </div>
        )}

        {answer && !busy && (
          <div className="mt-4 space-y-4">
            {answer.highlightValue && (
              <p className="font-mono text-3xl font-semibold text-ledger tabular-nums">
                {answer.highlightValue}
              </p>
            )}
            <p className="text-base leading-relaxed text-ink">{answer.text}</p>

            {answer.candidates && answer.candidates.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {answer.candidates.map((cand) => (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => handleChooseCandidate(cand)}
                    className="min-h-[40px] rounded-xl border border-ledger/30 bg-ledger-soft px-3.5 py-2 text-xs font-semibold text-ledger hover:bg-ledger/15"
                  >
                    {cand.name}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                isPlayingQuery
                  ? onStopAudio()
                  : void onSpeakText(
                      answer.spokenText,
                      language,
                      `query-replay-${answer.text.slice(0, 20)}`,
                    )
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-hairline bg-canvas px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
            >
              {isPlayingQuery ? (
                <Square className="h-4 w-4 text-due" />
              ) : (
                <Volume2 className="h-4 w-4 text-ledger" />
              )}
              <span>
                {isPlayingQuery ? copy.actions.stopAudio : copy.actions.replay}
              </span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
