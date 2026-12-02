#!/usr/bin/env bash
# Tor für den Wächter-Schlüssel auf dem Docker-Server (DS1 a, 2026-12-02).
#
# WOZU: der tägliche Produktions-Wächter (.github/workflows/production-watch.yml,
# Job `server`) liest hier den Stand des nächtlichen Backups
# (ops/docker-apps-backup.sh). Der Benutzer dort ist in der docker-Gruppe; eine
# freie Shell hätte praktisch alle Rechte. Der Schlüssel aus der CI bekommt
# deshalb KEINE Shell, sondern genau dieses Skript als festen Befehl:
#
#   # ~/.ssh/authorized_keys auf dem Docker-Server (EINE Zeile)
#   command="/home/ploi/ops/docker-apps-gate.sh",restrict ssh-ed25519 AAAA… pukalani-ci-watch
#
# Es ist DERSELBE öffentliche Schlüssel wie auf appwrite-prod (Secret
# `WATCH_SSH_KEY` der Umgebung `production-watch`) — kein neuer Schlüssel, und
# er kann hier nur lesen.
#
# EINZIGES WORT: `backup-status` liest die Stand-Datei und gibt GENAU EINE
# Zeile aus — Ergebnis, Schritt, Alter des letzten guten Laufs in Stunden,
# Größe, Zahl der Dateien. Nur lesend, kein docker. Die Zeile hat dieselbe Form
# wie das Wort `backup-status` des Tors auf appwrite-prod
# (ops/appwrite-cert-gate.sh; ein Test hält beide gleich), ausgewertet wird sie
# von scripts/ops/verify-backup-status.mjs. Ob das alt genug für einen Alarm
# ist, entscheidet der Wächter, nicht dieses Skript.
#
# DAS PROTOKOLL DES LAUFS IST ÖFFENTLICH: jeder Wert wird hier auf seine Form
# geprüft, bevor er das Tor verlässt. Kein Pfad, kein Dateiname, kein
# Zeitstempel eines Laufs.
#
# AUFRUF
#   aus der CI:      ssh docker-apps backup-status
#   von Hand:        ~/ops/docker-apps-gate.sh backup-status
#
# EINSPIELEN (nur von Hand): docs/runbooks/DOCKER-APPS-WIEDERHERSTELLUNG.md, § 6.5
#
# Exit: 0 ok · 6 kein lesbarer Backup-Stand · 64 Befehl nicht erlaubt
set -u

BACKUP_STATE_FILE="${BACKUP_STATE_FILE:-$HOME/backup/state/last-run}"

# Von Hand als $1; mit festem Befehl (kein Argument) in SSH_ORIGINAL_COMMAND.
REQUEST="${1:-${SSH_ORIGINAL_COMMAND:-}}"

case "$REQUEST" in
  backup-status)
    state_value() { grep -m1 "^$1=" "$BACKUP_STATE_FILE" 2>/dev/null | cut -d= -f2-; }
    is_number() { case "$1" in ''|*[!0-9]*) return 1 ;; esac; [ "${#1}" -le 12 ]; }
    RESULT="$(state_value last_result)"
    STEP="$(state_value last_step)"
    OK_EPOCH="$(state_value last_ok_epoch)"
    OK_BYTES="$(state_value last_ok_bytes)"
    OK_FILES="$(state_value last_ok_files)"
    case "$RESULT" in ok|fehler) ;; *) RESULT='' ;; esac
    printf '%s' "$STEP" | grep -Eq '^[a-z-]{1,24}$' || STEP=''
    if [ -z "$RESULT" ] || [ -z "$STEP" ]; then
      echo "backup ergebnis=unbekannt"
      exit 6
    fi
    # Noch nie ein guter Lauf: Alter „nie", damit der Wächter rot wird.
    if is_number "$OK_EPOCH" && is_number "$OK_BYTES" && is_number "$OK_FILES"; then
      AGE=$(( ($(date +%s) - 10#$OK_EPOCH) / 3600 ))
      [ "$AGE" -ge 0 ] || AGE=0
      echo "backup ergebnis=$RESULT schritt=$STEP alter_stunden=$AGE groesse_mb=$(( 10#$OK_BYTES / 1048576 )) dateien=$(( 10#$OK_FILES ))"
    else
      echo "backup ergebnis=$RESULT schritt=$STEP alter_stunden=nie groesse_mb=0 dateien=0"
    fi
    ;;

  *)
    echo "Abgelehnt: erlaubt ist backup-status."
    exit 64
    ;;
esac
