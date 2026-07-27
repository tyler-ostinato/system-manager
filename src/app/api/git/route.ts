export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/server/db/client";
import { watchedRepos } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { getAllRepoStatuses, scanWatchRootForNonRepos } from "@/server/git/status";
import { ensureReposSeeded } from "@/server/git/repos";

export async function GET() {
  try {
    await ensureReposSeeded();
    const repos = db.select().from(watchedRepos).where(eq(watchedRepos.enabled, true)).all();
    const statuses = await getAllRepoStatuses(repos);
    const untracked = scanWatchRootForNonRepos();
    return NextResponse.json({ repos: statuses, untracked });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to get git status" },
      { status: 500 }
    );
  }
}
