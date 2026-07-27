"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SectionHeader } from "@/components/section-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { RcloneJobForm } from "@/components/rclone-job-form";
import { useRcloneJobs } from "@/lib/hooks";
import { DatabaseBackup, Trash2 } from "lucide-react";

export default function RcloneSettingsPage() {
  const queryClient = useQueryClient();
  const rclone = useRcloneJobs();
  const jobs = rclone.data?.jobs ?? [];

  const remove = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/rclone/jobs/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete job");
    },
    onSuccess: () => {
      toast.success("Job deleted");
      queryClient.invalidateQueries({ queryKey: ["rclone-jobs"] });
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <div>
      <div className="flex items-start justify-between">
        <SectionHeader title="Backup jobs" description="Manage rclone job definitions and schedules." />
        <RcloneJobForm />
      </div>

      {jobs.length === 0 && !rclone.isLoading && (
        <EmptyState icon={DatabaseBackup} title="No backup jobs yet" description="Create one to get started." />
      )}

      {jobs.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Schedule</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.map((job) => (
              <TableRow key={job.id}>
                <TableCell className="font-medium">{job.name}</TableCell>
                <TableCell className="text-[13px] text-muted-foreground">{job.mode}</TableCell>
                <TableCell className="font-mono text-[13px] text-muted-foreground">{job.scheduleCron ?? "manual"}</TableCell>
                <TableCell>
                  <Button size="sm" variant="ghost" onClick={() => remove.mutate(job.id)}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
