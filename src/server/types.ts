export type HealthLevel = "healthy" | "unhealthy" | "starting" | "unknown";

export interface DockerContainerHealth {
  id: string;
  name: string;
  image: string;
  state: string;
  health: HealthLevel;
  restartCount: number;
  status: string;
}

export interface K8sPodHealth {
  namespace: string;
  name: string;
  phase: string;
  ready: string;
  restartCount: number;
  reason: string | null;
  health: HealthLevel;
}

export type GitSyncState = "clean" | "dirty" | "no-upstream" | "no-remote" | "error";

export interface GitRepoStatus {
  id: number;
  path: string;
  label: string;
  branch: string | null;
  state: GitSyncState;
  modifiedCount: number;
  untrackedCount: number;
  ahead: number;
  behind: number;
  error: string | null;
}
