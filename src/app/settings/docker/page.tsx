"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SectionHeader } from "@/components/section-header";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { Boxes } from "lucide-react";

interface DockerContainerRow {
  id: number;
  containerName: string;
  enabled: boolean;
}

export default function DockerSettingsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["settings-docker"],
    queryFn: async () => {
      const res = await fetch("/api/settings/docker");
      return (await res.json()) as { containers: DockerContainerRow[] };
    },
  });

  const toggle = useMutation({
    mutationFn: async ({ id, enabled }: { id: number; enabled: boolean }) => {
      await fetch("/api/settings/docker", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, enabled }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings-docker"] });
      queryClient.invalidateQueries({ queryKey: ["docker"] });
    },
  });

  const containers = [...(query.data?.containers ?? [])].sort((a, b) =>
    a.containerName.localeCompare(b.containerName)
  );

  return (
    <div>
      <SectionHeader title="Docker containers" description="Hide containers you don't want cluttering the Apps page." />
      {containers.length === 0 && !query.isLoading && (
        <EmptyState icon={Boxes} title="No containers found" description="Could not reach the Docker daemon." />
      )}
      {containers.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Container</TableHead>
              <TableHead>Watched</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {containers.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.containerName}</TableCell>
                <TableCell>
                  <Switch
                    checked={c.enabled}
                    onCheckedChange={(enabled) => toggle.mutate({ id: c.id, enabled })}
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
