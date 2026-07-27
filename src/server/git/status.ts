import { simpleGit } from "simple-git";
import fs from "node:fs";
import path from "node:path";
import type { GitRepoStatus, GitSyncState } from "@/server/types";

export const WATCH_ROOT = process.env.WATCH_ROOT ?? "/watch";

export function scanWatchRootForRepos(): { path: string; label: string }[] {
  if (!fs.existsSync(WATCH_ROOT)) return [];

  return fs
    .readdirSync(WATCH_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => fs.existsSync(path.join(WATCH_ROOT, entry.name, ".git")))
    .map((entry) => ({ path: path.join(WATCH_ROOT, entry.name), label: entry.name }));
}

export function scanWatchRootForNonRepos(): { path: string; label: string }[] {
  if (!fs.existsSync(WATCH_ROOT)) return [];

  return fs
    .readdirSync(WATCH_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => !entry.name.startsWith("."))
    .filter((entry) => !fs.existsSync(path.join(WATCH_ROOT, entry.name, ".git")))
    .map((entry) => ({ path: path.join(WATCH_ROOT, entry.name), label: entry.name }));
}

export async function getRepoStatus(
  repo: { id: number; path: string; label: string }
): Promise<GitRepoStatus> {
  const base = {
    id: repo.id,
    path: repo.path,
    label: repo.label,
  };

  if (!fs.existsSync(repo.path)) {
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
    const git = simpleGit(repo.path);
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
