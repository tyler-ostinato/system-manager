import { SectionHeader } from "@/components/section-header";
import { LinkCard } from "@/components/link-card";
import { GitBranch, Boxes, DatabaseBackup } from "lucide-react";

const items = [
  { href: "/settings/repos", title: "Git repositories", description: "Choose which repos under /watch are monitored.", icon: GitBranch },
  { href: "/settings/docker", title: "Docker containers", description: "Choose which containers are shown on the Apps page.", icon: Boxes },
  { href: "/settings/k8s", title: "Kubernetes namespaces", description: "Choose which namespaces are monitored.", icon: Boxes },
  { href: "/settings/rclone", title: "Backup jobs", description: "Manage rclone jobs (also editable from the Backups page).", icon: DatabaseBackup },
];

export default function SettingsPage() {
  return (
    <div>
      <SectionHeader title="Settings" description="Configure what this dashboard watches." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {items.map(({ href, title, description, icon }) => (
          <LinkCard key={href} href={href} title={title} icon={icon}>
            <p className="text-[13px] text-muted-foreground">{description}</p>
          </LinkCard>
        ))}
      </div>
    </div>
  );
}
