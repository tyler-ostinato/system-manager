export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/server/db/client";
import { dockerContainers } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { ensureContainersSeeded } from "@/server/docker/registry";

export async function GET() {
  await ensureContainersSeeded();
  const rows = db.select().from(dockerContainers).all();
  return NextResponse.json({ containers: rows });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as { id: number; enabled: boolean };
  db.update(dockerContainers).set({ enabled: body.enabled }).where(eq(dockerContainers.id, body.id)).run();
  return NextResponse.json({ ok: true });
}
