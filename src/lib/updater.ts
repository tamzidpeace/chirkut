import type { Update } from '@tauri-apps/plugin-updater';
import type { PlatformInfo } from './platform';
import { isTauriRuntime } from './runtime';

export const CURRENT_APP_VERSION = '0.1.0-beta.4';
export const GITHUB_RELEASES_API =
  'https://api.github.com/repos/tamzidpeace/chirkut/releases/latest';
export const GITHUB_RELEASES_PAGE =
  'https://github.com/tamzidpeace/chirkut/releases/latest';

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'available'
  | 'downloading'
  | 'ready'
  | 'error';

export interface AvailableUpdateInfo {
  version: string;
  notes?: string;
  date?: string;
  downloadUrl?: string;
  canAutoInstall: boolean;
}

export interface UpdateProgress {
  downloadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
}

export type UpdateCheckResult =
  | { status: 'up-to-date' }
  | { status: 'available'; info: AvailableUpdateInfo; nativeUpdate?: Update }
  | { status: 'error'; message: string };

export async function getCurrentAppVersion(): Promise<string> {
  if (!isTauriRuntime()) {
    return CURRENT_APP_VERSION;
  }
  try {
    const { getVersion } = await import('@tauri-apps/api/app');
    return await getVersion();
  } catch {
    return CURRENT_APP_VERSION;
  }
}

interface ParsedSemver {
  core: [number, number, number];
  pre: string[];
}

function parseSemver(raw: string): ParsedSemver {
  const cleaned = raw.trim().replace(/^v/i, '').split('+')[0] ?? '';
  const dashIdx = cleaned.indexOf('-');
  const corePart = dashIdx === -1 ? cleaned : cleaned.slice(0, dashIdx);
  const prePart = dashIdx === -1 ? '' : cleaned.slice(dashIdx + 1);
  const nums = corePart.split('.').map((part) => {
    const n = Number.parseInt(part, 10);
    return Number.isFinite(n) ? n : 0;
  });

  return {
    core: [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0],
    pre: prePart ? prePart.split('.') : [],
  };
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);

  for (let i = 0; i < 3; i += 1) {
    if (pa.core[i] !== pb.core[i]) {
      return pa.core[i] > pb.core[i] ? 1 : -1;
    }
  }

  const aHasPre = pa.pre.length > 0;
  const bHasPre = pb.pre.length > 0;
  if (!aHasPre && !bHasPre) return 0;
  if (!aHasPre && bHasPre) return 1;
  if (aHasPre && !bHasPre) return -1;

  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i += 1) {
    const idA = pa.pre[i];
    const idB = pb.pre[i];
    if (idA === undefined) return -1;
    if (idB === undefined) return 1;

    const numA = /^\d+$/.test(idA) ? Number.parseInt(idA, 10) : null;
    const numB = /^\d+$/.test(idB) ? Number.parseInt(idB, 10) : null;

    if (numA !== null && numB !== null) {
      if (numA !== numB) return numA > numB ? 1 : -1;
    } else if (numA !== null) {
      return -1;
    } else if (numB !== null) {
      return 1;
    } else if (idA !== idB) {
      return idA > idB ? 1 : -1;
    }
  }

  return 0;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  body?: string | null;
  published_at?: string;
  html_url?: string;
}

async function checkGitHubReleaseFallback(): Promise<UpdateCheckResult> {
  try {
    const response = await fetch(GITHUB_RELEASES_API, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });
    if (!response.ok) {
      return {
        status: 'error',
        message: `HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as GitHubReleaseResponse;
    const tag = data.tag_name?.trim();
    if (!tag) {
      return { status: 'up-to-date' };
    }

    const currentVersion = await getCurrentAppVersion();
    const remoteVersion = tag.replace(/^v/i, '');
    if (compareSemver(remoteVersion, currentVersion) > 0) {
      return {
        status: 'available',
        info: {
          version: remoteVersion,
          notes: data.body ?? undefined,
          date: data.published_at,
          downloadUrl: data.html_url || GITHUB_RELEASES_PAGE,
          canAutoInstall: false,
        },
      };
    }

    return { status: 'up-to-date' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function checkForAppUpdate(
  platformInfo: PlatformInfo
): Promise<UpdateCheckResult> {
  if (isTauriRuntime() && !platformInfo.isMobile) {
    try {
      const { check } = await import('@tauri-apps/plugin-updater');
      const update = await check();
      if (update) {
        return {
          status: 'available',
          info: {
            version: update.version,
            notes: update.body ?? undefined,
            date: update.date,
            canAutoInstall: true,
          },
          nativeUpdate: update,
        };
      }
      return { status: 'up-to-date' };
    } catch {
      // Fallback when latest.json isn't published yet or packaging (.deb) cannot self-update
      return checkGitHubReleaseFallback();
    }
  }

  return checkGitHubReleaseFallback();
}

export async function installNativeUpdate(
  nativeUpdate: Update,
  onProgress: (progress: UpdateProgress) => void
): Promise<void> {
  let downloadedBytes = 0;
  let totalBytes: number | null = null;

  await nativeUpdate.downloadAndInstall((event) => {
    if (event.event === 'Started') {
      totalBytes = event.data.contentLength ?? null;
      downloadedBytes = 0;
      onProgress({
        downloadedBytes,
        totalBytes,
        percent: totalBytes && totalBytes > 0 ? 0 : null,
      });
    } else if (event.event === 'Progress') {
      downloadedBytes += event.data.chunkLength;
      const percent =
        totalBytes && totalBytes > 0
          ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100))
          : null;
      onProgress({
        downloadedBytes,
        totalBytes,
        percent,
      });
    } else if (event.event === 'Finished') {
      onProgress({
        downloadedBytes,
        totalBytes,
        percent: 100,
      });
    }
  });

  const { relaunch } = await import('@tauri-apps/plugin-process');
  await relaunch();
}
