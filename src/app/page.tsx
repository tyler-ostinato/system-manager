"use client";

import { SectionHeader } from "@/components/section-header";
import { HealthCard } from "@/components/health-card";
import { useDockerHealth, useK8sHealth, useGitStatus, useRcloneJobs } from "@/lib/hooks";
import { Boxes, GitBranch, DatabaseBackup } from "lucide-react";

export default function OverviewPage() {
  const docker = useDockerHealth();
  const k8s = useK8sHealth();
  const git = useGitStatus();
  const rclone = useRcloneJobs();

  const containers = docker.data?.containers ?? [];
  const unhealthyContainers = containers.filter((c) => c.health === "unhealthy").length;
  const startingContainers = containers.filter((c) => c.health === "starting").length;

  const pods = k8s.data?.pods ?? [];
  const unhealthyPods = pods.filter((p) => p.health === "unhealthy").length;

  const appsLevel =
    unhealthyContainers > 0 || unhealthyPods > 0
      ? "unhealthy"
      : startingContainers > 0
      ? "starting"
      : "healthy";

  const repos = git.data?.repos ?? [];
  const dirtyRepos = repos.filter((r) => r.state === "dirty").length;
  const errorRepos = repos.filter((r) => r.state === "error").length;
  const gitLevel = errorRepos > 0 ? "unhealthy" : dirtyRepos > 0 ? "starting" : "healthy";

  const jobs = rclone.data?.jobs ?? [];
  const redJobs = jobs.filter((j) => j.freshness === "red").length;
  const yellowJobs = jobs.filter((j) => j.freshness === "yellow").length;
  const backupsLevel = redJobs > 0 ? "unhealthy" : yellowJobs > 0 ? "starting" : "healthy";

  return (
    <div>
      <SectionHeader title="Overview" description="At-a-glance status of your homelab." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <HealthCard
          title="Apps"
          href="/apps"
          icon={Boxes}
          loading={docker.isLoading || k8s.isLoading}
          errorMessage={docker.error?.message ?? k8s.error?.message}
          level={appsLevel}
          levelLabel={appsLevel === "healthy" ? "All healthy" : appsLevel === "starting" ? "Starting" : "Attention needed"}
          summaryLines={[
            `${containers.length} Docker containers, ${unhealthyContainers} unhealthy`,
            `${pods.length} pods, ${unhealthyPods} unhealthy`,
          ]}
        />
        <HealthCard
          title="Git sync"
          href="/git"
          icon={GitBranch}
          loading={git.isLoading}
          errorMessage={git.error?.message}
          level={gitLevel}
          levelLabel={gitLevel === "healthy" ? "All clean" : gitLevel === "starting" ? "Dirty repos" : "Errors"}
          summaryLines={[
            `${repos.length} watched repos`,
            `${dirtyRepos} dirty, ${errorRepos} errored`,
          ]}
        />
        <HealthCard
          title="Backups"
          href="/backups"
          icon={DatabaseBackup}
          loading={rclone.isLoading}
          errorMessage={rclone.error?.message}
          level={backupsLevel}
          levelLabel={backupsLevel === "healthy" ? "Fresh" : backupsLevel === "starting" ? "Getting stale" : "Stale"}
          summaryLines={[
            `${jobs.length} rclone jobs`,
            `${redJobs} stale, ${yellowJobs} aging`,
          ]}
        />
      </div>
    </div>
  );
}
