import { cn } from "@/lib/utils";

// `green`/`yellow`/`red` are aliases kept for callers that describe freshness
// rather than health; both vocabularies resolve to the same three tones.
type Level = "healthy" | "unhealthy" | "starting" | "unknown" | "green" | "yellow" | "red";

const tones = {
  healthy: "bg-status-healthy-surface text-status-healthy",
  green: "bg-status-healthy-surface text-status-healthy",
  starting: "bg-status-warn-surface text-status-warn",
  yellow: "bg-status-warn-surface text-status-warn",
  unhealthy: "bg-status-danger-surface text-status-danger",
  red: "bg-status-danger-surface text-status-danger",
  unknown: "bg-muted text-muted-foreground",
} satisfies Record<Level, string>;

const dots = {
  healthy: "bg-status-healthy",
  green: "bg-status-healthy",
  starting: "bg-status-warn",
  yellow: "bg-status-warn",
  unhealthy: "bg-status-danger",
  red: "bg-status-danger",
  unknown: "bg-muted-foreground",
} satisfies Record<Level, string>;

export function StatusBadge({ level, label }: { level: Level; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium tracking-tight ring-1 ring-inset ring-current/15",
        tones[level]
      )}
    >
      <span className={cn("size-1.5 rounded-full", dots[level])} />
      {label}
    </span>
  );
}
