import { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import type { CopyDeck } from '../domain/i18n';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ copy }: { copy: CopyDeck }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5 text-ledger" />
        <span>{copy.actions.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-ledger" />
          <span>{copy.actions.installApp}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center">
            <div className="w-full max-w-sm rounded-2xl border border-hairline bg-surface p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-base font-semibold text-ink">
                  {copy.actions.installIosTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle"
                  aria-label={copy.actions.close}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {copy.actions.installIosBody}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-ledger px-4 py-2.5 text-sm font-semibold text-white hover:bg-ledger-hover"
              >
                {copy.actions.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineBanner({ copy }: { copy: CopyDeck }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-2 border-b border-udhar/25 bg-udhar-soft px-4 py-2 text-xs font-medium text-udhar"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>{copy.home.offlineNotice}</span>
    </div>
  );
}
