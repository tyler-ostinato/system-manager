"use client";

import { useState } from "react";
import { SectionHeader } from "@/components/section-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { useGitStatus } from "@/lib/hooks";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { GitBranch } from "lucide-react";
import type { GitSyncState } from "@/server/types";
import { cn } from "@/lib/utils";

const stateToLevel = {
  clean: "healthy",
  dirty: "starting",
  "no-upstream": "unknown",
  "no-remote": "unhealthy",
  error: "unhealthy",
} as const;

const ALL_STATES: GitSyncState[] = ["clean", "dirty", "no-remote", "no-upstream", "error"];

export default function GitPage() {
  const git = useGitStatus();
  const repos = git.data?.repos ?? [];
  const untracked = git.data?.untracked ?? [];
  const [activeStates, setActiveStates] = useState<Set<GitSyncState>>(new Set(ALL_STATES));

  const toggleState = (state: GitSyncState) => {
    setActiveStates((prev) => {
      const next = new Set(prev);
      if (next.has(state)) next.delete(state);
      else next.add(state);
      return next;
    });
  };

  const visibleRepos = repos.filter((r) => activeStates.has(r.state));

  return (
    <div>
      <SectionHeader title="Git sync" description="Uncommitted changes and ahead/behind status for watched repos." />

      {!git.error && repos.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {ALL_STATES.map((state) => (
            <button
              key={state}
              type="button"
              onClick={() => toggleState(state)}
              className={cn("transition-opacity", !activeStates.has(state) && "opacity-40")}
            >
              <StatusBadge level={stateToLevel[state]} label={state} />
            </button>
          ))}
        </div>
      )}

      {git.error && <p className="text-sm text-status-danger">{git.error.message}</p>}
      {!git.error && repos.length === 0 && !git.isLoading && (
        <EmptyState
          icon={GitBranch}
          title="No repos watched yet"
          description="Add git repositories to watch from Settings → Repos."
        />
      )}
      {!git.error && repos.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Repo</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>State</TableHead>
              <TableHead>Changes</TableHead>
              <TableHead>Ahead / Behind</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRepos.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.label}</TableCell>
                <TableCell className="font-mono text-[13px] text-muted-foreground">{r.branch ?? "—"}</TableCell>
                <TableCell>
                  <StatusBadge level={stateToLevel[r.state]} label={r.state} />
                </TableCell>
                <TableCell className="text-[13px] text-muted-foreground">
                  {r.state === "error" ? r.error : `${r.modifiedCount} modified, ${r.untrackedCount} untracked`}
                </TableCell>
                <TableCell className="font-mono text-[13px] text-muted-foreground">
                  {r.state === "no-remote" ? "no remote" : r.state === "no-upstream" ? "no upstream" : `↑${r.ahead} ↓${r.behind}`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {!git.error && untracked.length > 0 && (
        <div className="mt-8">
          <SectionHeader
            title="Not version controlled"
            description="Directories under /watch with no .git — shown for reference only, not tracked or filtered above."
          />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Directory</TableHead>
                <TableHead>Path</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {untracked.map((dir) => (
                <TableRow key={dir.path}>
                  <TableCell className="font-medium">{dir.label}</TableCell>
                  <TableCell className="font-mono text-[13px] text-muted-foreground">{dir.path}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
