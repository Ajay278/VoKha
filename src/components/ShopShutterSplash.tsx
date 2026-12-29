import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Mic, Volume2, VolumeX } from 'lucide-react';
import type { LanguageCode } from '../domain/ledger';
import {
  playShutterOpenSound,
  type ShutterSoundController,
} from '../utils/shutterSound';

const SHUTTER_ARTWORK_SRC =
  '/assets/aistudio/VoKha_Voice_Khata_Book_Interface_362a83c6.png';

// Timeline tuned for ~2.5s total opening experience
const CLOSED_PAUSE_MS = 850;
const ROLL_DURATION_MS = 1650;
const REDUCED_HOLD_MS = 550;
const REDUCED_FADE_MS = 280;

type Phase = 'closed' | 'opening' | 'skipping' | 'fading' | 'done';

type Props = {
  language: LanguageCode;
  muted: boolean;
  onToggleMute: () => void;
  onComplete: () => void;
};

export function ShopShutterSplash({
  language,
  muted,
  onToggleMute,
  onComplete,
}: Props) {
  const [phase, setPhase] = useState<Phase>('closed');
  const [imgFailed, setImgFailed] = useState(false);

  const mutedRef = useRef(muted);
  const completedRef = useRef(false);
  const soundRef = useRef<ShutterSoundController | null>(null);
  const startTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mutedRef.current = muted;
    if (muted && soundRef.current) {
      soundRef.current.stop();
      soundRef.current = null;
    }
  }, [muted]);

  const cleanupResources = useCallback(() => {
    if (startTimerRef.current !== null) {
      window.clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
    if (soundRef.current) {
      soundRef.current.stop();
      soundRef.current = null;
    }
  }, []);

  const finishImmediately = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    cleanupResources();
    setPhase('done');
    onComplete();
  }, [cleanupResources, onComplete]);

  const handleSkip = useCallback(() => {
    if (phase === 'done' || completedRef.current) return;
    if (startTimerRef.current !== null) {
      window.clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    if (soundRef.current) {
      soundRef.current.stop();
      soundRef.current = null;
    }
    setPhase('skipping');
    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
    }
    doneTimerRef.current = window.setTimeout(finishImmediately, 330);
  }, [finishImmediately, phase]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      startTimerRef.current = window.setTimeout(() => {
        setPhase('fading');
        doneTimerRef.current = window.setTimeout(
          finishImmediately,
          REDUCED_FADE_MS,
        );
      }, REDUCED_HOLD_MS);
    } else {
      startTimerRef.current = window.setTimeout(() => {
        setPhase('opening');
        if (!mutedRef.current) {
          soundRef.current = playShutterOpenSound(ROLL_DURATION_MS / 1000);
        }
        doneTimerRef.current = window.setTimeout(
          finishImmediately,
          ROLL_DURATION_MS + 60,
        );
      }, CLOSED_PAUSE_MS);
    }

    return cleanupResources;
  }, [cleanupResources, finishImmediately]);

  if (phase === 'done') return null;

  const skipLabel =
    language === 'hi-IN'
      ? 'छोड़ें'
      : language === 'te-IN'
        ? 'దాటవేయి'
        : 'Skip';

  const muteLabel = muted
    ? language === 'hi-IN'
      ? 'आवाज़ चालू करें'
      : 'సౌండ్ ఆన్ చేయండి'
    : language === 'hi-IN'
      ? 'म्यूट करें'
      : 'మ్యూట్ చేయండి';

  const isOpening = phase === 'opening';
  const isSkipping = phase === 'skipping';
  const isFading = phase === 'fading';

  return (
    <div
      role="presentation"
      className={`shutter-overlay shutter-slats-bg fixed inset-0 z-[100] flex h-dvh w-screen items-center justify-center overflow-hidden select-none ${
        isOpening
          ? 'shutter-roll-up pointer-events-none'
          : isSkipping
            ? 'shutter-skip-up pointer-events-none'
            : isFading
              ? 'shutter-fade-out pointer-events-none'
              : ''
      }`}
    >
      {/* Subtle full-width side vignette matching the deep metallic shutter edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-black/40"
      />

      {/* Centered approved VoKha rolling-shutter artwork or crisp typographic fallback */}
      {!imgFailed ? (
        <div className="relative flex h-full w-full items-center justify-center">
          <img
            src={SHUTTER_ARTWORK_SRC}
            alt="VoKha — Voice Khata Book"
            decoding="sync"
            onError={() => setImgFailed(true)}
            className="shutter-artwork-mask h-full w-auto max-w-full object-contain"
          />
        </div>
      ) : (
        <div className="relative flex h-full max-w-md flex-col items-center justify-center px-8 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#F7F3E3] shadow-lg">
            <Mic className="h-10 w-10 text-[#014632]" />
          </div>
          <h1 className="font-shutter-brand mt-6 text-6xl font-extrabold tracking-tight text-[#F7F3E3]">
            VoKha
          </h1>
          <p className="font-shutter-copy mt-2 text-lg font-semibold tracking-wide text-[#F7F3E3]">
            Voice Khata Book
          </p>
          <p className="font-shutter-copy mt-4 rounded-full bg-[#F7F3E3] px-5 py-2 text-xs font-semibold text-[#013929]">
            Sarvam-powered. Voice-first. Built for Bharat.
          </p>
          <div className="mt-10 flex items-center gap-3 rounded-xl border border-[#F7F3E3]/25 bg-[#003224]/70 px-6 py-4 text-[#F7F3E3]">
            <BookOpen className="h-6 w-6 text-[#E4A527]" />
            <span className="text-sm font-medium">
              {language === 'hi-IN'
                ? 'आपका डिजिटल खाता'
                : 'మీ డిజిటల్ ఖాతా'}
            </span>
            <span className="font-mono text-lg font-bold text-[#E4A527]">₹</span>
          </div>
        </div>
      )}

      {/* Full-width bottom metallic shutter bar shadow edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-2.5 bg-gradient-to-b from-[#085c43]/60 via-[#00291e] to-[#001710] shadow-[0_14px_38px_rgba(0,0,0,0.6)]"
      />

      {/* Discreet mute & skip controls in top-right safe area */}
      <div className="pointer-events-auto absolute right-4 top-4 flex items-center gap-2 pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] sm:right-6 sm:top-5">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muteLabel}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F7F3E3]/25 bg-[#00291d]/70 text-[#F7F3E3] backdrop-blur-xs transition-colors hover:bg-[#003c2b]/90"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-[#E4A527]" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#F7F3E3]" />
          )}
        </button>

        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex h-9 items-center rounded-full border border-[#F7F3E3]/25 bg-[#00291d]/70 px-3.5 text-xs font-semibold text-[#F7F3E3] backdrop-blur-xs transition-colors hover:bg-[#003c2b]/90"
        >
          {skipLabel}
        </button>
      </div>
    </div>
  );
}
