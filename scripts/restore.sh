#!/usr/bin/env bash
# Restore app configs from the GCS backup bucket to this host.
#
# Backups are written by system-manager's rclone jobs (see the Backups page).
# This script is the reverse path and works even when system-manager is down.
#
# Usage:
#   scripts/restore.sh                      # interactive
#   scripts/restore.sh all                  # restore every app
#   scripts/restore.sh radarr [app ...]     # restore specific apps
#   scripts/restore.sh --list               # list apps
# Options:
#   --dest DIR   restore under DIR/<app> instead of the live app path (testing)
#   --dry-run    show what would be copied without writing anything
#
# Uses `rclone copy` (not sync): local files missing from GCS are never deleted.
# Stop the app before restoring into its live directory.
set -euo pipefail

DEV_ROOT="${DEV_ROOT:-$HOME/development}"
RCLONE_DIR="${RCLONE_DIR:-$HOME/.config/rclone}"
BUCKET="${BACKUP_BUCKET:-homelab-config-backups-tostinat-server}"
REMOTE="gcs"

# rclone.conf stores the key path as seen inside the system-manager container;
# override it with the host path.
export RCLONE_CONFIG="${RCLONE_DIR}/rclone.conf"
export RCLONE_CONFIG_GCS_SERVICE_ACCOUNT_FILE="${RCLONE_DIR}/gcs-key.json"

# app name -> "gcs_prefix:local_path (relative to DEV_ROOT)"
# Keep in sync with the rclone jobs in system-manager.
declare -A APPS=(
    [radarr]="radarr:radarr/configs"
    [sonarr]="sonarr:sonarr/configs"
    [prowlarr]="prowlarr:prowlarr/configs"
    [bazarr]="bazarr:bazarr/configs"
    [qbittorrent]="qbittorrent:qbittorrent/configs"
    [jellyfin]="jellyfin:jellyfin/configs"
    [home-assistant/config]="home-assistant/config:home-assistant/config"
    [home-assistant/data]="home-assistant/data:home-assistant/data"
    [tailscale]="tailscale:tailscale/configs"
    [system-manager]="system-manager:system-manager/data"
)
APP_ORDER=(radarr sonarr prowlarr bazarr qbittorrent jellyfin
           home-assistant/config home-assistant/data tailscale system-manager)

die() { echo "✗ $*" >&2; exit 1; }

DEST=""
RCLONE_FLAGS=(-v)
TARGETS=()
while [ $# -gt 0 ]; do
    case "$1" in
        --dest)    [ -n "${2:-}" ] || die "--dest needs a directory"; DEST="$2"; shift 2 ;;
        --dry-run) RCLONE_FLAGS+=(--dry-run); shift ;;
        --list)    printf '%s\n' "${APP_ORDER[@]}"; exit 0 ;;
        -h|--help) sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
        all)       TARGETS+=("${APP_ORDER[@]}"); shift ;;
        -*)        die "Unknown option: $1" ;;
        *)         TARGETS+=("$1"); shift ;;
    esac
done

command -v rclone >/dev/null || die "rclone is not installed (sudo apt install rclone)"
[ -f "$RCLONE_CONFIG" ] || die "rclone config not found at $RCLONE_CONFIG"
[ -f "$RCLONE_CONFIG_GCS_SERVICE_ACCOUNT_FILE" ] || die "GCS key not found at $RCLONE_CONFIG_GCS_SERVICE_ACCOUNT_FILE"

restore_app() {
    local app="$1"
    [ -n "${APPS[$app]+_}" ] || die "Unknown app '$app'. Valid: ${APP_ORDER[*]}"
    local prefix="${APPS[$app]%%:*}"
    local local_path="${DEV_ROOT}/${APPS[$app]#*:}"
    [ -n "$DEST" ] && local_path="${DEST}/${app}"

    echo ""
    echo "==> ${app}: ${REMOTE}:${BUCKET}/${prefix} → ${local_path}"
    rclone copy "${REMOTE}:${BUCKET}/${prefix}" "$local_path" "${RCLONE_FLAGS[@]}"
}

if [ ${#TARGETS[@]} -eq 0 ]; then
    echo "Restore from gs://${BUCKET}. Apps:"
    printf '  %s\n' "${APP_ORDER[@]}"
    read -rp "App name(s) to restore, or 'all': " -a TARGETS
    [ "${TARGETS[0]:-}" = "all" ] && TARGETS=("${APP_ORDER[@]}")
    [ ${#TARGETS[@]} -gt 0 ] || die "Nothing selected"
fi

for app in "${TARGETS[@]}"; do restore_app "$app"; done
echo ""
echo "==> Restore complete: ${TARGETS[*]}"
