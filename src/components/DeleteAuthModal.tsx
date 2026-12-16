import { useEffect, useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type { AppLanguage, NoteRecord } from '../types/note';
import { DICTIONARY } from '../lib/i18n';
import { isTauriRuntime } from '../lib/runtime';

interface DeleteAuthModalProps {
  note: NoteRecord;
  mode: 'trash' | 'permanent';
  language: AppLanguage;
  onClose: () => void;
  onConfirm: (password?: string) => Promise<void>;
}

export function DeleteAuthModal({
  note,
  mode,
  language,
  onClose,
  onConfirm,
}: DeleteAuthModalProps) {
  const t = DICTIONARY[language];
  const isTauri = isTauriRuntime();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isBiometric = note.lockMode === 'device_biometric';
  const isMaster = note.lockMode === 'master_password';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const handleConfirm = async (providedPassword?: string) => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onConfirm(providedPassword);
      setSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitting(false);
      const errObj = err as { code?: string; message?: string };
      if (isBiometric || errObj?.code === 'BIOMETRIC_FAILED') {
        setErrorMsg(t.biometricFailed);
      } else {
        setErrorMsg(t.wrongPassword);
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    await handleConfirm(password);
  };

  const titleDisplay = note.title.trim() || t.untitledNote;
  const descText =
    mode === 'permanent'
      ? t.deleteProtectedPermanentDesc
      : t.deleteProtectedTrashDesc;
  const modePrompt = isBiometric
    ? t.biometricPromptBody
    : isMaster
      ? t.enterMasterPassword
      : t.enterNotePassword;
  const confirmLabel =
    mode === 'permanent' ? t.confirmDeleteForever : t.confirmMoveToTrash;
  const demoHintValue = isMaster ? 'master' : note.mockPassword ?? 'kagoz';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className={`w-full max-w-md rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-stone-700 dark:bg-stone-900 ${
          errorMsg ? 'animate-kagoz-shake' : ''
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              {isBiometric ? (
                <Fingerprint className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                {t.deleteProtectedTitle}
              </h3>
              <p className="mt-0.5 truncate text-xs font-medium text-stone-700 dark:text-stone-300">
                {titleDisplay}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                {descText}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-3 rounded-xl bg-stone-100/80 px-3 py-2 text-xs text-stone-600 dark:bg-stone-800/70 dark:text-stone-300">
          {modePrompt}
        </p>

        {isBiometric ? (
          <div className="space-y-3">
            {errorMsg && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errorMsg}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirm()}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                <Fingerprint className={`h-4 w-4 ${submitting ? 'animate-pulse' : ''}`} />
                <span>{t.deleteWithTouchId}</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={t.passwordPlaceholder}
                autoFocus
                className={`w-full rounded-xl border bg-stone-50 py-2.5 pe-10 ps-9 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 dark:bg-stone-800/80 dark:text-stone-100 dark:placeholder:text-stone-500 ${
                  errorMsg
                    ? 'border-rose-400 focus:border-rose-500 dark:border-rose-500/80'
                    : 'border-stone-200 focus:border-stone-400 dark:border-stone-700 dark:focus:border-stone-500'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 end-2.5 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errorMsg}
              </p>
            )}

            {note.passwordHint && !isMaster && (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                <span className="font-medium">{t.hintPrefix}</span>{' '}
                {note.passwordHint}
              </p>
            )}

            {!isTauri && (
              <div className="text-[11px] text-stone-400 dark:text-stone-500">
                {t.demoPasswordPrefix}{' '}
                <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                  {demoHintValue}
                </code>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting || !password.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{confirmLabel}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
