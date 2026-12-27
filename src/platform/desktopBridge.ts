import type { DirectoryEntry } from '../types/workspace';

interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export interface PlatformInfo {
  isTauri: boolean;
  os: string;
  arch: string;
  version: string;
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
}

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const internals = window.__TAURI_INTERNALS__;
  if (!internals) {
    throw new Error(`Tauri command "${cmd}" unavailable in web preview`);
  }
  return internals.invoke<T>(cmd, args);
}

const SAMPLE_STUDY_ENTRIES = (folderPath: string): DirectoryEntry[] => [
  {
    name: 'Algorithm_Notes.md',
    path: `${folderPath}/Algorithm_Notes.md`,
    isDir: false,
    extension: 'md',
    sizeBytes: 14820,
    modifiedMs: Date.now() - 1000 * 60 * 38,
  },
  {
    name: 'Research_Paper_Draft.pdf',
    path: `${folderPath}/Research_Paper_Draft.pdf`,
    isDir: false,
    extension: 'pdf',
    sizeBytes: 1842310,
    modifiedMs: Date.now() - 1000 * 60 * 60 * 5,
  },
  {
    name: 'System_Design_Map.json',
    path: `${folderPath}/System_Design_Map.json`,
    isDir: false,
    extension: 'json',
    sizeBytes: 8420,
    modifiedMs: Date.now() - 1000 * 60 * 60 * 24,
  },
  {
    name: 'Linear_Algebra_Summary.md',
    path: `${folderPath}/Linear_Algebra_Summary.md`,
    isDir: false,
    extension: 'md',
    sizeBytes: 22190,
    modifiedMs: Date.now() - 1000 * 60 * 60 * 48,
  },
  {
    name: 'References',
    path: `${folderPath}/References`,
    isDir: true,
    extension: '',
    sizeBytes: 0,
    modifiedMs: Date.now() - 1000 * 60 * 60 * 72,
  },
];

export const desktopBridge = {
  async getPlatformInfo(): Promise<PlatformInfo> {
    if (isTauriRuntime()) {
      try {
        const info = await tauriInvoke<{ os: string; arch: string; version: string }>(
          'get_platform_info'
        );
        return { isTauri: true, ...info };
      } catch {
        return { isTauri: true, os: 'desktop', arch: 'unknown', version: '0.1.0' };
      }
    }
    return {
      isTauri: false,
      os: typeof navigator !== 'undefined' ? navigator.platform || 'web' : 'web',
      arch: 'browser',
      version: '0.1.0-preview',
    };
  },

  async openExternalUrl(url: string): Promise<void> {
    if (!/^https?:\/\//i.test(url)) {
      throw new Error('Only http/https URLs are supported');
    }
    if (isTauriRuntime()) {
      await tauriInvoke('open_external_url', { url });
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  },

  async openLocalPath(path: string): Promise<{ ok: boolean; simulated?: boolean }> {
    if (isTauriRuntime()) {
      await tauriInvoke('open_local_path', { path });
      return { ok: true };
    }
    return { ok: true, simulated: true };
  },

  async launchLocalApp(target: string): Promise<{ ok: boolean; simulated?: boolean }> {
    if (isTauriRuntime()) {
      await tauriInvoke('launch_local_app', { target });
      return { ok: true };
    }
    return { ok: true, simulated: true };
  },

  async pickDirectory(): Promise<{ name: string; path: string } | null> {
    if (isTauriRuntime()) {
      try {
        const { open } = await import('@tauri-apps/plugin-dialog');
        const selected = await open({ directory: true, multiple: false });
        if (typeof selected === 'string' && selected.length > 0) {
          const normalized = selected.replace(/\\/g, '/');
          const name = normalized.split('/').filter(Boolean).pop() || selected;
          return { name, path: selected };
        }
        return null;
      } catch {
        return null;
      }
    }
    return null;
  },

  async listDirectoryEntries(path: string): Promise<DirectoryEntry[]> {
    if (isTauriRuntime()) {
      try {
        return await tauriInvoke<DirectoryEntry[]>('list_directory_entries', { path });
      } catch {
        return [];
      }
    }
    return SAMPLE_STUDY_ENTRIES(path);
  },

  async saveFileToStudyFolder(
    folderPath: string,
    filename: string,
    content: string,
    mimeType = 'text/plain;charset=utf-8'
  ): Promise<{ savedPath: string; simulated: boolean }> {
    if (isTauriRuntime()) {
      const savedPath = await tauriInvoke<string>('write_study_note', {
        folderPath,
        filename,
        content,
      });
      return { savedPath, simulated: false };
    }
    // Web preview fallback: trigger browser download cleanly
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { savedPath: `${folderPath}/${filename}`, simulated: true };
  },

  async sendNativeNotification(title: string, body: string): Promise<void> {
    if (isTauriRuntime()) {
      try {
        const { sendNotification, isPermissionGranted, requestPermission } = await import(
          '@tauri-apps/plugin-notification'
        );
        let granted = await isPermissionGranted();
        if (!granted) {
          const perm = await requestPermission();
          granted = perm === 'granted';
        }
        if (granted) {
          sendNotification({ title, body });
        }
      } catch {
        // Non-fatal in environments without notification daemon
      }
      return;
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  },
};
