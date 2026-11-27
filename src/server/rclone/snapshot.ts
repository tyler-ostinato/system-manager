import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";

const SQLITE_MAGIC = Buffer.from("SQLite format 3\0");

export type SnapshotResult = {
  /** Staging dir mirroring the source layout; contains only the snapshots. */
  stagingDir: string;
  /** Snapshotted paths relative to the job source, e.g. "data/jellyfin.db". */
  files: string[];
};

function isSqlite(file: string): boolean {
  let fd: number | undefined;
  try {
    fd = fs.openSync(file, "r");
    const header = Buffer.alloc(SQLITE_MAGIC.length);
    fs.readSync(fd, header, 0, header.length, 0);
    return header.equals(SQLITE_MAGIC);
  } catch {
    return false;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

/**
 * Snapshots every SQLite db the job would back up. Copying a live db misses
 * commits still in its -wal (and copying the -wal can tear); SQLite's online
 * backup reads both as one committed state, even on the read-only /watch mount.
 * rclone lists the included files, so filtered-out dbs are skipped.
 */
export async function snapshotSqliteFiles(sourcePath: string, filterPath: string, jobId: number): Promise<SnapshotResult> {
  const stagingDir = fs.mkdtempSync(path.join(os.tmpdir(), `rclone-snap-${jobId}-`));
  const result: SnapshotResult = { stagingDir, files: [] };

  const listing = spawnSync("rclone", ["lsf", "-R", "--files-only", "--filter-from", filterPath, sourcePath], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (listing.status !== 0) {
    throw new Error(`rclone lsf failed: ${listing.stderr}`);
  }

  const candidates = listing.stdout
    .split("\n")
    .filter(Boolean)
    .filter((rel) => isSqlite(path.join(sourcePath, rel)));

  for (const rel of candidates) {
    const dest = path.join(stagingDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const src = new Database(path.join(sourcePath, rel), { readonly: true, fileMustExist: true });
    try {
      src.pragma("busy_timeout = 10000");
      await src.backup(dest);
      result.files.push(rel);
    } finally {
      src.close();
    }
  }
  return result;
}
