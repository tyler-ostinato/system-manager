"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";

type Frequency = "manual" | "hourly" | "daily" | "weekly";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function buildCron(frequency: Frequency, time: string, dayOfWeek: string): string | null {
  if (frequency === "manual") return null;
  if (frequency === "hourly") return "0 * * * *";

  const [hh, mm] = time.split(":").map((v) => Number(v));
  const minute = Number.isFinite(mm) ? mm : 0;
  const hour = Number.isFinite(hh) ? hh : 2;

  if (frequency === "daily") return `${minute} ${hour} * * *`;
  return `${minute} ${hour} * * ${dayOfWeek}`;
}

export function RcloneJobForm() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [sourcePath, setSourcePath] = useState("/watch/");
  const [remoteTarget, setRemoteTarget] = useState("");
  const [mode, setMode] = useState<"sync" | "copy">("copy");
  const [frequency, setFrequency] = useState<Frequency>("daily");
  const [time, setTime] = useState("02:00");
  const [dayOfWeek, setDayOfWeek] = useState("0");
  const [advanced, setAdvanced] = useState(false);
  const [rawCron, setRawCron] = useState("");
  const [filterRules, setFilterRules] = useState("");

  const queryClient = useQueryClient();

  const createJob = useMutation({
    mutationFn: async () => {
      const scheduleCron = advanced ? (rawCron.trim() || null) : buildCron(frequency, time, dayOfWeek);
      const res = await fetch("/api/rclone/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          sourcePath,
          remoteTarget,
          mode,
          scheduleCron,
          filterRules: filterRules.trim() || null,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to create job");
      return res.json();
    },
    onSuccess: () => {
      toast.success("Backup job created");
      queryClient.invalidateQueries({ queryKey: ["rclone-jobs"] });
      setOpen(false);
      setName("");
      setRemoteTarget("");
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <Plus className="size-4" />
            New backup job
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New rclone backup job</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="job-name">Name</Label>
            <Input id="job-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="jellyfin-config" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="job-source">Source path (under /watch)</Label>
            <Input id="job-source" value={sourcePath} onChange={(e) => setSourcePath(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="job-remote">Remote target</Label>
            <Input
              id="job-remote"
              value={remoteTarget}
              onChange={(e) => setRemoteTarget(e.target.value)}
              placeholder="myremote:backups/jellyfin"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Mode</Label>
            <Select value={mode} onValueChange={(v) => v && setMode(v as "sync" | "copy")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="copy">Copy (never deletes remote files)</SelectItem>
                <SelectItem value="sync">Sync (mirrors source, deletes extras on remote)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!advanced && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Schedule</Label>
                <Select value={frequency} onValueChange={(v) => v && setFrequency(v as Frequency)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual only</SelectItem>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(frequency === "daily" || frequency === "weekly") && (
                <div className="space-y-1.5">
                  <Label>Time</Label>
                  <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
                </div>
              )}
              {frequency === "weekly" && (
                <div className="col-span-2 space-y-1.5">
                  <Label>Day of week</Label>
                  <Select value={dayOfWeek} onValueChange={(v) => v && setDayOfWeek(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS.map((d, i) => (
                        <SelectItem key={d} value={String(i)}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          {advanced && (
            <div className="space-y-1.5">
              <Label htmlFor="job-cron">Raw cron (leave blank for manual only)</Label>
              <Input id="job-cron" value={rawCron} onChange={(e) => setRawCron(e.target.value)} placeholder="0 2 * * *" />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="job-filter-rules">Filter rules (optional, rclone filter syntax)</Label>
            <textarea
              id="job-filter-rules"
              value={filterRules}
              onChange={(e) => setFilterRules(e.target.value)}
              placeholder={"- transcodes/**\n- metadata/**\n- logs/**"}
              rows={3}
              className="w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30 font-mono"
            />
            <p className="text-xs text-muted-foreground">
              Common secret files (.env, *.pem, credentials, keys, etc.) are always excluded regardless of these rules.
            </p>
          </div>

          <button
            type="button"
            className="text-xs text-muted-foreground underline underline-offset-2"
            onClick={() => setAdvanced((a) => !a)}
          >
            {advanced ? "Use simple schedule picker" : "Advanced: raw cron"}
          </button>
        </div>

        <DialogFooter>
          <Button
            disabled={!name || !sourcePath || !remoteTarget || createJob.isPending}
            onClick={() => createJob.mutate()}
          >
            {createJob.isPending ? "Creating…" : "Create job"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
