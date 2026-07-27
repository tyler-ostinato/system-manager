import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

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
    <Link href={href} className="block h-full">
      <Card className="h-full transition-colors hover:border-foreground/25 hover:bg-accent/30">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-[13px] font-medium tracking-wide uppercase text-muted-foreground">
            <Icon className="size-3.5" />
            {title}
          </CardTitle>
          {action}
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </Link>
  );
}
