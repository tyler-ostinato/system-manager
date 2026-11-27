This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## rclone backup setup

Backup jobs are managed at `/settings/rclone`, but the app itself can't create rclone **remotes** — only jobs that reference one. Remotes must be defined in `rclone.conf` on the host first.

### 1. Create the remote on the host

`docker-compose.yml` mounts `~/.config/rclone` into the container read-only, so any remote created on the host with the `rclone` CLI is automatically visible to the app. Example for a GCS remote:

```bash
rclone config create gcs "google cloud storage" \
  project_number <your-gcp-project-id> \
  service_account_file /root/.config/rclone/gcs-key.json \
  bucket_policy_only true
```

**Important:** any file paths inside the remote config (like `service_account_file`) must be paths as seen *inside the container*, not host paths. Keep the key at `~/.config/rclone/gcs-key.json` on the host (mode 600); `docker-compose.yml` mounts `~/.config/rclone` at `/root/.config/rclone`, so `rclone.conf` references it as `/root/.config/rclone/gcs-key.json`. Otherwise rclone fails with `no such file or directory` when the job runs inside the container.

To update an existing remote:

```bash
rclone config update gcs service_account_file /root/.config/rclone/gcs-key.json
```

### 2. Create the job in the UI

Under "New backup job", `sourcePath` should also use the container-visible path (e.g. `/watch/jellyfin/configs`), and `remoteTarget` references the remote by name (e.g. `gcs:my-bucket/jellyfin`).

Optional per-job "Filter rules" (rclone filter syntax, e.g. `- transcodes/**`) exclude ephemeral/noise paths. Common secret-bearing filenames (`.env`, `*.pem`, `*credentials*.json`, `.aws/**`, `.kube/**`, etc.) are always excluded automatically, regardless of filter rules — see `src/server/rclone/secretsFilter.ts`.

### 3. Verify

Trigger a manual run from the jobs table and click the job row to view recent run logs before trusting the schedule.

## Restoring from backup

`scripts/restore.sh` pulls backups from GCS back onto the host using the host's `rclone`. It doesn't need system-manager to be running. It reads `~/.config/rclone/rclone.conf` and overrides the key path with the host path.

```bash
scripts/restore.sh --list                    # apps it knows about
scripts/restore.sh --dry-run radarr          # preview, writes nothing
scripts/restore.sh --dest /tmp/restore all   # restore into a scratch dir (testing)
scripts/restore.sh radarr sonarr             # restore into the live app dirs
```

It uses `rclone copy`, so local files that aren't in GCS are left alone. Stop an app before restoring into its live directory. When you add a backup job, add a matching entry to `APPS` in the script.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
