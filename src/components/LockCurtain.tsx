import { useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import type { AppLanguage, NoteRecord } from '../types/note';
import { DICTIONARY } from '../lib/i18n';
import { isTauriRuntime } from '../lib/runtime';

interface LockCurtainProps {
  note: NoteRecord;
  language: AppLanguage;
  compact?: boolean;
  onUnlockWithPassword: (password: string) => Promise<boolean>;
  onUnlockWithBiometric: () => Promise<boolean>;
}

export function LockCurtain({
  note,
  language,
  compact = false,
  onUnlockWithPassword,
  onUnlockWithBiometric,
}: LockCurtainProps) {
  const t = DICTIONARY[language];
  const isTauri = isTauriRuntime();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [biometricPending, setBiometricPending] = useState(false);

  const isBiometric = note.lockMode === 'device_biometric';
  const isMaster = note.lockMode === 'master_password';

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (submitting || !password.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    const ok = await onUnlockWithPassword(password);
    setSubmitting(false);
    if (ok) {
      setPassword('');
    } else {
      setErrorMsg(t.wrongPassword);
    }
  };

  const handleBiometric = async () => {
    if (biometricPending) return;
    setBiometricPending(true);
    setErrorMsg(null);
    const ok = await onUnlockWithBiometric();
    setBiometricPending(false);
    if (!ok) {
      setErrorMsg(t.biometricFailed);
    }
  };

  const modeSubtitle = isBiometric
    ? t.biometricPromptBody
    : isMaster
      ? t.enterMasterPassword
      : t.enterNotePassword;

  const demoHintValue = isMaster ? 'master' : note.mockPassword ?? 'kagoz';

  return (
    <div
      className={`relative flex flex-1 flex-col items-center justify-center overflow-hidden ${
        compact ? 'p-4' : 'p-6 sm:p-10'
      }`}
    >
      {/* Frosted Fabric-inspired backdrop */}
      <div className="pointer-events-none absolute inset-0 backdrop-blur-md bg-white/45 dark:bg-black/35" />

      {!compact && (
        <div className="pointer-events-none absolute top-4 left-6 text-xs font-medium text-stone-500/80 dark:text-stone-400/80">
          {note.title || t.untitledNote}
        </div>
      )}

      <div
        className={`relative z-10 w-full rounded-2xl border border-stone-200/90 bg-white/95 shadow-xl shadow-stone-900/5 backdrop-blur-xl dark:border-stone-700/80 dark:bg-stone-900/95 dark:shadow-black/40 ${
          compact ? 'max-w-[300px] p-4' : 'max-w-[380px] p-6'
        } ${errorMsg ? 'animate-kagoz-shake' : ''}`}
      >
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200">
            {isBiometric ? (
              <Fingerprint className="h-5 w-5" />
            ) : isMaster ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <Lock className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              {isBiometric ? t.biometricPromptTitle : t.lockedTitle}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
              {modeSubtitle}
            </p>
          </div>
        </div>

        {isBiometric ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleBiometric}
              disabled={biometricPending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-stone-800 active:scale-[0.99] disabled:opacity-70 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white cursor-pointer"
            >
              <Fingerprint
                className={`h-4 w-4 ${biometricPending ? 'animate-pulse' : ''}`}
              />
              <span>
                {biometricPending
                  ? t.authenticatingTouchId
                  : t.unlockWithTouchId}
              </span>
            </button>

            {errorMsg && (
              <p className="text-center text-xs font-medium text-rose-600 dark:text-rose-400">
                {errorMsg}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setPassword('');
                    setErrorMsg(null);
                  }
                }}
                placeholder={t.passwordPlaceholder}
                autoFocus={!compact}
                className={`w-full rounded-xl border bg-stone-50 py-2.5 pr-10 pl-9 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 dark:bg-stone-800/80 dark:text-stone-100 dark:placeholder:text-stone-500 ${
                  errorMsg
                    ? 'border-rose-400 focus:border-rose-500 dark:border-rose-500/80'
                    : 'border-stone-200 focus:border-stone-400 dark:border-stone-700 dark:focus:border-stone-500'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer"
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

            {/* Fabric-inspired footer with keyboard shortcut badges */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPassword('');
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700 cursor-pointer"
              >
                <kbd className="rounded bg-white px-1 py-0.5 font-mono text-[10px] text-stone-400 shadow-xs dark:bg-stone-900">
                  ESC
                </kbd>
                <span>{t.keyCancel}</span>
              </button>

              <button
                type="submit"
                disabled={submitting || !password.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white cursor-pointer"
              >
                <span>{t.keySubmit}</span>
                <kbd className="rounded bg-white/15 px-1 py-0.5 font-mono text-[10px] dark:bg-black/15">
                  ↵
                </kbd>
              </button>
            </div>

            {!isTauri && (
              <div className="border-t border-stone-100 pt-2.5 text-[11px] text-stone-400 dark:border-stone-800 dark:text-stone-500">
                {t.demoPasswordPrefix}{' '}
                <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                  {demoHintValue}
                </code>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
