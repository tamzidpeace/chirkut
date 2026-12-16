export type NoteColor = 'paper' | 'butter' | 'sage' | 'mist' | 'blush' | 'clay';

export type NoteFontFamily = 'sans' | 'serif' | 'mono' | 'hand';

export type NoteFontSize = 'sm' | 'md' | 'lg' | 'xl';

export type LockMode =
  | 'none'
  | 'note_password'
  | 'master_password'
  | 'device_biometric';

export type AppLanguage = 'en' | 'bn' | 'ar';

export type AppTheme = 'light' | 'dark';

export interface NoteRecord {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  fontFamily: NoteFontFamily;
  fontSize: NoteFontSize;
  lockMode: LockMode;
  passwordHint?: string;
  /** Prototype-only mock password for per-note lock mode (replaced by Argon2id wrapped DEK in Rust). */
  mockPassword?: string;
  isPinned: boolean;
  isLocked?: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface EmptyTrashResult {
  deletedCount: number;
  skippedLockedCount: number;
}

export interface AppSettings {
  lastSelectedNoteId: string | null;
  language: AppLanguage;
  theme: AppTheme;
  /** Prototype-only master password (default: 'master'). */
  masterPasswordMock?: string;
  defaultColor: NoteColor;
  defaultFontFamily: NoteFontFamily;
  defaultFontSize: NoteFontSize;
}

export interface PopoutWindowState {
  noteId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
}
