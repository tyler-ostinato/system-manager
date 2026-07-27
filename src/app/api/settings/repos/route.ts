export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/server/db/client";
import { watchedRepos } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { ensureReposSeeded } from "@/server/git/repos";

export async function GET() {
  await ensureReposSeeded();
  const repos = db.select().from(watchedRepos).all();
  return NextResponse.json({ repos });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as { id: number; enabled?: boolean; label?: string };
  const updates: Partial<{ enabled: boolean; label: string }> = {};
  if (body.enabled !== undefined) updates.enabled = body.enabled;
  if (body.label !== undefined) updates.label = body.label;
  db.update(watchedRepos).set(updates).where(eq(watchedRepos.id, body.id)).run();
  return NextResponse.json({ ok: true });
}
