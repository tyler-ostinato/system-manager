import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

/**
 * Shared shell for the clickable summary cards on the Overview and Settings
 * hubs: link-wrapped card, icon + title, optional right-hand slot for a badge.
 */
export function LinkCard({
  title,
  href,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  href: string;
  icon: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary ring-1 ring-inset ring-primary/20">
            <Icon className="size-4" />
          </span>
          <span className="font-medium tracking-tight">{title}</span>
        </div>
        {action ?? (
          <ArrowUpRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
        )}
      </div>
      <div className="flex-1">{children}</div>
    </Link>
  );
}
