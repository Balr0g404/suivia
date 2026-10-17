#!/bin/sh
# PostgreSQL backups for MyDiet. Usage: backup.sh once|loop|health
# Reads PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD from the environment.
set -u

BACKUP_INTERVAL_SECONDS="${BACKUP_INTERVAL_SECONDS:-86400}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
export TZ="${TZ:-Europe/Paris}"

positive_integer() {
    case "$2" in
        '' | *[!0-9]* | 0) echo "$1 doit être un entier positif" >&2; exit 1 ;;
    esac
}

backup_once() {
    umask 077
    temporary=$(mktemp "/backups/mydiet-$(date '+%Y%m%d-%H%M%S%z').XXXXXX.dump.tmp") || return 1
    if pg_dump --format=custom --no-owner --no-acl --file="$temporary" \
        && pg_restore --list "$temporary" >/dev/null \
        && mv "$temporary" "${temporary%.tmp}"; then
        find /backups -type f -name 'mydiet-*.dump' -mmin "+$((BACKUP_RETENTION_DAYS * 1440))" -delete
        date +%s > /backups/.last-success.tmp || return 1
        mv /backups/.last-success.tmp /backups/.last-success || return 1
        echo 'Sauvegarde PostgreSQL terminée.'
    else
        rm -f "$temporary"
        echo 'Échec de la sauvegarde PostgreSQL.' >&2
        return 1
    fi
}

backup_health() {
    [ -s /backups/.last-success ] || return 1
    last=$(cat /backups/.last-success)
    [ "$(( $(date +%s) - last ))" -lt 97200 ]
}

backup_loop() {
    positive_integer BACKUP_INTERVAL_SECONDS "$BACKUP_INTERVAL_SECONDS"
    sleeper=
    trap '[ -n "$sleeper" ] && kill "$sleeper" 2>/dev/null; exit 0' TERM INT
    while true; do
        backup_once || true
        sleep "$BACKUP_INTERVAL_SECONDS" &
        sleeper=$!
        wait "$sleeper"
        sleeper=
    done
}

positive_integer BACKUP_RETENTION_DAYS "$BACKUP_RETENTION_DAYS"

case "${1:-loop}" in
    once) backup_once ;;
    loop) backup_loop ;;
    health) backup_health ;;
    *) echo "usage : $0 once|loop|health" >&2; exit 2 ;;
esac
