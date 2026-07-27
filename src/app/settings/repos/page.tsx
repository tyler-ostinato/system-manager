"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SectionHeader } from "@/components/section-header";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { GitBranch } from "lucide-react";

interface WatchedRepo {
  id: number;
  path: string;
  label: string;
  enabled: boolean;
}

export default function RepoSettingsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["settings-repos"],
    queryFn: async () => {
      const res = await fetch("/api/settings/repos");
      return (await res.json()) as { repos: WatchedRepo[] };
    },
  });

  const toggle = useMutation({
    mutationFn: async ({ id, enabled }: { id: number; enabled: boolean }) => {
      await fetch("/api/settings/repos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, enabled }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings-repos"] });
      queryClient.invalidateQueries({ queryKey: ["git"] });
    },
  });

  const repos = query.data?.repos ?? [];

  return (
    <div>
      <SectionHeader title="Git repositories" description="Repos are scanned from the mounted /watch directory." />
      {repos.length === 0 && !query.isLoading && (
        <EmptyState icon={GitBranch} title="No repos found" description="No .git directories found under /watch." />
      )}
      {repos.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Label</TableHead>
              <TableHead>Path</TableHead>
              <TableHead>Watched</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {repos.map((repo) => (
              <TableRow key={repo.id}>
                <TableCell className="font-medium">{repo.label}</TableCell>
                <TableCell className="font-mono text-[13px] text-muted-foreground">{repo.path}</TableCell>
                <TableCell>
                  <Switch
                    checked={repo.enabled}
                    onCheckedChange={(enabled) => toggle.mutate({ id: repo.id, enabled })}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
