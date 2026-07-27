export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/server/db/client";
import { rcloneJobs } from "@/server/db/schema";
import { registerJob } from "@/server/rclone/scheduler";
import { getGlobalStalenessHours, getLastRun, computeFreshness } from "@/server/rclone/freshness";
import { probeJobFreshness } from "@/server/rclone/prober";

export async function GET() {
  const jobs = db.select().from(rcloneJobs).all();
  const globalStaleness = getGlobalStalenessHours();

  const withStatus = await Promise.all(
    jobs.map(async (job) => {
      const stalenessHours = job.stalenessHours ?? globalStaleness;
      const lastRun = getLastRun(job.id);

      if (lastRun && lastRun.status !== "running") {
        const referenceTime = lastRun.finishedAt ?? lastRun.startedAt;
        return {
          ...job,
          lastRun,
          source: "run" as const,
          freshness: computeFreshness(referenceTime, stalenessHours),
        };
      }

      if (lastRun && lastRun.status === "running") {
        return { ...job, lastRun, source: "run" as const, freshness: "yellow" as const };
      }

      const probe = await probeJobFreshness(job);
      return {
        ...job,
        lastRun: null,
        source: "probed" as const,
        probedRemoteNewest: probe.remoteNewest,
        freshness: computeFreshness(probe.remoteNewest, stalenessHours),
      };
    })
  );

  return NextResponse.json({ jobs: withStatus });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    name: string;
    sourcePath: string;
    remoteTarget: string;
    mode?: "sync" | "copy";
    scheduleCron?: string | null;
    stalenessHours?: number | null;
    filterRules?: string | null;
  };

  const inserted = db
    .insert(rcloneJobs)
    .values({
      name: body.name,
      sourcePath: body.sourcePath,
      remoteTarget: body.remoteTarget,
      mode: body.mode ?? "copy",
      scheduleCron: body.scheduleCron ?? null,
      stalenessHours: body.stalenessHours ?? null,
      filterRules: body.filterRules ?? null,
      enabled: true,
    })
    .run();

  const job = db.select().from(rcloneJobs).all().find((j) => j.id === Number(inserted.lastInsertRowid))!;
  registerJob(job);

  return NextResponse.json({ job });
}
