import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function execRclone(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn("rclone", args);
    let out = "";
    proc.stdout.on("data", (d) => (out += d.toString()));
    proc.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`rclone ${args.join(" ")} exited ${code}`))));
    proc.on("error", reject);
  });
}

function newestLocalMtime(dir: string): Date | null {
  let newest: number | null = null;
  function walk(d: string) {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        const stat = fs.statSync(full);
        if (newest === null || stat.mtimeMs > newest) newest = stat.mtimeMs;
      }
    }
  }
  walk(dir);
  return newest === null ? null : new Date(newest);
}

function newestRemoteMtimeFromLsl(output: string): Date | null {
  let newest: number | null = null;
  for (const line of output.split("\n")) {
    const match = line.trim().match(/^\d+\s+(\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2})/);
    if (match) {
      const t = new Date(match[1]).getTime();
      if (!Number.isNaN(t) && (newest === null || t > newest)) newest = t;
    }
  }
  return newest === null ? null : new Date(newest);
}

export async function probeJobFreshness(job: {
  sourcePath: string;
  remoteTarget: string;
}): Promise<{ remoteNewest: Date | null; localNewest: Date | null }> {
  const localNewest = newestLocalMtime(job.sourcePath);
  let remoteNewest: Date | null = null;
  try {
    const output = await execRclone(["lsl", job.remoteTarget]);
    remoteNewest = newestRemoteMtimeFromLsl(output);
  } catch {
    remoteNewest = null;
  }
  return { remoteNewest, localNewest };
}
