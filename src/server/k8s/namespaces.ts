import { db } from "@/server/db/client";
import { kubeNamespaces } from "@/server/db/schema";
import { listAllNamespaces } from "./health";
import { DEFAULT_EXCLUDED_NAMESPACES } from "./client";

export async function ensureNamespacesSeeded() {
  const existing = db.select().from(kubeNamespaces).all();
  const known = new Set(existing.map((n) => n.namespace));

  const clusterNamespaces = await listAllNamespaces();
  const missing = clusterNamespaces.filter((n) => !known.has(n));

  for (const ns of missing) {
    db.insert(kubeNamespaces)
      .values({ namespace: ns, enabled: !DEFAULT_EXCLUDED_NAMESPACES.includes(ns) })
      .run();
  }
}

export function getEnabledNamespaceFilter(): Set<string> {
  const rows = db.select().from(kubeNamespaces).all();
  return new Set(rows.filter((r) => r.enabled).map((r) => r.namespace));
}
