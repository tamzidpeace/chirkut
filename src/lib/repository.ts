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
import { WebIndexedDbRepository } from './webRepository';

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
 * Storage boundary implemented by both WebIndexedDbRepository (browser / PWA)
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
  : new WebIndexedDbRepository();

export async function exportWebBackup(): Promise<string> {
  if (!(noteRepository instanceof WebIndexedDbRepository)) {
    throw new Error('JSON backup export is only available in the web version.');
  }
  return noteRepository.exportBackup();
}

export async function importWebBackup(
  jsonText: string
): Promise<{ imported: number; skipped: number }> {
  if (!(noteRepository instanceof WebIndexedDbRepository)) {
    throw new Error('JSON backup import is only available in the web version.');
  }
  return noteRepository.importBackup(jsonText);
}
