import { db } from "@/server/db/client";
import { watchedRepos } from "@/server/db/schema";
import { scanWatchRootForRepos } from "./status";

export async function ensureReposSeeded() {
  const existing = db.select().from(watchedRepos).all();
  const known = new Set(existing.map((r) => r.path));

  const found = scanWatchRootForRepos();
  const missing = found.filter((r) => !known.has(r.path));

  for (const repo of missing) {
    db.insert(watchedRepos).values({ path: repo.path, label: repo.label, enabled: true }).run();
  }
}
