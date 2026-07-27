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
      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {errorMessage && <p className="text-sm text-status-danger">{errorMessage}</p>}
      {ready && (
        <ul className="space-y-1 text-[13px] text-muted-foreground">
          {summaryLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </LinkCard>
  );
}
