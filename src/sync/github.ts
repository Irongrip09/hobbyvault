import type { SyncPayload } from '../types';

/**
 * GitHub-backed sync (replaces the Supabase stub): the whole app state is
 * stored as one data.json in a PRIVATE repo. The personal access token is
 * entered at runtime in Settings and kept in this browser's localStorage
 * only — it is never written into the repo, the payload, or the app bundle.
 */

const CFG_KEY = 'hobbyvault-github-sync-cfg';

export interface GitHubSyncConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  path: string;
}

export function getSyncConfig(): GitHubSyncConfig | null {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    if (!c.token || !c.owner || !c.repo) return null;
    return {
      token: c.token,
      owner: c.owner,
      repo: c.repo,
      branch: c.branch || 'main',
      path: c.path || 'hobbyvault-data.json',
    };
  } catch {
    return null;
  }
}

export function saveSyncConfig(c: GitHubSyncConfig): void {
  localStorage.setItem(CFG_KEY, JSON.stringify(c));
}

function headers(c: GitHubSyncConfig): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${c.token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function contentsUrl(c: GitHubSyncConfig): string {
  return `https://api.github.com/repos/${c.owner}/${c.repo}/contents/${c.path}`;
}

function b64encode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}
function b64decode(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** Fetch the remote payload; null when the file doesn't exist yet (404). */
export async function fetchRemote(c: GitHubSyncConfig): Promise<SyncPayload | null> {
  const res = await fetch(`${contentsUrl(c)}?ref=${encodeURIComponent(c.branch)}`, { headers: headers(c) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub load failed (${res.status})`);
  const data = (await res.json()) as { content: string; sha: string };
  return JSON.parse(b64decode(data.content)) as SyncPayload;
}

/** Create or update the remote data.json. */
export async function pushRemote(c: GitHubSyncConfig, payload: SyncPayload): Promise<void> {
  const url = contentsUrl(c);
  let sha: string | null = null;
  const g = await fetch(`${url}?ref=${encodeURIComponent(c.branch)}`, { headers: headers(c) });
  if (g.status === 404) sha = null;
  else if (!g.ok) throw new Error(`GitHub read failed (${g.status})`);
  else sha = ((await g.json()) as { sha: string }).sha;

  const body: Record<string, string> = {
    message: `HobbyVault sync ${new Date().toISOString()}`,
    content: b64encode(JSON.stringify(payload, null, 2)),
    branch: c.branch,
  };
  if (sha) body.sha = sha;
  const r = await fetch(url, {
    method: 'PUT',
    headers: { ...headers(c), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`GitHub push failed (${r.status})`);
}
