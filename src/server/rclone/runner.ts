import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { db } from "@/server/db/client";
import { rcloneRuns, type rcloneJobs } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import type { InferSelectModel } from "drizzle-orm";
import { DEFAULT_SECRET_EXCLUDES } from "./secretsFilter";

type RcloneJob = InferSelectModel<typeof rcloneJobs>;

function buildFilterFile(job: RcloneJob): string {
  const lines = DEFAULT_SECRET_EXCLUDES.map((pattern) => `- ${pattern}`);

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

export function runRcloneJob(job: RcloneJob, trigger: "scheduled" | "manual"): Promise<{ runId: number; status: string }> {
  const startedAt = new Date();
  const inserted = db
    .insert(rcloneRuns)
    .values({ jobId: job.id, trigger, startedAt, status: "running" })
    .run();
  const runId = Number(inserted.lastInsertRowid);

  return new Promise((resolve) => {
    const filterPath = buildFilterFile(job);
    const args = [job.mode, job.sourcePath, job.remoteTarget, "--filter-from", filterPath, "--stats-one-line", "--stats=1s", "-v"];
    const proc = spawn("rclone", args);
    let output = "";
    proc.stdout.on("data", (d) => (output += d.toString()));
    proc.stderr.on("data", (d) => (output += d.toString()));

    const flushInterval = setInterval(() => {
      db.update(rcloneRuns)
        .set({ logExcerpt: output.slice(-4000) })
        .where(eq(rcloneRuns.id, runId))
        .run();
    }, 2_000);

    const finish = (status: "success" | "failure", exitCode: number) => {
      clearInterval(flushInterval);
      fs.rm(filterPath, () => {});
      db.update(rcloneRuns)
        .set({
          finishedAt: new Date(),
          status,
          exitCode,
          bytesTransferred: parseTransferredBytes(output),
          logExcerpt: output.slice(-4000),
        })
        .where(eq(rcloneRuns.id, runId))
        .run();
      resolve({ runId, status });
    };

    proc.on("close", (code) => finish(code === 0 ? "success" : "failure", code ?? -1));
    proc.on("error", (err) => {
      output += `\n${String(err)}`;
      finish("failure", -1);
    });
  });
}
