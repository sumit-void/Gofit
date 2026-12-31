export interface Release { version: string; notes: string; url: string; sha256: string; sizeMb: number }

const parts = (v: string) => v.replace(/^v/, '').split('.').map((n) => parseInt(n) || 0);

export function isNewer(candidate: string, current: string): boolean {
  const a = parts(candidate);
  const b = parts(current);
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}

interface GitHubRelease {
  tag_name: string; body?: string; draft?: boolean; prerelease?: boolean;
  assets?: { name: string; browser_download_url: string; digest?: string; size: number }[];
}

/** Null when the release has no APK, or no published checksum to verify it against. */
export function readRelease(r: GitHubRelease): Release | null {
  const apk = r.assets?.find((a) => a.name.endsWith('.apk'));
  const sha256 = apk?.digest?.match(/^sha256:([0-9a-f]{64})$/i)?.[1];
  if (!apk || !sha256 || r.draft || r.prerelease) return null;
  return { version: r.tag_name.replace(/^v/, ''), notes: (r.body ?? '').trim(), url: apk.browser_download_url, sha256, sizeMb: Math.round(apk.size / 1e6) };
}
