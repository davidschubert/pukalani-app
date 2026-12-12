# LL1 — Einzelheiten

> Einzelheiten zum offenen Punkt **LL1** in [OPEN-ITEMS.md](../../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**LL1 — Lange Läufe: ein echter Lauf über 60 Sekunden auf Production.**
Alles andere aus LL1 ist erledigt oder als bekannte Grenze beschrieben
([LANGE-LAEUFE-GRENZEN.md](../../referenz/LANGE-LAEUFE-GRENZEN.md), COMPLETE
„LL1 (c)", 2026-11-25).

- **Was fehlt:** einmal auf Production sehen, dass ein Hintergrund-Lauf, der
  länger als 60 Sekunden rechnet, sauber zu Ende kommt und die Seite das
  Ergebnis zeigt. Lokal ist das für alle Wege gezeigt (65 bis 87 s, je zwei
  Reiter).
- **Warum es auf David wartet:** jeder solche Lauf ist ein bezahlter KI-Lauf
  auf Production (Geld und Production-Daten). Am günstigsten ist der
  öffentliche Brand-Check auf branding.supply oder eine Seiten-Übersetzung
  einer langen Seite.
- **Billiger Weg ohne neuen Lauf:** mit Davids Ja in `brand_runs`,
  `market_runs` oder `pages_runs` auf Production nach einem fertigen Lauf
  suchen, dessen Dauer über 60 Sekunden lag. Gibt es einen, ist der Punkt
  ohne neuen Lauf erledigt.

## Zwischenstand 2026-12-05/06 (Production, nur lesend und ein öffentlicher Check)

- `brand_runs` auf Production: vier Läufe (`check`), alle `done`, jeder mit
  Start und Ende in DERSELBEN Minute, also unter 60 s (die Konsole zeigt
  keine Sekunden). `market_runs` und `pages_runs`: leer. Die Sperre arbeitet
  auf Production, der Beleg „über 60 s" fehlt weiter.
- Öffentlicher Brand-Check einer sehr großen Startseite: Ergebnis nach rund
  30 s. Auch große Seiten bleiben unter einer Minute. Die Tagesgrenze der
  kostenlosen Checks war am 05.12. schon erreicht (nicht umgehen).
- Werkstatt-Dokument-Prüfung: geht erst nach Foundation-Abschluss. Die
  vorhandenen Brandings stehen bei 7 bis 10 Prozent (rund 55 Felder offen).
- Seiten-Übersetzung: auf branding.supply ohne Knopf (KI für Seiten dort
  nicht freigeschaltet); es gibt dort nur vier kurze Rechtsseiten.
- **Nächster Schritt:** Beleg abwarten, bis ohnehin ein langer Lauf anfällt
  (Seiten-Übersetzung auf einer Site mit aktiver KI, oder eine Marke, die
  den Foundation-Teil abschließt). Dann `brand_runs` bzw. `pages_runs`
  lesen: Ende in einer späteren Minute als der Start ⇒ LL1 erledigt.

## Probe 2026-12-12 (Production, ein öffentlicher Brand-Check, mit Davids Ja)

- `patagonia.com` über die Seite branding.supply gestartet, ohne Haken für das
  öffentliche Ranking. Die Anfrage antwortete `202` nach 0,13 s, die Seite
  fragte dreimal im Abstand von rund 5 s den Stand ab (alle `200`), nach rund
  10 s war der Lauf fertig und die Seite sprang auf das Ergebnis (Brand
  Score 66). Zeiten aus den Netzwerk-Einträgen des Reiters.
- Bewiesen auf Production: Lauf-Sperre, `202`, Abfrage mit Kennzeichen,
  Wechsel auf das Ergebnis. NICHT bewiesen: ein Lauf über 60 s. Dieser Check
  war mit 10 s noch kürzer als der frühere (30 s). Ein Brand-Check wird auf
  Production nach dieser und der früheren Messung nicht lang genug.
- Ein weiterer Versuch mit einem anderen Check wäre geraten (langsamer
  Zielserver lässt sich nicht bestellen) und kostet jedes Mal Geld und eine
  der kostenlosen Tages-Checks.
