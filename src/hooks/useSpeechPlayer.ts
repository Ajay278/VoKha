import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../domain/ledger';
import { requestSpeechWav } from '../services/voiceClient';

export type SpeechState = 'idle' | 'loading' | 'playing' | 'error';

export function useSpeechPlayer(muted: boolean) {
  const [state, setState] = useState<SpeechState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [lastClip, setLastClip] = useState<{
    url: string;
    blob: Blob;
    key: string;
    text: string;
    languageCode: LanguageCode;
  } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestIdRef = useRef(0);
  const urlsRef = useRef<Set<string>>(new Set());

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setState('idle');
    setActiveKey(null);
  }, []);

  const playBlobUrl = useCallback(
    async (url: string, key: string) => {
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.pause();
      audio.src = url;
      audio.onended = () => {
        setState('idle');
        setActiveKey(null);
      };
      audio.onerror = () => {
        setState('error');
        setError('Could not play audio on this device.');
        setActiveKey(null);
      };
      setActiveKey(key);
      setState('playing');
      try {
        await audio.play();
      } catch {
        setState('error');
        setError('Audio playback was blocked by the browser.');
        setActiveKey(null);
      }
    },
    [],
  );

  const speak = useCallback(
    async (text: string, languageCode: LanguageCode, key: string, forcePlay = false) => {
      const cleaned = text.trim();
      if (!cleaned) return null;
      if (muted && !forcePlay) return null;

      // Reuse already synthesized clip if same key & language
      if (lastClip && lastClip.key === key && lastClip.text === cleaned && lastClip.languageCode === languageCode) {
        setError(null);
        await playBlobUrl(lastClip.url, key);
        return lastClip.blob;
      }

      const myId = ++requestIdRef.current;
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setError(null);
      setActiveKey(key);
      setState('loading');

      try {
        const blob = await requestSpeechWav(cleaned, languageCode);
        if (requestIdRef.current !== myId) return null;
        const url = URL.createObjectURL(blob);
        urlsRef.current.add(url);
        setLastClip({ url, blob, key, text: cleaned, languageCode });
        await playBlobUrl(url, key);
        return blob;
      } catch (err) {
        if (requestIdRef.current !== myId) return null;
        setState('error');
        setError(err instanceof Error ? err.message : 'Speech output failed.');
        setActiveKey(null);
        return null;
      }
    },
    [lastClip, muted, playBlobUrl],
  );

  const synthesizeOnly = useCallback(
    async (text: string, languageCode: LanguageCode, key: string): Promise<{ blob: Blob; url: string } | null> => {
      const cleaned = text.trim();
      if (!cleaned) return null;
      setError(null);
      try {
        const blob = await requestSpeechWav(cleaned, languageCode);
        const url = URL.createObjectURL(blob);
        urlsRef.current.add(url);
        setLastClip({ url, blob, key, text: cleaned, languageCode });
        return { blob, url };
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Speech generation failed.');
        return null;
      }
    },
    [],
  );

  const replayLast = useCallback(async () => {
    if (!lastClip) return;
    setError(null);
    await playBlobUrl(lastClip.url, lastClip.key);
  }, [lastClip, playBlobUrl]);

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      requestIdRef.current += 1;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  return {
    state,
    error,
    activeKey,
    hasLastClip: Boolean(lastClip),
    speak,
    synthesizeOnly,
    playBlobUrl,
    replayLast,
    stop,
    clearError: () => setError(null),
  };
}
