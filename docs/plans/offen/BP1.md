# BP1 — Einzelheiten

> Einzelheiten zum offenen Punkt **BP1** in [OPEN-ITEMS.md](../../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**BP1 — Betreiber-Dashboard und gemeldete Nachrichten: Reste (aus dem Gesamtaudit, Paket P16).**
Erledigt am 2026-11-17 (COMPLETE „N06"): die Speicher-Seite löscht nur noch
Profilbilder, Produkt-Schalter und Theme-Einstellungen überschreiben einander
nicht mehr, das Beweis-Skript der Nachrichten läuft gegen den lokalen Spiegel. Erledigt am
2026-12-01 (COMPLETE „KK1 (c), BP1 (b), IN1 (d), SV1 (d)"): die Zahlen des
Protokoll-Zählers nach gut zwei Wochen angesehen — überall 0, die Schwelle bleibt.

- **(a) Erledigt am 2026-12-07** (COMPLETE „KR1 — Sitzung 2“): Export,
  „Zur Sicherheit neu anmelden“, Rückkehr auf dieselbe Seite und die Karte
  „Aktivität“ auf Production gesehen.
- **(d) Spalte `resolvedAt` gebaut (2026-12-12), Production steht aus.**
  David hat am 2026-12-12 „Jetzt bauen" gesagt. `moderation-006` legt
  `reports.resolvedAt` (+ Index) an, `resolveReportsForTarget` setzt sie,
  `reportEvidenceStateForTarget` und das Zähl-Skript lesen sie (alte Zeilen
  ohne Wert: `$updatedAt`). **Production-Migration erledigt am 2026-12-12** (Projekte `account` und
  `branding`, Probelauf + `--prod`, Spalte und Index angelegt). Offen: Merge.
  Reihenfolge war: erst Migration, dann Merge (neuer Code ohne Spalte scheitert beim Erledigen mit 400):
  `pnpm migrate --app <app> --env ~/.appwrite-secrets/migrations/<projekt>.env --only moderation-006 --dry-run`,
  nach Davids Ja mit `--prod`. Gilt für jede Instanz mit `moderation`.
  Bewusst so gelassen: der Lösch-Lauf liest je Takt höchstens 2.000
  Nachrichten, die Schreib-Kette für `app_config` gilt je Prozess,
  Betreiber-Routen sind an keinen Host gebunden (gehört zu PK1).
