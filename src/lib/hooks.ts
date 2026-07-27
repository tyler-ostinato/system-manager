"use client";

import { useQuery } from "@tanstack/react-query";
import type { DockerContainerHealth, K8sPodHealth, GitRepoStatus } from "@/server/types";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request to ${url} failed`);
  }
  return res.json();
}

export function useDockerHealth() {
  return useQuery({
    queryKey: ["docker"],
    queryFn: () => fetchJson<{ containers: DockerContainerHealth[] }>("/api/docker"),
    refetchInterval: 12_000,
  });
}

export function useK8sHealth() {
  return useQuery({
    queryKey: ["k8s"],
    queryFn: () => fetchJson<{ pods: K8sPodHealth[] }>("/api/k8s"),
    refetchInterval: 12_000,
  });
}

export function useGitStatus() {
  return useQuery({
    queryKey: ["git"],
    queryFn: () =>
      fetchJson<{ repos: GitRepoStatus[]; untracked: { path: string; label: string }[] }>("/api/git"),
    refetchInterval: 45_000,
  });
}

export interface RcloneJobStatus {
  id: number;
  name: string;
  sourcePath: string;
  remoteTarget: string;
  mode: "sync" | "copy";
  scheduleCron: string | null;
  stalenessHours: number | null;
  filterRules: string | null;
  enabled: boolean;
  source: "run" | "probed";
  freshness: "green" | "yellow" | "red";
  lastRun: {
    id: number;
    startedAt: string;
    finishedAt: string | null;
    status: "running" | "success" | "failure";
    bytesTransferred: number | null;
  } | null;
  probedRemoteNewest?: string | null;
}

export function useRcloneJobs() {
  return useQuery({
    queryKey: ["rclone-jobs"],
    queryFn: () => fetchJson<{ jobs: RcloneJobStatus[] }>("/api/rclone/jobs"),
    refetchInterval: (query) => {
      const jobs = query.state.data?.jobs ?? [];
      const anyRunning = jobs.some((j) => j.lastRun?.status === "running");
      return anyRunning ? 5_000 : 30_000;
    },
  });
}

export interface RcloneRun {
  id: number;
  jobId: number;
  trigger: "scheduled" | "manual";
  startedAt: string;
  finishedAt: string | null;
  status: "running" | "success" | "failure";
  exitCode: number | null;
  bytesTransferred: number | null;
  logExcerpt: string | null;
}

export function useRcloneRuns(jobId: number | null) {
  return useQuery({
    queryKey: ["rclone-runs", jobId],
    queryFn: () => fetchJson<{ runs: RcloneRun[] }>(`/api/rclone/runs?jobId=${jobId}`),
    enabled: jobId !== null,
    refetchInterval: (query) => {
      const runs = query.state.data?.runs ?? [];
      const anyRunning = runs.some((r) => r.status === "running");
      return anyRunning ? 5_000 : false;
    },
  });
}
