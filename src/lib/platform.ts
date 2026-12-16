import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { isTauriRuntime } from './runtime';

export interface PlatformInfo {
  os: string;
  isMobile: boolean;
  supportsMultiWindow: boolean;
  supportsBiometric: boolean;
}

export const DEFAULT_PLATFORM_INFO: PlatformInfo = {
  os: 'web',
  isMobile: false,
  supportsMultiWindow: true,
  supportsBiometric: true,
};

export interface PlatformAdapter {
  getPlatformInfo(): Promise<PlatformInfo>;
  authenticateBiometric(reason: string): Promise<boolean>;
  openStickyWindow(noteId: string): Promise<void>;
  closeStickyWindow(noteId: string): Promise<void>;
  focusMainWindow(noteId?: string): Promise<void>;
  listOpenStickyWindows(): Promise<string[]>;
  setCurrentWindowAlwaysOnTop(enabled: boolean): Promise<void>;
  closeCurrentWindow(): Promise<void>;
}

class BrowserPlatformAdapter implements PlatformAdapter {
  async getPlatformInfo(): Promise<PlatformInfo> {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia('(max-width: 767px)').matches ||
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
    return {
      os: 'web',
      isMobile,
      supportsMultiWindow: !isMobile,
      supportsBiometric: false,
    };
  }

  async authenticateBiometric(_reason: string): Promise<boolean> {
    return false;
  }

  async openStickyWindow(_noteId: string): Promise<void> {}
  async closeStickyWindow(_noteId: string): Promise<void> {}
  async focusMainWindow(_noteId?: string): Promise<void> {}
  async listOpenStickyWindows(): Promise<string[]> {
    return [];
  }
  async setCurrentWindowAlwaysOnTop(_enabled: boolean): Promise<void> {}
  async closeCurrentWindow(): Promise<void> {}
}

class TauriPlatformAdapter implements PlatformAdapter {
  async getPlatformInfo(): Promise<PlatformInfo> {
    try {
      return await invoke<PlatformInfo>('get_platform_info');
    } catch {
      return DEFAULT_PLATFORM_INFO;
    }
  }

  async authenticateBiometric(_reason: string): Promise<boolean> {
    // In Tauri mode, unlockNote() invokes device authentication directly in Rust and unlocks the DEK atomically.
    return true;
  }

  async openStickyWindow(noteId: string): Promise<void> {
    await invoke<void>('open_sticky_window', { noteId });
  }

  async closeStickyWindow(noteId: string): Promise<void> {
    await invoke<void>('close_sticky_window', { noteId });
  }

  async focusMainWindow(noteId?: string): Promise<void> {
    await invoke<void>('focus_main_window', { noteId: noteId ?? null });
  }

  async listOpenStickyWindows(): Promise<string[]> {
    return invoke<string[]>('list_open_sticky_windows');
  }

  async setCurrentWindowAlwaysOnTop(enabled: boolean): Promise<void> {
    await getCurrentWindow().setAlwaysOnTop(enabled);
  }

  async closeCurrentWindow(): Promise<void> {
    await getCurrentWindow().close();
  }
}

export const platformAdapter: PlatformAdapter = isTauriRuntime()
  ? new TauriPlatformAdapter()
  : new BrowserPlatformAdapter();
