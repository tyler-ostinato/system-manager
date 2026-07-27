"use client";

import { SectionHeader } from "@/components/section-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { useDockerHealth, useK8sHealth } from "@/lib/hooks";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Boxes } from "lucide-react";

export default function AppsPage() {
  const docker = useDockerHealth();
  const k8s = useK8sHealth();

  return (
    <div>
      <SectionHeader title="Apps" description="Docker containers and Kubernetes pods." />
      <Tabs defaultValue="docker">
        <TabsList>
          <TabsTrigger value="docker">Docker</TabsTrigger>
          <TabsTrigger value="k8s">Kubernetes</TabsTrigger>
        </TabsList>

        <TabsContent value="docker">
          {docker.error && <p className="text-sm text-status-danger">{docker.error.message}</p>}
          {!docker.error && docker.data?.containers.length === 0 && (
            <EmptyState icon={Boxes} title="No containers found" description="Docker reported no containers." />
          )}
          {!docker.error && (docker.data?.containers.length ?? 0) > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Image</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Health</TableHead>
                  <TableHead>Restarts</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {docker.data!.containers.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-muted-foreground">{c.image}</TableCell>
                    <TableCell>{c.state}</TableCell>
                    <TableCell>
                      <StatusBadge level={c.health} label={c.health} />
                    </TableCell>
                    <TableCell>{c.restartCount}</TableCell>
                    <TableCell className="text-muted-foreground">{c.status}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        <TabsContent value="k8s">
          {k8s.error && <p className="text-sm text-status-danger">{k8s.error.message}</p>}
          {!k8s.error && k8s.data?.pods.length === 0 && (
            <EmptyState icon={Boxes} title="No pods found" description="No pods in the watched namespaces." />
          )}
          {!k8s.error && (k8s.data?.pods.length ?? 0) > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Namespace</TableHead>
                  <TableHead>Pod</TableHead>
                  <TableHead>Phase</TableHead>
                  <TableHead>Ready</TableHead>
                  <TableHead>Restarts</TableHead>
                  <TableHead>Health</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {k8s.data!.pods.map((p) => (
                  <TableRow key={`${p.namespace}/${p.name}`}>
                    <TableCell className="text-muted-foreground">{p.namespace}</TableCell>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{p.phase}</TableCell>
                    <TableCell>{p.ready}</TableCell>
                    <TableCell>{p.restartCount}</TableCell>
                    <TableCell>
                      <StatusBadge level={p.health} label={p.reason ?? p.health} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
