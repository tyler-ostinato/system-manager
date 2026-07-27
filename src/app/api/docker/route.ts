export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getDockerHealth } from "@/server/docker/health";

export async function GET() {
  try {
    const containers = await getDockerHealth();
    return NextResponse.json({ containers });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to query Docker" },
      { status: 500 }
    );
  }
}
