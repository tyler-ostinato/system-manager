import type { LucideIcon } from "lucide-react";
import { LinkCard } from "@/components/link-card";
import { StatusBadge } from "@/components/status-badge";

export function HealthCard({
  title,
  href,
  icon,
  loading,
  errorMessage,
  level,
  levelLabel,
  summaryLines,
}: {
  title: string;
  href: string;
  icon: LucideIcon;
  loading: boolean;
  errorMessage?: string | null;
  level: "healthy" | "unhealthy" | "starting" | "unknown";
  levelLabel: string;
  summaryLines: string[];
}) {
  const ready = !loading && !errorMessage;

  return (
    <LinkCard
      title={title}
      href={href}
      icon={icon}
      action={ready && <StatusBadge level={level} label={levelLabel} />}
    >
      {loading && (
        <div className="space-y-2" aria-label="Loading">
          <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
        </div>
      )}
      {errorMessage && <p className="text-sm text-status-danger">{errorMessage}</p>}
      {ready && (
        <ul className="divide-y divide-border border-t border-border text-[13px] text-muted-foreground">
          {summaryLines.map((line) => (
            <li key={line} className="py-2 last:pb-0">
              {line}
            </li>
          ))}
        </ul>
      )}
    </LinkCard>
  );
}
