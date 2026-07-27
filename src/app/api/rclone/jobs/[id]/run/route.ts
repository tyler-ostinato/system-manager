export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/server/db/client";
import { rcloneJobs } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { runRcloneJob } from "@/server/rclone/runner";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = db.select().from(rcloneJobs).where(eq(rcloneJobs.id, Number(id))).get();
  if (!job) return NextResponse.json({ error: "job not found" }, { status: 404 });

  const result = await runRcloneJob(job, "manual");
  return NextResponse.json(result);
}
