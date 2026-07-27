"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SectionHeader } from "@/components/section-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { RcloneJobForm } from "@/components/rclone-job-form";
import { useRcloneJobs, useRcloneRuns, type RcloneJobStatus } from "@/lib/hooks";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { DatabaseBackup, Play, WrapText } from "lucide-react";

function formatRelative(iso: string | null | undefined): string {
  if (!iso) return "never";
  const diffMs = Date.now() - new Date(iso).getTime();
  const hours = diffMs / 3_600_000;
  if (hours < 1) return `${Math.round(diffMs / 60_000)}m ago`;
  if (hours < 48) return `${Math.round(hours)}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function RunNowButton({ job }: { job: RcloneJobStatus }) {
  const queryClient = useQueryClient();
  const runNow = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/rclone/jobs/${job.id}/run`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Run failed");
      return res.json();
    },
    onSuccess: () => {
      toast.success(`${job.name}: run finished`);
      queryClient.invalidateQueries({ queryKey: ["rclone-jobs"] });
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Button size="sm" variant="outline" disabled={runNow.isPending} onClick={() => runNow.mutate()}>
      <Play className="size-3.5" />
      {runNow.isPending ? "Running…" : "Run now"}
    </Button>
  );
}

const RUN_STATUS_VARIANT: Record<string, "default" | "destructive" | "secondary"> = {
  running: "secondary",
  success: "default",
  failure: "destructive",
};

function RunLogs({ job, wrap }: { job: RcloneJobStatus; wrap: boolean }) {
  const { data, isLoading } = useRcloneRuns(job.id);
  const runs = data?.runs ?? [];

  if (isLoading) return <p className="px-4 text-sm text-muted-foreground">Loading runs…</p>;
  if (runs.length === 0)
    return <p className="px-4 text-sm text-muted-foreground">No runs yet — trigger one to see logs here.</p>;

  return (
    <ScrollArea className="flex-1 px-4">
      <div className="space-y-4 pb-4">
        {runs.map((run) => (
          <div key={run.id} className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant={RUN_STATUS_VARIANT[run.status] ?? "secondary"}>{run.status}</Badge>
              <span>{run.trigger}</span>
              <span>{new Date(run.startedAt).toLocaleString()}</span>
              {run.exitCode !== null && <span>exit {run.exitCode}</span>}
            </div>
            <pre
              className={`max-h-64 overflow-auto rounded-lg border border-border bg-muted/40 p-2 font-mono text-xs leading-relaxed ${wrap ? "whitespace-pre-wrap" : "whitespace-pre"}`}
            >
              {run.logExcerpt || "(no output)"}
            </pre>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

export default function BackupsPage() {
  const queryClient = useQueryClient();
  const rclone = useRcloneJobs();
  const jobs = rclone.data?.jobs ?? [];
  const [selectedJob, setSelectedJob] = useState<RcloneJobStatus | null>(null);
  const [wrapLogs, setWrapLogs] = useState(true);

  const toggle = useMutation({
    mutationFn: async ({ id, enabled }: { id: number; enabled: boolean }) => {
      const res = await fetch(`/api/rclone/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      });
      if (!res.ok) throw new Error("Failed to update job");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["rclone-jobs"] }),
    onError: (err) => toast.error(err.message),
  });

  return (
    <div>
      <div className="flex items-start justify-between">
        <SectionHeader title="Backups" description="rclone job freshness and run history." />
        <RcloneJobForm />
      </div>

      {rclone.error && <p className="text-sm text-status-danger">{rclone.error.message}</p>}

      {!rclone.error && jobs.length === 0 && !rclone.isLoading && (
        <EmptyState
          icon={DatabaseBackup}
          title="No backup jobs configured"
          description="Create a job to start tracking rclone backup freshness. Remotes must already exist in rclone.conf on the host."
        />
      )}

      {!rclone.error && jobs.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job</TableHead>
              <TableHead>Source → Remote</TableHead>
              <TableHead>Freshness</TableHead>
              <TableHead>Last activity</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Schedule</TableHead>
              <TableHead>Enabled</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.map((job) => (
              <TableRow
                key={job.id}
                className="cursor-pointer"
                onClick={() => setSelectedJob(job)}
              >
                <TableCell className="font-medium">{job.name}</TableCell>
                <TableCell className="font-mono text-[13px] text-muted-foreground">
                  {job.sourcePath} → {job.remoteTarget}
                </TableCell>
                <TableCell>
                  <StatusBadge level={job.freshness} label={job.freshness} />
                </TableCell>
                <TableCell className="text-[13px] text-muted-foreground">
                  {job.source === "run"
                    ? formatRelative(job.lastRun?.finishedAt ?? job.lastRun?.startedAt)
                    : formatRelative(job.probedRemoteNewest)}
                </TableCell>
                <TableCell className="text-[13px] text-muted-foreground">
                  {job.source === "run" ? "dashboard run" : "probed"}
                </TableCell>
                <TableCell className="font-mono text-[13px] text-muted-foreground">{job.scheduleCron ?? "manual"}</TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Switch
                    checked={job.enabled}
                    onCheckedChange={(enabled) => toggle.mutate({ id: job.id, enabled })}
                  />
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <RunNowButton job={job} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Sheet open={selectedJob !== null} onOpenChange={(open) => !open && setSelectedJob(null)}>
        <SheetContent className="flex flex-col gap-0">
          <SheetHeader>
            <div className="flex items-start justify-between gap-2 pr-8">
              <div>
                <SheetTitle>{selectedJob?.name}</SheetTitle>
                <SheetDescription className="font-mono text-xs">
                  {selectedJob?.sourcePath} → {selectedJob?.remoteTarget}
                </SheetDescription>
              </div>
              <Button
                size="sm"
                variant={wrapLogs ? "secondary" : "outline"}
                onClick={() => setWrapLogs((w) => !w)}
              >
                <WrapText className="size-3.5" />
                Wrap
              </Button>
            </div>
          </SheetHeader>
          {selectedJob && <RunLogs job={selectedJob} wrap={wrapLogs} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}
