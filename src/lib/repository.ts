import { invoke } from '@tauri-apps/api/core';
import type {
  AppSettings,
  EmptyTrashResult,
  LockMode,
  NoteColor,
  NoteFontFamily,
  NoteFontSize,
  NoteRecord,
} from '../types/note';
import { isTauriRuntime } from './runtime';

export interface NotePatch {
  title?: string;
  content?: string;
  color?: NoteColor;
  fontFamily?: NoteFontFamily;
  fontSize?: NoteFontSize;
  isPinned?: boolean;
}

export interface SetNoteLockInput {
  lockMode: LockMode;
  password?: string;
  passwordHint?: string;
}

/**
 * Storage boundary implemented by both MockNoteRepository (browser preview)
 * and TauriNoteRepository (Rust rusqlite + aes-gcm + argon2 + OS keyring).
 */
export interface NoteRepository {
  listNotes(): Promise<NoteRecord[]>;
  listTrashedNotes(): Promise<NoteRecord[]>;
  getNote(id: string): Promise<NoteRecord | null>;
  createNote(initial?: Partial<NoteRecord>): Promise<NoteRecord>;
  updateNote(id: string, patch: NotePatch): Promise<NoteRecord>;
  deleteNote(id: string, password?: string): Promise<void>;
  restoreNote(id: string): Promise<NoteRecord>;
  permanentlyDeleteNote(id: string, password?: string): Promise<void>;
  emptyTrash(): Promise<EmptyTrashResult>;
  lockAllNotes(): Promise<void>;
  setNoteLock(id: string, input: SetNoteLockInput): Promise<NoteRecord>;
  unlockNote(id: string, password?: string): Promise<NoteRecord>;
  lockNote(id: string): Promise<void>;
  verifyNotePassword(id: string, password: string): Promise<boolean>;
  verifyMasterPassword(password: string): Promise<boolean>;
  hasMasterPassword(): Promise<boolean>;
  setMasterPassword(password: string, currentPassword?: string): Promise<void>;
  getSettings(): Promise<AppSettings>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  resetDemoData(): Promise<{ notes: NoteRecord[]; settings: AppSettings }>;
}

const TRASH_RETENTION_DAYS = 30;

const NOTES_KEY = 'kagoz:notes:v1';
const SETTINGS_KEY = 'kagoz:settings:v1';

function minutesAgo(mins: number): string {
  return new Date(Date.now() - mins * 60_000).toISOString();
}

function createSeedNotes(): NoteRecord[] {
  return [
    {
      id: 'note-guide',
      title: 'Chirkut — Workspace Guide',
      content: `
        <p>Welcome to <strong>Chirkut</strong> — an open-source, privacy-first sticky notes workspace built for desktop &amp; mobile.</p>
        <h2>What you can test right now</h2>
        <ul data-type="taskList">
          <li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Switch paper tint &amp; typography (<code>Sans</code>, <code>Serif</code>, <code>Mono</code>, <code>Hand</code>) per note</p></div></li>
          <li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Click <strong>Pop out sticky</strong> (top-right) to float this note and edit live in sync</p></div></li>
          <li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Try the 3 locked notes in the sidebar (Per-Note, Master Password, Touch ID)</p></div></li>
        </ul>
        <blockquote>বাংলা ও ইংরেজি দুটো ভাষাতেই নোট লিখতে পারবেন — লাইভ Markdown শর্টকাটসহ।</blockquote>
      `.trim(),
      color: 'butter',
      fontFamily: 'sans',
      fontSize: 'md',
      lockMode: 'none',
      isPinned: true,
      createdAt: minutesAgo(1440),
      updatedAt: minutesAgo(2),
    },
    {
      id: 'note-bn-tasks',
      title: 'আজকের কাজের তালিকা',
      content: `
        <p>আজকের প্রোডাক্ট আর ভিডিওর কাজের নোট:</p>
        <ul data-type="taskList">
          <li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Chirkut ইউআই প্রোটোটাইপ রিভিউ ও টেস্ট করা</p></div></li>
          <li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Tauri v2 + <code>rusqlite</code> WAL মোড ব্যাকএন্ড ডিজাইন ফাইনাল করা</p></div></li>
          <li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>অফিসে গিয়ে Linux Wayland সাপোর্ট ও প্যাকেজিং চেক করা</p></div></li>
        </ul>
        <p>টিপস: নতুন লাইনে <code>#</code> লিখে হেডিং বা <code>- [ ]</code> লিখে চেকলিস্ট বানাতে পারেন।</p>
      `.trim(),
      color: 'sage',
      fontFamily: 'serif',
      fontSize: 'md',
      lockMode: 'none',
      isPinned: true,
      createdAt: minutesAgo(720),
      updatedAt: minutesAgo(18),
    },
    {
      id: 'note-arch',
      title: 'Tauri v2 + SQLite DEK Notes',
      content: `
        <p>Each locked note uses a random <strong>AES-256-GCM</strong> Data Encryption Key (DEK).</p>
        <pre><code>// Rust crypto module outline
struct WrappedDek {
  mode: LockMode,      // NotePassword | MasterPassword | DeviceBiometric
  salt: [u8; 16],      // Argon2id salt (modes a &amp; b)
  nonce: [u8; 12],
  ciphertext: Vec&lt;u8&gt;,
}</code></pre>
        <p>On macOS, device biometric mode pairs Keychain storage with <code>LAContext</code> Touch ID gating.</p>
      `.trim(),
      color: 'mist',
      fontFamily: 'mono',
      fontSize: 'sm',
      lockMode: 'none',
      isPinned: false,
      createdAt: minutesAgo(500),
      updatedAt: minutesAgo(45),
    },
    {
      id: 'note-locked-personal',
      title: 'Personal Journal / ব্যক্তিগত ডায়েরি',
      content: `
        <p>রাতের শান্ত সময়টাতে নিজের ভাবনাগুলো এখানে লিখে রাখা।</p>
        <ul>
          <li>ছোট, হালকা, কিন্তু এনক্রিপ্টেড — যেন নিজের ডেস্কটপেই একটা নিরাপদ খাতা থাকে।</li>
          <li>পরের ভিডিওর স্ক্রিপ্টে এই "Zero-Knowledge Sticky Note" আইডিয়াটা দেখানো যাবে।</li>
        </ul>
      `.trim(),
      color: 'blush',
      fontFamily: 'hand',
      fontSize: 'lg',
      lockMode: 'note_password',
      mockPassword: 'kagoz',
      passwordHint: 'App name in lowercase',
      isPinned: false,
      createdAt: minutesAgo(300),
      updatedAt: minutesAgo(95),
    },
    {
      id: 'note-locked-master',
      title: 'API Keys & Recovery Codes',
      content: `
        <p>Protected by the <strong>App Master Password</strong> — unlock one master note and the rest stay open for this session.</p>
        <ul>
          <li>GitHub Release Signing Key ID: <code>KGZ-9941-ED25519</code></li>
          <li>Test SQLite Vault Salt Checksum: <code>0x4f91a2c8</code></li>
        </ul>
      `.trim(),
      color: 'clay',
      fontFamily: 'mono',
      fontSize: 'sm',
      lockMode: 'master_password',
      isPinned: false,
      createdAt: minutesAgo(1800),
      updatedAt: minutesAgo(210),
    },
    {
      id: 'note-locked-bio',
      title: 'Bank & Tax Notes (Touch ID)',
      content: `
        <p>Protected via OS Keyring + Touch ID / Device Password.</p>
        <ul data-type="taskList">
          <li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Download FY26 tax acknowledgment PDF</p></div></li>
          <li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Verify hardware backup key</p></div></li>
        </ul>
      `.trim(),
      color: 'paper',
      fontFamily: 'sans',
      fontSize: 'md',
      lockMode: 'device_biometric',
      isPinned: false,
      createdAt: minutesAgo(2900),
      updatedAt: minutesAgo(1400),
    },
  ];
}

function createDefaultSettings(): AppSettings {
  return {
    lastSelectedNoteId: 'note-guide',
    language: 'en',
    theme: 'light',
    masterPasswordMock: 'master',
    defaultColor: 'butter',
    defaultFontFamily: 'sans',
    defaultFontSize: 'md',
  };
}

function readJson<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}

export class MockNoteRepository implements NoteRepository {
  private notes: NoteRecord[];
  private settings: AppSettings;

  constructor() {
    const existingNotes = readJson<NoteRecord[] | null>(NOTES_KEY, () => null);
    if (existingNotes && existingNotes.length > 0) {
      this.notes = existingNotes;
    } else {
      this.notes = createSeedNotes();
      writeJson(NOTES_KEY, this.notes);
    }

    const existingSettings = readJson<AppSettings | null>(SETTINGS_KEY, () => null);
    if (existingSettings) {
      this.settings = existingSettings;
    } else {
      this.settings = createDefaultSettings();
      writeJson(SETTINGS_KEY, this.settings);
    }
  }

  private purgeExpiredMockTrash(): void {
    const cutoff = Date.now() - TRASH_RETENTION_DAYS * 86_400_000;
    const next = this.notes.filter((n) => {
      if (!n.deletedAt) return true;
      const deletedMs = new Date(n.deletedAt).getTime();
      return Number.isNaN(deletedMs) || deletedMs > cutoff;
    });
    if (next.length !== this.notes.length) {
      this.notes = next;
      writeJson(NOTES_KEY, this.notes);
    }
  }

  async listNotes(): Promise<NoteRecord[]> {
    this.purgeExpiredMockTrash();
    return this.notes
      .filter((n) => !n.deletedAt)
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }

  async listTrashedNotes(): Promise<NoteRecord[]> {
    this.purgeExpiredMockTrash();
    return this.notes
      .filter((n) => Boolean(n.deletedAt))
      .sort(
        (a, b) =>
          new Date(b.deletedAt ?? b.updatedAt).getTime() -
          new Date(a.deletedAt ?? a.updatedAt).getTime()
      );
  }

  async getNote(id: string): Promise<NoteRecord | null> {
    return this.notes.find((n) => n.id === id) ?? null;
  }

  async createNote(initial?: Partial<NoteRecord>): Promise<NoteRecord> {
    const now = new Date().toISOString();
    const note: NoteRecord = {
      id: `note-${crypto.randomUUID().slice(0, 8)}`,
      title: initial?.title ?? '',
      content: initial?.content ?? '<p></p>',
      color: initial?.color ?? this.settings.defaultColor,
      fontFamily: initial?.fontFamily ?? this.settings.defaultFontFamily,
      fontSize: initial?.fontSize ?? this.settings.defaultFontSize,
      lockMode: initial?.lockMode ?? 'none',
      isPinned: initial?.isPinned ?? false,
      createdAt: now,
      updatedAt: now,
    };
    this.notes = [note, ...this.notes];
    writeJson(NOTES_KEY, this.notes);
    return note;
  }

  async updateNote(id: string, patch: NotePatch): Promise<NoteRecord> {
    let updated: NoteRecord | null = null;
    this.notes = this.notes.map((n) => {
      if (n.id !== id) return n;
      updated = {
        ...n,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return updated;
    });
    if (!updated) {
      throw new Error(`Note not found: ${id}`);
    }
    writeJson(NOTES_KEY, this.notes);
    return updated;
  }

  private verifyMockNoteAuth(note: NoteRecord, password?: string): void {
    if (note.lockMode === 'none') return;
    if (note.lockMode === 'note_password') {
      if ((note.mockPassword ?? '') !== (password ?? '')) {
        throw new Error('Wrong password');
      }
      return;
    }
    if (note.lockMode === 'master_password') {
      if ((password ?? '') !== (this.settings.masterPasswordMock ?? 'master')) {
        throw new Error('Wrong password');
      }
    }
  }

  async deleteNote(id: string, password?: string): Promise<void> {
    const note = this.notes.find((n) => n.id === id);
    if (!note) throw new Error(`Note not found: ${id}`);
    this.verifyMockNoteAuth(note, password);
    const now = new Date().toISOString();
    this.notes = this.notes.map((n) =>
      n.id === id ? { ...n, deletedAt: now } : n
    );
    writeJson(NOTES_KEY, this.notes);
  }

  async restoreNote(id: string): Promise<NoteRecord> {
    let restored: NoteRecord | null = null;
    const now = new Date().toISOString();
    this.notes = this.notes.map((n) => {
      if (n.id !== id) return n;
      restored = { ...n, deletedAt: null, updatedAt: now };
      return restored;
    });
    if (!restored) {
      throw new Error(`Note not found: ${id}`);
    }
    writeJson(NOTES_KEY, this.notes);
    return restored;
  }

  async permanentlyDeleteNote(id: string, password?: string): Promise<void> {
    const note = this.notes.find((n) => n.id === id);
    if (!note) throw new Error(`Note not found: ${id}`);
    this.verifyMockNoteAuth(note, password);
    this.notes = this.notes.filter((n) => n.id !== id);
    writeJson(NOTES_KEY, this.notes);
  }

  async emptyTrash(): Promise<EmptyTrashResult> {
    this.purgeExpiredMockTrash();
    let deletedCount = 0;
    let skippedLockedCount = 0;
    this.notes = this.notes.filter((n) => {
      if (!n.deletedAt) return true;
      if (n.lockMode !== 'none') {
        skippedLockedCount += 1;
        return true;
      }
      deletedCount += 1;
      return false;
    });
    writeJson(NOTES_KEY, this.notes);
    return { deletedCount, skippedLockedCount };
  }

  async lockAllNotes(): Promise<void> {
    // Handled in React state in browser prototype
  }

  async setNoteLock(id: string, input: SetNoteLockInput): Promise<NoteRecord> {
    let updated: NoteRecord | null = null;
    this.notes = this.notes.map((n) => {
      if (n.id !== id) return n;
      updated = {
        ...n,
        lockMode: input.lockMode,
        mockPassword:
          input.lockMode === 'note_password'
            ? input.password ?? n.mockPassword ?? 'kagoz'
            : undefined,
        passwordHint:
          input.lockMode === 'note_password' ? input.passwordHint : undefined,
        updatedAt: new Date().toISOString(),
      };
      return updated;
    });
    if (!updated) {
      throw new Error(`Note not found: ${id}`);
    }
    writeJson(NOTES_KEY, this.notes);
    return updated;
  }

  async unlockNote(id: string, password?: string): Promise<NoteRecord> {
    const note = this.notes.find((n) => n.id === id);
    if (!note) throw new Error(`Note not found: ${id}`);
    if (note.lockMode === 'note_password') {
      if ((note.mockPassword ?? '') !== (password ?? '')) {
        throw new Error('Wrong password');
      }
    } else if (note.lockMode === 'master_password') {
      if ((password ?? '') !== (this.settings.masterPasswordMock ?? 'master')) {
        throw new Error('Wrong password');
      }
    }
    return { ...note, isLocked: false };
  }

  async lockNote(_id: string): Promise<void> {
    // Handled in React unlockedNoteIds state in browser prototype
  }

  async verifyNotePassword(id: string, password: string): Promise<boolean> {
    const note = this.notes.find((n) => n.id === id);
    if (!note) return false;
    return (note.mockPassword ?? '') === password;
  }

  async verifyMasterPassword(password: string): Promise<boolean> {
    return password === (this.settings.masterPasswordMock ?? 'master');
  }

  async hasMasterPassword(): Promise<boolean> {
    return Boolean(this.settings.masterPasswordMock);
  }

  async setMasterPassword(password: string, currentPassword?: string): Promise<void> {
    if (
      this.settings.masterPasswordMock &&
      currentPassword !== undefined &&
      currentPassword !== this.settings.masterPasswordMock
    ) {
      throw new Error('Wrong password');
    }
    this.settings = { ...this.settings, masterPasswordMock: password };
    writeJson(SETTINGS_KEY, this.settings);
  }

  async getSettings(): Promise<AppSettings> {
    return { ...this.settings };
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    this.settings = { ...this.settings, ...patch };
    writeJson(SETTINGS_KEY, this.settings);
    return { ...this.settings };
  }

  async resetDemoData(): Promise<{ notes: NoteRecord[]; settings: AppSettings }> {
    this.notes = createSeedNotes();
    this.settings = createDefaultSettings();
    writeJson(NOTES_KEY, this.notes);
    writeJson(SETTINGS_KEY, this.settings);
    return {
      notes: await this.listNotes(),
      settings: { ...this.settings },
    };
  }
}

export class TauriNoteRepository implements NoteRepository {
  async listNotes(): Promise<NoteRecord[]> {
    return invoke<NoteRecord[]>('list_notes');
  }

  async listTrashedNotes(): Promise<NoteRecord[]> {
    return invoke<NoteRecord[]>('list_trashed_notes');
  }

  async getNote(id: string): Promise<NoteRecord | null> {
    try {
      return await invoke<NoteRecord>('get_note', { id });
    } catch {
      return null;
    }
  }

  async createNote(initial?: Partial<NoteRecord>): Promise<NoteRecord> {
    return invoke<NoteRecord>('create_note', {
      input: initial
        ? {
            title: initial.title,
            content: initial.content,
            color: initial.color,
            fontFamily: initial.fontFamily,
            fontSize: initial.fontSize,
            isPinned: initial.isPinned,
          }
        : undefined,
    });
  }

  async updateNote(id: string, patch: NotePatch): Promise<NoteRecord> {
    return invoke<NoteRecord>('update_note', { id, patch });
  }

  async deleteNote(id: string, password?: string): Promise<void> {
    await invoke<void>('delete_note', { id, password: password ?? null });
  }

  async restoreNote(id: string): Promise<NoteRecord> {
    return invoke<NoteRecord>('restore_note', { id });
  }

  async permanentlyDeleteNote(id: string, password?: string): Promise<void> {
    await invoke<void>('permanently_delete_note', {
      id,
      password: password ?? null,
    });
  }

  async emptyTrash(): Promise<EmptyTrashResult> {
    return invoke<EmptyTrashResult>('empty_trash');
  }

  async lockAllNotes(): Promise<void> {
    await invoke<void>('lock_all_notes');
  }

  async setNoteLock(id: string, input: SetNoteLockInput): Promise<NoteRecord> {
    return invoke<NoteRecord>('set_note_lock', { id, input });
  }

  async unlockNote(id: string, password?: string): Promise<NoteRecord> {
    return invoke<NoteRecord>('unlock_note', { id, password: password ?? null });
  }

  async lockNote(id: string): Promise<void> {
    await invoke<void>('lock_note', { id });
  }

  async verifyNotePassword(id: string, password: string): Promise<boolean> {
    try {
      await this.unlockNote(id, password);
      return true;
    } catch {
      return false;
    }
  }

  async verifyMasterPassword(_password: string): Promise<boolean> {
    return false;
  }

  async hasMasterPassword(): Promise<boolean> {
    return invoke<boolean>('has_master_password');
  }

  async setMasterPassword(password: string, currentPassword?: string): Promise<void> {
    await invoke<void>('set_master_password', {
      password,
      currentPassword: currentPassword ?? null,
    });
  }

  async getSettings(): Promise<AppSettings> {
    return invoke<AppSettings>('get_settings');
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    return invoke<AppSettings>('update_settings', { patch });
  }

  async resetDemoData(): Promise<{ notes: NoteRecord[]; settings: AppSettings }> {
    const [notes, settings] = await Promise.all([
      this.listNotes(),
      this.getSettings(),
    ]);
    return { notes, settings };
  }
}

export const noteRepository: NoteRepository = isTauriRuntime()
  ? new TauriNoteRepository()
  : new MockNoteRepository();
