import { simpleGit } from "simple-git";
import fs from "node:fs";
import path from "node:path";
import type { GitRepoStatus, GitSyncState } from "@/server/types";

// Repo paths are stored in the DB in their in-container form (`/watch/<name>`)
// so the container and a host-side `next dev` can share the same database.
const STORED_ROOT = "/watch";

// Where the watched directories actually live for this process. In Docker this
// is the `/watch` mount; on the host it falls back to the directory
// docker-compose mounts there (~/development).
export const WATCH_ROOT =
  process.env.WATCH_ROOT ??
  (fs.existsSync(STORED_ROOT) ? STORED_ROOT : path.join(process.env.HOME ?? "", "development"));

/** Map a stored `/watch/...` path to its location on this machine. */
function resolveWatchPath(storedPath: string): string {
  const rel = path.relative(STORED_ROOT, storedPath);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return storedPath;
  return path.join(WATCH_ROOT, rel);
}

export function scanWatchRootForRepos(): { path: string; label: string }[] {
  if (!fs.existsSync(WATCH_ROOT)) return [];

  return fs
    .readdirSync(WATCH_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => fs.existsSync(path.join(WATCH_ROOT, entry.name, ".git")))
    .map((entry) => ({ path: path.join(STORED_ROOT, entry.name), label: entry.name }));
}

export function scanWatchRootForNonRepos(): { path: string; label: string }[] {
  if (!fs.existsSync(WATCH_ROOT)) return [];

  return fs
    .readdirSync(WATCH_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => !entry.name.startsWith("."))
    .filter((entry) => !fs.existsSync(path.join(WATCH_ROOT, entry.name, ".git")))
    .map((entry) => ({ path: path.join(STORED_ROOT, entry.name), label: entry.name }));
}

export async function getRepoStatus(
  repo: { id: number; path: string; label: string }
): Promise<GitRepoStatus> {
  const base = {
    id: repo.id,
    path: repo.path,
    label: repo.label,
  };

  const diskPath = resolveWatchPath(repo.path);

  if (!fs.existsSync(diskPath)) {
    return {
      ...base,
      branch: null,
      state: "error" as GitSyncState,
      modifiedCount: 0,
      untrackedCount: 0,
      ahead: 0,
      behind: 0,
      error: "path not found",
    };
  }

  try {
    const git = simpleGit(diskPath);
    const status = await git.status();
    const remotes = await git.getRemotes();

    const hasRemote = remotes.length > 0;
    const hasUpstream = status.tracking !== null;
    const dirty = status.files.length > 0;
    const untrackedCount = status.not_added.length;
    const modifiedCount = status.files.length - untrackedCount;

    let state: GitSyncState = "clean";
    if (!hasRemote) state = "no-remote";
    else if (dirty) state = "dirty";
    else if (!hasUpstream) state = "no-upstream";

    return {
      ...base,
      branch: status.current,
      state,
      modifiedCount,
      untrackedCount,
      ahead: status.ahead,
      behind: status.behind,
      error: null,
    };
  } catch (err) {
    return {
      ...base,
      branch: null,
      state: "error",
      modifiedCount: 0,
      untrackedCount: 0,
      ahead: 0,
      behind: 0,
      error: err instanceof Error ? err.message : "git status failed",
    };
  }
}

export async function getAllRepoStatuses(
  repos: { id: number; path: string; label: string }[]
): Promise<GitRepoStatus[]> {
  return Promise.all(repos.map(getRepoStatus));
}
