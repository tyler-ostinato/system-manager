export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/server/db/client";
import { rcloneJobs } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { registerJob, unregisterJob } from "@/server/rclone/scheduler";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const jobId = Number(id);
  const body = (await req.json()) as Partial<{
    name: string;
    sourcePath: string;
    remoteTarget: string;
    mode: "sync" | "copy";
    scheduleCron: string | null;
    stalenessHours: number | null;
    filterRules: string | null;
    enabled: boolean;
  }>;

  db.update(rcloneJobs).set(body).where(eq(rcloneJobs.id, jobId)).run();
  const job = db.select().from(rcloneJobs).where(eq(rcloneJobs.id, jobId)).get();
  if (job) registerJob(job);

  return NextResponse.json({ job });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const jobId = Number(id);
  unregisterJob(jobId);
  db.delete(rcloneJobs).where(eq(rcloneJobs.id, jobId)).run();
  return NextResponse.json({ ok: true });
}
