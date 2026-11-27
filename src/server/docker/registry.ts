import { db } from "@/server/db/client";
import { inArray } from "drizzle-orm";
import { dockerContainers } from "@/server/db/schema";
import { listAllContainerNames } from "./health";

export async function ensureContainersSeeded() {
  const existing = db.select().from(dockerContainers).all();
  const known = new Set(existing.map((c) => c.containerName));

  const liveNames = await listAllContainerNames();
  const missing = liveNames.filter((n) => !known.has(n));

  for (const name of missing) {
    db.insert(dockerContainers).values({ containerName: name, enabled: true }).run();
  }

  // Drop rows for containers that no longer exist so removed containers
  // don't linger in Settings → Docker.
  const live = new Set(liveNames);
  const gone = existing.filter((c) => !live.has(c.containerName)).map((c) => c.id);
  if (gone.length > 0) {
    db.delete(dockerContainers).where(inArray(dockerContainers.id, gone)).run();
  }
}

export function getEnabledContainerFilter(): Set<string> {
  const rows = db.select().from(dockerContainers).all();
  return new Set(rows.filter((r) => r.enabled).map((r) => r.containerName));
}
