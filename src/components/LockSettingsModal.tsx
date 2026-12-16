import { useEffect, useState, type FormEvent } from 'react';
import {
  Fingerprint,
  KeyRound,
  LockOpen,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AppLanguage, LockMode, NoteRecord } from '../types/note';
import { DICTIONARY } from '../lib/i18n';
import { noteRepository, type SetNoteLockInput } from '../lib/repository';
import { isTauriRuntime } from '../lib/runtime';

interface LockSettingsModalProps {
  note: NoteRecord;
  language: AppLanguage;
  supportsBiometric?: boolean;
  onClose: () => void;
  onSave: (input: SetNoteLockInput) => Promise<void>;
}

export function LockSettingsModal({
  note,
  language,
  supportsBiometric = true,
  onClose,
  onSave,
}: LockSettingsModalProps) {
  const t = DICTIONARY[language];
  const isTauri = isTauriRuntime();
  const [mode, setMode] = useState<LockMode>(note.lockMode);
  const [password, setPassword] = useState(note.mockPassword ?? '');
  const [masterPassword, setMasterPassword] = useState('');
  const [hasMaster, setHasMaster] = useState<boolean>(true);
  const [needsMasterPrompt, setNeedsMasterPrompt] = useState(false);
  const [hint, setHint] = useState(note.passwordHint ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isTauri) return;
    void noteRepository.hasMasterPassword().then((configured) => {
      setHasMaster(configured);
      setNeedsMasterPrompt(!configured);
    });
  }, [isTauri]);

  const options: Array<{
    id: LockMode;
    title: string;
    desc: string;
    icon: typeof LockOpen;
  }> = [
    {
      id: 'none',
      title: t.lockModeNone,
      desc: t.lockModeNoneDesc,
      icon: LockOpen,
    },
    {
      id: 'note_password',
      title: t.lockModeNotePassword,
      desc: t.lockModeNotePasswordDesc,
      icon: KeyRound,
    },
    {
      id: 'master_password',
      title: t.lockModeMasterPassword,
      desc: t.lockModeMasterPasswordDesc,
      icon: ShieldCheck,
    },
    {
      id: 'device_biometric',
      title: t.lockModeBiometric,
      desc: t.lockModeBiometricDesc,
      icon: Fingerprint,
    },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'note_password' && !password.trim()) {
      setError(t.passwordRequiredError);
      return;
    }
    if (
      isTauri &&
      mode === 'master_password' &&
      (!hasMaster || needsMasterPrompt) &&
      !masterPassword.trim()
    ) {
      setError(t.passwordRequiredError);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        lockMode: mode,
        password:
          mode === 'note_password'
            ? password.trim()
            : mode === 'master_password' && masterPassword.trim()
              ? masterPassword.trim()
              : undefined,
        passwordHint:
          mode === 'note_password' && hint.trim() ? hint.trim() : undefined,
      });
      setSaving(false);
      onClose();
    } catch (err) {
      setSaving(false);
      const errObj = err as { code?: string; message?: string };
      if (errObj?.code === 'MASTER_LOCKED' || errObj?.code === 'MASTER_NOT_CONFIGURED') {
        setNeedsMasterPrompt(true);
        setError(t.enterMasterPassword);
      } else if (errObj?.code === 'WRONG_PASSWORD') {
        setNeedsMasterPrompt(true);
        setError(t.wrongPassword);
      } else {
        setError(errObj?.message || t.wrongPassword);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-stone-700 dark:bg-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              {t.securityTitle}
            </h3>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              {t.securitySubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          {options.map((opt) => {
            const Icon = opt.icon;
            const active = mode === opt.id;
            const disabled = opt.id === 'device_biometric' && !supportsBiometric;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (disabled) return;
                  setMode(opt.id);
                  setError(null);
                }}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-start transition ${
                  disabled
                    ? 'cursor-not-allowed border-stone-200/70 opacity-55 dark:border-stone-800/70'
                    : active
                      ? 'cursor-pointer border-stone-900 bg-stone-50 dark:border-stone-200 dark:bg-stone-800/80'
                      : 'cursor-pointer border-stone-200 hover:border-stone-300 dark:border-stone-800 dark:hover:border-stone-700'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    active
                      ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                      : 'bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-stone-900 dark:text-stone-100">
                    {opt.title}
                  </div>
                  <div className="mt-0.5 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                    {disabled ? t.biometricUnavailableOnPlatform : opt.desc}
                  </div>
                </div>
              </button>
            );
          })}

          {mode === 'note_password' && (
            <div className="mt-3 space-y-2.5 rounded-xl border border-stone-200 bg-stone-50/80 p-3 dark:border-stone-700 dark:bg-stone-800/40">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
                  {t.newPasswordLabel}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  placeholder={t.newPasswordPlaceholder}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
                  {t.passwordHintLabel}
                </label>
                <input
                  type="text"
                  value={hint}
                  onChange={(e) => setHint(e.target.value)}
                  placeholder={t.passwordHintPlaceholder}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>
            </div>
          )}

          {mode === 'master_password' &&
            (isTauri ? (
              needsMasterPrompt || !hasMaster ? (
                <div className="mt-3 space-y-1.5 rounded-xl border border-stone-200 bg-stone-50/80 p-3 dark:border-stone-700 dark:bg-stone-800/40">
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                    {!hasMaster
                      ? t.masterPasswordSetupLabel
                      : t.enterMasterPassword}
                  </label>
                  <input
                    type="password"
                    value={masterPassword}
                    onChange={(e) => {
                      setMasterPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder={
                      !hasMaster
                        ? t.masterPasswordSetupPlaceholder
                        : t.passwordPlaceholder
                    }
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                  />
                </div>
              ) : (
                <p className="rounded-lg bg-stone-100 px-3 py-2 text-xs text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                  {t.masterPasswordReadyNote}
                </p>
              )
            ) : (
              <p className="rounded-lg bg-stone-100 px-3 py-2 text-xs text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                {t.masterPasswordDemoNote}
              </p>
            ))}

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white cursor-pointer"
            >
              {t.saveSecurity}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
