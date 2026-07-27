import { db } from "@/server/db/client";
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
}

export function getEnabledContainerFilter(): Set<string> {
  const rows = db.select().from(dockerContainers).all();
  return new Set(rows.filter((r) => r.enabled).map((r) => r.containerName));
}
