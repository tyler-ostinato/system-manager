import { getCoreApi } from "./client";
import type { HealthLevel, K8sPodHealth } from "@/server/types";

function mapHealth(phase: string | undefined, reason: string | null): HealthLevel {
  if (phase === "Running" || phase === "Succeeded") return "healthy";
  if (phase === "Pending") return "starting";
  if (reason && /crashloop|error|imagepull/i.test(reason)) return "unhealthy";
  if (phase === "Failed") return "unhealthy";
  return "unknown";
}

export async function listAllNamespaces(): Promise<string[]> {
  const res = await getCoreApi().listNamespace();
  return res.items.map((ns) => ns.metadata?.name).filter((n): n is string => !!n);
}

export async function getK8sHealth(namespaceFilter: Set<string> | null): Promise<K8sPodHealth[]> {
  const res = await getCoreApi().listPodForAllNamespaces();

  const pods = res.items
    .filter((pod) => {
      const ns = pod.metadata?.namespace;
      if (!ns) return false;
      if (namespaceFilter && !namespaceFilter.has(ns)) return false;
      return true;
    })
    .map((pod): K8sPodHealth => {
      const statuses = pod.status?.containerStatuses ?? [];
      const readyCount = statuses.filter((s) => s.ready).length;
      const restartCount = statuses.reduce((sum, s) => sum + s.restartCount, 0);
      const waitingReason = statuses.find((s) => s.state?.waiting)?.state?.waiting?.reason ?? null;

      return {
        namespace: pod.metadata!.namespace!,
        name: pod.metadata!.name!,
        phase: pod.status?.phase ?? "Unknown",
        ready: `${readyCount}/${statuses.length}`,
        restartCount,
        reason: waitingReason,
        health: mapHealth(pod.status?.phase, waitingReason),
      };
    });

  return pods.sort((a, b) => a.namespace.localeCompare(b.namespace) || a.name.localeCompare(b.name));
}
