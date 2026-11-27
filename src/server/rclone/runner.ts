import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { db } from "@/server/db/client";
import { rcloneRuns, type rcloneJobs } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import type { InferSelectModel } from "drizzle-orm";
import { DEFAULT_SECRET_EXCLUDES } from "./secretsFilter";
import { snapshotSqliteFiles } from "./snapshot";

type RcloneJob = InferSelectModel<typeof rcloneJobs>;

// Escape rclone glob metacharacters so a literal path matches only itself.
function globEscape(p: string): string {
  return p.replace(/[\\*?[\]{}]/g, "\\$&");
}

function buildFilterFile(job: RcloneJob, extraExcludes: string[] = []): string {
  const lines = DEFAULT_SECRET_EXCLUDES.map((pattern) => `- ${pattern}`);
  lines.push(...extraExcludes.map((rel) => `- /${globEscape(rel)}`));

  const customLines = (job.filterRules ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^[+\-!]\s|^#/.test(line));
  lines.push(...customLines);

  lines.push("+ **");

  const filterPath = path.join(os.tmpdir(), `rclone-filter-${job.id}-${Date.now()}.txt`);
  fs.writeFileSync(filterPath, lines.join("\n") + "\n");
  return filterPath;
}

function parseTransferredBytes(output: string): number | null {
  const match = output.match(/Transferred:\s*([\d.]+)\s*(B|KiB|MiB|GiB|TiB)/i);
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2].toUpperCase();
  const multiplier: Record<string, number> = { B: 1, KIB: 1024, MIB: 1024 ** 2, GIB: 1024 ** 3, TIB: 1024 ** 4 };
  return Math.round(value * (multiplier[unit] ?? 1));
}

type RcloneResult = { code: number; output: string };

function runRclone(args: string[], onOutput: (chunk: string) => void): Promise<RcloneResult> {
  return new Promise((resolve) => {
    const proc = spawn("rclone", args);
    let output = "";
    const append = (d: Buffer) => {
      output += d.toString();
      onOutput(d.toString());
    };
    proc.stdout.on("data", append);
    proc.stderr.on("data", append);
    proc.on("close", (code) => resolve({ code: code ?? -1, output }));
    proc.on("error", (err) => {
      onOutput(`\n${String(err)}`);
      resolve({ code: -1, output: output + String(err) });
    });
  });
}

const STATS_ARGS = ["--stats-one-line", "--stats=1s", "-v"];

export async function runRcloneJob(job: RcloneJob, trigger: "scheduled" | "manual"): Promise<{ runId: number; status: string }> {
  const startedAt = new Date();
  const inserted = db
    .insert(rcloneRuns)
    .values({ jobId: job.id, trigger, startedAt, status: "running" })
    .run();
  const runId = Number(inserted.lastInsertRowid);

  let output = "";
  const log = (chunk: string) => (output += chunk);
  const flushInterval = setInterval(() => {
    db.update(rcloneRuns)
      .set({ logExcerpt: output.slice(-4000) })
      .where(eq(rcloneRuns.id, runId))
      .run();
  }, 2_000);

  const tempPaths: string[] = [];
  let exitCode = -1;
  let bytes = 0;
  try {
    // 1. Snapshot SQLite databases so the backup holds a consistent state,
    //    including commits still sitting in -wal files.
    const listFilter = buildFilterFile(job);
    tempPaths.push(listFilter);
    const snap = await snapshotSqliteFiles(job.sourcePath, listFilter, job.id);
    tempPaths.push(snap.stagingDir);
    snap.files.forEach((f) => log(`snapshot: ${f}\n`));

    // 2. Sync everything else; the live db files (and their sidecars) are
    //    excluded so they're never copied mid-write.
    const sidecars = snap.files.flatMap((f) => [f, `${f}-wal`, `${f}-shm`, `${f}-journal`]);
    const mainFilter = buildFilterFile(job, sidecars);
    tempPaths.push(mainFilter);
    const main = await runRclone([job.mode, job.sourcePath, job.remoteTarget, "--filter-from", mainFilter, ...STATS_ARGS], log);
    exitCode = main.code;
    bytes += parseTransferredBytes(main.output) ?? 0;

    // 3. Upload the snapshots in place of the live db files.
    if (exitCode === 0 && snap.files.length > 0) {
      const up = await runRclone(["copy", snap.stagingDir, job.remoteTarget, ...STATS_ARGS], log);
      exitCode = up.code;
      bytes += parseTransferredBytes(up.output) ?? 0;
    }
  } catch (err) {
    log(`\n${String(err)}`);
    exitCode = -1;
  } finally {
    clearInterval(flushInterval);
    for (const p of tempPaths) fs.rmSync(p, { recursive: true, force: true });
  }

  const status = exitCode === 0 ? "success" : "failure";
  db.update(rcloneRuns)
    .set({
      finishedAt: new Date(),
      status,
      exitCode,
      bytesTransferred: bytes,
      logExcerpt: output.slice(-4000),
    })
    .where(eq(rcloneRuns.id, runId))
    .run();
  return { runId, status };
}
