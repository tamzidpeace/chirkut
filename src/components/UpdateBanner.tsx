import { ArrowUpCircle, Download, ExternalLink, RefreshCw, X } from 'lucide-react';
import type { AppLanguage } from '../types/note';
import { DICTIONARY } from '../lib/i18n';
import type {
  AvailableUpdateInfo,
  UpdateProgress,
  UpdateStatus,
} from '../lib/updater';

interface UpdateBannerProps {
  language: AppLanguage;
  status: UpdateStatus;
  availableUpdate: AvailableUpdateInfo | null;
  progress: UpdateProgress;
  dismissed: boolean;
  onInstallUpdate: () => void;
  onDismiss: () => void;
}

export function UpdateBanner({
  language,
  status,
  availableUpdate,
  progress,
  dismissed,
  onInstallUpdate,
  onDismiss,
}: UpdateBannerProps) {
  const t = DICTIONARY[language];

  if (
    dismissed ||
    !availableUpdate ||
    (status !== 'available' && status !== 'downloading' && status !== 'ready')
  ) {
    return null;
  }

  const isBusy = status === 'downloading' || status === 'ready';

  return (
    <div className="fixed bottom-4 end-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-stone-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md dark:border-stone-700/90 dark:bg-stone-900/95">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            {status === 'downloading' || status === 'ready' ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUpCircle className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                {t.updateAvailableTitle}
              </span>
              <span
                dir="ltr"
                className="rounded-md bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-200"
              >
                v{availableUpdate.version}
              </span>
            </div>

            {status === 'downloading' && (
              <div className="mt-1.5 space-y-1">
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  {t.updateDownloading}
                  {progress.percent !== null ? ` (${progress.percent}%)` : ''}
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                  <div
                    className="h-full rounded-full bg-stone-900 transition-all duration-200 dark:bg-amber-400"
                    style={{ width: `${progress.percent ?? 20}%` }}
                  />
                </div>
              </div>
            )}

            {status === 'ready' && (
              <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                {t.updateRestarting}
              </p>
            )}
          </div>
        </div>

        {!isBusy && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t.updateDismiss}
            title={t.updateDismiss}
            className="rounded-lg p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!isBusy && (
        <div className="mt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200 cursor-pointer"
          >
            {t.updateDismiss}
          </button>

          {availableUpdate.canAutoInstall ? (
            <button
              type="button"
              onClick={onInstallUpdate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.updateInstallRestart}</span>
            </button>
          ) : (
            <a
              href={availableUpdate.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
            >
              <span>{t.updateDownloadRelease}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
