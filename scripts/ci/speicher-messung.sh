#!/usr/bin/env bash
# SPEICHER-MESSUNG DER BÜHNE (BT1 c, 2026-11-30).
#
# Nachts stehen auf EINEM Runner fünf Entwicklungs-Server, der Appwrite-Stack
# und Chromium. Viermal starb der Lauf seit dem 2026-11-28 mitten in den
# Browser-Tests von außen („The runner has received a shutdown signal",
# danach Exit 143 und übersprungene Aufräum-Schritte). Ob der Speicher dabei
# knapp war, zeigte kein Protokoll. Dieses Skript schreibt deshalb im Takt
# eine Zeile mit belegtem und verfügbarem Speicher, Swap und Last — `buehne.yml`
# startet es im Hintergrund und gibt die Zeilen im Browser-Test-Schritt live
# aus, damit sie auch bei einem Abbruch im Protokoll stehen.
#
#   scripts/ci/speicher-messung.sh start <logdatei> [takt-s]   # im Hintergrund
#   scripts/ci/speicher-messung.sh stand <logdatei>            # Kopf, Prozesse, Tiefstwert, OOM
#
# Nur Zahlen und Programmnamen — keine Befehlszeilen (das Protokoll ist öffentlich).
set -u

zeile() {
  free -m | awk -v t="$(date -u +%H:%M:%S)" -v last="$(cut -d' ' -f1 /proc/loadavg)" '
    /^Mem:/  { total = $2; used = $3; avail = $7 }
    /^Swap:/ { swap = $3 }
    END { printf "[speicher] %s belegt %d von %d MB, verfügbar %d MB, Swap %d MB, Last %s\n", t, used, total, avail, swap, last }'
}

case "${1:-}" in
  start)
    log="${2:?Logdatei fehlt}"
    takt="${3:-15}"
    {
      echo "[speicher] Runner: $(nproc) Kerne, $(free -m | awk '/^Mem:/{print $2}') MB Speicher, $(free -m | awk '/^Swap:/{print $2}') MB Swap"
      zeile
    } >> "$log"
    self="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
    nohup bash -c "while sleep $takt; do \"$self\" zeile >> \"$log\"; done" > /dev/null 2>&1 &
    echo "Speicher-Messung läuft (alle ${takt} s nach $log)."
    ;;
  zeile)
    zeile
    ;;
  stand)
    log="${2:?Logdatei fehlt}"
    [ -f "$log" ] && head -n 1 "$log"
    zeile
    awk '/verfügbar/ { for (i = 1; i <= NF; i++) if ($i == "verfügbar") { v = $(i + 1) + 0; if (min == "" || v < min) { min = v; at = $2 } } }
         END { if (min != "") printf "[speicher] Tiefstwert bisher: verfügbar %d MB um %s\n", min, at }' "$log" 2>/dev/null
    echo '[speicher] größte Prozesse (RSS):'
    ps -eo rss=,comm= --sort=-rss | head -n 10 | awk '{ printf "  %6d MB  %s\n", $1 / 1024, $2 }'
    oom=$(sudo -n dmesg 2>/dev/null | grep -iE 'out of memory|oom-kill|killed process' | tail -n 5)
    if [ -n "$oom" ]; then
      echo '::warning::Der Kernel hat Prozesse wegen Speichermangels beendet (dmesg):'
      echo "$oom"
    else
      echo '[speicher] dmesg: kein OOM-Eintrag.'
    fi
    ;;
  *)
    echo "Aufruf: $0 start <logdatei> [takt-s] | stand <logdatei>" >&2
    exit 64
    ;;
esac
