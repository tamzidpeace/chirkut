import type {
  AppSettings,
  EmptyTrashResult,
  LockMode,
  NoteColor,
  NoteFontFamily,
  NoteFontSize,
  NoteRecord,
} from '../types/note';
import type { NotePatch, NoteRepository, SetNoteLockInput } from './repository';
import {
  createMasterVerifier,
  decryptContent,
  encryptContent,
  generateDek,
  unwrapDek,
  unwrapDekWithKek,
  verifyMasterPasswordAndDeriveKek,
  wrapDek,
  wrapDekWithKek,
  zeroBytes,
  type MasterVerifier,
} from './webCrypto';
import {
  clearAll,
  deleteNoteById,
  getAllNotes,
  getMeta,
  getNoteById,
  putMeta,
  putNote,
  requestPersistentStorage,
} from './webDb';

const TRASH_RETENTION_DAYS = 30;
const META_SETTINGS_KEY = 'settings';
const META_MASTER_VERIFIER_KEY = 'master_verifier';
const META_SEEDED_KEY = 'seeded_v1';
const BACKUP_SCHEMA = 'chirkut-web-backup-v1';

const VALID_COLORS: NoteColor[] = [
  'paper',
  'butter',
  'sage',
  'mist',
  'blush',
  'clay',
];
const VALID_FONTS: NoteFontFamily[] = ['sans', 'serif', 'mono', 'hand'];
const VALID_FONT_SIZES: NoteFontSize[] = ['sm', 'md', 'lg', 'xl'];
const VALID_LOCK_MODES: LockMode[] = [
  'none',
  'note_password',
  'master_password',
  'device_biometric',
];

export interface StoredWebNote {
  id: string;
  title: string;
  isEncrypted: boolean;
  contentPlain: string;
  contentCiphertext?: string;
  contentIv?: string;
  wrappedDek?: string;
  kdfSalt?: string;
  wrapIv?: string;
  color: NoteColor;
  fontFamily: NoteFontFamily;
  fontSize: NoteFontSize;
  lockMode: LockMode;
  passwordHint?: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface ChirkutWebBackup {
  schema: typeof BACKUP_SCHEMA;
  exportedAt: string;
  settings: AppSettings;
  masterVerifier: MasterVerifier | null;
  notes: StoredWebNote[];
}

class WebRepoError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'WebRepoError';
    this.code = code;
  }
}

function defaultSettings(): AppSettings {
  return {
    lastSelectedNoteId: 'note-welcome',
    language: 'en',
    theme: 'light',
    defaultColor: 'butter',
    defaultFontFamily: 'sans',
    defaultFontSize: 'md',
  };
}

function createWelcomeNote(now: string): StoredWebNote {
  return {
    id: 'note-welcome',
    title: 'Welcome to Chirkut / চিরকুটে স্বাগতম',
    isEncrypted: false,
    contentPlain:
      '<p>Welcome to <strong>Chirkut</strong> — your local-first, AES-256-GCM encrypted sticky notes workspace.</p>' +
      '<ul data-type="taskList">' +
      '<li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>All notes stay locally on your device in browser IndexedDB — no account or cloud required</p></div></li>' +
      '<li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Click the <strong>Lock</strong> icon in the toolbar to encrypt any note with a per-note password or Master Password</p></div></li>' +
      '<li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Install this PWA from your browser menu to use Chirkut offline on desktop or mobile, and back up anytime from <strong>Settings</strong></p></div></li>' +
      '</ul>' +
      '<blockquote>বাংলা, ইংরেজি ও আরবি তিন ভাষাতেই লিখতে পারেন — <code>EN / বাং / عربي</code> বাটনে ক্লিক করে ভাষা পরিবর্তন করুন।</blockquote>',
    color: 'butter',
    fontFamily: 'sans',
    fontSize: 'md',
    lockMode: 'none',
    isPinned: true,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

function sortActiveNotes(notes: NoteRecord[]): NoteRecord[] {
  return [...notes].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

function sortTrashedNotes(notes: NoteRecord[]): NoteRecord[] {
  return [...notes].sort((a, b) => {
    const aDel = a.deletedAt ?? a.updatedAt;
    const bDel = b.deletedAt ?? b.updatedAt;
    return bDel.localeCompare(aDel);
  });
}

function isValidStoredNote(item: unknown): item is StoredWebNote {
  if (!item || typeof item !== 'object') return false;
  const n = item as Record<string, unknown>;
  return (
    typeof n.id === 'string' &&
    n.id.length > 0 &&
    typeof n.title === 'string' &&
    typeof n.isEncrypted === 'boolean' &&
    typeof n.contentPlain === 'string' &&
    typeof n.isPinned === 'boolean' &&
    typeof n.createdAt === 'string' &&
    typeof n.updatedAt === 'string' &&
    VALID_COLORS.includes(n.color as NoteColor) &&
    VALID_FONTS.includes(n.fontFamily as NoteFontFamily) &&
    VALID_FONT_SIZES.includes(n.fontSize as NoteFontSize) &&
    VALID_LOCK_MODES.includes(n.lockMode as LockMode)
  );
}

export class WebIndexedDbRepository implements NoteRepository {
  private initPromise: Promise<void> | null = null;
  private unlockedDeks = new Map<string, Uint8Array>();
  private masterKek: CryptoKey | null = null;

  private async ensureInitialized(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.initializeDb();
    }
    return this.initPromise;
  }

  private async initializeDb(): Promise<void> {
    void requestPersistentStorage();

    const existingSettings = await getMeta<AppSettings>(META_SETTINGS_KEY);
    if (!existingSettings) {
      await putMeta(META_SETTINGS_KEY, defaultSettings());
    }

    const seeded = await getMeta<boolean>(META_SEEDED_KEY);
    if (!seeded) {
      const existingNotes = await getAllNotes<StoredWebNote>();
      if (existingNotes.length === 0) {
        const now = new Date().toISOString();
        const welcome = createWelcomeNote(now);
        await putNote(welcome);
        const settings = await getMeta<AppSettings>(META_SETTINGS_KEY);
        if (settings) {
          await putMeta(META_SETTINGS_KEY, {
            ...settings,
            lastSelectedNoteId: welcome.id,
          });
        }
      }
      await putMeta(META_SEEDED_KEY, true);
    }
  }

  private clearDek(noteId: string): void {
    const existing = this.unlockedDeks.get(noteId);
    if (existing) {
      zeroBytes(existing);
      this.unlockedDeks.delete(noteId);
    }
  }

  private async getActiveDek(raw: StoredWebNote): Promise<Uint8Array | null> {
    const cached = this.unlockedDeks.get(raw.id);
    if (cached) return cached;

    if (
      raw.lockMode === 'master_password' &&
      this.masterKek &&
      raw.wrappedDek &&
      raw.wrapIv
    ) {
      try {
        const dek = await unwrapDekWithKek(
          raw.wrappedDek,
          raw.wrapIv,
          this.masterKek
        );
        this.unlockedDeks.set(raw.id, dek);
        return dek;
      } catch {
        return null;
      }
    }

    return null;
  }

  private async resolveNote(raw: StoredWebNote): Promise<NoteRecord> {
    const base: Omit<NoteRecord, 'content' | 'isLocked'> = {
      id: raw.id,
      title: raw.title,
      color: raw.color,
      fontFamily: raw.fontFamily,
      fontSize: raw.fontSize,
      lockMode: raw.lockMode,
      passwordHint: raw.passwordHint,
      isPinned: raw.isPinned,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt ?? null,
    };

    if (!raw.isEncrypted) {
      return {
        ...base,
        content: raw.contentPlain,
        isLocked: false,
      };
    }

    const dek = await this.getActiveDek(raw);
    if (dek && raw.contentCiphertext && raw.contentIv) {
      const content = await decryptContent(
        raw.contentCiphertext,
        raw.contentIv,
        dek
      );
      return {
        ...base,
        content,
        isLocked: false,
      };
    }

    return {
      ...base,
      content: '',
      isLocked: true,
    };
  }

  private async purgeExpiredTrash(): Promise<StoredWebNote[]> {
    const all = await getAllNotes<StoredWebNote>();
    const cutoffMs = Date.now() - TRASH_RETENTION_DAYS * 86_400_000;
    const kept: StoredWebNote[] = [];

    for (const note of all) {
      if (note.deletedAt) {
        const deletedMs = Date.parse(note.deletedAt);
        if (!Number.isNaN(deletedMs) && deletedMs <= cutoffMs) {
          this.clearDek(note.id);
          await deleteNoteById(note.id);
          continue;
        }
      }
      kept.push(note);
    }

    return kept;
  }

  private async verifyPasswordForStoredNote(
    raw: StoredWebNote,
    password?: string
  ): Promise<void> {
    if (!raw.isEncrypted || raw.lockMode === 'none') return;

    const trimmed = password ?? '';
    if (!trimmed) {
      throw new WebRepoError('WRONG_PASSWORD', 'Password is required');
    }

    if (raw.lockMode === 'note_password') {
      if (!raw.wrappedDek || !raw.kdfSalt || !raw.wrapIv) {
        throw new WebRepoError('CRYPTO_ERROR', 'Missing encrypted key metadata');
      }
      try {
        const dek = await unwrapDek(
          {
            wrappedDek: raw.wrappedDek,
            kdfSalt: raw.kdfSalt,
            wrapIv: raw.wrapIv,
          },
          trimmed
        );
        zeroBytes(dek);
        return;
      } catch {
        throw new WebRepoError('WRONG_PASSWORD', 'Invalid password');
      }
    }

    if (raw.lockMode === 'master_password') {
      const verifier = await getMeta<MasterVerifier>(META_MASTER_VERIFIER_KEY);
      if (!verifier) {
        throw new WebRepoError(
          'MASTER_NOT_CONFIGURED',
          'Master password is not configured'
        );
      }
      const kek = await verifyMasterPasswordAndDeriveKek(trimmed, verifier);
      if (!kek) {
        throw new WebRepoError('WRONG_PASSWORD', 'Invalid password');
      }
      return;
    }

    throw new WebRepoError(
      'INVALID_INPUT',
      `Unsupported lock mode on web: ${raw.lockMode}`
    );
  }

  async listNotes(): Promise<NoteRecord[]> {
    await this.ensureInitialized();
    const all = await this.purgeExpiredTrash();
    const active = all.filter((n) => !n.deletedAt);
    const resolved = await Promise.all(active.map((n) => this.resolveNote(n)));
    return sortActiveNotes(resolved);
  }

  async listTrashedNotes(): Promise<NoteRecord[]> {
    await this.ensureInitialized();
    const all = await this.purgeExpiredTrash();
    const trashed = all.filter((n) => Boolean(n.deletedAt));
    const resolved = await Promise.all(trashed.map((n) => this.resolveNote(n)));
    return sortTrashedNotes(resolved);
  }

  async getNote(id: string): Promise<NoteRecord | null> {
    await this.ensureInitialized();
    const raw = await getNoteById<StoredWebNote>(id);
    if (!raw || raw.deletedAt) return null;
    return this.resolveNote(raw);
  }

  async createNote(initial?: Partial<NoteRecord>): Promise<NoteRecord> {
    await this.ensureInitialized();
    const settings = await this.getSettings();
    const now = new Date().toISOString();
    const id =
      initial?.id ??
      (typeof crypto.randomUUID === 'function'
        ? `note-${crypto.randomUUID()}`
        : `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

    const stored: StoredWebNote = {
      id,
      title: initial?.title ?? '',
      isEncrypted: false,
      contentPlain: initial?.content ?? '',
      color: initial?.color ?? settings.defaultColor,
      fontFamily: initial?.fontFamily ?? settings.defaultFontFamily,
      fontSize: initial?.fontSize ?? settings.defaultFontSize,
      lockMode: 'none',
      isPinned: initial?.isPinned ?? false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    await putNote(stored);
    return this.resolveNote(stored);
  }

  async updateNote(id: string, patch: NotePatch): Promise<NoteRecord> {
    await this.ensureInitialized();
    const existing = await getNoteById<StoredWebNote>(id);
    if (!existing) {
      throw new WebRepoError('NOT_FOUND', `Note ${id} not found`);
    }

    const updated: StoredWebNote = {
      ...existing,
      title: patch.title ?? existing.title,
      color: patch.color ?? existing.color,
      fontFamily: patch.fontFamily ?? existing.fontFamily,
      fontSize: patch.fontSize ?? existing.fontSize,
      isPinned: patch.isPinned ?? existing.isPinned,
      updatedAt: new Date().toISOString(),
    };

    if (patch.content !== undefined) {
      if (existing.isEncrypted) {
        const dek = await this.getActiveDek(existing);
        if (!dek) {
          throw new WebRepoError('NOTE_LOCKED', 'Unlock note before editing');
        }
        const encrypted = await encryptContent(patch.content, dek);
        updated.contentCiphertext = encrypted.ciphertext;
        updated.contentIv = encrypted.iv;
        updated.contentPlain = '';
      } else {
        updated.contentPlain = patch.content;
      }
    }

    await putNote(updated);
    return this.resolveNote(updated);
  }

  async deleteNote(id: string, password?: string): Promise<void> {
    await this.ensureInitialized();
    const existing = await getNoteById<StoredWebNote>(id);
    if (!existing) return;

    await this.verifyPasswordForStoredNote(existing, password);
    this.clearDek(id);

    const now = new Date().toISOString();
    await putNote({
      ...existing,
      deletedAt: now,
      updatedAt: now,
    });
  }

  async restoreNote(id: string): Promise<NoteRecord> {
    await this.ensureInitialized();
    const existing = await getNoteById<StoredWebNote>(id);
    if (!existing) {
      throw new WebRepoError('NOT_FOUND', `Note ${id} not found`);
    }

    const restored: StoredWebNote = {
      ...existing,
      deletedAt: null,
      updatedAt: new Date().toISOString(),
    };
    await putNote(restored);
    return this.resolveNote(restored);
  }

  async permanentlyDeleteNote(id: string, password?: string): Promise<void> {
    await this.ensureInitialized();
    const existing = await getNoteById<StoredWebNote>(id);
    if (!existing) return;

    await this.verifyPasswordForStoredNote(existing, password);
    this.clearDek(id);
    await deleteNoteById(id);
  }

  async emptyTrash(): Promise<EmptyTrashResult> {
    await this.ensureInitialized();
    const all = await getAllNotes<StoredWebNote>();
    let deletedCount = 0;
    let skippedLockedCount = 0;

    for (const note of all) {
      if (!note.deletedAt) continue;
      if (note.isEncrypted || note.lockMode !== 'none') {
        skippedLockedCount += 1;
        continue;
      }
      this.clearDek(note.id);
      await deleteNoteById(note.id);
      deletedCount += 1;
    }

    return { deletedCount, skippedLockedCount };
  }

  async lockAllNotes(): Promise<void> {
    await this.ensureInitialized();
    for (const dek of this.unlockedDeks.values()) {
      zeroBytes(dek);
    }
    this.unlockedDeks.clear();
    this.masterKek = null;
  }

  async setNoteLock(id: string, input: SetNoteLockInput): Promise<NoteRecord> {
    await this.ensureInitialized();
    const existing = await getNoteById<StoredWebNote>(id);
    if (!existing) {
      throw new WebRepoError('NOT_FOUND', `Note ${id} not found`);
    }

    if (input.lockMode === 'device_biometric') {
      throw new WebRepoError(
        'INVALID_INPUT',
        'Device biometric lock is unavailable in the web version'
      );
    }

    let plaintext: string;
    if (existing.isEncrypted) {
      const dek = await this.getActiveDek(existing);
      if (!dek || !existing.contentCiphertext || !existing.contentIv) {
        throw new WebRepoError(
          'NOTE_LOCKED',
          'Unlock the note before changing lock settings'
        );
      }
      plaintext = await decryptContent(
        existing.contentCiphertext,
        existing.contentIv,
        dek
      );
    } else {
      plaintext = existing.contentPlain;
    }

    const now = new Date().toISOString();

    if (input.lockMode === 'none') {
      this.clearDek(id);
      const plainRecord: StoredWebNote = {
        ...existing,
        isEncrypted: false,
        contentPlain: plaintext,
        contentCiphertext: undefined,
        contentIv: undefined,
        wrappedDek: undefined,
        kdfSalt: undefined,
        wrapIv: undefined,
        lockMode: 'none',
        passwordHint: undefined,
        updatedAt: now,
      };
      await putNote(plainRecord);
      return this.resolveNote(plainRecord);
    }

    if (input.lockMode === 'note_password') {
      const pw = input.password?.trim();
      if (!pw) {
        throw new WebRepoError(
          'INVALID_INPUT',
          'Password is required for per-note lock'
        );
      }

      const dek = generateDek();
      const wrapped = await wrapDek(dek, pw);
      const encrypted = await encryptContent(plaintext, dek);

      this.clearDek(id);
      this.unlockedDeks.set(id, dek);

      const lockedRecord: StoredWebNote = {
        ...existing,
        isEncrypted: true,
        contentPlain: '',
        contentCiphertext: encrypted.ciphertext,
        contentIv: encrypted.iv,
        wrappedDek: wrapped.wrappedDek,
        kdfSalt: wrapped.kdfSalt,
        wrapIv: wrapped.wrapIv,
        lockMode: 'note_password',
        passwordHint: input.passwordHint?.trim() || undefined,
        updatedAt: now,
      };
      await putNote(lockedRecord);
      return this.resolveNote(lockedRecord);
    }

    // master_password
    let masterKek = this.masterKek;
    if (!masterKek) {
      const verifier = await getMeta<MasterVerifier>(META_MASTER_VERIFIER_KEY);
      if (verifier) {
        const pw = input.password;
        if (!pw) {
          throw new WebRepoError('MASTER_LOCKED', 'Master password required');
        }
        const derived = await verifyMasterPasswordAndDeriveKek(pw, verifier);
        if (!derived) {
          throw new WebRepoError('WRONG_PASSWORD', 'Invalid master password');
        }
        masterKek = derived;
        this.masterKek = derived;
      } else {
        const pw = input.password?.trim();
        if (!pw) {
          throw new WebRepoError(
            'MASTER_NOT_CONFIGURED',
            'Master password is not configured'
          );
        }
        const created = await createMasterVerifier(pw);
        await putMeta(META_MASTER_VERIFIER_KEY, created.verifier);
        masterKek = created.kek;
        this.masterKek = created.kek;
      }
    }

    const dek = generateDek();
    const wrapped = await wrapDekWithKek(dek, masterKek);
    const encrypted = await encryptContent(plaintext, dek);

    this.clearDek(id);
    this.unlockedDeks.set(id, dek);

    const masterRecord: StoredWebNote = {
      ...existing,
      isEncrypted: true,
      contentPlain: '',
      contentCiphertext: encrypted.ciphertext,
      contentIv: encrypted.iv,
      wrappedDek: wrapped.wrappedDek,
      kdfSalt: undefined,
      wrapIv: wrapped.wrapIv,
      lockMode: 'master_password',
      passwordHint: undefined,
      updatedAt: now,
    };
    await putNote(masterRecord);
    return this.resolveNote(masterRecord);
  }

  async unlockNote(id: string, password?: string): Promise<NoteRecord> {
    await this.ensureInitialized();
    const existing = await getNoteById<StoredWebNote>(id);
    if (!existing) {
      throw new WebRepoError('NOT_FOUND', `Note ${id} not found`);
    }
    if (!existing.isEncrypted) {
      return this.resolveNote(existing);
    }

    if (existing.lockMode === 'note_password') {
      const pw = password ?? '';
      if (!pw) {
        throw new WebRepoError('WRONG_PASSWORD', 'Password required');
      }
      if (!existing.wrappedDek || !existing.kdfSalt || !existing.wrapIv) {
        throw new WebRepoError('CRYPTO_ERROR', 'Missing encrypted key metadata');
      }
      let dek: Uint8Array;
      try {
        dek = await unwrapDek(
          {
            wrappedDek: existing.wrappedDek,
            kdfSalt: existing.kdfSalt,
            wrapIv: existing.wrapIv,
          },
          pw
        );
      } catch {
        throw new WebRepoError('WRONG_PASSWORD', 'Invalid password');
      }
      this.clearDek(id);
      this.unlockedDeks.set(id, dek);
      return this.resolveNote(existing);
    }

    if (existing.lockMode === 'master_password') {
      const pw = password ?? '';
      if (!pw) {
        throw new WebRepoError('WRONG_PASSWORD', 'Master password required');
      }
      const verifier = await getMeta<MasterVerifier>(META_MASTER_VERIFIER_KEY);
      if (!verifier) {
        throw new WebRepoError(
          'MASTER_NOT_CONFIGURED',
          'Master password is not configured'
        );
      }
      const kek = await verifyMasterPasswordAndDeriveKek(pw, verifier);
      if (!kek) {
        throw new WebRepoError('WRONG_PASSWORD', 'Invalid master password');
      }
      if (!existing.wrappedDek || !existing.wrapIv) {
        throw new WebRepoError('CRYPTO_ERROR', 'Missing wrapped DEK');
      }
      const dek = await unwrapDekWithKek(
        existing.wrappedDek,
        existing.wrapIv,
        kek
      );
      this.masterKek = kek;
      this.clearDek(id);
      this.unlockedDeks.set(id, dek);
      return this.resolveNote(existing);
    }

    throw new WebRepoError(
      'BIOMETRIC_FAILED',
      `Unsupported lock mode on web: ${existing.lockMode}`
    );
  }

  async lockNote(id: string): Promise<void> {
    await this.ensureInitialized();
    const existing = await getNoteById<StoredWebNote>(id);
    if (existing?.lockMode === 'master_password') {
      this.masterKek = null;
      const all = await getAllNotes<StoredWebNote>();
      for (const note of all) {
        if (note.lockMode === 'master_password') {
          this.clearDek(note.id);
        }
      }
      return;
    }
    this.clearDek(id);
  }

  async verifyNotePassword(id: string, password: string): Promise<boolean> {
    try {
      await this.unlockNote(id, password);
      return true;
    } catch {
      return false;
    }
  }

  async verifyMasterPassword(password: string): Promise<boolean> {
    await this.ensureInitialized();
    const verifier = await getMeta<MasterVerifier>(META_MASTER_VERIFIER_KEY);
    if (!verifier) return false;
    const kek = await verifyMasterPasswordAndDeriveKek(password, verifier);
    return kek !== null;
  }

  async hasMasterPassword(): Promise<boolean> {
    await this.ensureInitialized();
    const verifier = await getMeta<MasterVerifier>(META_MASTER_VERIFIER_KEY);
    return verifier !== null;
  }

  async setMasterPassword(
    password: string,
    currentPassword?: string
  ): Promise<void> {
    await this.ensureInitialized();
    const nextPassword = password.trim();
    if (!nextPassword) {
      throw new WebRepoError(
        'INVALID_INPUT',
        'New master password cannot be empty'
      );
    }

    const existingVerifier = await getMeta<MasterVerifier>(
      META_MASTER_VERIFIER_KEY
    );
    let oldKek: CryptoKey | null = null;
    if (existingVerifier) {
      const current = currentPassword ?? '';
      oldKek = await verifyMasterPasswordAndDeriveKek(
        current,
        existingVerifier
      );
      if (!oldKek) {
        throw new WebRepoError(
          'WRONG_PASSWORD',
          'Current master password is incorrect'
        );
      }
    }

    const created = await createMasterVerifier(nextPassword);

    if (oldKek) {
      const allNotes = await getAllNotes<StoredWebNote>();
      for (const note of allNotes) {
        if (
          note.lockMode === 'master_password' &&
          note.wrappedDek &&
          note.wrapIv
        ) {
          const dek = await unwrapDekWithKek(
            note.wrappedDek,
            note.wrapIv,
            oldKek
          );
          const rewrapped = await wrapDekWithKek(dek, created.kek);
          zeroBytes(dek);
          await putNote({
            ...note,
            wrappedDek: rewrapped.wrappedDek,
            wrapIv: rewrapped.wrapIv,
          });
        }
      }
    }

    await putMeta(META_MASTER_VERIFIER_KEY, created.verifier);
    this.masterKek = created.kek;
  }

  async getSettings(): Promise<AppSettings> {
    await this.ensureInitialized();
    const saved = await getMeta<AppSettings>(META_SETTINGS_KEY);
    return saved ?? defaultSettings();
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    await this.ensureInitialized();
    const current = await this.getSettings();
    const next: AppSettings = { ...current, ...patch };
    await putMeta(META_SETTINGS_KEY, next);
    return next;
  }

  async resetDemoData(): Promise<{
    notes: NoteRecord[];
    settings: AppSettings;
  }> {
    await this.lockAllNotes();
    await clearAll();
    this.initPromise = null;
    await this.ensureInitialized();
    const [notes, settings] = await Promise.all([
      this.listNotes(),
      this.getSettings(),
    ]);
    return { notes, settings };
  }

  async exportBackup(): Promise<string> {
    await this.ensureInitialized();
    const [notes, settings, masterVerifier] = await Promise.all([
      getAllNotes<StoredWebNote>(),
      this.getSettings(),
      getMeta<MasterVerifier>(META_MASTER_VERIFIER_KEY),
    ]);

    const payload: ChirkutWebBackup = {
      schema: BACKUP_SCHEMA,
      exportedAt: new Date().toISOString(),
      settings,
      masterVerifier,
      notes,
    };

    return JSON.stringify(payload, null, 2);
  }

  async importBackup(
    jsonText: string
  ): Promise<{ imported: number; skipped: number }> {
    await this.ensureInitialized();

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new WebRepoError('INVALID_INPUT', 'Backup file is not valid JSON');
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new WebRepoError('INVALID_INPUT', 'Invalid backup format');
    }

    const obj = parsed as Partial<ChirkutWebBackup>;
    if (obj.schema !== BACKUP_SCHEMA || !Array.isArray(obj.notes)) {
      throw new WebRepoError(
        'INVALID_INPUT',
        'Unsupported backup schema version'
      );
    }

    let imported = 0;
    let skipped = 0;

    for (const candidate of obj.notes) {
      if (!isValidStoredNote(candidate)) {
        skipped += 1;
        continue;
      }
      const existing = await getNoteById<StoredWebNote>(candidate.id);
      if (existing) {
        skipped += 1;
        continue;
      }
      await putNote(candidate);
      imported += 1;
    }

    if (obj.masterVerifier) {
      const existingMaster = await getMeta<MasterVerifier>(
        META_MASTER_VERIFIER_KEY
      );
      if (!existingMaster) {
        await putMeta(META_MASTER_VERIFIER_KEY, obj.masterVerifier);
      }
    }

    return { imported, skipped };
  }
}
