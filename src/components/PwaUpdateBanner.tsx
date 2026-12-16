import { RefreshCw, X } from 'lucide-react';
import type { AppLanguage } from '../types/note';
import { DICTIONARY } from '../lib/i18n';

interface PwaUpdateBannerProps {
  language: AppLanguage;
  visible: boolean;
  onReload: () => void;
  onDismiss: () => void;
}

export function PwaUpdateBanner({
  language,
  visible,
  onReload,
  onDismiss,
}: PwaUpdateBannerProps) {
  const t = DICTIONARY[language];
  if (!visible) return null;

  return (
    <div className="fixed bottom-4 end-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-stone-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md dark:border-stone-700/90 dark:bg-stone-900/95">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <RefreshCw className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
              {t.pwaUpdateTitle}
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-stone-500 dark:text-stone-400">
              {t.pwaUpdateDesc}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.updateDismiss}
          title={t.updateDismiss}
          className="rounded-lg p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200 cursor-pointer"
        >
          {t.updateDismiss}
        </button>
        <button
          type="button"
          onClick={onReload}
          className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{t.pwaReloadNow}</span>
        </button>
      </div>
    </div>
  );
}
