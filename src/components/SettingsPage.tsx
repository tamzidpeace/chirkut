import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  Check,
  Download,
  ExternalLink,
  FileJson,
  Fingerprint,
  HardDrive,
  Keyboard,
  Lock,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Settings,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppLanguage, AppSettings } from '../types/note';
import type {
  AvailableUpdateInfo,
  UpdateProgress,
  UpdateStatus,
} from '../lib/updater';
import { DICTIONARY, isRtl, toArabicDigits, toBengaliDigits } from '../lib/i18n';
import {
  FONT_FAMILIES,
  FONT_FAMILY_ORDER,
  FONT_SIZES,
  FONT_SIZE_ORDER,
  NOTE_COLORS,
  NOTE_COLOR_ORDER,
} from '../lib/theme';
import {
  exportWebBackup,
  importWebBackup,
  noteRepository,
} from '../lib/repository';
import { isTauriRuntime } from '../lib/runtime';
import { DEFAULT_PLATFORM_INFO, type PlatformInfo } from '../lib/platform';
import { promptPwaInstall, usePwaState } from '../lib/pwa';
import { isStoragePersisted } from '../lib/webDb';

const LANGUAGE_CHOICES: { id: AppLanguage; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'bn', label: 'বাংলা' },
  { id: 'ar', label: 'العربية' },
];

interface SettingsPageProps {
  settings: AppSettings;
  platformInfo?: PlatformInfo;
  trashedCount: number;
  desktopSidebarOpen: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onLockAllNotes: () => Promise<void>;
  onOpenTrash: () => void;
  onBackupImported?: () => Promise<void>;
  onBackToNotes: () => void;
  appVersion: string;
  updateStatus: UpdateStatus;
  availableUpdate: AvailableUpdateInfo | null;
  updateProgress: UpdateProgress;
  updateError: string | null;
  onCheckForUpdates: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
}

export function SettingsPage({
  settings,
  platformInfo = DEFAULT_PLATFORM_INFO,
  trashedCount,
  desktopSidebarOpen,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
  onUpdateSettings,
  onLockAllNotes,
  onOpenTrash,
  onBackupImported,
  onBackToNotes,
  appVersion,
  updateStatus,
  availableUpdate,
  updateProgress,
  updateError,
  onCheckForUpdates,
  onInstallUpdate,
}: SettingsPageProps) {
  const language = settings.language;
  const t = DICTIONARY[language];
  const isTauri = isTauriRuntime();
  const isMacTauri = isTauri && platformInfo.os === 'macos';
  const showShortcutHints = !platformInfo.isMobile;
  const modKeyLabel = platformInfo.os === 'macos' || !isTauri ? '⌘' : 'Ctrl+';
  const sidebarToggleLabel = desktopSidebarOpen ? t.hideSidebar : t.showSidebar;
  const sidebarToggleTitle = showShortcutHints
    ? `${sidebarToggleLabel} (${modKeyLabel}\\)`
    : sidebarToggleLabel;
  const reserveMacTrafficLights =
    isMacTauri && !desktopSidebarOpen && !isRtl(language);

  const [hasMaster, setHasMaster] = useState(false);
  const [currentMaster, setCurrentMaster] = useState('');
  const [newMaster, setNewMaster] = useState('');
  const [confirmMaster, setConfirmMaster] = useState('');
  const [masterSaving, setMasterSaving] = useState(false);
  const [masterError, setMasterError] = useState<string | null>(null);
  const [masterSuccess, setMasterSuccess] = useState(false);
  const [lockAllDone, setLockAllDone] = useState(false);
  const [persistedStorage, setPersistedStorage] = useState<boolean | null>(null);
  const [backupStatus, setBackupStatus] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const backupFileInputRef = useRef<HTMLInputElement>(null);
  const pwaState = usePwaState();

  useEffect(() => {
    void noteRepository.hasMasterPassword().then(setHasMaster);
    if (!isTauri) {
      void isStoragePersisted().then(setPersistedStorage);
    }
  }, [isTauri]);

  const handleExportBackup = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    setBackupStatus(null);
    try {
      const json = await exportWebBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `chirkut-backup-${dateStamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setBackupStatus({ kind: 'success', message: t.backupExported });
    } catch (err) {
      setBackupStatus({
        kind: 'error',
        message: err instanceof Error ? err.message : t.backupImportFailed,
      });
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportBackup = async (file: File) => {
    if (backupBusy) return;
    setBackupBusy(true);
    setBackupStatus(null);
    try {
      const text = await file.text();
      const { imported, skipped } = await importWebBackup(text);
      await noteRepository.hasMasterPassword().then(setHasMaster);
      if (onBackupImported) {
        await onBackupImported();
      }
      const message = t.backupImportedResult
        .replace('{imported}', formatCount(imported))
        .replace('{skipped}', formatCount(skipped));
      setBackupStatus({ kind: 'success', message });
    } catch (err) {
      setBackupStatus({
        kind: 'error',
        message: err instanceof Error ? err.message : t.backupImportFailed,
      });
    } finally {
      setBackupBusy(false);
    }
  };

  const formatCount = (n: number) =>
    language === 'bn'
      ? toBengaliDigits(n)
      : language === 'ar'
        ? toArabicDigits(n)
        : String(n);

  const handleMasterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMasterError(null);
    setMasterSuccess(false);

    if (!newMaster.trim()) {
      setMasterError(t.passwordRequiredError);
      return;
    }
    if (newMaster.trim() !== confirmMaster.trim()) {
      setMasterError(t.settingsMasterMismatch);
      return;
    }

    setMasterSaving(true);
    try {
      await noteRepository.setMasterPassword(
        newMaster.trim(),
        hasMaster ? currentMaster : undefined
      );
      setHasMaster(true);
      setCurrentMaster('');
      setNewMaster('');
      setConfirmMaster('');
      setMasterSuccess(true);
    } catch (err) {
      const errObj = err as { code?: string; message?: string };
      if (
        errObj?.code === 'WRONG_PASSWORD' ||
        errObj?.code === 'MASTER_LOCKED'
      ) {
        setMasterError(t.wrongPassword);
      } else {
        setMasterError(errObj?.message || t.wrongPassword);
      }
    } finally {
      setMasterSaving(false);
    }
  };

  const handleLockAll = async () => {
    await onLockAllNotes();
    setLockAllDone(true);
    window.setTimeout(() => setLockAllDone(false), 2500);
  };

  return (
    <main className="paper-grain relative flex flex-1 flex-col overflow-hidden bg-[#FCFBF8] dark:bg-[#1F1E1C]">
      <header
        data-tauri-drag-region={isTauri && !platformInfo.isMobile ? true : undefined}
        className={`relative z-20 flex shrink-0 items-center justify-between border-b border-stone-200/70 dark:border-stone-800/80 ${
          reserveMacTrafficLights
            ? 'pe-4 ps-4 sm:pe-6 sm:ps-6 md:pl-20'
            : 'px-4 sm:px-6'
        } ${
          platformInfo.isMobile
            ? 'min-h-13 pt-[env(safe-area-inset-top)]'
            : 'h-13'
        }`}
      >
        <div
          data-tauri-drag-region={isTauri && !platformInfo.isMobile ? true : undefined}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="rounded-lg p-1.5 text-stone-600 hover:bg-black/5 md:hidden dark:text-stone-300 dark:hover:bg-white/10 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            title={sidebarToggleTitle}
            aria-label={sidebarToggleLabel}
            aria-expanded={desktopSidebarOpen}
            className="hidden md:inline-flex rounded-lg p-1.5 text-stone-500 transition hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100 cursor-pointer"
          >
            {desktopSidebarOpen ? (
              <PanelLeftClose className="h-4 w-4 rtl:scale-x-[-1]" />
            ) : (
              <PanelLeftOpen className="h-4 w-4 rtl:scale-x-[-1]" />
            )}
          </button>

          <button
            type="button"
            onClick={onBackToNotes}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-stone-500 transition hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
            <span className="hidden sm:inline">{t.backToNotes}</span>
          </button>
        </div>
      </header>

      <div className="kagoz-scroll flex-1 overflow-y-auto px-6 py-8 sm:px-12 md:px-16">
        <div className="mx-auto max-w-[720px] space-y-6 pb-12">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-200/80 text-stone-700 dark:bg-stone-800 dark:text-stone-200">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
                {t.settingsTitle}
              </h1>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {t.settingsSubtitle}
              </p>
            </div>
          </div>

          {/* 1. Appearance & Language */}
          <section className="rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/75">
            <h2 className="mb-4 text-sm font-semibold text-stone-900 dark:text-stone-100">
              {t.settingsAppearanceSection}
            </h2>

            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  {t.settingsThemeLabel}
                </span>
                <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-stone-700 dark:bg-stone-800">
                  {(['light', 'dark'] as const).map((themeId) => {
                    const active = settings.theme === themeId;
                    return (
                      <button
                        key={themeId}
                        type="button"
                        onClick={() => void onUpdateSettings({ theme: themeId })}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-stone-100'
                            : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                        }`}
                      >
                        {themeId === 'light' ? (
                          <Sun className="h-3.5 w-3.5" />
                        ) : (
                          <Moon className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {themeId === 'light' ? t.lightMode : t.darkMode}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-stone-100 pt-4 dark:border-stone-800 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  {t.settingsLanguageLabel}
                </span>
                <div
                  dir="ltr"
                  className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-stone-700 dark:bg-stone-800"
                >
                  {LANGUAGE_CHOICES.map((opt) => {
                    const active = settings.language === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        lang={opt.id}
                        onClick={() =>
                          void onUpdateSettings({ language: opt.id })
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-stone-100'
                            : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 2. New Note Defaults */}
          <section className="rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/75">
            <div className="mb-4 flex items-start gap-2.5">
              <Palette className="mt-0.5 h-4 w-4 text-stone-500 dark:text-stone-400" />
              <div>
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {t.settingsDefaultsSection}
                </h2>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                  {t.settingsDefaultsDesc}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  {t.settingsDefaultColor}
                </span>
                <div className="flex items-center gap-2">
                  {NOTE_COLOR_ORDER.map((colorId) => {
                    const item = NOTE_COLORS[colorId];
                    const active = settings.defaultColor === colorId;
                    return (
                      <button
                        key={colorId}
                        type="button"
                        title={item.label[language]}
                        onClick={() =>
                          void onUpdateSettings({ defaultColor: colorId })
                        }
                        style={{ backgroundColor: item.dot }}
                        className={`flex h-7 w-7 items-center justify-center rounded-full ring-1 ring-black/15 transition hover:scale-110 cursor-pointer ${
                          active
                            ? 'ring-2 ring-stone-900 ring-offset-2 dark:ring-white dark:ring-offset-stone-900'
                            : ''
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5 text-stone-900" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-stone-100 pt-4 dark:border-stone-800 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  {t.settingsDefaultFont}
                </span>
                <div className="grid grid-cols-2 gap-1.5 sm:flex">
                  {FONT_FAMILY_ORDER.map((fontId) => {
                    const f = FONT_FAMILIES[fontId];
                    const active = settings.defaultFontFamily === fontId;
                    return (
                      <button
                        key={fontId}
                        type="button"
                        onClick={() =>
                          void onUpdateSettings({ defaultFontFamily: fontId })
                        }
                        style={{ fontFamily: f.cssFamily }}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                            : 'border-stone-200 text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800'
                        }`}
                      >
                        {f.label[language]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-stone-100 pt-4 dark:border-stone-800 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  {t.settingsDefaultSize}
                </span>
                <div className="grid grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800 sm:w-52">
                  {FONT_SIZE_ORDER.map((sizeId) => {
                    const s = FONT_SIZES[sizeId];
                    const active = settings.defaultFontSize === sizeId;
                    return (
                      <button
                        key={sizeId}
                        type="button"
                        onClick={() =>
                          void onUpdateSettings({ defaultFontSize: sizeId })
                        }
                        className={`rounded-lg py-1 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-stone-100'
                            : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                        }`}
                      >
                        {s.badge}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Security & Encryption */}
          <section className="rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/75">
            <div className="mb-4 flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-stone-500 dark:text-stone-400" />
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {t.settingsSecuritySection}
              </h2>
            </div>

            <div className="space-y-4">
              {/* Master Password form */}
              <form
                onSubmit={handleMasterSubmit}
                className="space-y-3 rounded-xl border border-stone-200/80 bg-stone-50/70 p-4 dark:border-stone-800 dark:bg-stone-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-800 dark:text-stone-100">
                    {t.settingsMasterPassword}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      hasMaster
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-stone-200 text-stone-600 dark:bg-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {hasMaster ? t.settingsMasterConfigured : t.settingsMasterNotSet}
                  </span>
                </div>

                {hasMaster && (
                  <input
                    type="password"
                    value={currentMaster}
                    onChange={(e) => {
                      setCurrentMaster(e.target.value);
                      setMasterError(null);
                      setMasterSuccess(false);
                    }}
                    placeholder={t.settingsCurrentMasterPlaceholder}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-900 outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                  />
                )}

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="password"
                    value={newMaster}
                    onChange={(e) => {
                      setNewMaster(e.target.value);
                      setMasterError(null);
                      setMasterSuccess(false);
                    }}
                    placeholder={t.settingsNewMasterPlaceholder}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-900 outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                  />
                  <input
                    type="password"
                    value={confirmMaster}
                    onChange={(e) => {
                      setConfirmMaster(e.target.value);
                      setMasterError(null);
                      setMasterSuccess(false);
                    }}
                    placeholder={t.settingsConfirmMasterPlaceholder}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-900 outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                  />
                </div>

                {masterError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {masterError}
                  </p>
                )}
                {masterSuccess && (
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {t.settingsMasterSaved}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={masterSaving}
                    className="rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-stone-800 disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white cursor-pointer"
                  >
                    {hasMaster
                      ? t.settingsChangeMasterBtn
                      : t.settingsSetMasterBtn}
                  </button>
                </div>
              </form>

              {/* Lock all notes + Biometric + Delete verification */}
              <div className="flex flex-col gap-2 border-t border-stone-100 pt-3 dark:border-stone-800 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
                  <Fingerprint className="h-4 w-4 text-stone-400" />
                  <span>{t.settingsBiometricStatus}</span>
                </div>
                <span className="text-xs font-medium text-stone-700 dark:text-stone-200">
                  {platformInfo.supportsBiometric
                    ? t.settingsBiometricAvailable
                    : t.settingsBiometricUnavailable}
                </span>
              </div>

              <div className="border-t border-stone-100 pt-3 dark:border-stone-800">
                <div className="text-xs font-medium text-stone-800 dark:text-stone-100">
                  {t.settingsDeleteProtectionTitle}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                  {t.settingsDeleteProtectionDesc}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-stone-100 pt-3 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => void handleLockAll()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{t.settingsLockAllNotes}</span>
                </button>
                {lockAllDone && (
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {t.settingsLockAllDone}
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* 4. Trash & Storage */}
          <section className="rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/75">
            <div className="mb-3 flex items-center gap-2.5">
              <Trash2 className="h-4 w-4 text-stone-500 dark:text-stone-400" />
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {t.settingsTrashSection}
              </h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-stone-600 dark:text-stone-300">
                  {t.settingsTrashRetention}
                </p>
                <p className="mt-0.5 text-xs font-medium text-stone-500 dark:text-stone-400">
                  {formatCount(trashedCount)} {t.trashCountLabel}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenTrash}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.settingsOpenTrash}</span>
                </button>
              </div>
            </div>
          </section>

          {/* 4b. Web Backup & PWA Install (Web-only) */}
          {!isTauri && (
            <>
              <section className="rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/75">
                <div className="mb-3 flex items-center gap-2.5">
                  <FileJson className="h-4 w-4 text-stone-500 dark:text-stone-400" />
                  <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {t.settingsBackupSection}
                  </h2>
                </div>

                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                    {t.settingsBackupDesc}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={backupBusy}
                      onClick={() => void handleExportBackup()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-stone-800 disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{t.exportBackupBtn}</span>
                    </button>

                    <input
                      ref={backupFileInputRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) {
                          void handleImportBackup(file);
                        }
                      }}
                    />

                    <button
                      type="button"
                      disabled={backupBusy}
                      onClick={() => backupFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{t.importBackupBtn}</span>
                    </button>
                  </div>

                  {backupStatus && (
                    <p
                      className={`text-xs font-medium ${
                        backupStatus.kind === 'success'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {backupStatus.message}
                    </p>
                  )}

                  {persistedStorage !== null && (
                    <div className="flex items-center gap-2 border-t border-stone-100 pt-2.5 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
                      <HardDrive className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        <strong>{t.storagePersistedLabel}:</strong>{' '}
                        {persistedStorage
                          ? t.storagePersistedYes
                          : t.storagePersistedDefault}
                      </span>
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/75">
                <div className="mb-3 flex items-center gap-2.5">
                  <Smartphone className="h-4 w-4 text-stone-500 dark:text-stone-400" />
                  <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {t.settingsPwaInstallTitle}
                  </h2>
                </div>

                {pwaState.isStandalone ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    <span>{t.settingsPwaInstalled}</span>
                  </p>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                      {pwaState.canInstall
                        ? t.settingsPwaInstallDesc
                        : pwaState.isIosSafari
                          ? t.settingsPwaIosHint
                          : t.settingsPwaBrowserMenuHint}
                    </p>
                    {pwaState.canInstall && (
                      <button
                        type="button"
                        onClick={() => void promptPwaInstall()}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{t.settingsPwaInstallBtn}</span>
                      </button>
                    )}
                  </div>
                )}
              </section>
            </>
          )}

          {/* 5. Keyboard Shortcuts */}
          {!platformInfo.isMobile && (
            <section className="rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/75">
              <div className="mb-3 flex items-center gap-2.5">
                <Keyboard className="h-4 w-4 text-stone-500 dark:text-stone-400" />
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {t.settingsShortcutsSection}
                </h2>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { label: t.shortcutNewNote, keys: `${modKeyLabel}N` },
                  { label: t.shortcutSearch, keys: `${modKeyLabel}K` },
                  { label: t.shortcutToggleSidebar, keys: `${modKeyLabel}\\` },
                  { label: t.shortcutOpenSettings, keys: `${modKeyLabel},` },
                  {
                    label: t.shortcutMoveListItem,
                    keys: platformInfo.os === 'macos' || !isTauri ? '⌥↑ / ⌥↓' : 'Alt+↑ / ↓',
                  },
                ].map((item) => (
                  <div
                    key={item.keys}
                    className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2 text-xs dark:bg-stone-800/60"
                  >
                    <span className="text-stone-600 dark:text-stone-300">
                      {item.label}
                    </span>
                    <kbd
                      dir="ltr"
                      className="rounded border border-stone-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-stone-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
                    >
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 6. App Updates (Native Desktop / Android) */}
          {isTauri && (
            <section className="rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/75">
            <div className="mb-3 flex items-center gap-2.5">
              <ArrowUpCircle className="h-4 w-4 text-stone-500 dark:text-stone-400" />
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {t.settingsUpdatesSection}
              </h2>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="text-xs text-stone-700 dark:text-stone-200">
                    <strong>{t.settingsVersionLabel}:</strong>{' '}
                    <span dir="ltr" className="font-mono">
                      v{appVersion}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                    {t.updateAutoNote}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={
                      updateStatus === 'checking' ||
                      updateStatus === 'downloading' ||
                      updateStatus === 'ready'
                    }
                    onClick={() => void onCheckForUpdates()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        updateStatus === 'checking' ? 'animate-spin' : ''
                      }`}
                    />
                    <span>{t.settingsCheckUpdates}</span>
                  </button>

                  {availableUpdate &&
                    updateStatus !== 'downloading' &&
                    updateStatus !== 'ready' &&
                    (availableUpdate.canAutoInstall ? (
                      <button
                        type="button"
                        onClick={() => void onInstallUpdate()}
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
                    ))}
                </div>
              </div>

              {updateStatus === 'checking' && (
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {t.updateChecking}
                </p>
              )}

              {updateStatus === 'up-to-date' && (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {t.updateUpToDate}
                </p>
              )}

              {updateStatus === 'available' && availableUpdate && (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  {t.updateAvailableTitle}: v{availableUpdate.version}
                </p>
              )}

              {updateStatus === 'downloading' && (
                <div className="space-y-1.5">
                  <p className="text-xs text-stone-600 dark:text-stone-300">
                    {t.updateDownloading}
                    {updateProgress.percent !== null
                      ? ` (${updateProgress.percent}%)`
                      : ''}
                  </p>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                    <div
                      className="h-full rounded-full bg-stone-900 transition-all duration-200 dark:bg-amber-400"
                      style={{ width: `${updateProgress.percent ?? 20}%` }}
                    />
                  </div>
                </div>
              )}

              {updateStatus === 'ready' && (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {t.updateRestarting}
                </p>
              )}

              {updateStatus === 'error' && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {t.updateError}
                  {updateError ? ` (${updateError})` : ''}
                </p>
              )}
            </div>
          </section>
          )}

          {/* 7. About */}
          <section className="rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/75">
            <h2 className="mb-2 text-sm font-semibold text-stone-900 dark:text-stone-100">
              {t.settingsAboutSection}
            </h2>
            <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
              {isTauri ? t.settingsLocalFirstDesc : t.settingsWebLocalFirstDesc}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-stone-600 dark:text-stone-300">
              <span>
                <strong>{t.settingsVersionLabel}:</strong>{' '}
                <span dir="ltr">{appVersion}</span>
              </span>
              <span>
                <strong>{t.settingsLicenseLabel}:</strong> MIT
              </span>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
