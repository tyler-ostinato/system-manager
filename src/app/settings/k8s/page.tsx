"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SectionHeader } from "@/components/section-header";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { Boxes } from "lucide-react";

interface KubeNamespace {
  id: number;
  namespace: string;
  enabled: boolean;
}

export default function K8sSettingsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["settings-k8s"],
    queryFn: async () => {
      const res = await fetch("/api/settings/k8s");
      return (await res.json()) as { namespaces: KubeNamespace[] };
    },
  });

  const toggle = useMutation({
    mutationFn: async ({ id, enabled }: { id: number; enabled: boolean }) => {
      await fetch("/api/settings/k8s", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, enabled }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings-k8s"] });
      queryClient.invalidateQueries({ queryKey: ["k8s"] });
    },
  });

  const namespaces = query.data?.namespaces ?? [];

  return (
    <div>
      <SectionHeader title="Kubernetes namespaces" description="System namespaces are excluded by default." />
      {namespaces.length === 0 && !query.isLoading && (
        <EmptyState icon={Boxes} title="No namespaces found" description="Could not reach the Kubernetes API." />
      )}
      {namespaces.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Namespace</TableHead>
              <TableHead>Watched</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {namespaces.map((ns) => (
              <TableRow key={ns.id}>
                <TableCell className="font-medium">{ns.namespace}</TableCell>
                <TableCell>
                  <Switch
                    checked={ns.enabled}
                    onCheckedChange={(enabled) => toggle.mutate({ id: ns.id, enabled })}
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
