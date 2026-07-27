export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getRunHistory } from "@/server/rclone/freshness";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get("jobId");
  if (!jobId) return NextResponse.json({ error: "jobId is required" }, { status: 400 });

  const runs = getRunHistory(Number(jobId));
  return NextResponse.json({ runs });
}
