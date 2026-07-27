export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getDockerHealth } from "@/server/docker/health";
import { ensureContainersSeeded, getEnabledContainerFilter } from "@/server/docker/registry";

export async function GET() {
  try {
    await ensureContainersSeeded();
    const filter = getEnabledContainerFilter();
    const containers = await getDockerHealth(filter);
    return NextResponse.json({ containers });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to query Docker" },
      { status: 500 }
    );
  }
}
