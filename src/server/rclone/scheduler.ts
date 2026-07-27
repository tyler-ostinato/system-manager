import cron, { type ScheduledTask } from "node-cron";
import { db } from "@/server/db/client";
import { rcloneJobs } from "@/server/db/schema";
import type { InferSelectModel } from "drizzle-orm";
import { runRcloneJob } from "./runner";

type RcloneJob = InferSelectModel<typeof rcloneJobs>;

const tasks = new Map<number, ScheduledTask>();

export async function initScheduler() {
  const jobs = db.select().from(rcloneJobs).all();
  for (const job of jobs) registerJob(job);
}

export function registerJob(job: RcloneJob) {
  unregisterJob(job.id);
  if (!job.enabled || !job.scheduleCron) return;
  if (!cron.validate(job.scheduleCron)) {
    console.warn(`[rclone-scheduler] invalid cron for job ${job.id}: ${job.scheduleCron}`);
    return;
  }
  const task = cron.schedule(job.scheduleCron, () => {
    void runRcloneJob(job, "scheduled");
  });
  tasks.set(job.id, task);
}

export function unregisterJob(jobId: number) {
  const existing = tasks.get(jobId);
  if (existing) {
    existing.stop();
    tasks.delete(jobId);
  }
}
