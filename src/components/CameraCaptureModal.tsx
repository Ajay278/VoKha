import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { CopyDeck } from '../domain/i18n';

type Props = {
  open: boolean;
  copy: CopyDeck;
  onClose: () => void;
  onCapture: (file: File) => void;
  onFallbackUpload: () => void;
};

export function CameraCaptureModal({
  open,
  copy,
  onClose,
  onCapture,
  onFallbackUpload,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment',
  );
  const [starting, setStarting] = useState(false);
  const [ready, setReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setReady(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopStream();
      setErrorMessage(null);
      setStarting(false);
      return;
    }

    let cancelled = false;
    setErrorMessage(null);
    setReady(false);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setErrorMessage(copy.scan.cameraUnavailable);
      return;
    }

    const startCamera = async () => {
      setStarting(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        if (!cancelled) {
          setReady(true);
        }
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMessage(copy.scan.cameraDenied);
        } else {
          setErrorMessage(copy.scan.cameraUnavailable);
        }
      } finally {
        if (!cancelled) {
          setStarting(false);
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [
    open,
    facingMode,
    stopStream,
    copy.scan.cameraDenied,
    copy.scan.cameraUnavailable,
  ]);

  if (!open) return null;

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !ready || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `bill-photo-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        stopStream();
        onCapture(file);
        onClose();
      },
      'image/jpeg',
      0.9,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={copy.scan.cameraTitle}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-hairline bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
          <h3 className="text-base font-semibold text-ink">
            {copy.scan.cameraTitle}
          </h3>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
            aria-label={copy.actions.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative flex aspect-[4/3] w-full items-center justify-center bg-ink">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-full w-full object-cover ${
              ready && !errorMessage ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {starting && !errorMessage && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
              <Loader2 className="h-7 w-7 animate-spin" />
              <p className="text-sm font-medium">{copy.scan.startingCamera}</p>
            </div>
          )}

          {errorMessage && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-canvas p-6 text-center">
              <AlertCircle className="h-8 w-8 text-due" />
              <p className="max-w-xs text-sm leading-relaxed text-ink">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  onClose();
                  onFallbackUpload();
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-subtle"
              >
                <Upload className="h-4 w-4 text-ledger" />
                <span>{copy.scan.useFileInstead}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            disabled={starting || Boolean(errorMessage)}
            onClick={() =>
              setFacingMode((prev) =>
                prev === 'environment' ? 'user' : 'environment',
              )
            }
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-hairline bg-canvas px-4 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-45"
          >
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">{copy.scan.switchCamera}</span>
          </button>

          <button
            type="button"
            disabled={!ready || Boolean(errorMessage)}
            onClick={handleCapture}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-ledger px-5 text-sm font-semibold text-white hover:bg-ledger-hover disabled:opacity-45"
          >
            <Camera className="h-4 w-4" />
            <span>{copy.scan.capturePhoto}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
