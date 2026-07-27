import { docker } from "./client";
import type { DockerContainerHealth, HealthLevel } from "@/server/types";

function mapHealth(healthStatus: string | undefined, state: string): HealthLevel {
  if (healthStatus === "healthy") return "healthy";
  if (healthStatus === "unhealthy") return "unhealthy";
  if (healthStatus === "starting") return "starting";
  // no HEALTHCHECK defined on the image: fall back to run state
  if (state === "running") return "healthy";
  if (state === "restarting") return "starting";
  if (state === "exited" || state === "dead") return "unhealthy";
  return "unknown";
}

export async function listAllContainerNames(): Promise<string[]> {
  const containers = await docker.listContainers({ all: true });
  return containers.map((c) => c.Names[0]?.replace(/^\//, "") ?? c.Id.slice(0, 12));
}

export async function getDockerHealth(nameFilter: Set<string> | null): Promise<DockerContainerHealth[]> {
  const containers = await docker.listContainers({ all: true });

  const results = await Promise.all(
    containers
      .filter((c) => {
        if (!nameFilter) return true;
        const name = c.Names[0]?.replace(/^\//, "") ?? c.Id.slice(0, 12);
        return nameFilter.has(name);
      })
      .map(async (c) => {
        const info = await docker.getContainer(c.Id).inspect();
        const healthStatus = info.State.Health?.Status;
        return {
          id: c.Id.slice(0, 12),
          name: c.Names[0]?.replace(/^\//, "") ?? c.Id.slice(0, 12),
          image: c.Image,
          state: info.State.Status,
          health: mapHealth(healthStatus, info.State.Status),
          restartCount: info.RestartCount,
          status: c.Status,
        } satisfies DockerContainerHealth;
      })
  );

  return results.sort((a, b) => a.name.localeCompare(b.name));
}
