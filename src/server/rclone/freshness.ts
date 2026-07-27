import { db } from "@/server/db/client";
import { rcloneRuns, appSettings } from "@/server/db/schema";
import { eq, desc } from "drizzle-orm";

const DEFAULT_STALENESS_HOURS = 26;

export function getGlobalStalenessHours(): number {
  const row = db.select().from(appSettings).where(eq(appSettings.key, "defaultStalenessHours")).get();
  if (!row) return DEFAULT_STALENESS_HOURS;
  const parsed = Number(JSON.parse(row.value));
  return Number.isFinite(parsed) ? parsed : DEFAULT_STALENESS_HOURS;
}

export function getLastRun(jobId: number) {
  return db.select().from(rcloneRuns).where(eq(rcloneRuns.jobId, jobId)).orderBy(desc(rcloneRuns.startedAt)).get();
}

export function getRunHistory(jobId: number, limit = 20) {
  return db
    .select()
    .from(rcloneRuns)
    .where(eq(rcloneRuns.jobId, jobId))
    .orderBy(desc(rcloneRuns.startedAt))
    .limit(limit)
    .all();
}

export type FreshnessLevel = "green" | "yellow" | "red";

export function computeFreshness(referenceTime: Date | null, stalenessHours: number): FreshnessLevel {
  if (!referenceTime) return "red";
  const ageHours = (Date.now() - referenceTime.getTime()) / 3_600_000;
  if (ageHours <= stalenessHours) return "green";
  if (ageHours <= stalenessHours * 2) return "yellow";
  return "red";
}
